import {
  Activity,
  Bone,
  HeartPulse,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type { Service } from '../../types/clinic';

interface ServiceIconProps {
  name: Service['iconName'];
  className?: string;
}

export function ServiceIcon({ name, className = 'h-6 w-6' }: ServiceIconProps) {
  switch (name) {
    case 'HeartPulse':
      return <HeartPulse className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Bone':
      return <Bone className={className} />;
    case 'Activity':
      return <Activity className={className} />;
    case 'Smile':
      return <Smile className={className} />;
    case 'Stethoscope':
    default:
      return <Stethoscope className={className} />;
  }
}
