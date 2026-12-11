// The editor page. The image comes from Home in memory (see lib/pending-file.js);
// opened directly, the page asks for an image first.
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import Editor from "@/components/editor/Editor";

export async function generateMetadata() {
  const dict = await getDictionary();
  return { title: dict.meta.editorTitle, robots: { index: false } };
}

export default async function EditorPage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  return <Editor locale={locale} dict={dict.editor} homeDict={dict} />;
}
