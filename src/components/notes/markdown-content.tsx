import { parseMarkdownLite, type Inline } from "@/lib/markdown";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

function renderInline(nodes: Inline[]) {
  return nodes.map((node, i) => {
    if (node.type === "bold") return <strong key={i}>{node.value}</strong>;
    if (node.type === "italic") return <em key={i}>{node.value}</em>;
    return <Fragment key={i}>{node.value}</Fragment>;
  });
}

export function MarkdownContent({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const blocks = parseMarkdownLite(text);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className={cn("space-y-2", className)}>
      {blocks.map((block, i) => {
        if (block.type === "bullet") {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === "numbered") {
          return (
            <ol key={i} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={i}>
            {block.lines.map((line, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {renderInline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
