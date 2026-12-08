import type { AiEditHandler, AiEditPayload, AiProvider } from "../types";

export interface BuiltInAiConfig {
  onAiEdit?: AiEditHandler;
  apiEndpoint?: string;
  apiKey?: string;
  model?: string;
  provider?: AiProvider;
}

const SYSTEM_PROMPT = `You are an expert UI/UX frontend engineer editing a live DOM element.
Given the target element's outerHTML, its parent layout context, and a user instruction:
- Return ONLY the updated outerHTML for that single root element.
- Do NOT wrap your response in markdown code fences or add any explanation.
- Preserve existing classes/structure where appropriate unless asked to restyle or restructure.
- Ensure all styles are self-contained (inline style attributes or Tailwind utility classes if the host page uses Tailwind).`;

export function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(
    /^```(?:html|xml|jsx|tsx)?\s*\n?([\s\S]*?)\n?```$/i
  );
  return match ? match[1].trim() : trimmed;
}

function resolveProvider(config: BuiltInAiConfig): "openai" | "gemini" {
  if (config.provider === "gemini") return "gemini";
  if (config.provider === "openai") return "openai";

  const endpoint = (config.apiEndpoint || "").toLowerCase();
  const model = (config.model || "").toLowerCase();
  if (
    endpoint.includes("generativelanguage.googleapis.com") ||
    model.includes("gemini")
  ) {
    return "gemini";
  }
  return "openai";
}

export async function executeAiEdit(
  payload: AiEditPayload,
  config: BuiltInAiConfig
): Promise<string> {
  if (config.onAiEdit) {
    const result = await config.onAiEdit(payload);
    return stripMarkdownFences(result);
  }

  if (!config.apiEndpoint && !config.apiKey) {
    throw new Error(
      "No AI handler configured. Pass an `onAiEdit` callback prop or configure `apiEndpoint` / `apiKey`."
    );
  }

  const provider = resolveProvider(config);
  const userMessage = [
    `### Parent Context\n${payload.parentContext}`,
    `### Current Element HTML\n${payload.html}`,
    `### Requested Change\n${payload.prompt}`
  ].join("\n\n");

  if (provider === "gemini") {
    const modelName = config.model || "gemini-2.0-flash";
    const baseUrl =
      config.apiEndpoint ||
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;
    const url =
      config.apiKey && !baseUrl.includes("key=")
        ? `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}key=${encodeURIComponent(config.apiKey)}`
        : baseUrl;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userMessage }]
          }
        ],
        generationConfig: {
          temperature: 0.2
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => response.statusText);
      throw new Error(`Gemini API error (${response.status}): ${errText}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini API returned an empty response.");
    }
    return stripMarkdownFences(text);
  }

  // OpenAI-compatible chat completions endpoint
  const endpoint =
    config.apiEndpoint || "https://api.openai.com/v1/chat/completions";
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model || "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage }
      ]
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`AI API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("AI endpoint returned an empty response.");
  }
  return stripMarkdownFences(content);
}
