import type {
  ComputedStyleEntry,
  DomTreeNode,
  ElementMetadata,
  ElementRect
} from "../types";

const IGNORED_TAGS = new Set(["HTML", "HEAD", "SCRIPT", "STYLE", "NOSCRIPT"]);
const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr"
]);

/**
 * Checks whether an event target or DOM node belongs to the inspector itself
 * or is a non-inspectable structural tag.
 */
export function isIgnoredElement(node: EventTarget | null): boolean {
  if (!(node instanceof HTMLElement)) {
    // Allow SVGElement inside host pages by walking up to nearest HTMLElement if needed
    if (node instanceof SVGElement) {
      return isIgnoredElement(node.closest("[data-ai-inspector]"));
    }
    return true;
  }
  if (node.hasAttribute("data-ai-inspector")) return true;
  if (node.closest('[data-ai-inspector="true"]')) return true;
  if (IGNORED_TAGS.has(node.tagName)) return true;
  return false;
}

/**
 * Resolves the best inspectable HTMLElement from an arbitrary EventTarget
 * (e.g., if the cursor hovers an SVG path, resolves to the SVG's parent or element).
 */
export function resolveInspectableElement(
  target: EventTarget | null
): HTMLElement | null {
  if (!target || !(target instanceof Node)) return null;

  let current: Node | null = target;
  while (current && current !== document.documentElement) {
    if (current instanceof HTMLElement) {
      if (
        current.hasAttribute("data-ai-inspector") ||
        current.closest('[data-ai-inspector="true"]')
      ) {
        return null;
      }
      if (!IGNORED_TAGS.has(current.tagName)) {
        return current;
      }
    }
    current = current.parentNode;
  }
  return null;
}

export function getElementRect(element: HTMLElement): ElementRect {
  const rect = element.getBoundingClientRect();
  return {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height
  };
}

export function getElementMetadata(element: HTMLElement): ElementMetadata {
  const rect = element.getBoundingClientRect();
  const className =
    typeof element.className === "string"
      ? element.className
      : element.getAttribute("class") || "";

  return {
    tagName: element.tagName.toLowerCase(),
    id: element.id || "",
    classList: className
      .split(/\s+/)
      .map((c) => c.trim())
      .filter(Boolean),
    width: Math.round(rect.width),
    height: Math.round(rect.height)
  };
}

/**
 * Walks up element.parentElement to document.body inclusive, returning top-down order.
 */
export function getParentBreadcrumbs(element: HTMLElement): HTMLElement[] {
  const trail: HTMLElement[] = [];
  let current: HTMLElement | null = element;
  while (current) {
    if (
      !current.hasAttribute("data-ai-inspector") &&
      !IGNORED_TAGS.has(current.tagName)
    ) {
      trail.unshift(current);
    }
    if (current === document.body) break;
    current = current.parentElement;
  }
  return trail;
}

/**
 * Builds a bounded DOM tree rooted at the given element for interactive tree exploration.
 */
export function buildDomTree(
  element: HTMLElement,
  maxDepth = 5,
  currentDepth = 0
): DomTreeNode {
  const className =
    typeof element.className === "string"
      ? element.className
      : element.getAttribute("class") || "";

  const directText = Array.from(element.childNodes)
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent?.trim() || "")
    .join(" ")
    .trim();

  const childElements = Array.from(element.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      !child.hasAttribute("data-ai-inspector") &&
      !IGNORED_TAGS.has(child.tagName)
  );

  const children =
    currentDepth < maxDepth
      ? childElements.map((child) =>
          buildDomTree(child, maxDepth, currentDepth + 1)
        )
      : [];

  return {
    element,
    tagName: element.tagName.toLowerCase(),
    id: element.id || "",
    classList: className
      .split(/\s+/)
      .map((c) => c.trim())
      .filter(Boolean),
    textPreview:
      directText.length > 36 ? `${directText.slice(0, 36)}…` : directText,
    children,
    childCount: childElements.length
  };
}

/**
 * Formats an HTML string with clean 2-space indentation for readability in the editor.
 */
export function formatHtml(rawHtml: string): string {
  const trimmed = rawHtml.trim();
  if (!trimmed) return "";

  const template = document.createElement("template");
  template.innerHTML = trimmed;

  const lines: string[] = [];

  const serializeNode = (node: Node, depth: number) => {
    const indent = "  ".repeat(depth);

    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || "").replace(/\s+/g, " ").trim();
      if (text) {
        lines.push(`${indent}${text}`);
      }
      return;
    }

    if (node.nodeType === Node.COMMENT_NODE) {
      const text = (node.textContent || "").trim();
      lines.push(`${indent}<!-- ${text} -->`);
      return;
    }

    if (!(node instanceof Element)) return;

    const tag = node.tagName.toLowerCase();
    const attrs = Array.from(node.attributes)
      .map((attr) =>
        attr.value === "" ? attr.name : `${attr.name}="${escapeAttr(attr.value)}"`
      )
      .join(" ");

    const openTag = attrs ? `<${tag} ${attrs}>` : `<${tag}>`;

    if (VOID_TAGS.has(tag)) {
      lines.push(`${indent}${openTag}`);
      return;
    }

    const childNodes = Array.from(node.childNodes).filter((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        return Boolean((n.textContent || "").trim());
      }
      return true;
    });

    if (childNodes.length === 0) {
      lines.push(`${indent}${openTag}</${tag}>`);
      return;
    }

    if (
      childNodes.length === 1 &&
      childNodes[0].nodeType === Node.TEXT_NODE
    ) {
      const inlineText = (childNodes[0].textContent || "")
        .replace(/\s+/g, " ")
        .trim();
      if (inlineText.length <= 72 && openTag.length + inlineText.length <= 100) {
        lines.push(`${indent}${openTag}${inlineText}</${tag}>`);
        return;
      }
    }

    lines.push(`${indent}${openTag}`);
    for (const child of childNodes) {
      serializeNode(child, depth + 1);
    }
    lines.push(`${indent}</${tag}>`);
  };

  for (const child of Array.from(template.content.childNodes)) {
    serializeNode(child, 0);
  }

  return lines.join("\n");
}

