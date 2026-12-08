import type { AiEditPayload } from "react-ai-dom-inspector";

/**
 * Simulates an AI model returning updated outerHTML based on natural language prompts.
 * Replace this with your backend /api/ai-edit endpoint in production.
 */
export async function mockAiEditHandler(
  payload: AiEditPayload
): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 650));

  const template = document.createElement("template");
  template.innerHTML = payload.html.trim();
  const root = template.content.firstElementChild as HTMLElement | null;

  if (!root) {
    return payload.html;
  }

  const p = payload.prompt.toLowerCase();

  // 1. 3-column responsive grid / dark cards transformation
  if (
    p.includes("3-column") ||
    p.includes("3 column") ||
    p.includes("grid") ||
    p.includes("dark card")
  ) {
    root.classList.remove("grid-cols-1", "md:grid-cols-2", "flex", "flex-col");
    root.classList.add(
      "grid",
      "grid-cols-1",
      "md:grid-cols-3",
      "gap-6",
      "p-6",
      "rounded-2xl",
      "bg-slate-950"
    );

    Array.from(root.children).forEach((child) => {
      if (child instanceof HTMLElement) {
        child.classList.remove("bg-white", "border-slate-200", "text-slate-900");
        child.classList.add(
          "bg-slate-900",
          "text-slate-100",
          "border",
          "border-slate-800",
          "rounded-2xl",
          "shadow-xl",
          "transition-transform",
          "hover:-translate-y-1"
        );
        child.querySelectorAll("h3, h4, p, span, li").forEach((desc) => {
          if (desc instanceof HTMLElement) {
            desc.classList.remove("text-slate-900", "text-slate-600", "text-slate-500");
            if (desc.tagName === "H3" || desc.tagName === "H4") {
              desc.classList.add("text-white");
            } else {
              desc.classList.add("text-slate-300");
            }
          }
        });
      }
    });
    return root.outerHTML;
  }

  // 2. Glassmorphism transformation
  if (p.includes("glass")) {
    root.classList.remove("bg-white", "bg-slate-50", "bg-slate-900");
    root.classList.add(
      "backdrop-blur-xl",
      "bg-indigo-950/75",
      "text-white",
      "border",
      "border-white/20",
      "rounded-2xl",
      "shadow-2xl"
    );
    return root.outerHTML;
  }

  // 3. Button / gradient / shadow upgrade
  if (
    p.includes("gradient") ||
    p.includes("indigo") ||
    p.includes("button") ||
    p.includes("shadow")
  ) {
    root.classList.remove("bg-slate-900", "bg-white", "text-slate-900");
    root.classList.add(
      "bg-gradient-to-r",
      "from-indigo-600",
      "via-violet-600",
      "to-fuchsia-600",
      "text-white",
      "shadow-lg",
      "shadow-indigo-500/35",
      "rounded-xl",
      "transition-all",
      "hover:scale-[1.02]"
    );
    return root.outerHTML;
  }

  // 4. Dark theme polish
  if (p.includes("dark")) {
    root.classList.remove("bg-white", "bg-slate-50", "text-slate-900");
    root.classList.add(
      "bg-slate-900",
      "text-slate-100",
      "border",
      "border-slate-800",
      "rounded-2xl",
      "shadow-2xl"
    );
    return root.outerHTML;
  }

  // 5. Spacing & visual hierarchy
  if (p.includes("spacing") || p.includes("padding") || p.includes("hierarchy")) {
    root.classList.add("p-8", "space-y-4", "rounded-2xl", "shadow-md");
    return root.outerHTML;
  }

  // Fallback smart enhancement so any custom prompt shows immediate visual feedback
  root.style.outline = "2px solid rgba(99, 102, 241, 0.55)";
  root.style.outlineOffset = "4px";
  root.style.borderRadius = root.style.borderRadius || "12px";
  root.setAttribute("data-ai-edited", payload.prompt);
  return root.outerHTML;
}
