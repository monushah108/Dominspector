import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AIDomInspectorProps,
  ComputedStyleEntry,
  DomTreeNode,
  ElementMetadata,
  ElementRect,
  HistoryStatus
} from "../types";
import { executeAiEdit } from "../utils/aiClient";
import {
  buildDomTree,
  extractSingleRootElement,
  formatHtml,
  getComputedStyleEntries,
  getElementMetadata,
  getElementRect,
  getParentBreadcrumbs,
  getParentContextSnippet,
  resolveInspectableElement
} from "../utils/domUtils";

interface NodeHistory {
  past: string[];
  present: string;
  future: string[];
  lastCodeEditAt: number;
}

export interface UseElementInspectorReturn {
  isInspecting: boolean;
  isPopupOpen: boolean;
  hoveredElement: HTMLElement | null;
  hoverRect: ElementRect | null;
  hoverMeta: ElementMetadata | null;
  selectedElement: HTMLElement | null;
  selectedRect: ElementRect | null;
  selectedMeta: ElementMetadata | null;
  breadcrumbs: HTMLElement[];
  domTree: DomTreeNode | null;
  formattedHtml: string;
  computedStyles: ComputedStyleEntry[];
  historyStatus: HistoryStatus;
  codeError: string | null;
  aiLoading: boolean;
  aiError: string | null;
  startInspection: () => void;
  stopInspection: () => void;
  toggleInspection: () => void;
  closePopup: () => void;
  selectElement: (element: HTMLElement) => void;
  applyCodeEdit: (rawHtml: string) => boolean;
  applyAiPrompt: (prompt: string) => Promise<boolean>;
  undo: () => boolean;
  redo: () => boolean;
  clearAiError: () => void;
}

const CODE_COALESCE_MS = 1200;

