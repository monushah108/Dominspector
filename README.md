# react-ai-dom-inspector

A drop-in React visual DOM inspector with live HTML/CSS editing, interactive parent/child hierarchy navigation, undo/redo history, and AI-powered natural language UI mutations — completely isolated inside a Shadow DOM portal so styles never leak into or break your host application.

## Features

- **Drop-In Trigger (`data-ai-inspector="true"`):** Renders an unobtrusive floating corner button that works standalone or wrapped around your app.
- **Crosshair Inspection Mode:** Hovering highlights any host element with a crisp fixed-position bounding box (`pointer-events: none`), tag name, classes, and pixel dimensions while ignoring the inspector's own UI.
- **Click-to-Capture:** Intercepts clicks (`preventDefault` + `stopPropagation`) without triggering host app handlers, opening a draggable floating inspector popup.
- **Visual Parent/Child DOM Tree:**
  - Clickable parent breadcrumb trail up to `<body>` to expand selection to surrounding containers.
  - Expandable child node tree that updates the live highlight box as you navigate.
- **Live Syntax-Highlighted HTML & Computed Styles:** Edit `outerHTML` directly and watch the live DOM update immediately while preserving your active element reference and undo/redo history.
- **AI-Powered Editing:** Describe changes in natural language via a secure `onAiEdit` callback prop or built-in OpenAI / Gemini compatible fetch configuration.
- **Per-Element Undo / Redo & Copy:** Revert or redo DOM snapshots per element lineage and copy formatted HTML with one click.
- **Shadow DOM Style Isolation:** Scoped Tailwind CSS compiled directly into the Shadow DOM — zero CSS pollution and zero external CSS imports required.

## Installation

```bash
npm install react-ai-dom-inspector
```

Peer dependencies: `react` (`^18.0.0 || ^19.0.0`) and `react-dom` (`^18.0.0 || ^19.0.0`).

## Quick Start

### 1. Zero-Config Drop-In (In-UI API Settings or Direct Props)

Drop `<AIDomInspector />` anywhere in your app — no CSS imports or backend required. Users can click the gear icon inside the **AI Edit** tab to enter an OpenAI or Gemini API key directly in dev, or you can pass props:

```tsx
import { AIDomInspector } from "react-ai-dom-inspector";

export function Root() {
  return (
    <>
      <YourApp />
      {import.meta.env.DEV && (
        <AIDomInspector
          provider="gemini" // or "openai"
          apiKey={import.meta.env.VITE_GEMINI_API_KEY}
          model="gemini-2.0-flash"
        />
      )}
    </>
  );
}
```

### 2. With a Custom AI Callback (Recommended for Production)

Keep API keys on your backend and pass an `onAiEdit` handler:

```tsx
import { AIDomInspector } from "react-ai-dom-inspector";

export function App() {
  return (
    <AIDomInspector
      onAiEdit={async ({ html, parentContext, prompt }) => {
        const res = await fetch("/api/ai-dom-edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ html, parentContext, prompt }),
        });
        const data = await res.json();
        return data.updatedHtml;
      }}
    >
      <YourApp />
    </AIDomInspector>
  );
}
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `ReactNode` | `undefined` | Optional wrapped application tree. |
| `onAiEdit` | `(payload: { html: string; parentContext: string; prompt: string }) => Promise<string>` | `undefined` | Custom async AI edit handler returning updated `outerHTML`. |
| `apiEndpoint` | `string` | `undefined` | OpenAI or Gemini compatible endpoint when `onAiEdit` is omitted. |
| `apiKey` | `string` | `undefined` | API key for the built-in fetch client. |
| `model` | `string` | `"gpt-4o-mini"` / `"gemini-2.0-flash"` | Model name for the built-in fetch client. |
| `provider` | `"auto" \| "openai" \| "gemini"` | `"auto"` | Payload format for built-in fetch requests. |
| `position` | `"bottom-right" \| "bottom-left" \| "top-right" \| "top-left"` | `"bottom-right"` | Corner placement for the floating trigger button. |
| `zIndex` | `number` | `2147483640` | Z-index applied to the Shadow DOM host container. |
| `disabled` | `boolean` | `false` | Disables the inspector UI and event listeners. |
| `onElementSelect` | `(element: HTMLElement \| null) => void` | `undefined` | Fired whenever the inspected element changes. |
| `onElementMutate` | `(element: HTMLElement, newHtml: string, source: "code" \| "ai" \| "undo" \| "redo") => void` | `undefined` | Fired after live code edits, AI edits, undo, or redo. |

## Local Development & Playground

The repository includes an interactive Vite playground with a sample SaaS landing page and a mock AI handler:

```bash
npm install
npm run dev
```

Build the publishable library (ESM, CJS, and `.d.ts` bundles in `dist/`):

```bash
npm run build
```

## License

MIT
