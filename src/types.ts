import type { ReactNode } from "react";

export interface AiEditPayload {
  /** Current outerHTML of the selected element */
  html: string;
  /** Concise structural context of the parent container */
  parentContext: string;
  /** Natural language instruction from the user */
  prompt: string;
}

export type AiEditHandler = (payload: AiEditPayload) => Promise<string>;

export type AiProvider = "auto" | "openai" | "gemini";

export type InspectorPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left";

export interface AIDomInspectorProps {
  /** Optional wrapped application children; component also works standalone */
  children?: ReactNode;
  /** Custom AI edit callback controlled by the host application */
  onAiEdit?: AiEditHandler;
  /** Built-in OpenAI/Gemini compatible API endpoint when onAiEdit is not provided */
  apiEndpoint?: string;
  /** API key for the built-in AI endpoint */
  apiKey?: string;
  /** Model name for built-in AI fetch (e.g. "gpt-4o-mini" or "gemini-2.0-flash") */
  model?: string;
  /** API payload format for built-in AI fetch */
  provider?: AiProvider;
  /** Corner placement of the floating trigger button */
  position?: InspectorPosition;
  /** Z-index for the inspector overlay and popup */
  zIndex?: number;
  /** Disable the inspector trigger and keyboard shortcuts */
  disabled?: boolean;
  /** Callback fired whenever the active inspected element changes */
  onElementSelect?: (element: HTMLElement | null) => void;
  /** Callback fired whenever the live DOM is mutated by code edit, AI edit, undo, or redo */
  onElementMutate?: (
    element: HTMLElement,
    newHtml: string,
    source: "code" | "ai" | "undo" | "redo"
  ) => void;
}

export interface ElementRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface ElementMetadata {
  tagName: string;
  id: string;
  classList: string[];
  width: number;
  height: number;
}

export interface DomTreeNode {
  element: HTMLElement;
  tagName: string;
  id: string;
  classList: string[];
  textPreview: string;
  children: DomTreeNode[];
  childCount: number;
}

export interface ComputedStyleEntry {
  property: string;
  value: string;
  category: "layout" | "spacing" | "typography" | "appearance";
}

export interface HistoryStatus {
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
}
