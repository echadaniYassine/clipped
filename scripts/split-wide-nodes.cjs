// Model surgery for WebGPU devices with low limits.
//
// BiRefNet_lite's decoder has Concat nodes with 16 to 1024 inputs and Split nodes
// with 8 to 32 outputs. onnxruntime-web's WebGPU kernels bind every input and
// output as a storage buffer, and on GPUs that allow only 16 storage buffers per
// shader (seen on an Intel gen-9 laptop GPU in Chrome 156) the run fails:
// "Too many storage buffers in shader. Current: 17, Max is 16".
// The WebGPU baseline guarantees only 8, so phones can hit this too.
//
// This rewrites every such node into a tree of smaller nodes of the same kind
// (Concat of Concats, Split of Splits) on the same axis. The maths is identical;
// only the graph shape changes. Weights are copied byte for byte.
// It also turns Sum nodes into Add nodes (see sumTree).
//
// Usage: node scripts/split-wide-nodes.cjs <in.onnx> <out.onnx>
// Works on the raw protobuf (ModelProto → GraphProto → NodeProto) with protobufjs,
// so it needs no Python and no onnx package.
const fs = require("node:fs");
const { Reader, Writer } = require("protobufjs");

const MAX_BUFFERS = 8; // inputs + outputs per node, the WebGPU baseline
const MAX_FAN = MAX_BUFFERS - 1;

const [, , inPath, outPath] = process.argv;
const buf = fs.readFileSync(inPath);

// Calls cb(field, wire, start, end, rawStart, rawEnd) for each field in [from, to).
// For varint fields, start is the value and end is null.
function walk(from, to, cb) {
  const r = Reader.create(buf);
  r.pos = from;
  while (r.pos < to) {
    const rawStart = r.pos;
    const tag = r.uint32();
    const field = tag >>> 3;
    const wire = tag & 7;
    if (wire === 2) {
      const len = r.uint32();
      const a = r.pos;
      r.pos = a + len;
      cb(field, wire, a, a + len, rawStart, r.pos);
    } else if (wire === 0) {
      const value = r.int64().toNumber();
      cb(field, wire, value, null, rawStart, r.pos);
    } else {
      r.skipType(wire);
      cb(field, wire, null, null, rawStart, r.pos);
    }
  }
}

function readNode(a, b) {
  const node = { inputs: [], outputs: [], name: "", op: "", attrs: [], attrRanges: [] };
  walk(a, b, (f, w, s, e) => {
    if (w !== 2) return;
    const text = () => buf.toString("utf8", s, e);
    if (f === 1) node.inputs.push(text());
    else if (f === 2) node.outputs.push(text());
    else if (f === 3) node.name = text();
    else if (f === 4) node.op = text();
    else if (f === 5) {
      node.attrs.push(buf.subarray(s, e)); // AttributeProto bytes, copied as is
      node.attrRanges.push([s, e]);
    }
  });
  return node;
}

// int64 values of a Constant node's "value" tensor.
function constantInt64(node) {
  let values = null;
  for (const [a, b] of node.attrRanges) {
    walk(a, b, (f, w, s, e) => {
      if (f !== 5 || w !== 2) return; // AttributeProto.t
      const ints = [];
      let raw = null;
      walk(s, e, (tf, tw, u, v) => {
        if (tf === 7 && tw === 0) ints.push(u);
        if (tf === 9 && tw === 2) raw = buf.subarray(u, v);
      });
      if (raw) {
        values = [];
        for (let i = 0; i < raw.length; i += 8) values.push(Number(raw.readBigInt64LE(i)));
      } else values = ints;
    });
  }
  return values;
}

function encodeNode({ inputs, outputs, name, op, attrs }) {
  const w = Writer.create();
  for (const i of inputs) w.uint32((1 << 3) | 2).string(i);
  for (const o of outputs) w.uint32((2 << 3) | 2).string(o);
  w.uint32((3 << 3) | 2).string(name);
  w.uint32((4 << 3) | 2).string(op);
  for (const a of attrs) w.uint32((5 << 3) | 2).bytes(a);
  return w.finish();
}

function int64Constant(name, values) {
  const raw = Buffer.alloc(values.length * 8);
  values.forEach((v, i) => raw.writeBigInt64LE(BigInt(v), i * 8));
  const tensor = Writer.create();
  tensor.uint32((1 << 3) | 0).int64(values.length); // dims
  tensor.uint32((2 << 3) | 0).int32(7); // data_type INT64
  tensor.uint32((9 << 3) | 2).bytes(raw); // raw_data
  const attr = Writer.create();
  attr.uint32((1 << 3) | 2).string("value");
  attr.uint32((5 << 3) | 2).bytes(tensor.finish()); // t
  attr.uint32((20 << 3) | 0).int32(4); // type TENSOR
  return { inputs: [], outputs: [`${name}_output`], name, op: "Constant", attrs: [attr.finish()] };
}

// Groups items into consecutive chunks: at most MAX_FAN chunks (for a Split,
// whose node has one output per chunk), or chunks of at most MAX_FAN items
// (for a Concat, whose node has one input per item).
function chunk(items, { maxItems = false } = {}) {
  const size = maxItems ? MAX_FAN : Math.ceil(items.length / MAX_FAN);
  const groups = [];
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size));
  return groups;
}

