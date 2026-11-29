import React, { useState } from 'react';

interface ProviderAvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  online?: boolean;
}

const SIZE_CLASSES = {
  sm: 'w-10 h-10 text-xs',
  md: 'w-14 h-14 text-sm',
  lg: 'w-16 h-16 text-base',
};

export const ProviderAvatar: React.FC<ProviderAvatarProps> = ({
  src,
  name,
  size = 'md',
  online,
}) => {
  const [failed, setFailed] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="relative shrink-0">
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className={`${SIZE_CLASSES[size]} rounded-2xl object-cover bg-emerald-50 ring-2 ring-white shadow-sm`}
        />
      ) : (
        <div
          className={`${SIZE_CLASSES[size]} rounded-2xl bg-gradient-to-br from-[#007A5E] to-[#005C46] text-white font-bold flex items-center justify-center ring-2 ring-white shadow-sm`}
        >
          {initials || 'CM'}
        </div>
      )}
      {online !== undefined && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
            online ? 'bg-emerald-500' : 'bg-amber-400'
          }`}
        />
      )}
    </div>
  );
};
