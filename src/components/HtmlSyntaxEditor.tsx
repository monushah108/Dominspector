import React, { useMemo, useRef } from "react";

interface HtmlSyntaxEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  error?: string | null;
}

interface Token {
  type: "tag" | "attr" | "string" | "comment" | "punct" | "text";
  text: string;
}

function tokenizeHtmlLine(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    // HTML Comment
    if (line.startsWith("<!--", i)) {
      const end = line.indexOf("-->", i + 4);
      const sliceEnd = end === -1 ? line.length : end + 3;
      tokens.push({ type: "comment", text: line.slice(i, sliceEnd) });
      i = sliceEnd;
      continue;
    }

    // Tag start
    if (line[i] === "<") {
      const closeBracket = line.indexOf(">", i + 1);
      const tagEnd = closeBracket === -1 ? line.length : closeBracket + 1;
      const tagContent = line.slice(i, tagEnd);

      // Parse inside tag
      let j = 0;
      const isClosing = tagContent.startsWith("</");
      tokens.push({ type: "punct", text: isClosing ? "</" : "<" });
      j = isClosing ? 2 : 1;

      // Tag name
      const nameMatch = tagContent.slice(j).match(/^[a-zA-Z0-9:-]+/);
      if (nameMatch) {
        tokens.push({ type: "tag", text: nameMatch[0] });
        j += nameMatch[0].length;
      }

      // Attributes and rest of tag
      while (j < tagContent.length) {
        if (tagContent[j] === ">" || tagContent.slice(j) === "/>") {
          tokens.push({ type: "punct", text: tagContent.slice(j) });
          j = tagContent.length;
          break;
        }

        const wsMatch = tagContent.slice(j).match(/^\s+/);
        if (wsMatch) {
          tokens.push({ type: "text", text: wsMatch[0] });
          j += wsMatch[0].length;
          continue;
        }

        if (tagContent[j] === "=") {
          tokens.push({ type: "punct", text: "=" });
          j += 1;
          continue;
        }

        if (tagContent[j] === '"' || tagContent[j] === "'") {
          const quote = tagContent[j];
          const nextQuote = tagContent.indexOf(quote, j + 1);
          const strEnd = nextQuote === -1 ? tagContent.length : nextQuote + 1;
          tokens.push({ type: "string", text: tagContent.slice(j, strEnd) });
          j = strEnd;
          continue;
        }

        const attrMatch = tagContent.slice(j).match(/^[^\s=/>"']+/);
        if (attrMatch) {
          tokens.push({ type: "attr", text: attrMatch[0] });
          j += attrMatch[0].length;
          continue;
        }

        tokens.push({ type: "text", text: tagContent[j] });
        j += 1;
      }

      i = tagEnd;
      continue;
    }

    // Plain text up to next <
    const nextTag = line.indexOf("<", i);
    const textEnd = nextTag === -1 ? line.length : nextTag;
    tokens.push({ type: "text", text: line.slice(i, textEnd) });
    i = textEnd;
  }

  return tokens;
}

const TOKEN_CLASSES: Record<Token["type"], string> = {
  tag: "text-sky-400",
  attr: "text-amber-300",
  string: "text-emerald-300",
  comment: "text-zinc-500 italic",
  punct: "text-zinc-500",
  text: "text-zinc-100"
};

export const HtmlSyntaxEditor: React.FC<HtmlSyntaxEditorProps> = ({
  value,
  onChange,
  error
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => value.split("\n"), [value]);
  const tokenizedLines = useMemo(
    () => lines.map((line) => tokenizeHtmlLine(line)),
    [lines]
  );

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      window.requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="relative flex h-56 overflow-hidden">
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="aidi-code-layer w-9 shrink-0 select-none overflow-hidden border-r border-zinc-800/80 bg-zinc-900/50 py-2.5 pr-2 text-right text-zinc-600"
        >
          {lines.map((_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        {/* Highlighted Layer + Editable Textarea */}
        <div className="relative flex-1 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="aidi-code-layer pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-2.5"
          >
            {tokenizedLines.map((lineTokens, lineIdx) => (
              <div key={lineIdx} className="min-h-[19.2px]">
                {lineTokens.length === 0 ? (
                  " "
                ) : (
                  lineTokens.map((tok, tokIdx) => (
                    <span key={tokIdx} className={TOKEN_CLASSES[tok.type]}>
                      {tok.text}
                    </span>
                  ))
                )}
              </div>
            ))}
          </pre>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Live HTML Code Editor"
            className="aidi-code-layer aidi-scroll relative z-10 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-2.5 text-transparent caret-sky-400 outline-none selection:bg-indigo-500/35"
          />
        </div>
      </div>

      {error && (
        <div className="border-t border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300">
          {error}
        </div>
      )}
    </div>
  );
};
