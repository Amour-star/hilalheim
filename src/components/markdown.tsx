import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

const components: Components = {
  h1: ({ children }) => <h1 className="mb-6 text-3xl md:text-4xl">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-10 text-2xl">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-8 text-xl">{children}</h3>,
  p: ({ children }) => <p className="my-4 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-4 list-disc space-y-1 ps-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-4 list-decimal space-y-1 ps-6">{children}</ol>,
  a: ({ href, children }) => {
    const external = Boolean(href && /^https?:\/\//.test(href));
    return (
      <a
        href={href}
        className="underline underline-offset-2 hover:decoration-gold"
        {...(external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
      >
        {children}
      </a>
    );
  },
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-border p-2 text-start font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-border p-2 align-top">{children}</td>,
  // Images in admin-written markdown are not supported (use product images instead).
  img: () => null,
};

/** Renders admin-written markdown. Raw HTML is not rendered (react-markdown escapes it). */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("text-night/90", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
