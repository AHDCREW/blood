
import { cn } from '@/utils/cn';

interface AvailabilityToggleProps {
  isAvailable: boolean;
  onToggle: (checked: boolean) => void;
  className?: string;
  disabled?: boolean;
}

export default function AvailabilityToggle({ isAvailable, onToggle, className, disabled }: AvailabilityToggleProps) {
  return (
    <div className={cn("flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100", className)}>
      <div className="flex flex-col">
        <span className="font-semibold text-gray-900">Donor Status</span>
        <span className="text-sm text-gray-500">
          {isAvailable ? 'Available to donate' : 'Currently unavailable'}
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={isAvailable}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={() => !disabled && onToggle(!isAvailable)}
        className={cn(
          "relative inline-flex h-8 w-14 shrink-0 items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors duration-300",
          disabled && "opacity-60 cursor-not-allowed",
          !disabled && "cursor-pointer",
          isAvailable ? 'bg-green-500' : 'bg-gray-300'
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-300 ease-in-out",
            isAvailable ? 'translate-x-3' : '-translate-x-3'
          )}
        />
      </button>
    </div>
  );
}
