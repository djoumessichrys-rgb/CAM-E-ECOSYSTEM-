import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  // Handle **bold**, *italic*, `code`, and clean math delimiters
  const cleaned = text.replace(/\$\$/g, '').replace(/\$([^$]+)\$/g, '`$1`');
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
          className="px-1.5 py-0.5 rounded bg-emerald-50 text-[#005C46] font-mono text-[0.85em] border border-emerald-200/70"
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
  const lines = content.split('\n');

  return (
    <div className={`space-y-1.5 text-sm leading-relaxed text-slate-700 ${className}`}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="text-base font-bold text-[#0F1A17] pt-1 pb-0.5 flex items-center gap-1.5"
            >
              {renderInline(line.slice(4))}
            </h3>
          );
        }
        if (line.startsWith('#### ')) {
          return (
            <h4 key={idx} className="text-sm font-bold text-[#007A5E] pt-1.5">
              {renderInline(line.slice(5))}
            </h4>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={idx}
              className="border-l-3 border-[#007A5E] bg-emerald-50/60 pl-3 py-1.5 rounded-r-lg text-slate-700"
            >
              {renderInline(line.slice(2))}
            </blockquote>
          );
        }
        if (line.startsWith('|') && line.endsWith('|')) {
          if (line.includes('---')) return null;
          const cells = line
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim());
          return (
            <div
              key={idx}
              className="grid gap-2 py-1 px-2 rounded bg-slate-50 border border-slate-100 text-xs"
              style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}
            >
              {cells.map((cell, ci) => (
                <span key={ci} className={ci === 0 ? 'font-semibold text-slate-900' : 'text-slate-600'}>
                  {renderInline(cell)}
                </span>
              ))}
            </div>
          );
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#007A5E] shrink-0" />
              <span className="flex-1">{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        const numbered = line.match(/^(\d+)\.\s+(.*)$/);
        if (numbered) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-[#007A5E] font-bold text-xs flex items-center justify-center shrink-0">
                {numbered[1]}
              </span>
              <span className="flex-1">{renderInline(numbered[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
};