export function useElementInspector(
  options: Pick<
    AIDomInspectorProps,
    | "disabled"
    | "onAiEdit"
    | "apiEndpoint"
    | "apiKey"
    | "model"
    | "provider"
    | "onElementSelect"
    | "onElementMutate"
  >
): UseElementInspectorReturn {
  const {
    disabled = false,
    onAiEdit,
    apiEndpoint,
    apiKey,
    model,
    provider,
    onElementSelect,
    onElementMutate
  } = options;

  const [isInspecting, setIsInspecting] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [hoveredElement, setHoveredElement] = useState<HTMLElement | null>(
    null
  );
  const [hoverRect, setHoverRect] = useState<ElementRect | null>(null);
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(
    null
  );
  const [selectedRect, setSelectedRect] = useState<ElementRect | null>(null);
  const [domRevision, setDomRevision] = useState(0);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const historyMapRef = useRef<WeakMap<HTMLElement, NodeHistory>>(
    new WeakMap()
  );
  const rafRef = useRef<number | null>(null);
  const hoveredRef = useRef<HTMLElement | null>(null);
  const selectedRef = useRef<HTMLElement | null>(null);

  hoveredRef.current = hoveredElement;
  selectedRef.current = selectedElement;

  const syncRects = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const hEl = hoveredRef.current;
      if (hEl && hEl.isConnected) {
        setHoverRect(getElementRect(hEl));
      } else if (hEl) {
        setHoverRect(null);
      }

      const sEl = selectedRef.current;
      if (sEl && sEl.isConnected) {
        setSelectedRect(getElementRect(sEl));
      } else if (sEl) {
        setSelectedRect(null);
      }
    });
  }, []);

  const selectElement = useCallback(
    (element: HTMLElement) => {
      if (!element.isConnected) return;
      setSelectedElement(element);
      setSelectedRect(getElementRect(element));
      setCodeError(null);
      setAiError(null);
      setIsPopupOpen(true);
      setDomRevision((r) => r + 1);
      onElementSelect?.(element);
    },
    [onElementSelect]
  );

  const startInspection = useCallback(() => {
    if (disabled) return;
    setHoveredElement(null);
    setHoverRect(null);
    setIsInspecting(true);
  }, [disabled]);

  const stopInspection = useCallback(() => {
    setIsInspecting(false);
    setHoveredElement(null);
    setHoverRect(null);
  }, []);

  const toggleInspection = useCallback(() => {
    if (disabled) return;
    setIsInspecting((prev) => {
      if (prev) {
        setHoveredElement(null);
        setHoverRect(null);
        return false;
      }
      return true;
    });
  }, [disabled]);

  const closePopup = useCallback(() => {
    setIsPopupOpen(false);
    setSelectedElement(null);
    setSelectedRect(null);
    setCodeError(null);
    setAiError(null);
    onElementSelect?.(null);
  }, [onElementSelect]);

  // Disable inspection if disabled prop turns true
  useEffect(() => {
    if (disabled && isInspecting) {
      stopInspection();
    }
  }, [disabled, isInspecting, stopInspection]);

  // Inject crosshair cursor rule while inspecting
  useEffect(() => {
    if (!isInspecting) return;

    const styleEl = document.createElement("style");
    styleEl.setAttribute("data-ai-inspector", "true");
    styleEl.textContent = `
      *:not([data-ai-inspector="true"]):not([data-ai-inspector="true"] *) {
        cursor: crosshair !important;
      }
    `;
    document.head.appendChild(styleEl);

    return () => {
      styleEl.remove();
    };
  }, [isInspecting]);

  // Capture pointer & click events during inspection mode
  useEffect(() => {
    if (!isInspecting) return;

    const handlePointerMove = (e: Event) => {
      const target = resolveInspectableElement(e.target);
      if (target !== hoveredRef.current) {
        setHoveredElement(target);
        setHoverRect(target ? getElementRect(target) : null);
      }
    };

    const suppressEvent = (e: Event) => {
      const target = resolveInspectableElement(e.target);
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    const handleClickCapture = (e: MouseEvent) => {
      const target = resolveInspectableElement(e.target);
      if (!target) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      setIsInspecting(false);
      setHoveredElement(null);
      setHoverRect(null);
      selectElement(target);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        stopInspection();
      }
    };

    document.addEventListener("mousemove", handlePointerMove, {
      capture: true,
      passive: true
    });
    document.addEventListener("pointerdown", suppressEvent, { capture: true });
    document.addEventListener("mousedown", suppressEvent, { capture: true });
    document.addEventListener("click", handleClickCapture, { capture: true });
    document.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener("mousemove", handlePointerMove, {
        capture: true
      });
      document.removeEventListener("pointerdown", suppressEvent, {
        capture: true
      });
      document.removeEventListener("mousedown", suppressEvent, {
        capture: true
      });
      document.removeEventListener("click", handleClickCapture, {
        capture: true
      });
      document.removeEventListener("keydown", handleKeyDown, {
        capture: true
      });
    };
  }, [isInspecting, selectElement, stopInspection]);

  // Track scroll, resize, and element size changes so overlays stay anchored
  useEffect(() => {
    if (!isInspecting && !selectedElement) return;

    window.addEventListener("scroll", syncRects, {
      capture: true,
      passive: true
    });
    window.addEventListener("resize", syncRects, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (selectedElement && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(syncRects);
      resizeObserver.observe(selectedElement);
    }

    return () => {
      window.removeEventListener("scroll", syncRects, { capture: true });
      window.removeEventListener("resize", syncRects);
      resizeObserver?.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isInspecting, selectedElement, syncRects]);

  const getOrInitHistory = useCallback((el: HTMLElement): NodeHistory => {
    const existing = historyMapRef.current.get(el);
    if (existing) return existing;
    const created: NodeHistory = {
      past: [],
      present: el.outerHTML,
      future: [],
      lastCodeEditAt: 0
    };
    historyMapRef.current.set(el, created);
    return created;
  }, []);

  const replaceElementWithHtml = useCallback(
    (
      target: HTMLElement,
      rawHtml: string,
      source: "code" | "ai" | "undo" | "redo"
    ): HTMLElement | null => {
      if (!target.isConnected) return null;

      // Avoid replacing document.body itself via outerHTML
      if (target === document.body) {
        const { element: parsed, error } = extractSingleRootElement(rawHtml);
        if (error || !parsed) {
          setCodeError(error || "Invalid HTML");
          return null;
        }
        target.innerHTML = parsed.innerHTML;
        setCodeError(null);
        setSelectedRect(getElementRect(target));
        setDomRevision((r) => r + 1);
        onElementMutate?.(target, target.outerHTML, source);
        return target;
      }

      const { element: newElement, error } = extractSingleRootElement(rawHtml);
      if (error || !newElement) {
        setCodeError(error || "Invalid HTML");
        return null;
      }

      target.replaceWith(newElement);
      setCodeError(null);
      setSelectedElement(newElement);
      setSelectedRect(getElementRect(newElement));
      setDomRevision((r) => r + 1);
      onElementSelect?.(newElement);
      onElementMutate?.(newElement, newElement.outerHTML, source);
      return newElement;
    },
    [onElementMutate, onElementSelect]
  );

  const applyCodeEdit = useCallback(
    (rawHtml: string): boolean => {
      const target = selectedRef.current;
      if (!target || !target.isConnected) return false;

      const history = getOrInitHistory(target);
      const { element: parsed, error } = extractSingleRootElement(rawHtml);
      if (error || !parsed) {
        setCodeError(error || "Invalid HTML");
        return false;
      }

      const normalizedNext = parsed.outerHTML;
      if (normalizedNext === target.outerHTML) {
        setCodeError(null);
        return true;
      }

      const now = Date.now();
      const shouldCoalesce =
        history.lastCodeEditAt > 0 &&
        now - history.lastCodeEditAt < CODE_COALESCE_MS &&
        history.past.length > 0;

      if (!shouldCoalesce) {
        history.past.push(history.present);
      }
      history.present = normalizedNext;
      history.future = [];
      history.lastCodeEditAt = now;

      const nextEl = replaceElementWithHtml(target, normalizedNext, "code");
      if (!nextEl) return false;

      historyMapRef.current.set(nextEl, history);
      return true;
    },
    [getOrInitHistory, replaceElementWithHtml]
  );

  const applyAiPrompt = useCallback(
    async (prompt: string): Promise<boolean> => {
      const target = selectedRef.current;
      const trimmedPrompt = prompt.trim();
      if (!target || !target.isConnected || !trimmedPrompt) return false;

      setAiLoading(true);
      setAiError(null);

      try {
        const currentHtml = formatHtml(target.outerHTML);
        const parentContext = getParentContextSnippet(target);

        const updatedHtml = await executeAiEdit(
          {
            html: currentHtml,
            parentContext,
            prompt: trimmedPrompt
          },
          { onAiEdit, apiEndpoint, apiKey, model, provider }
        );

        const { element: parsed, error } =
          extractSingleRootElement(updatedHtml);
        if (error || !parsed) {
          throw new Error(
            error || "AI response did not contain a valid single root HTML element."
          );
        }

        const history = getOrInitHistory(target);
        history.past.push(history.present);
        history.present = parsed.outerHTML;
        history.future = [];
        history.lastCodeEditAt = 0;

        const nextEl = replaceElementWithHtml(
          target,
          parsed.outerHTML,
          "ai"
        );
        if (!nextEl) {
          throw new Error("Failed to apply AI HTML update to DOM.");
        }

        historyMapRef.current.set(nextEl, history);
        return true;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "AI edit request failed.";
        setAiError(message);
        return false;
      } finally {
        setAiLoading(false);
      }
    },
    [
      apiEndpoint,
      apiKey,
      getOrInitHistory,
      model,
      onAiEdit,
      provider,
      replaceElementWithHtml
    ]
  );

  const undo = useCallback((): boolean => {
    const target = selectedRef.current;
    if (!target || !target.isConnected) return false;

    const history = historyMapRef.current.get(target);
    if (!history || history.past.length === 0) return false;

    const previousHtml = history.past.pop()!;
    history.future.push(history.present);
    history.present = previousHtml;
    history.lastCodeEditAt = 0;

    const restoredEl = replaceElementWithHtml(target, previousHtml, "undo");
    if (!restoredEl) return false;

    historyMapRef.current.set(restoredEl, history);
    return true;
  }, [replaceElementWithHtml]);

  const redo = useCallback((): boolean => {
    const target = selectedRef.current;
    if (!target || !target.isConnected) return false;

    const history = historyMapRef.current.get(target);
    if (!history || history.future.length === 0) return false;

    const nextHtml = history.future.pop()!;
    history.past.push(history.present);
    history.present = nextHtml;
    history.lastCodeEditAt = 0;

    const restoredEl = replaceElementWithHtml(target, nextHtml, "redo");
    if (!restoredEl) return false;

    historyMapRef.current.set(restoredEl, history);
    return true;
  }, [replaceElementWithHtml]);

  const clearAiError = useCallback(() => setAiError(null), []);

  const hoverMeta = useMemo(
    () => (hoveredElement ? getElementMetadata(hoveredElement) : null),
    [hoveredElement]
  );

  const selectedMeta = useMemo(
    () =>
      selectedElement && selectedElement.isConnected
        ? getElementMetadata(selectedElement)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, domRevision]
  );

  const breadcrumbs = useMemo(
    () =>
      selectedElement && selectedElement.isConnected
        ? getParentBreadcrumbs(selectedElement)
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, domRevision]
  );

  const domTree = useMemo(
    () =>
      selectedElement && selectedElement.isConnected
        ? buildDomTree(selectedElement, 5)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, domRevision]
  );

  const formattedHtml = useMemo(
    () =>
      selectedElement && selectedElement.isConnected
        ? formatHtml(selectedElement.outerHTML)
        : "",
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, domRevision]
  );

  const computedStyles = useMemo(
    () =>
      selectedElement && selectedElement.isConnected
        ? getComputedStyleEntries(selectedElement)
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, domRevision]
  );

  const historyStatus = useMemo<HistoryStatus>(() => {
    if (!selectedElement) {
      return { canUndo: false, canRedo: false, undoCount: 0, redoCount: 0 };
    }
    const history = historyMapRef.current.get(selectedElement);
    if (!history) {
      return { canUndo: false, canRedo: false, undoCount: 0, redoCount: 0 };
    }
    return {
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      undoCount: history.past.length,
      redoCount: history.future.length
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedElement, domRevision]
  }, [selectedElement, domRevision]);

  return {
    isInspecting,
    isPopupOpen,
    hoveredElement,
    hoverRect,
    hoverMeta,
    selectedElement,
    selectedRect,
    selectedMeta,
    breadcrumbs,
    domTree,
    formattedHtml,
    computedStyles,
    historyStatus,
    codeError,
    aiLoading,
    aiError,
    startInspection,
    stopInspection,
    toggleInspection,
    closePopup,
    selectElement,
    applyCodeEdit,
    applyAiPrompt,
    undo,
    redo,
    clearAiError
  };
}
