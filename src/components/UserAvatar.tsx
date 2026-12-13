import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  online?: boolean;
  showOfflineDot?: boolean;
  statusRing?: 'unviewed' | 'viewed' | 'none';
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-24 h-24 text-2xl',
};

const DOT_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-2 h-2 border',
  sm: 'w-2.5 h-2.5 border-[1.5px]',
  md: 'w-3 h-3 border-2',
  lg: 'w-4 h-4 border-2',
  xl: 'w-5 h-5 border-2',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  size = 'sm',
  className = '',
  online,
  showOfflineDot = false,
  statusRing = 'none',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const initials =
    (name || 'U')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'U';

  const sizeClass = SIZE_CLASSES[size];
  const dotClass = DOT_CLASSES[size];

  const ringClass =
    statusRing === 'unviewed'
      ? 'ring-2 ring-[#00A884] ring-offset-2 ring-offset-white'
      : statusRing === 'viewed'
      ? 'ring-2 ring-slate-300 ring-offset-2 ring-offset-white'
      : '';

  const core =
    src && !imgFailed ? (
      <img
        src={src}
        alt={name || 'Photo de profil'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-emerald-200/80 bg-emerald-50 shrink-0 ${ringClass} ${className}`}
      />
    ) : (
      <span
        className={`${sizeClass} rounded-full bg-gradient-to-br from-[#007A5E] to-[#005C46] text-white font-extrabold inline-flex items-center justify-center shrink-0 select-none ${ringClass} ${className}`}
        aria-label={name || 'Avatar'}
      >
        {initials}
      </span>
    );

  const shouldRenderDot = online === true || (online === false && showOfflineDot);
  if (!shouldRenderDot) {
    return core;
  }

  return (
    <span className="relative inline-flex shrink-0">
      {core}
      <span
        title={online ? 'En ligne / Online' : 'Hors ligne / Offline'}
        className={`absolute bottom-0 right-0 rounded-full border-white ${dotClass} ${
          online ? 'bg-emerald-500 shadow-[0_0_0_1px_rgba(16,185,129,0.4)]' : 'bg-slate-400'
        }`}
      />
    </span>
  );
};
