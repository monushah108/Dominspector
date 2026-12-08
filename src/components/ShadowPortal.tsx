import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import inspectorCss from "../styles/inspector.css?inline";

interface ShadowPortalProps {
  children: React.ReactNode;
  zIndex?: number;
}

/**
 * Mounts inspector UI inside an isolated Shadow DOM root attached to document.body.
 * Prevents host CSS from distorting the inspector and prevents inspector styles from leaking out.
 */
export const ShadowPortal: React.FC<ShadowPortalProps> = ({
  children,
  zIndex = 2147483640
}) => {
  const [mountNode, setMountNode] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = document.createElement("div");
    host.setAttribute("data-ai-inspector", "true");
    host.style.position = "fixed";
    host.style.inset = "0";
    host.style.pointerEvents = "none";
    host.style.zIndex = String(zIndex);
    host.style.margin = "0";
    host.style.padding = "0";
    host.style.border = "none";
    host.style.background = "transparent";

    const shadow = host.attachShadow({ mode: "open" });

    const styleEl = document.createElement("style");
    styleEl.textContent = inspectorCss;
    shadow.appendChild(styleEl);

    const container = document.createElement("div");
    container.className = "aidi-root";
    container.setAttribute("data-ai-inspector", "true");
    container.style.pointerEvents = "none";
    container.style.width = "100%";
    container.style.height = "100%";
    container.style.position = "relative";
    shadow.appendChild(container);

    document.body.appendChild(host);
    setMountNode(container);

    return () => {
      setMountNode(null);
      host.remove();
    };
  }, [zIndex]);

  if (!mountNode) return null;
  return createPortal(children, mountNode);
};
