import React from 'react';
import {
  Briefcase,
  Store,
  Sprout,
  GraduationCap,
  HeartPulse,
  Trophy,
  Hammer,
  UtensilsCrossed,
  Telescope,
  Cpu,
  Scale,
  ShieldCheck,
  Truck,
  Palette,
  Waves,
  Flower2,
  Building2,
  Clapperboard,
  Rocket,
  Compass,
  Sparkles,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase,
  Store,
  Sprout,
  GraduationCap,
  HeartPulse,
  Trophy,
  Hammer,
  UtensilsCrossed,
  Telescope,
  Cpu,
  Scale,
  ShieldCheck,
  Truck,
  Palette,
  Waves,
  Flower2,
  Building2,
  Clapperboard,
  Rocket,
  Compass,
  Sparkles,
};

export const DomainIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'w-6 h-6',
}) => {
  const Icon = ICON_MAP[name] || Sparkles;
  return <Icon className={className} />;
};
