import React, { useEffect, useRef, useState } from "react";
import type {
  ComputedStyleEntry,
  DomTreeNode,
  ElementMetadata,
  HistoryStatus
} from "../types";
import type { RuntimeAiSettings } from "./AIDomInspector";
import { CodeAndAiPanel } from "./CodeAndAiPanel";
import { DomTreeVisualizer } from "./DomTreeVisualizer";
import { CloseIcon, CrosshairIcon, GripIcon } from "./Icons";

interface InspectorPopupProps {
  selectedElement: HTMLElement;
  selectedMeta: ElementMetadata | null;
  breadcrumbs: HTMLElement[];
  domTree: DomTreeNode | null;
  formattedHtml: string;
  computedStyles: ComputedStyleEntry[];
  historyStatus: HistoryStatus;
  codeError: string | null;
  aiLoading: boolean;
  aiError: string | null;
  hasAiConfig: boolean;
  hasCustomHandler: boolean;
  runtimeAiSettings: RuntimeAiSettings;
  onChangeRuntimeAiSettings: (next: RuntimeAiSettings) => void;
  onClose: () => void;
  onReInspect: () => void;
  onSelectElement: (el: HTMLElement) => void;
  onCodeChange: (html: string) => boolean;
  onAiSubmit: (prompt: string) => Promise<boolean>;
  onUndo: () => boolean;
  onRedo: () => boolean;
  onClearAiError: () => void;
}

const POPUP_WIDTH = 440;
const POPUP_ESTIMATED_HEIGHT = 560;

export const InspectorPopup: React.FC<InspectorPopupProps> = ({
  selectedElement,
  selectedMeta,
  breadcrumbs,
  domTree,
  formattedHtml,
  computedStyles,
  historyStatus,
  codeError,
  aiLoading,
  aiError,
  hasAiConfig,
  hasCustomHandler,
  runtimeAiSettings,
  onChangeRuntimeAiSettings,
  onClose,
  onReInspect,
  onSelectElement,
  onCodeChange,
  onAiSubmit,
  onUndo,
  onRedo,
  onClearAiError
}) => {
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (typeof window === "undefined") return { x: 24, y: 24 };
    const x = Math.max(16, window.innerWidth - POPUP_WIDTH - 24);
    const y = Math.max(
      16,
      Math.min(
        window.innerHeight - POPUP_ESTIMATED_HEIGHT - 24,
        Math.round((window.innerHeight - POPUP_ESTIMATED_HEIGHT) / 2)
      )
    );
    return { x, y };
  });

  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Clamp popup position if viewport resizes
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => ({
        x: Math.max(8, Math.min(prev.x, window.innerWidth - POPUP_WIDTH - 8)),
        y: Math.max(8, Math.min(prev.y, window.innerHeight - 120))
      }));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: position.x,
      origY: position.y
    };

    const handleMove = (moveEvent: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = moveEvent.clientX - dragRef.current.startX;
      const dy = moveEvent.clientY - dragRef.current.startY;
      const maxW = popupRef.current?.offsetWidth || POPUP_WIDTH;
      setPosition({
        x: Math.max(
          8,
          Math.min(dragRef.current.origX + dx, window.innerWidth - maxW - 8)
        ),
        y: Math.max(
          8,
          Math.min(dragRef.current.origY + dy, window.innerHeight - 80)
        )
      });
    };

    const handleUp = () => {
      dragRef.current = null;
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  return (
    <div
      ref={popupRef}
      data-ai-inspector="true"
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        width: `${Math.min(POPUP_WIDTH, typeof window !== "undefined" ? window.innerWidth - 16 : POPUP_WIDTH)}px`
      }}
      className="pointer-events-auto fixed top-0 left-0 flex max-h-[85vh] flex-col overflow-hidden rounded-xl border border-zinc-700/80 bg-zinc-950/95 text-zinc-100 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl"
    >
      {/* Draggable Header */}
      <div
        onPointerDown={handleDragStart}
        className="flex cursor-grab items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/95 px-3 py-2.5 active:cursor-grabbing select-none"
      >
        <div className="flex min-w-0 items-center gap-2">
          <GripIcon className="h-4 w-4 shrink-0 text-zinc-500" />
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
              &lt;{selectedMeta?.tagName || "element"}
              {selectedMeta?.id ? `#${selectedMeta.id}` : ""}&gt;
            </span>
            {selectedMeta && (
              <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                {selectedMeta.width}×{selectedMeta.height}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onReInspect}
            title="Pick another element"
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700/80 bg-zinc-800/80 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-sky-500/50 hover:bg-sky-500/20 hover:text-sky-200"
          >
            <CrosshairIcon className="h-3.5 w-3.5" />
            <span>Pick</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Visual Parent/Child DOM Tree */}
      <DomTreeVisualizer
        breadcrumbs={breadcrumbs}
        domTree={domTree}
        selectedElement={selectedElement}
        onSelectElement={onSelectElement}
      />

      {/* Live Code Editor & AI Assistant */}
      <CodeAndAiPanel
        selectedElement={selectedElement}
        formattedHtml={formattedHtml}
        computedStyles={computedStyles}
        historyStatus={historyStatus}
        codeError={codeError}
        aiLoading={aiLoading}
        aiError={aiError}
        hasAiConfig={hasAiConfig}
        hasCustomHandler={hasCustomHandler}
        runtimeAiSettings={runtimeAiSettings}
        onChangeRuntimeAiSettings={onChangeRuntimeAiSettings}
        onCodeChange={onCodeChange}
        onAiSubmit={onAiSubmit}
        onUndo={onUndo}
        onRedo={onRedo}
        onClearAiError={onClearAiError}
      />
    </div>
  );
};
