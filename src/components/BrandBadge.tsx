import { getBrandMeta } from '../data/brands';
import type { BrandId } from '../types';

interface BrandBadgeProps {
  brandId?: BrandId;
  size?: 'xs' | 'sm' | 'md';
}

export function BrandBadge({ brandId = 'local', size = 'sm' }: BrandBadgeProps) {
  const brand = getBrandMeta(brandId);
  const dim =
    size === 'xs'
      ? 'w-5 h-5 rounded-md'
      : size === 'md'
        ? 'w-9 h-9 rounded-xl'
        : 'w-7 h-7 rounded-lg';

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dim} shrink-0`}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill={brand.bg} />

      {brand.id === 'pran' && (
        <>
          <circle cx="18" cy="18" r="11" fill={brand.accent} />
          <path d="M12 20C14 14 22 14 24 20" stroke="#E21B22" strokeWidth="2.4" strokeLinecap="round" />
          <text x="18" y="21.5" textAnchor="middle" fill="#B71C1C" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">PR</text>
        </>
      )}

      {brand.id === 'radhuni' && (
        <>
          <rect x="6" y="6" width="24" height="24" rx="5" stroke={brand.accent} strokeWidth="2" />
          <path d="M13 24V12H19.5C22 12 23.5 13.5 23.5 15.8C23.5 18 22 19.3 19.5 19.3H13M19 19.3L23.5 24" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {brand.id === 'aci_pure' && (
        <>
          <path d="M18 7C18 7 11 16 11 21.5C11 25.4 14.1 28.5 18 28.5C21.9 28.5 25 25.4 25 21.5C25 16 18 7 18 7Z" fill={brand.accent} fillOpacity="0.28" stroke="#FFFFFF" strokeWidth="2" />
          <text x="18" y="23.5" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="sans-serif">ACI</text>
        </>
      )}

      {brand.id === 'fresh' && (
        <>
          <path d="M9 22C11 13 20 9 27 10C26 19 20 26 11 26L9 22Z" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeWidth="1.9" />
          <path d="M12 23C16 19 20 15 24 12" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="24.5" cy="24.5" r="3.5" fill={brand.accent} />
        </>
      )}

      {brand.id === 'teer' && (
        <>
          <path d="M9 24L25 10" stroke={brand.accent} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M17 10H25V18" stroke={brand.accent} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 17L12 21L16 24" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {brand.id === 'rupchanda' && (
        <>
          <path d="M9 20C11.5 13 19.5 12 25.5 18C19.5 24 11.5 23 9 20Z" fill="#FFFFFF" stroke={brand.fg} strokeWidth="1.8" />
          <path d="M25.5 18L29.5 14V22L25.5 18Z" fill={brand.accent} />
          <circle cx="14.5" cy="17.5" r="1.4" fill={brand.fg} />
        </>
      )}

      {brand.id === 'aarong' && (
        <>
          <path d="M18 9C13.5 14.5 11.5 18.2 11.5 21.8C11.5 25.3 14.4 28 18 28C21.6 28 24.5 25.3 24.5 21.8C24.5 18.2 22.5 14.5 18 9Z" fill="#FFFFFF" fillOpacity="0.92" />
          <path d="M14.5 23C15.5 24.5 17 25 18.5 25" stroke={brand.bg} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {brand.id === 'ispahani' && (
        <>
          <path d="M18 7L26 18L18 29L10 18L18 7Z" stroke={brand.accent} strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M15 20C15 16 18.5 13.5 21 14C20.5 17.5 18.5 20 15 20Z" fill={brand.accent} />
        </>
      )}

      {brand.id === 'bashundhara' && (
        <>
          <circle cx="18" cy="18" r="11" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M12 24V12H18.5C20.8 12 22.2 13.1 22.2 14.9C22.2 16.4 21.2 17.4 19.7 17.7C21.5 18 22.8 19.1 22.8 20.8C22.8 22.8 21.1 24 18.7 24H12Z" fill="#FFFFFF" />
        </>
      )}

      {brand.id === 'olympic' && (
        <>
          <circle cx="13" cy="15" r="4.5" stroke={brand.accent} strokeWidth="2" />
          <circle cx="23" cy="15" r="4.5" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="18" cy="21" r="4.5" stroke={brand.accent} strokeWidth="2" />
        </>
      )}

      {brand.id === 'marks' && (
        <>
          <circle cx="18" cy="18" r="11.5" stroke={brand.accent} strokeWidth="2" />
          <path d="M11 23V13L18 20L25 13V23" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {brand.id === 'diploma' && (
        <>
          <rect x="7" y="10" width="22" height="16" rx="4" stroke={brand.accent} strokeWidth="2" />
          <path d="M13 15V21H17.2C20 21 21.5 19.6 21.5 18C21.5 16.4 20 15 17.2 15H13Z" stroke="#FFFFFF" strokeWidth="2" />
        </>
      )}

      {brand.id === 'dano' && (
        <>
          <path d="M10 21H26C25 15 22 11 18 11C14 11 11 15 10 21Z" fill="#FFFFFF" fillOpacity="0.92" />
          <rect x="9" y="22.5" width="18" height="4" rx="2" fill={brand.accent} />
        </>
      )}

      {brand.id === 'maggi' && (
        <>
          <path d="M6 19C8 11 28 11 30 19C28 26 8 26 6 19Z" fill={brand.fg} />
          <text x="18" y="21.5" textAnchor="middle" fill="#FFCE00" fontSize="8.5" fontWeight="900" fontFamily="sans-serif">M</text>
        </>
      )}

      {brand.id === 'unilever' && (
        <path
          d="M11 11V20C11 24.4 14.1 27 18 27C21.9 27 25 24.4 25 20V11"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}

      {brand.id === 'local' && (
        <>
          <path d="M10 15.5L12 10.5H24L26 15.5" stroke={brand.fg} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 18.5V26H23.5V18.5" stroke={brand.fg} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 15.5C10 17.4 11.4 18.5 13 18.5C14.6 18.5 16 17.4 16 15.5C16 17.4 17.4 18.5 19 18.5C20.6 18.5 22 17.4 22 15.5C22 17.4 23.4 18.5 25 18.5" stroke={brand.fg} strokeWidth="1.9" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
