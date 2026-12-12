// A deliberately small markdown subset: paragraphs, bullet lists, numbered
// lists, bold, italic. Notes are stored as plain text/markdown in the
// `content` column (no schema change needed) — this module turns that text
// into safe React nodes without ever using dangerouslySetInnerHTML, so
// there's no XSS surface to sanitize against.

export interface TextInline {
  type: "text";
  value: string;
}
export interface BoldInline {
  type: "bold";
  value: string;
}
export interface ItalicInline {
  type: "italic";
  value: string;
}
export type Inline = TextInline | BoldInline | ItalicInline;

export interface ParagraphBlock {
  type: "paragraph";
  lines: Inline[][];
}
export interface BulletListBlock {
  type: "bullet";
  items: Inline[][];
}
export interface NumberedListBlock {
  type: "numbered";
  items: Inline[][];
}
export type Block = ParagraphBlock | BulletListBlock | NumberedListBlock;

function parseInline(line: string): Inline[] {
  const nodes: Inline[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line))) {
    if (match.index > lastIndex) {
      nodes.push({ type: "text", value: line.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      nodes.push({ type: "bold", value: match[1] });
    } else if (match[2] !== undefined) {
      nodes.push({ type: "italic", value: match[2] });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push({ type: "text", value: line.slice(lastIndex) });
  }

  return nodes.length > 0 ? nodes : [{ type: "text", value: line }];
}

/** Blank lines separate blocks; a block is a bullet/numbered list only if
 * *every* line in it matches that list marker, otherwise it's a paragraph
 * (with soft line breaks preserved). */
export function parseMarkdownLite(text: string): Block[] {
  const rawBlocks = text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return rawBlocks.map((block): Block => {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const isBullet = lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l));
    const isNumbered = lines.length > 0 && lines.every((l) => /^\d+\.\s+/.test(l));

    if (isBullet) {
      return {
        type: "bullet",
        items: lines.map((l) => parseInline(l.replace(/^[-*]\s+/, ""))),
      };
    }
    if (isNumbered) {
      return {
        type: "numbered",
        items: lines.map((l) => parseInline(l.replace(/^\d+\.\s+/, ""))),
      };
    }
    return { type: "paragraph", lines: lines.map((l) => parseInline(l)) };
  });
}

/** Plain-text preview for list rows/search results — strips markup and
 * collapses whitespace so it reads cleanly at a glance. */
export function stripMarkdownLite(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/^[-*]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
