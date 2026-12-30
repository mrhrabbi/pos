export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="11" fill="#0B6B46" />
      <path
        d="M9.5 16.5L12 11H28L30.5 16.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 16.5C9.5 18.433 11.067 20 13 20C14.933 20 16.5 18.433 16.5 16.5C16.5 18.433 18.067 20 20 20C21.933 20 23.5 18.433 23.5 16.5C23.5 18.433 25.067 20 27 20C28.933 20 30.5 18.433 30.5 16.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 20V28.5H27.5V20"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 28.5V23.5H22.5V28.5"
        stroke="#A7E3C6"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
