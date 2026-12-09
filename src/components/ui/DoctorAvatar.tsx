import { Activity, Bone, HeartPulse, Smile, Sparkles, Stethoscope } from 'lucide-react';
import { useState } from 'react';
import type { Doctor, ServiceCategory } from '../../types/clinic';

interface DoctorAvatarProps {
  doctor: Doctor;
  size?: 'sm' | 'md' | 'lg' | 'card';
}

const sizeMap = {
  sm: 'h-12 w-12 text-sm rounded-xl',
  md: 'h-14 w-14 text-base rounded-xl',
  lg: 'h-20 w-20 text-xl rounded-2xl',
  card: 'h-20 w-20 text-lg rounded-xl sm:h-24 sm:w-24',
};

function SpecialtyBadgeIcon({ specialty }: { specialty: ServiceCategory }) {
  const cls = 'h-3 w-3';
  switch (specialty) {
    case 'Cardiology':
      return <HeartPulse className={cls} />;
    case 'Dermatology':
      return <Sparkles className={cls} />;
    case 'Orthopaedics':
      return <Bone className={cls} />;
    case 'Physiotherapy':
      return <Activity className={cls} />;
    case 'Dentistry':
      return <Smile className={cls} />;
    case 'General Medicine':
    default:
      return <Stethoscope className={cls} />;
  }
}

export function DoctorAvatar({ doctor, size = 'md' }: DoctorAvatarProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center border border-slate-200 bg-[#0b1f3b] font-display font-bold text-white shadow-xs ${sizeMap[size]}`}
    >
      {doctor.avatarUrl && !imgError ? (
        <span className="h-full w-full overflow-hidden rounded-[inherit]">
          <img
            src={doctor.avatarUrl}
            alt={doctor.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
          />
        </span>
      ) : (
        <span className="tracking-tight">{doctor.avatarTheme.initials}</span>
      )}
      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-md border border-white bg-[#1d4ed8] text-white shadow-xs">
        <SpecialtyBadgeIcon specialty={doctor.specialty} />
      </span>
    </div>
  );
}
