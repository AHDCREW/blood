import React from 'react';
import { cn } from '@/utils/cn';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'small' | 'normal' | 'large';
}

export default function Card({ children, className, padding = 'normal' }: CardProps) {
  const paddings = {
    none: 'p-0',
    small: 'p-3 sm:p-4',
    normal: 'p-4 sm:p-6',
    large: 'p-6 sm:p-8',
  };

  return (
    <div className={cn('bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden', paddings[padding], className)}>
      {children}
    </div>
  );
}
