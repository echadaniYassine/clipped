// Temporary test page for milestone 2 (not linked, not indexed): checks the
// model download, the worker, Edge refine and Cancel in a real browser.
// Replaced by the Editor in milestone 3.
import LabRunner from "@/components/remove/LabRunner";

export const metadata = { robots: { index: false, follow: false } };

export default function LabPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <h1 className="text-2xl font-bold">Lab: background removal worker</h1>
      <LabRunner />
    </main>
  );
}
