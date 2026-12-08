import { useState } from "react";
import { AIDomInspector } from "react-ai-dom-inspector";
import { mockAiEditHandler } from "./mockAiHandler";

interface ActivityEntry {
  id: number;
  message: string;
  time: string;
}

const PRICING_TIERS = [
  {
    name: "Starter",
    price: "$19",
    description: "Essential observability for solo builders and side projects.",
    features: [
      "Up to 3 environments",
      "100k monthly trace events",
      "Community Discord support"
    ],
    cta: "Start Free Trial",
    featured: false
  },
  {
    name: "Pro",
    price: "$49",
    description: "Real-time AI diagnostics and team collaboration workflows.",
    features: [
      "Unlimited environments",
      "5M monthly trace events",
      "Automated anomaly root-cause",
      "Priority email & Slack support"
    ],
    cta: "Upgrade to Pro",
    featured: true
  },
  {
    name: "Enterprise",
    price: "$149",
    description: "Dedicated infrastructure, SAML SSO, and custom SLAs.",
    features: [
      "Custom retention policies",
      "SOC2 & HIPAA compliance",
      "Dedicated solutions engineer"
    ],
    cta: "Contact Sales",
    featured: false
  }
];

export function App() {
  const [logs, setLogs] = useState<ActivityEntry[]>([
    {
      id: 1,
      message:
        'Click "AI Inspect" in the bottom-right corner, then click any element on this page.',
      time: new Date().toLocaleTimeString()
    }
  ]);

  const appendLog = (message: string) => {
    setLogs((prev) => [
      {
        id: Date.now() + Math.random(),
        message,
        time: new Date().toLocaleTimeString()
      },
      ...prev.slice(0, 4)
    ]);
  };

  return (
    <AIDomInspector
      onAiEdit={mockAiEditHandler}
      onElementSelect={(el) => {
        if (el) {
          const tag = el.tagName.toLowerCase();
          const id = el.id ? `#${el.id}` : "";
          appendLog(`Selected <${tag}${id}>`);
        }
      }}
      onElementMutate={(el, _html, source) => {
        const tag = el.tagName.toLowerCase();
        appendLog(`Mutated <${tag}> via ${source.toUpperCase()}`);
      }}
    >
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {/* Navbar */}
        <header
          id="main-navbar"
          className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm">
                NF
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                NebulaFlow
              </span>
            </div>

            <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
              <a href="#features" className="hover:text-indigo-600">
                Features
              </a>
              <a href="#pricing" className="hover:text-indigo-600">
                Pricing
              </a>
              <a href="#inspector-log" className="hover:text-indigo-600">
                Inspector Events
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Sign in
              </button>
              <button
                type="button"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                Get Started
              </button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main>
          <section
            id="hero-section"
            className="mx-auto max-w-6xl px-6 pt-16 pb-14 text-center"
          >
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              react-ai-dom-inspector Playground
            </div>

            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              Ship pixel-perfect interfaces with live AI DOM inspection
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
              Hover any component on this landing page, traverse parent and
              child nodes, edit live HTML &amp; computed styles, or describe UI
              changes in plain English.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#pricing"
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-500"
              >
                Explore Pricing Grid
              </a>
              <button
                type="button"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Inspect This Button
              </button>
            </div>

            {/* Live Metrics Row */}
            <div
              id="metrics-bar"
              className="mx-auto mt-14 grid max-w-4xl grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3"
            >
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="text-2xl font-bold text-slate-900">0 KB</div>
                <div className="mt-1 text-xs font-medium text-slate-500">
                  CSS Leakage (Shadow DOM)
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="text-2xl font-bold text-indigo-600">
                  Instant
                </div>
                <div className="mt-1 text-xs font-medium text-slate-500">
                  Live HTML &amp; AI Mutations
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <div className="text-2xl font-bold text-slate-900">
                  Full Stack
                </div>
                <div className="mt-1 text-xs font-medium text-slate-500">
                  Per-Element Undo / Redo
                </div>
              </div>
            </div>
          </section>

          {/* Pricing Section */}
          <section
            id="pricing"
            className="border-t border-slate-200/80 bg-white py-20"
          >
            <div className="mx-auto max-w-6xl px-6">
              <div className="text-center">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Simple, transparent pricing
                </h2>
                <p className="mt-3 text-base text-slate-600">
                  Tip: Select the grid container below and try AI Edit:&nbsp;
                  <code className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                    Make this a 3-column responsive grid with dark cards
                  </code>
                </p>
              </div>

              <div
                id="pricing-grid"
                className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3"
              >
                {PRICING_TIERS.map((tier) => (
                  <div
                    key={tier.name}
                    className={`flex flex-col justify-between rounded-2xl border p-7 transition-shadow ${
                      tier.featured
                        ? "border-indigo-500 bg-indigo-50/40 shadow-lg ring-1 ring-indigo-500/30"
                        : "border-slate-200 bg-white shadow-sm"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-slate-900">
                          {tier.name}
                        </h3>
                        {tier.featured && (
                          <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                            Popular
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-4xl font-extrabold text-slate-900">
                          {tier.price}
                        </span>
                        <span className="text-sm text-slate-500">/month</span>
                      </div>

                      <p className="mt-3 text-sm text-slate-600">
                        {tier.description}
                      </p>

                      <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      className={`mt-8 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                        tier.featured
                          ? "bg-indigo-600 text-white hover:bg-indigo-500"
                          : "bg-slate-900 text-white hover:bg-slate-800"
                      }`}
                    >
                      {tier.cta}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Callback Event Log Section */}
          <section
            id="inspector-log"
            className="border-t border-slate-200 bg-slate-50 py-14"
          >
            <div className="mx-auto max-w-4xl px-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Live Inspector Callback Log
                </h3>
                <ul className="mt-3 space-y-2 font-mono text-xs text-slate-700">
                  {logs.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <span>{entry.message}</span>
                      <span className="text-slate-400">{entry.time}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer
          id="main-footer"
          className="border-t border-slate-200 bg-white py-12"
        >
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 sm:flex-row">
            <div className="text-sm text-slate-500">
              &copy; {new Date().getFullYear()} NebulaFlow Inc. Built to demo{" "}
              <span className="font-semibold text-slate-700">
                react-ai-dom-inspector
              </span>
              .
            </div>
            <div className="flex gap-6 text-sm text-slate-500">
              <a href="#features" className="hover:text-slate-900">
                Documentation
              </a>
              <a href="#pricing" className="hover:text-slate-900">
                Pricing
              </a>
              <a href="#inspector-log" className="hover:text-slate-900">
                Changelog
              </a>
            </div>
          </div>
        </footer>
      </div>
    </AIDomInspector>
  );
}

export default App;
