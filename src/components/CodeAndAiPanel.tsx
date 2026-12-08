import React, { useEffect, useRef, useState } from "react";
import type { AiProvider, ComputedStyleEntry, HistoryStatus } from "../types";
import { formatHtml } from "../utils/domUtils";
import type { RuntimeAiSettings } from "./AIDomInspector";
import { HtmlSyntaxEditor } from "./HtmlSyntaxEditor";
import {
  AlertIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  RedoIcon,
  SettingsIcon,
  SparklesIcon,
  UndoIcon,
  WandIcon
} from "./Icons";

interface CodeAndAiPanelProps {
  selectedElement: HTMLElement | null;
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
  onCodeChange: (html: string) => boolean;
  onAiSubmit: (prompt: string) => Promise<boolean>;
  onUndo: () => boolean;
  onRedo: () => boolean;
  onClearAiError: () => void;
}

const QUICK_PROMPTS = [
  "Make this a 3-column responsive grid with dark cards",
  "Add subtle glassmorphism and rounded corners",
  "Upgrade button styling with an indigo gradient & shadow",
  "Increase spacing and improve visual hierarchy"
];

export const CodeAndAiPanel: React.FC<CodeAndAiPanelProps> = ({
  selectedElement,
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
  onCodeChange,
  onAiSubmit,
  onUndo,
  onRedo,
  onClearAiError
}) => {
  const [activeTab, setActiveTab] = useState<"code" | "ai">("code");
  const [editorText, setEditorText] = useState(formattedHtml);
  const [styleFilter, setStyleFilter] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedStyleProp, setCopiedStyleProp] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiSuccess, setAiSuccess] = useState(false);
  const [showAiSettings, setShowAiSettings] = useState(false);

  const skipNextSyncRef = useRef(false);

  // Sync editor text when selecting another element, undoing/redoing, or applying AI edits
  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    setEditorText(formattedHtml);
  }, [formattedHtml, selectedElement]);

  const handleEditorChange = (nextHtml: string) => {
    setEditorText(nextHtml);
    skipNextSyncRef.current = true;
    onCodeChange(nextHtml);
  };

  const handleFormatCode = () => {
    const pretty = formatHtml(editorText);
    if (pretty) {
      setEditorText(pretty);
    }
  };

  const handleCopyCode = async () => {
    const codeToCopy = formattedHtml || editorText;
    try {
      await navigator.clipboard.writeText(codeToCopy);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const temp = document.createElement("textarea");
      temp.value = codeToCopy;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      temp.remove();
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const handleCopyStyle = async (prop: string, val: string) => {
    try {
      await navigator.clipboard.writeText(`${prop}: ${val};`);
      setCopiedStyleProp(prop);
      setTimeout(() => setCopiedStyleProp(null), 1200);
    } catch {
      // ignore
    }
  };

  const handleRunAi = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!aiPrompt.trim() || aiLoading) return;
    setAiSuccess(false);
    const ok = await onAiSubmit(aiPrompt);
    if (ok) {
      setAiSuccess(true);
      setAiPrompt("");
      setTimeout(() => setAiSuccess(false), 2500);
    }
  };

  const filteredStyles = computedStyles.filter((entry) => {
    if (!styleFilter.trim()) return true;
    const q = styleFilter.toLowerCase();
    return (
      entry.property.toLowerCase().includes(q) ||
      entry.value.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Toolbar: Tabs + Undo/Redo + Copy */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-900/80 px-3 py-2">
        <div className="inline-flex rounded-lg bg-zinc-950 p-0.5 ring-1 ring-zinc-800">
          <button
            type="button"
            onClick={() => setActiveTab("code")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === "code"
                ? "bg-zinc-800 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <CodeIcon className="h-3.5 w-3.5 text-sky-400" />
            <span>Code &amp; Styles</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("ai")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === "ai"
                ? "bg-indigo-600/90 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <SparklesIcon className="h-3.5 w-3.5 text-indigo-300" />
            <span>AI Edit</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!historyStatus.canUndo}
            title={`Undo${historyStatus.undoCount ? ` (${historyStatus.undoCount})` : ""}`}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <UndoIcon className="h-3.5 w-3.5" />
            {historyStatus.undoCount > 0 && (
              <span className="font-mono text-[10px] text-zinc-400">
                {historyStatus.undoCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!historyStatus.canRedo}
            title={`Redo${historyStatus.redoCount ? ` (${historyStatus.redoCount})` : ""}`}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RedoIcon className="h-3.5 w-3.5" />
            {historyStatus.redoCount > 0 && (
              <span className="font-mono text-[10px] text-zinc-400">
                {historyStatus.redoCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              copiedCode
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white"
            }`}
          >
            {copiedCode ? (
              <>
                <CheckIcon className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <CopyIcon className="h-3.5 w-3.5" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tab Body */}
      <div className="aidi-scroll flex-1 overflow-y-auto p-3">
        {activeTab === "code" ? (
          <div className="flex flex-col gap-3">
            {/* Live HTML Editor */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Live outerHTML
                </span>
                <button
                  type="button"
                  onClick={handleFormatCode}
                  className="rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                >
                  Format HTML
                </button>
              </div>
              <HtmlSyntaxEditor
                value={editorText}
                onChange={handleEditorChange}
                error={codeError}
              />
            </div>

            {/* Computed Styles */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Computed Styles ({filteredStyles.length})
                </span>
                <input
                  type="text"
                  value={styleFilter}
                  onChange={(e) => setStyleFilter(e.target.value)}
                  placeholder="Filter CSS..."
                  className="w-36 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-200 placeholder-zinc-500 outline-none focus:border-indigo-500/60"
                />
              </div>

              <div className="aidi-scroll max-h-40 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950 divide-y divide-zinc-900">
                {filteredStyles.length === 0 ? (
                  <div className="px-3 py-3 text-center text-xs text-zinc-500">
                    No matching computed styles.
                  </div>
                ) : (
                  filteredStyles.map((entry) => (
                    <button
                      key={entry.property}
                      type="button"
                      onClick={() =>
                        handleCopyStyle(entry.property, entry.value)
                      }
                      title="Click to copy CSS declaration"
                      className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors hover:bg-zinc-900/90"
                    >
                      <span className="shrink-0 text-sky-400">
                        {entry.property}
                      </span>
                      <span className="truncate text-emerald-300/90">
                        {copiedStyleProp === entry.property
                          ? "copied!"
                          : entry.value}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRunAi} className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Describe UI Change
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    hasAiConfig
                      ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                      : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      hasAiConfig ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                  {hasAiConfig ? "AI Connected" : "Setup API Key"}
                </span>

                {!hasCustomHandler && (
                  <button
                    type="button"
                    onClick={() => setShowAiSettings((s) => !s)}
                    title="Configure OpenAI / Gemini API settings"
                    className={`flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                      showAiSettings
                        ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-200"
                        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                    }`}
                  >
                    <SettingsIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {!hasCustomHandler && showAiSettings && (
              <div className="flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-medium text-zinc-400">
                      Provider
                    </span>
                    <select
                      value={runtimeAiSettings.provider}
                      onChange={(e) =>
                        onChangeRuntimeAiSettings({
                          ...runtimeAiSettings,
                          provider: e.target.value as AiProvider
                        })
                      }
                      className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100 outline-none focus:border-indigo-500"
                    >
                      <option value="auto">Auto-detect</option>
                      <option value="openai">OpenAI Compatible</option>
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-medium text-zinc-400">
                      Model (optional)
                    </span>
                    <input
                      type="text"
                      value={runtimeAiSettings.model}
                      onChange={(e) =>
                        onChangeRuntimeAiSettings({
                          ...runtimeAiSettings,
                          model: e.target.value
                        })
                      }
                      placeholder="gpt-4o-mini / gemini-2.0-flash"
                      className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-medium text-zinc-400">
                    API Key (stored locally in browser)
                  </span>
                  <input
                    type="password"
                    value={runtimeAiSettings.apiKey}
                    onChange={(e) =>
                      onChangeRuntimeAiSettings({
                        ...runtimeAiSettings,
                        apiKey: e.target.value
                      })
                    }
                    placeholder="sk-... or AIza..."
                    className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-medium text-zinc-400">
                    Custom Endpoint (optional)
                  </span>
                  <input
                    type="text"
                    value={runtimeAiSettings.apiEndpoint}
                    onChange={(e) =>
                      onChangeRuntimeAiSettings({
                        ...runtimeAiSettings,
                        apiEndpoint: e.target.value
                      })
                    }
                    placeholder="https://api.openai.com/v1/chat/completions"
                    className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500"
                  />
                </label>
              </div>
            )}

            <textarea
              value={aiPrompt}
              onChange={(e) => {
                setAiPrompt(e.target.value);
                if (aiError) onClearAiError();
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleRunAi();
                }
              }}
              rows={4}
              placeholder='e.g. "Make this a 3-column responsive grid with dark cards"'
              className="aidi-scroll w-full resize-none rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/40"
            />

            {/* Quick Prompt Suggestions */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setAiPrompt(suggestion);
                    if (aiError) onClearAiError();
                  }}
                  className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-left text-[11px] text-zinc-300 transition-colors hover:border-indigo-500/40 hover:bg-zinc-800 hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {aiError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{aiError}</span>
              </div>
            )}

            {aiSuccess && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 text-xs text-emerald-200">
                <CheckIcon className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  DOM updated! Use Undo above or inspect the Code tab.
                </span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-zinc-500">
                Press Ctrl/Cmd + Enter to apply
              </span>
              <button
                type="submit"
                disabled={!aiPrompt.trim() || aiLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-indigo-950/50 transition-all hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <WandIcon
                  className={`h-3.5 w-3.5 ${aiLoading ? "animate-spin" : ""}`}
                />
                <span>{aiLoading ? "Applying AI Edit..." : "Apply AI Edit"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
