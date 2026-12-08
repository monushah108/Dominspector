import React from "react";
import type { ElementMetadata, ElementRect } from "../types";

interface HighlightOverlayProps {
  isInspecting: boolean;
  hoverRect: ElementRect | null;
  hoverMeta: ElementMetadata | null;
  isPopupOpen: boolean;
  selectedRect: ElementRect | null;
  selectedMeta: ElementMetadata | null;
}

function formatSelectorLabel(meta: ElementMetadata): string {
  const idPart = meta.id ? `#${meta.id}` : "";
  const classPart =
    meta.classList.length > 0
      ? `.${meta.classList.slice(0, 3).join(".")}${meta.classList.length > 3 ? ` +${meta.classList.length - 3}` : ""}`
      : "";
  return `${meta.tagName}${idPart}${classPart}`;
}

const OverlayBox: React.FC<{
  rect: ElementRect;
  meta: ElementMetadata;
  variant: "hover" | "selected";
}> = ({ rect, meta, variant }) => {
  if (rect.width <= 0 && rect.height <= 0) return null;

  const isHover = variant === "hover";
  const showLabelInside = rect.top < 30;
  const labelTop = showLabelInside ? Math.max(4, rect.top + 4) : rect.top - 26;
  const labelLeft = Math.max(4, Math.min(rect.left, window.innerWidth - 280));

  return (
    <div
      data-ai-inspector="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {/* Bounding Box */}
      <div
        style={{
          transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
          width: `${rect.width}px`,
          height: `${rect.height}px`
        }}
        className={
          isHover
            ? "fixed top-0 left-0 rounded-[3px] border-2 border-sky-400 bg-sky-400/10 shadow-[0_0_0_1px_rgba(14,165,233,0.35)] transition-[transform,width,height] duration-75 ease-out"
            : "fixed top-0 left-0 rounded-[3px] border-2 border-indigo-400 bg-indigo-500/10 shadow-[0_0_0_2px_rgba(99,102,241,0.22)] transition-[transform,width,height] duration-150 ease-out"
        }
      />

      {/* Element Tag + Dimensions Badge */}
      <div
        style={{
          transform: `translate3d(${labelLeft}px, ${labelTop}px, 0)`
        }}
        className={`fixed top-0 left-0 inline-flex max-w-[340px] items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium shadow-lg backdrop-blur-md transition-transform duration-75 ease-out ${
          isHover
            ? "bg-sky-500 text-slate-950"
            : "bg-indigo-600 text-white ring-1 ring-indigo-300/30"
        }`}
      >
        <span className="truncate font-mono font-semibold">
          {formatSelectorLabel(meta)}
        </span>
        <span
          className={`shrink-0 font-mono text-[10px] ${
            isHover ? "text-slate-900/80" : "text-indigo-100/85"
          }`}
        >
          {meta.width}×{meta.height}
        </span>
      </div>
    </div>
  );
};

export const HighlightOverlay: React.FC<HighlightOverlayProps> = ({
  isInspecting,
  hoverRect,
  hoverMeta,
  isPopupOpen,
  selectedRect,
  selectedMeta
}) => {
  return (
    <>
      {isPopupOpen && selectedRect && selectedMeta && (
        <OverlayBox
          rect={selectedRect}
          meta={selectedMeta}
          variant="selected"
        />
      )}
      {isInspecting && hoverRect && hoverMeta && (
        <OverlayBox rect={hoverRect} meta={hoverMeta} variant="hover" />
      )}
    </>
  );
};
