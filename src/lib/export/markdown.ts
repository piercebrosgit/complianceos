interface Section {
  title: string;
  depth: number;
  content: string;
}

interface ExportOptions {
  title: string;
  facts?: Record<string, string>;
}

export function resolveTokens(
  content: string,
  facts: Record<string, string>
): string {
  return content.replace(/\{\{FACT:(\w+)\}\}/g, (match, key) => {
    return facts[key] ?? match;
  });
}

export function exportToMarkdown(
  sections: Section[],
  options: ExportOptions
): string {
  const lines: string[] = [];

  // Title
  lines.push(`# ${options.title}`);
  lines.push('');

  for (const section of sections) {
    // Heading based on depth
    const prefix = '#'.repeat(Math.min(section.depth + 2, 6));
    lines.push(`${prefix} ${section.title}`);
    lines.push('');

    // Resolve tokens and add content
    let content = section.content;
    if (options.facts) {
      content = resolveTokens(content, options.facts);
    }
    lines.push(content);
    lines.push('');
  }

  return lines.join('\n');
}
