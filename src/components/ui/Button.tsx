import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

type ButtonProps = BaseProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    to?: undefined;
  };

type LinkButtonProps = BaseProps & {
  to: string;
  onClick?: () => void;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border border-sky-300/25 bg-gradient-to-r from-[#123d82] via-[#1750a3] to-[#1f62c2] text-white shadow-md shadow-blue-950/25 hover:from-[#16499c] hover:to-[#2571db] focus-visible:ring-blue-600',
  secondary:
    'bg-clinic-primary text-white shadow-sm hover:bg-clinic-primary-dark focus-visible:ring-clinic-primary',
  outline:
    'border border-slate-300 bg-white text-[#0b1f3b] hover:border-[#1750a3] hover:text-[#1750a3] focus-visible:ring-blue-600',
  ghost:
    'text-slate-700 hover:bg-blue-50 hover:text-[#1750a3] focus-visible:ring-blue-400',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-sm rounded-full',
  md: 'px-5 py-2.5 text-sm rounded-full',
  lg: 'px-7 py-3.5 text-base rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonProps | LinkButtonProps) {
  const classes = `inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  if ('to' in rest && rest.to !== undefined) {
    return (
      <Link to={rest.to} onClick={rest.onClick} className={classes}>
        {children}
      </Link>
    );
  }

  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
