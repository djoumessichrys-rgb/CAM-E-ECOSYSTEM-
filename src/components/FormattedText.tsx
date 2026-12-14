import React from 'react';

function prettifyMath(input: string): string {
  return input
    .replace(/\\\[|\\\]|\\\(|\\\)/g, '')
    .replace(/\\boxed\{([^{}]+)\}/g, '$1')
    .replace(/\\(?:d?frac)\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\\mathbb\{R\}/g, 'ℝ')
    .replace(/\\mathbb\{C\}/g, 'ℂ')
    .replace(/\\mathbb\{N\}/g, 'ℕ')
    .replace(/\\mathbb\{Z\}/g, 'ℤ')
    .replace(/\\Rightarrow/g, '⇒')
    .replace(/\\rightarrow/g, '→')
    .replace(/\\le(?:q)?/g, '≤')
    .replace(/\\ge(?:q)?/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\pm/g, '±')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\in\b/g, '∈')
    .replace(/\\bigl|\\bigr|\\left|\\right|\\,|\\;|\\!/g, '')
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/\^\{2\}|\^2\b/g, '²')
    .replace(/\^\{3\}|\^3\b/g, '³')
    .replace(/\$\$/g, '')
    .replace(/\$([^$]+)\$/g, '`$1`');
}

function renderInline(text: string): React.ReactNode[] {
  const cleaned = prettifyMath(text);
  const tokens = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[#0F1A17]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-emerald-50 text-[#005C46] font-mono text-[0.85em] border border-emerald-200/70 break-words"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i} className="italic text-slate-600">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export const FormattedText: React.FC<{ content: string; className?: string }> = ({
  content,
  className = '',
}) => {
  // Split into normal markdown blocks and fenced ```code``` blocks
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className={`space-y-1.5 text-sm leading-relaxed text-slate-700 ${className}`}>
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3);
          const firstNewline = inner.indexOf('\n');
          const langLabel = firstNewline > -1 ? inner.slice(0, firstNewline).trim() : '';
          const codeBody = firstNewline > -1 ? inner.slice(firstNewline + 1) : inner;
          return (
            <div key={`code-${segIdx}`} className="my-2 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-100">
              {langLabel && (
                <div className="px-3 py-1 bg-slate-900 border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  {langLabel}
                </div>
              )}
              <pre className="p-3 text-xs font-mono overflow-x-auto leading-relaxed">
                <code>{codeBody.trim()}</code>
              </pre>
            </div>
          );
        }

        const lines = segment.split('\n');
        return (
          <React.Fragment key={`seg-${segIdx}`}>
            {lines.map((rawLine, idx) => {
              const line = rawLine.trim();
              if (!line) return <div key={`${segIdx}-${idx}`} className="h-1" />;

              if (/^-{3,}$/.test(line)) {
                return <hr key={`${segIdx}-${idx}`} className="border-slate-200 my-2" />;
              }
              if (line.startsWith('## ')) {
                return (
                  <h2
                    key={`${segIdx}-${idx}`}
                    className="text-base font-extrabold text-[#0F1A17] pt-2 pb-0.5"
                  >
                    {renderInline(line.slice(3))}
                  </h2>
                );
              }
              if (line.startsWith('### ')) {
                return (
                  <h3
                    key={`${segIdx}-${idx}`}
                    className="text-[15px] font-bold text-[#0F1A17] pt-1.5 pb-0.5 flex items-center gap-1.5"
                  >
                    {renderInline(line.slice(4))}
                  </h3>
                );
              }
              if (line.startsWith('#### ')) {
                return (
                  <h4 key={`${segIdx}-${idx}`} className="text-sm font-bold text-[#007A5E] pt-1.5">
                    {renderInline(line.slice(5))}
                  </h4>
                );
              }
              if (line.startsWith('> ')) {
                return (
                  <blockquote
                    key={`${segIdx}-${idx}`}
                    className="border-l-3 border-[#007A5E] bg-emerald-50/60 pl-3 py-1.5 rounded-r-lg text-slate-700"
                  >
                    {renderInline(line.slice(2))}
                  </blockquote>
                );
              }
              if (line.startsWith('|') && line.endsWith('|')) {
                if (/^\|[\s-:|]+\|$/.test(line)) return null;
                const cells = line
                  .split('|')
                  .slice(1, -1)
                  .map((c) => c.trim());
                return (
                  <div
                    key={`${segIdx}-${idx}`}
                    className="grid gap-2 py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs overflow-x-auto"
                    style={{ gridTemplateColumns: `repeat(${Math.max(1, cells.length)}, minmax(0, 1fr))` }}
                  >
                    {cells.map((cell, ci) => (
                      <span
                        key={ci}
                        className={ci === 0 ? 'font-semibold text-slate-900' : 'text-slate-600'}
                      >
                        {renderInline(cell)}
                      </span>
                    ))}
                  </div>
                );
              }
              if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
                return (
                  <div key={`${segIdx}-${idx}`} className="flex items-start gap-2 pl-1">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#007A5E] shrink-0" />
                    <span className="flex-1">{renderInline(line.slice(2))}</span>
                  </div>
                );
              }
              const numbered = line.match(/^(\d+)\.\s+(.*)$/);
              if (numbered) {
                return (
                  <div key={`${segIdx}-${idx}`} className="flex items-start gap-2 pl-0.5">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-[#007A5E] font-bold text-xs flex items-center justify-center shrink-0">
                      {numbered[1]}
                    </span>
                    <span className="flex-1">{renderInline(numbered[2])}</span>
                  </div>
                );
              }

              return <p key={`${segIdx}-${idx}`}>{renderInline(line)}</p>;
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};
