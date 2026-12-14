import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface PageExitArrowProps {
  onExit?: () => void;
  compact?: boolean;
  label?: string;
  className?: string;
}

/**
 * Clean, calm Exit Arrow button positioned at the left edge of every entered full-page view.
 * Pressing it exits the entered page cleanly back to Home (/).
 */
export const PageExitArrow: React.FC<PageExitArrowProps> = ({
  onExit,
  compact = false,
  label,
  className = '',
}) => {
  const { lang } = useApp();
  const navigate = useNavigate();

  const text = label ?? (lang === 'fr' ? 'Quitter' : 'Exit');
  const titleText = lang === 'fr' ? 'Quitter cette page' : 'Exit this page';

  const handleClick = () => {
    if (onExit) {
      onExit();
    } else {
      navigate('/');
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleClick}
        title={titleText}
        aria-label={titleText}
        className={`w-9 h-9 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200/90 hover:border-emerald-300 text-slate-700 hover:text-[#007A5E] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${className}`}
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={titleText}
      aria-label={titleText}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200/90 hover:border-emerald-300 text-slate-700 hover:text-[#007A5E] text-xs font-semibold shrink-0 transition-colors cursor-pointer ${className}`}
    >
      <ArrowLeft className="w-4 h-4 shrink-0" />
      <span>{text}</span>
    </button>
  );
};

interface FloatingEdgeExitArrowProps {
  visible: boolean;
  onExit?: () => void;
}

/**
 * Sleek left-edge floating Exit Arrow tab that appears flush at the edge of the page
 * whenever a user scrolls down a full-page entered view, ensuring 1-tap exit at all times.
 */
export const FloatingEdgeExitArrow: React.FC<FloatingEdgeExitArrowProps> = ({
  visible,
  onExit,
}) => {
  const { lang } = useApp();
  const navigate = useNavigate();

  if (!visible) return null;

  const titleText = lang === 'fr' ? 'Quitter la page' : 'Exit page';

  return (
    <button
      type="button"
      onClick={() => (onExit ? onExit() : navigate('/'))}
      title={titleText}
      aria-label={titleText}
      className="fixed left-0 top-3 z-40 inline-flex items-center gap-1 pl-2 pr-3 py-2 rounded-r-full bg-white/95 backdrop-blur-md border border-l-0 border-slate-200/90 shadow-md text-slate-700 hover:text-[#007A5E] hover:bg-emerald-50 text-xs font-semibold transition-all cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" />
      <span className="hidden sm:inline">{lang === 'fr' ? 'Quitter' : 'Exit'}</span>
    </button>
  );
};
