import { remark } from "remark";
import remarkHtml from "remark-html";

const processor = remark().use(remarkHtml, { sanitize: false });

/**
 * Convert markdown to HTML using remark.
 * If the content already looks like HTML (starts with `<`), return it as-is.
 */
export async function markdownToHtml(md: string): Promise<string> {
  if (!md || !md.trim()) return "";

  // Heuristic: if the trimmed content starts with an HTML tag, skip conversion.
  // Check for `<tagname` (not just `<`) to avoid false positives on angle brackets in text.
  if (/^\s*<[a-zA-Z]/.test(md)) return md;

  const result = await processor.process(md);
  return String(result);
}
