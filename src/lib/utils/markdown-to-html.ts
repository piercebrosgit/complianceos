import { remark } from "remark";
import remarkHtml from "remark-html";

const processor = remark().use(remarkHtml, { sanitize: false });

/**
 * Convert markdown to HTML using remark.
 * If the content already looks like HTML (starts with `<`), return it as-is.
 */
export async function markdownToHtml(md: string): Promise<string> {
  if (!md || !md.trim()) return "";

  // Heuristic: if the trimmed content starts with an HTML tag, skip conversion
  if (md.trimStart().startsWith("<")) return md;

  const result = await processor.process(md);
  return String(result);
}
