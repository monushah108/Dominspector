import React, { useState } from "react";
import type { DomTreeNode } from "../types";
import {
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  TreeIcon
} from "./Icons";

interface DomTreeVisualizerProps {
  breadcrumbs: HTMLElement[];
  domTree: DomTreeNode | null;
  selectedElement: HTMLElement | null;
  onSelectElement: (el: HTMLElement) => void;
}

function getBreadcrumbLabel(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  if (el.id) return `${tag}#${el.id}`;
  const cls =
    typeof el.className === "string"
      ? el.className
          .trim()
          .split(/\s+/)
          .filter(Boolean)[0]
      : "";
  return cls ? `${tag}.${cls}` : tag;
}

const TreeNodeRow: React.FC<{
  node: DomTreeNode;
  depth: number;
  selectedElement: HTMLElement | null;
  onSelectElement: (el: HTMLElement) => void;
}> = ({ node, depth, selectedElement, onSelectElement }) => {
  const [expanded, setExpanded] = useState(depth < 2);
  const isSelected = node.element === selectedElement;
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        onClick={() => onSelectElement(node.element)}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={`group flex cursor-pointer items-center gap-1.5 rounded-md py-1 pr-2 text-xs transition-colors ${
          isSelected
            ? "bg-indigo-500/20 text-indigo-200 ring-1 ring-inset ring-indigo-400/40"
            : "text-zinc-300 hover:bg-zinc-800/80 hover:text-zinc-100"
        }`}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((prev) => !prev);
            }}
            aria-label={expanded ? "Collapse node" : "Expand node"}
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-700/70 hover:text-zinc-100"
          >
            {expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </button>
        ) : (
          <span className="h-4 w-4 shrink-0" />
        )}

        <span
          className={`font-mono font-semibold ${
            isSelected ? "text-indigo-300" : "text-sky-400"
          }`}
        >
          &lt;{node.tagName}
        </span>

        {node.id && (
          <span className="truncate font-mono text-amber-300">#{node.id}</span>
        )}

        {node.classList.length > 0 && (
          <span className="truncate font-mono text-emerald-400/85">
            .{node.classList.slice(0, 2).join(".")}
          </span>
        )}

        <span
          className={`font-mono ${
            isSelected ? "text-indigo-300" : "text-sky-400"
          }`}
        >
          &gt;
        </span>

        {node.textPreview && (
          <span className="truncate text-[11px] text-zinc-400">
            &ldquo;{node.textPreview}&rdquo;
          </span>
        )}

        {node.childCount > 0 && !expanded && (
          <span className="ml-auto shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            {node.childCount}
          </span>
        )}
      </div>

      {hasChildren && expanded && (
        <div>
          {node.children.map((child, idx) => (
            <TreeNodeRow
              key={`${child.tagName}-${idx}-${child.id}`}
              node={child}
              depth={depth + 1}
              selectedElement={selectedElement}
              onSelectElement={onSelectElement}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const DomTreeVisualizer: React.FC<DomTreeVisualizerProps> = ({
  breadcrumbs,
  domTree,
  selectedElement,
  onSelectElement
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const canGoUp =
    selectedElement &&
    selectedElement !== document.body &&
    selectedElement.parentElement &&
    selectedElement.parentElement !== document.documentElement;

  return (
    <div className="border-b border-zinc-800/90 bg-zinc-900/60">
      {/* Section Header + Parent Quick-Up */}
      <div className="flex items-center justify-between px-3 py-1.5">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200"
        >
          {collapsed ? <ChevronRightIcon /> : <ChevronDownIcon />}
          <TreeIcon className="h-3.5 w-3.5 text-indigo-400" />
          <span>DOM Hierarchy</span>
        </button>

        {canGoUp && (
          <button
            type="button"
            onClick={() => {
              if (selectedElement?.parentElement) {
                onSelectElement(selectedElement.parentElement);
              }
            }}
            className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-white"
            title="Expand selection to parent container"
          >
            <ArrowUpIcon className="h-3 w-3" />
            <span>Select Parent</span>
          </button>
        )}
      </div>

      {/* Parent Breadcrumb Trail */}
      {breadcrumbs.length > 0 && (
        <div className="aidi-scroll flex items-center gap-1 overflow-x-auto border-t border-zinc-800/60 px-3 py-1.5">
          {breadcrumbs.map((el, index) => {
            const isCurrent = el === selectedElement;
            return (
              <React.Fragment key={`${el.tagName}-${index}`}>
                {index > 0 && (
                  <ChevronRightIcon className="h-3 w-3 shrink-0 text-zinc-600" />
                )}
                <button
                  type="button"
                  onClick={() => onSelectElement(el)}
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors ${
                    isCurrent
                      ? "bg-indigo-500/25 font-semibold text-indigo-200 ring-1 ring-indigo-400/40"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  {getBreadcrumbLabel(el)}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Expandable Active Node & Children Tree */}
      {!collapsed && domTree && (
        <div className="aidi-scroll max-h-36 overflow-y-auto border-t border-zinc-800/60 px-2 py-1.5">
          <TreeNodeRow
            node={domTree}
            depth={0}
            selectedElement={selectedElement}
            onSelectElement={onSelectElement}
          />
        </div>
      )}
    </div>
  );
};
