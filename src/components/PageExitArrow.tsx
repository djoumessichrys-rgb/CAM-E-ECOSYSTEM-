import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface PageExitArrowProps {
  onExit?: () => void;
  compact?: boolean;
  label?: string;
  variant?: 'glass' | 'light';
  className?: string;
}

/**
 * Vibrant, unmistakable Exit Arrow positioned right at the left edge of every entered full page.
 * Pressing it exits the entered page cleanly back to Home (/).
 */
export const PageExitArrow: React.FC<PageExitArrowProps> = ({
  onExit,
  compact = false,
  label,
  variant = 'light',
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

  const palette =
    variant === 'glass'
      ? 'bg-white/18 hover:bg-white/30 border border-white/30 text-white backdrop-blur-md shadow-sm'
      : 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#005C46] shadow-xs';

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleClick}
        title={titleText}
        aria-label={titleText}
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${palette} ${className}`}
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
      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0 transition-all cursor-pointer ${palette} ${className}`}
    >
      <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
      <span>{text}</span>
    </button>
  );
};

interface FloatingEdgeExitArrowProps {
  visible: boolean;
  onExit?: () => void;
}

/**
 * Vibrant Cameroon-styled left-edge floating Exit Arrow tab docked flush at the edge of the page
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
      className="fixed left-0 top-3 z-40 inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-2 rounded-r-full bg-[#007A5E]/95 hover:bg-[#005C46] backdrop-blur-md border border-l-0 border-[#FCD116]/70 shadow-lg shadow-emerald-950/25 text-white text-xs font-extrabold transition-all cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4 text-[#FCD116]" />
      <span className="hidden sm:inline">{lang === 'fr' ? 'Quitter' : 'Exit'}</span>
    </button>
  );
};