function concatTree(node) {
  const out = [];
  let level = 0;
  let current = node.inputs;
  while (current.length > MAX_FAN) {
    current = chunk(current, { maxItems: true }).map((group, i) => {
      if (group.length === 1) return group[0];
      const name = `${node.name}/tree${level}_${i}`;
      out.push({ inputs: group, outputs: [`${name}_output`], name, op: "Concat", attrs: node.attrs });
      return `${name}_output`;
    });
    level += 1;
  }
  out.push({ ...node, inputs: current });
  return out;
}

// Sum(a, b, c, ...) → a tree of Add nodes. onnxruntime-web's WebGPU provider has
// no Sum kernel, so Sum runs on the CPU (WASM): in BiRefNet's deformable convolutions
// its inputs are large, and copying them into the 4 GB WASM heap fails with
// "std::bad_alloc". Add runs on the GPU. (A + B) + (C + D) equals Sum up to
// floating-point rounding order.
function sumTree(node) {
  const out = [];
  let level = 0;
  let current = node.inputs;
  while (current.length > 2) {
    const next = [];
    for (let i = 0; i < current.length; i += 2) {
      if (i + 1 >= current.length) {
        next.push(current[i]);
        continue;
      }
      const name = `${node.name}/add${level}_${i / 2}`;
      out.push({ inputs: [current[i], current[i + 1]], outputs: [`${name}_output`], name, op: "Add", attrs: [] });
      next.push(`${name}_output`);
    }
    current = next;
    level += 1;
  }
  out.push({ inputs: current, outputs: node.outputs, name: node.name, op: current.length === 2 ? "Add" : "Identity", attrs: [] });
  return out;
}

// Split(data, sizes) with many outputs → Split of Splits on the same axis.
function splitTree(node, sizes) {
  const out = [];
  let count = 0;
  const build = (input, parts) => {
    // parts: [{ output, size }]
    const groups = parts.length > MAX_FAN ? chunk(parts) : parts.map((p) => [p]);
    const name = `${node.name}/tree${count++}`;
    const sizesConst = int64Constant(`${name}/sizes`, groups.map((g) => g.reduce((t, p) => t + p.size, 0)));
    const outputs = groups.map((g, i) => (g.length === 1 ? g[0].output : `${name}_part${i}`));
    out.push(sizesConst);
    out.push({ inputs: [input, sizesConst.outputs[0]], outputs, name, op: "Split", attrs: node.attrs });
    groups.forEach((g, i) => {
      if (g.length > 1) build(outputs[i], g);
    });
  };
  build(node.inputs[0], node.outputs.map((output, i) => ({ output, size: sizes[i] })));
  return out;
}

let graphRange = null;
walk(0, buf.length, (f, w, s, e) => {
  if (f === 7 && w === 2) graphRange = [s, e];
});

// First pass: Constant nodes, for the sizes input of Split nodes.
const constants = new Map();
walk(graphRange[0], graphRange[1], (f, w, s, e) => {
  if (f !== 1 || w !== 2) return;
  const node = readNode(s, e);
  if (node.op === "Constant") constants.set(node.outputs[0], node);
});

const pieces = [];
const stats = { Concat: 0, Split: 0, Sum: 0, added: 0 };
const lengthPrefix = (field, length) => Writer.create().uint32((field << 3) | 2).uint32(length).finish();

walk(graphRange[0], graphRange[1], (f, w, s, e, raw0, raw1) => {
  if (f === 1 && w === 2) {
    const node = readNode(s, e);
    let replacement = null;
    if (node.op === "Concat" && node.inputs.length > MAX_FAN) replacement = concatTree(node);
    if (node.op === "Sum") replacement = sumTree(node);
    if (node.op === "Split" && node.outputs.length > MAX_FAN) {
      const source = constants.get(node.inputs[1]);
      const sizes = source ? constantInt64(source) : null;
      if (!sizes || sizes.length !== node.outputs.length) throw new Error(`Split ${node.name}: sizes not found`);
      replacement = splitTree(node, sizes);
    }
    if (replacement) {
      stats[node.op] += 1;
      stats.added += replacement.length - 1;
      for (const n of replacement) {
        const bytes = encodeNode(n);
        pieces.push(lengthPrefix(1, bytes.length), bytes);
      }
      return;
    }
  }
  pieces.push(buf.subarray(raw0, raw1));
});

const graphBytes = Buffer.concat(pieces);
const modelPieces = [];
walk(0, buf.length, (f, w, s, e, raw0, raw1) => {
  if (f === 7 && w === 2) modelPieces.push(lengthPrefix(7, graphBytes.length), graphBytes);
  else modelPieces.push(buf.subarray(raw0, raw1));
});
fs.writeFileSync(outPath, Buffer.concat(modelPieces));
console.log(`Rewrote ${stats.Concat} Concat, ${stats.Split} Split and ${stats.Sum} Sum nodes (+${stats.added} nodes): ${outPath}`);
