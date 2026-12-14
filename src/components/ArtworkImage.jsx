import { useState, useEffect } from 'react';
import { ImageOff } from 'lucide-react';

/**
 * ArtworkImage
 * Renders an artwork image with native lazy loading (`loading="lazy"`),
 * subtle fade-in transition, and a clean archival fallback if the URL fails to load.
 */
export default function ArtworkImage({
  src,
  alt,
  title,
  subtitle,
  className = '',
  eager = false,
  fit = 'cover',
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt || 'Artwork image unavailable'}
        className={`flex flex-col items-center justify-center bg-[#EFE8DC] text-[#7A6E62] p-6 text-center border border-[#E2D8C8] ${className}`}
      >
        <div className="w-12 h-12 rounded-full bg-[#E5DBC9] flex items-center justify-center mb-3 text-[#8C7B6B]">
          <ImageOff className="w-5 h-5" />
        </div>
        <p className="font-display text-base font-semibold text-[#3E3631] leading-snug">
          {title || 'Archival Plate Unavailable'}
        </p>
        {subtitle && (
          <p className="text-xs text-[#7A6E62] mt-1">{subtitle}</p>
        )}
        <span className="mt-2 inline-block text-[11px] uppercase tracking-wider text-[#9A8B7C]">
          Image failed to load
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFE8DC] ${className}`}>
      {!isLoaded && (
        <div className="absolute inset-0 animate-pulse bg-[#EAE2D4]" aria-hidden="true" />
      )}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} transition-opacity duration-300 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
