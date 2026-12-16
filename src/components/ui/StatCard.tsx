import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'orange' | 'yellow' | 'green' | 'red' | 'amber';
  onClick?: () => void;
}

const TONE_MAP = {
  orange: {
    iconBg: 'bg-[#FFF0E5] text-[#FF8A3D]',
    accent: 'border-[#F8DFCA]',
  },
  yellow: {
    iconBg: 'bg-[#FFE7A3]/60 text-[#9A6B16]',
    accent: 'border-[#F5E1A4]',
  },
  green: {
    iconBg: 'bg-[#EAF7F0] text-[#38A169]',
    accent: 'border-[#CBEAD8]',
  },
  red: {
    iconBg: 'bg-[#FDECEC] text-[#E05252]',
    accent: 'border-[#F7CACA]',
  },
  amber: {
    iconBg: 'bg-[#FEF5E6] text-[#E8A33A]',
    accent: 'border-[#F6DEC0]',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'orange',
  onClick,
}) => {
  const styles = TONE_MAP[tone];
  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      {...(onClick ? { type: 'button', onClick } : {})}
      className={`group flex w-full items-start justify-between rounded-2xl border ${styles.accent} bg-white p-5 text-left shadow-[0_2px_12px_rgba(41,41,41,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(255,138,61,0.10)]`}
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7A726A]">{title}</p>
        <p className="mt-2 font-[Outfit] text-2xl font-bold tracking-tight text-[#292929] sm:text-3xl">
          {value}
        </p>
        {subtitle && <p className="mt-1 text-xs font-medium text-[#7A726A]">{subtitle}</p>}
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${styles.iconBg}`}>
        <Icon className="h-5 w-5" />
      </div>
    </Comp>
  );
};
