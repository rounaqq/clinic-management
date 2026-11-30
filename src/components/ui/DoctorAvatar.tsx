import { Stethoscope } from 'lucide-react';
import type { Doctor } from '../../types/clinic';

interface DoctorAvatarProps {
  doctor: Doctor;
  size?: 'sm' | 'md' | 'lg';
}

const sizeMap = {
  sm: 'h-12 w-12 text-sm rounded-xl',
  md: 'h-16 w-16 text-lg rounded-2xl',
  lg: 'h-24 w-24 text-2xl rounded-2xl',
};

export function DoctorAvatar({ doctor, size = 'md' }: DoctorAvatarProps) {
  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#0b1f3b] via-[#13386b] to-blue-600 font-bold text-white shadow-sm ${sizeMap[size]}`}
      aria-label={`${doctor.name} profile avatar`}
    >
      <svg
        viewBox="0 0 80 80"
        className="absolute inset-0 h-full w-full opacity-20"
        aria-hidden="true"
      >
        <circle cx="40" cy="28" r="14" fill="currentColor" />
        <path d="M16 74c0-14 10.7-24 24-24s24 10 24 24" fill="currentColor" />
      </svg>
      <span className="relative z-10 tracking-tight">{doctor.avatarTheme.initials}</span>
      <span className="absolute bottom-1 right-1 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-white/80 bg-blue-500 text-white shadow-xs">
        <Stethoscope className="h-2.5 w-2.5" />
      </span>
    </div>
  );
}
