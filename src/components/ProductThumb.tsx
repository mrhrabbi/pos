import { useState } from 'react';
import type { ArtworkKey } from '../types';
import { ProductArtwork } from './ProductArtwork';

interface ProductThumbProps {
  src?: string;
  artwork?: ArtworkKey;
  alt: string;
  className?: string;
}

export function ProductThumb({
  src,
  artwork = 'generic',
  alt,
  className = 'w-full h-full',
}: ProductThumbProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage && src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
        className={`${className} object-cover bg-[#F3F4F1]`}
      />
    );
  }

  return (
    <div className={`${className} bg-[#F3F4F1] overflow-hidden`}>
      <ProductArtwork kind={artwork} />
    </div>
  );
}
