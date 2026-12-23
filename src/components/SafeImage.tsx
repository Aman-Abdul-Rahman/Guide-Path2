import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#161F30] text-[#94A3B8] ${className}`}
        role="img"
        aria-label={alt}
      >
        <UserRound className="w-8 h-8 stroke-[1.5] text-[#64748B] mb-2" />
        {fallbackLabel && (
          <span className="text-xs font-medium text-[#CBD5E1] px-4 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