function escapeAttr(value: string): string {
  return value.replace(/"/g, "&quot;");
}

/**
 * Strips optional markdown code fences returned by LLMs and validates
 * that the HTML parses into a single root HTMLElement.
 */
export function extractSingleRootElement(rawInput: string): {
  element: HTMLElement | null;
  error: string | null;
  cleanedHtml: string;
} {
  let cleaned = rawInput.trim();

  // Strip ```html ... ``` or ``` ... ``` fences
  const fenceMatch = cleaned.match(/^```(?:html|xml|tsx|jsx)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  if (!cleaned) {
    return { element: null, error: "HTML cannot be empty.", cleanedHtml: "" };
  }

  const template = document.createElement("template");
  template.innerHTML = cleaned;

  const elements = Array.from(template.content.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement
  );

  if (elements.length === 0) {
    return {
      element: null,
      error: "Provide at least one valid HTML element.",
      cleanedHtml: cleaned
    };
  }

  if (elements.length > 1) {
    return {
      element: null,
      error: "Root must be a single HTML element (wrap siblings in a container).",
      cleanedHtml: cleaned
    };
  }

  return {
    element: elements[0],
    error: null,
    cleanedHtml: cleaned
  };
}

/**
 * Builds concise structural context around the selected element's parent for AI prompts.
 */
export function getParentContextSnippet(element: HTMLElement): string {
  const parent = element.parentElement;
  if (!parent) return "<body>";

  const tag = parent.tagName.toLowerCase();
  const id = parent.id ? `#${parent.id}` : "";
  const classes =
    typeof parent.className === "string" && parent.className.trim()
      ? `.${parent.className.trim().split(/\s+/).join(".")}`
      : "";

  const parentStyles = window.getComputedStyle(parent);
  const siblingsSummary = Array.from(parent.children)
    .slice(0, 8)
    .map((child, idx) => {
      const marker = child === element ? " (SELECTED)" : "";
      const cTag = child.tagName.toLowerCase();
      const cClass =
        typeof child.className === "string" && child.className.trim()
          ? `.${child.className.trim().split(/\s+/).slice(0, 3).join(".")}`
          : "";
      return `  ${idx + 1}. <${cTag}${cClass}>${marker}`;
    })
    .join("\n");

  return [
    `Parent: <${tag}${id}${classes}>`,
    `Parent Layout: display=${parentStyles.display}, flexDirection=${parentStyles.flexDirection}, gridTemplateColumns=${parentStyles.gridTemplateColumns}`,
    `Siblings (${parent.children.length} total):`,
    siblingsSummary
  ].join("\n");
}

const STYLE_MAP: Array<{
  property: string;
  category: ComputedStyleEntry["category"];
}> = [
  { property: "display", category: "layout" },
  { property: "position", category: "layout" },
  { property: "flexDirection", category: "layout" },
  { property: "justifyContent", category: "layout" },
  { property: "alignItems", category: "layout" },
  { property: "gridTemplateColumns", category: "layout" },
  { property: "gap", category: "layout" },
  { property: "width", category: "spacing" },
  { property: "height", category: "spacing" },
  { property: "margin", category: "spacing" },
  { property: "padding", category: "spacing" },
  { property: "fontFamily", category: "typography" },
  { property: "fontSize", category: "typography" },
  { property: "fontWeight", category: "typography" },
  { property: "lineHeight", category: "typography" },
  { property: "color", category: "typography" },
  { property: "backgroundColor", category: "appearance" },
  { property: "borderRadius", category: "appearance" },
  { property: "border", category: "appearance" },
  { property: "boxShadow", category: "appearance" },
  { property: "opacity", category: "appearance" }
];

function toKebabCase(prop: string): string {
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function getComputedStyleEntries(
  element: HTMLElement
): ComputedStyleEntry[] {
  const computed = window.getComputedStyle(element);
  const entries: ComputedStyleEntry[] = [];

  for (const item of STYLE_MAP) {
    const cssProp = toKebabCase(item.property);
    const val = computed.getPropertyValue(cssProp).trim();
    if (!val) continue;
    // Skip noisy empty defaults while preserving layout fundamentals
    if (
      (item.property === "boxShadow" && val === "none") ||
      (item.property === "gridTemplateColumns" && val === "none") ||
      (item.property === "gap" && val === "normal")
    ) {
      continue;
    }
    entries.push({
      property: cssProp,
      value: val,
      category: item.category
    });
  }

  return entries;
}
