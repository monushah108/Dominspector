import React, { useEffect, useState } from "react";
import { useElementInspector } from "../hooks/useElementInspector";
import type { AIDomInspectorProps, AiProvider, InspectorPosition } from "../types";
import { HighlightOverlay } from "./HighlightOverlay";
import { CloseIcon, CrosshairIcon, SparklesIcon } from "./Icons";
import { InspectorPopup } from "./InspectorPopup";
import { ShadowPortal } from "./ShadowPortal";

export interface RuntimeAiSettings {
  provider: AiProvider;
  apiEndpoint: string;
  apiKey: string;
  model: string;
}

const STORAGE_KEY = "aidi_runtime_ai_config";

function loadRuntimeAiSettings(): RuntimeAiSettings {
  if (typeof window === "undefined") {
    return { provider: "auto", apiEndpoint: "", apiKey: "", model: "" };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { provider: "auto", apiEndpoint: "", apiKey: "", model: "" };
    const parsed = JSON.parse(raw) as Partial<RuntimeAiSettings>;
    return {
      provider: parsed.provider || "auto",
      apiEndpoint: parsed.apiEndpoint || "",
      apiKey: parsed.apiKey || "",
      model: parsed.model || ""
    };
  } catch {
    return { provider: "auto", apiEndpoint: "", apiKey: "", model: "" };
  }
}

const POSITION_CLASSES: Record<InspectorPosition, string> = {
  "bottom-right": "bottom-5 right-5",
  "bottom-left": "bottom-5 left-5",
  "top-right": "top-5 right-5",
  "top-left": "top-5 left-5"
};

export const AIDomInspector: React.FC<AIDomInspectorProps> = ({
  children,
  onAiEdit,
  apiEndpoint,
  apiKey,
  model,
  provider = "auto",
  position = "bottom-right",
  zIndex = 2147483640,
  disabled = false,
  onElementSelect,
  onElementMutate
}) => {
  const [runtimeAi, setRuntimeAi] = useState<RuntimeAiSettings>(() =>
    loadRuntimeAiSettings()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(runtimeAi));
    } catch {
      // ignore storage errors in restricted environments
    }
  }, [runtimeAi]);

  const effectiveEndpoint = apiEndpoint || runtimeAi.apiEndpoint || undefined;
  const effectiveKey = apiKey || runtimeAi.apiKey || undefined;
  const effectiveModel = model || runtimeAi.model || undefined;
  const effectiveProvider =
    provider !== "auto" ? provider : runtimeAi.provider || "auto";

  const inspector = useElementInspector({
    disabled,
    onAiEdit,
    apiEndpoint: effectiveEndpoint,
    apiKey: effectiveKey,
    model: effectiveModel,
    provider: effectiveProvider,
    onElementSelect,
    onElementMutate
  });

  const hasAiConfig = Boolean(onAiEdit || effectiveEndpoint || effectiveKey);

  return (
    <>
      {children}

      {!disabled && (
        <ShadowPortal zIndex={zIndex}>
          {/* Live Hover & Selection Bounding-Box Overlay */}
          <HighlightOverlay
            isInspecting={inspector.isInspecting}
            hoverRect={inspector.hoverRect}
            hoverMeta={inspector.hoverMeta}
            isPopupOpen={inspector.isPopupOpen}
            selectedRect={inspector.selectedRect}
            selectedMeta={inspector.selectedMeta}
          />

          {/* Draggable Inspector Popup */}
          {inspector.isPopupOpen && inspector.selectedElement && (
            <InspectorPopup
              selectedElement={inspector.selectedElement}
              selectedMeta={inspector.selectedMeta}
              breadcrumbs={inspector.breadcrumbs}
              domTree={inspector.domTree}
              formattedHtml={inspector.formattedHtml}
              computedStyles={inspector.computedStyles}
              historyStatus={inspector.historyStatus}
              codeError={inspector.codeError}
              aiLoading={inspector.aiLoading}
              aiError={inspector.aiError}
              hasAiConfig={hasAiConfig}
              hasCustomHandler={Boolean(onAiEdit)}
              runtimeAiSettings={runtimeAi}
              onChangeRuntimeAiSettings={setRuntimeAi}
              onClose={inspector.closePopup}
              onReInspect={inspector.startInspection}
              onSelectElement={inspector.selectElement}
              onCodeChange={inspector.applyCodeEdit}
              onAiSubmit={inspector.applyAiPrompt}
              onUndo={inspector.undo}
              onRedo={inspector.redo}
              onClearAiError={inspector.clearAiError}
            />
          )}

          {/* Floating Corner Trigger */}
          <div
            data-ai-inspector="true"
            className={`pointer-events-auto fixed ${POSITION_CLASSES[position]} flex items-center gap-2`}
          >
            {inspector.isInspecting && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-zinc-950/90 px-3 py-1.5 text-xs font-medium text-sky-200 shadow-lg backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
                <span>Click any element to inspect (Esc to cancel)</span>
              </div>
            )}

            <button
              type="button"
              data-ai-inspector="true"
              onClick={inspector.toggleInspection}
              aria-label={
                inspector.isInspecting
                  ? "Cancel DOM inspection"
                  : "Inspect DOM element with AI"
              }
              title={
                inspector.isInspecting
                  ? "Cancel Inspection (Esc)"
                  : "Inspect Element"
              }
              className={`group flex h-11 items-center gap-2 rounded-full border px-4 text-xs font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all duration-150 ${
                inspector.isInspecting
                  ? "border-sky-400/60 bg-sky-500 text-slate-950 hover:bg-sky-400"
                  : "border-zinc-700/80 bg-zinc-950/90 text-zinc-100 hover:border-indigo-400/60 hover:bg-zinc-900"
              }`}
            >
              {inspector.isInspecting ? (
                <>
                  <CloseIcon className="h-4 w-4" />
                  <span>Cancel</span>
                </>
              ) : (
                <>
                  <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300 group-hover:bg-indigo-500/30">
                    <CrosshairIcon className="h-3.5 w-3.5" />
                  </span>
                  <span>AI Inspect</span>
                  <SparklesIcon className="h-3.5 w-3.5 text-indigo-400" />
                </>
              )}
            </button>
          </div>
        </ShadowPortal>
      )}
    </>
  );
};
