import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SmartImgProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SmartImg: React.FC<SmartImgProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-[#F3ECE1] via-[#E8DDD0] to-[#DFC394]/40 flex flex-col items-center justify-center text-[#6E5A4F] p-4 text-center ${className}`}
      >
        <Sparkles className="w-6 h-6 text-[#B88A44] mb-2" strokeWidth={1.5} />
        <span className="font-serif text-base text-[#2A1810] line-clamp-2">
          {fallbackLabel || alt}
        </span>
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
};
