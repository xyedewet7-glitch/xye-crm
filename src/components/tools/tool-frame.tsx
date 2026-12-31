/** Shows one of the standalone tool pages in public/tools, filling the space under the top bar. */
export function ToolFrame({ src, title }: { src: string; title: string }) {
  return (
    <iframe
      src={src}
      title={title}
      allow="clipboard-write"
      className="block h-[calc(100dvh-5.5rem)] w-full rounded-2xl border-0 lg:h-[calc(100dvh-7.75rem)]"
    />
  );
}
