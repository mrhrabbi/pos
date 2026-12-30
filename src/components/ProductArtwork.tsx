import type { ArtworkKey } from '../types';

function Shadow() {
  return <ellipse cx="50" cy="83" rx="26" ry="5.5" fill="#1F2922" fillOpacity="0.1" />;
}

export function ProductArtwork({ kind = 'generic' }: { kind?: ArtworkKey }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
      aria-hidden="true"
    >
      <rect width="100" height="100" fill="#F3F4F1" />
      <Shadow />

      {kind === 'flour' && (
        <g>
          <path d="M31 24H69L65 18H35L31 24Z" fill="#DFD5C3" />
          <rect x="26" y="24" width="48" height="58" rx="9" fill="#EFE7D8" stroke="#CBBCA2" strokeWidth="1.5" />
          <rect x="33" y="38" width="34" height="24" rx="5" fill="#FFFFFF" />
          <path d="M50 43V57M50 45C46.5 45 44 47 44 49.5C47 49.5 49 48 50 46.5M50 45C53.5 45 56 47 56 49.5C53 49.5 51 48 50 46.5M50 51C46.5 51 44 53 44 55C47 55 49 53.5 50 52M50 51C53.5 51 56 53 56 55C53 55 51 53.5 50 52" stroke="#C08A2E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M29 29H71" stroke="#CBBCA2" strokeWidth="1.2" strokeDasharray="3 3" />
        </g>
      )}

      {kind === 'sugar' && (
        <g>
          <rect x="27" y="22" width="46" height="60" rx="8" fill="#FFFFFF" stroke="#CFD8DC" strokeWidth="1.5" />
          <rect x="27" y="22" width="46" height="14" rx="8" fill="#2E7D9B" />
          <rect x="27" y="29" width="46" height="7" fill="#2E7D9B" />
          <rect x="38" y="47" width="11" height="11" rx="2" fill="#E3F2FD" stroke="#64A6BD" strokeWidth="1.5" />
          <rect x="51" y="51" width="11" height="11" rx="2" fill="#E3F2FD" stroke="#64A6BD" strokeWidth="1.5" />
          <rect x="44" y="61" width="11" height="11" rx="2" fill="#FFFFFF" stroke="#64A6BD" strokeWidth="1.5" />
        </g>
      )}

      {kind === 'salt' && (
        <g>
          <rect x="29" y="23" width="42" height="59" rx="10" fill="#1F6FA8" />
          <rect x="33" y="23" width="12" height="59" rx="6" fill="#2E86C1" fillOpacity="0.45" />
          <rect x="35" y="40" width="30" height="24" rx="5" fill="#FFFFFF" />
          <circle cx="44" cy="49" r="1.8" fill="#1F6FA8" />
          <circle cx="50" cy="46" r="1.8" fill="#1F6FA8" />
          <circle cx="56" cy="49" r="1.8" fill="#1F6FA8" />
          <circle cx="47" cy="54" r="1.8" fill="#1F6FA8" />
          <circle cx="53" cy="54" r="1.8" fill="#1F6FA8" />
          <circle cx="50" cy="58" r="1.8" fill="#1F6FA8" />
          <rect x="39" y="17" width="22" height="7" rx="3" fill="#E8EEF2" stroke="#B6C4CE" strokeWidth="1.2" />
        </g>
      )}

      {kind === 'garlic' && (
        <g>
          <path d="M50 20C50 25 48 30 46 33H54C52 30 50 25 50 20Z" fill="#D2C5B0" />
          <ellipse cx="38" cy="59" rx="14" ry="19" transform="rotate(-12 38 59)" fill="#EFEAE1" stroke="#CEC4B4" strokeWidth="1.4" />
          <ellipse cx="62" cy="59" rx="14" ry="19" transform="rotate(12 62 59)" fill="#ECE6DB" stroke="#CEC4B4" strokeWidth="1.4" />
          <ellipse cx="50" cy="57" rx="13" ry="23" fill="#FBF9F5" stroke="#CFC5B5" strokeWidth="1.4" />
          <path d="M46 36C45 48 45 64 47 77" stroke="#DCD4C6" strokeWidth="1.1" />
          <path d="M54 36C55 48 55 64 53 77" stroke="#DCD4C6" strokeWidth="1.1" />
          <path d="M44 79H56" stroke="#A99982" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {kind === 'ginger' && (
        <g>
          <path
            d="M27 61C24 52 30 44 39 45C42 35 53 31 60 39C68 37 76 44 74 54C78 62 72 73 62 74C55 78 44 77 39 72C31 73 26 68 27 61Z"
            fill="#C99A5B"
            stroke="#9E733B"
            strokeWidth="1.6"
          />
          <path d="M36 53C40 50 45 50 49 52" stroke="#A87B41" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M52 46C56 44 61 45 64 48" stroke="#A87B41" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M42 64C47 62 53 62 58 65" stroke="#A87B41" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="33" cy="59" r="3" fill="#E3C18D" fillOpacity="0.65" />
          <circle cx="67" cy="49" r="2.6" fill="#E3C18D" fillOpacity="0.65" />
        </g>
      )}

      {kind === 'chili' && (
        <g>
          <path d="M62 29C65 24 70 22 73 23" stroke="#3B6E22" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M61 30C68 35 68 50 56 63C46 74 32 76 26 73C33 67 42 60 47 48C51 39 54 30 61 30Z" fill="#2E8B3C" stroke="#1E6328" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M58 35C56 43 51 54 41 64" stroke="#62B86E" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
          <path d="M45 31C44 26 46 22 49 20" stroke="#3B6E22" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M45 32C38 35 34 45 37 56C40 64 46 69 51 70C48 64 46 56 47 46C48 39 49 32 45 32Z" fill="#43A047" stroke="#256D29" strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      )}

      {kind === 'turmeric' && (
        <g>
          <path d="M22 54H78C76 69 65 79 50 79C35 79 24 69 22 54Z" fill="#FFFFFF" stroke="#D1D5CE" strokeWidth="1.5" />
          <path d="M26 54C30 39 40 31 50 31C60 31 70 39 74 54H26Z" fill="#E39B08" />
          <path d="M35 54C38 44 44 37 50 37C56 37 62 44 65 54H35Z" fill="#F2B418" />
          <circle cx="44" cy="46" r="1.4" fill="#C47E00" />
          <circle cx="54" cy="44" r="1.5" fill="#C47E00" />
          <circle cx="50" cy="49" r="1.4" fill="#C47E00" />
          <circle cx="60" cy="50" r="1.3" fill="#C47E00" />
          <circle cx="38" cy="50" r="1.3" fill="#C47E00" />
        </g>
      )}

      {kind === 'mustard_oil' && (
        <g>
          <rect x="42" y="15" width="16" height="8" rx="2.5" fill="#B72B2B" />
          <path d="M43 23H57L62 34C66 37 68 41 68 47V74C68 78.4 64.4 82 60 82H40C35.6 82 32 78.4 32 74V47C32 41 34 37 38 34L43 23Z" fill="#C67D0E" stroke="#965B05" strokeWidth="1.4" />
          <rect x="37" y="40" width="5" height="34" rx="2.5" fill="#F5C356" fillOpacity="0.45" />
          <rect x="32" y="50" width="36" height="17" fill="#FFF7E2" />
          <circle cx="50" cy="58.5" r="4.5" fill="#D99B16" />
        </g>
      )}

      {kind === 'tea' && (
        <g>
          <rect x="26" y="21" width="48" height="61" rx="8" fill="#175C3E" />
          <rect x="26" y="21" width="48" height="11" rx="6" fill="#0F422B" />
          <rect x="33" y="39" width="34" height="29" rx="5" fill="#FAF6EC" />
          <path d="M43 56C43 49 50 45 57 45C57 52 52 58 45 58L43 56Z" fill="#175C3E" />
          <path d="M41 61C45 57 50 52 55 47" stroke="#A3D9B8" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {kind === 'milk' && (
        <g>
          <path d="M35 20L50 14L65 20L71 31H29L35 20Z" fill="#DCEEF8" stroke="#A5CBE2" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="29" y="31" width="42" height="51" rx="4" fill="#FFFFFF" stroke="#B7CFE0" strokeWidth="1.5" />
          <rect x="29" y="55" width="42" height="15" fill="#2B7BB9" />
          <path d="M50 38C50 38 43 45 43 49.5C43 53.3 46.1 56 50 56C53.9 56 57 53.3 57 49.5C57 45 50 38 50 38Z" fill="#E3F2FD" stroke="#2B7BB9" strokeWidth="1.4" />
        </g>
      )}

      {kind === 'powder_milk' && (
        <g>
          <rect x="25" y="23" width="50" height="59" rx="9" fill="#FFF9E6" stroke="#DEC57A" strokeWidth="1.5" />
          <rect x="25" y="23" width="50" height="16" rx="8" fill="#1E5F9E" />
          <rect x="25" y="32" width="50" height="7" fill="#1E5F9E" />
          <circle cx="50" cy="58" r="14" fill="#FFFFFF" stroke="#E0C36A" strokeWidth="1.6" />
          <path d="M40 61C43 54 57 54 60 61H40Z" fill="#F2E2B1" />
        </g>
      )}

      {kind === 'biscuit' && (
        <g>
          <rect x="20" y="34" width="60" height="38" rx="9" fill="#D9822B" stroke="#A65E17" strokeWidth="1.5" />
          <path d="M20 42L14 38V68L20 64V42Z" fill="#C26E1E" />
          <path d="M80 42L86 38V68L80 64V42Z" fill="#C26E1E" />
          <circle cx="50" cy="53" r="12" fill="#F5C97B" stroke="#B56E22" strokeWidth="1.5" />
          <circle cx="46" cy="49" r="1.4" fill="#9E5A16" />
          <circle cx="54" cy="49" r="1.4" fill="#9E5A16" />
          <circle cx="46" cy="57" r="1.4" fill="#9E5A16" />
          <circle cx="54" cy="57" r="1.4" fill="#9E5A16" />
          <circle cx="50" cy="53" r="1.4" fill="#9E5A16" />
        </g>
      )}

      {kind === 'noodles' && (
        <g>
          <rect x="20" y="29" width="60" height="47" rx="8" fill="#E84A27" stroke="#B83214" strokeWidth="1.5" />
          <rect x="27" y="36" width="46" height="33" rx="5" fill="#F9C72C" />
          <path d="M33 48C37 44 41 52 45 48C49 44 53 52 57 48C61 44 65 52 67 49" stroke="#C96A00" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M33 55C37 51 41 59 45 55C49 51 53 59 57 55C61 51 65 59 67 56" stroke="#C96A00" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 61C39 58 43 64 47 61C51 58 55 64 59 61C62 59 64 62 65 62" stroke="#C96A00" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {kind === 'soap' && (
        <g>
          <rect x="21" y="37" width="58" height="34" rx="17" fill="#F2B8C6" stroke="#D1889B" strokeWidth="1.5" />
          <rect x="30" y="45" width="40" height="18" rx="9" fill="#FAD4DD" stroke="#DE9CAD" strokeWidth="1.3" />
          <circle cx="74" cy="30" r="4.5" fill="#FFFFFF" stroke="#9ACAE3" strokeWidth="1.3" />
          <circle cx="81" cy="38" r="2.8" fill="#FFFFFF" stroke="#9ACAE3" strokeWidth="1.2" />
          <circle cx="28" cy="31" r="3" fill="#FFFFFF" stroke="#9ACAE3" strokeWidth="1.2" />
        </g>
      )}

      {kind === 'generic' && (
        <g>
          <path d="M27 36H73L69 79H31L27 36Z" fill="#DCE5DF" stroke="#9EB2A5" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M39 36V31C39 24.9 43.9 20 50 20C56.1 20 61 24.9 61 31V36" stroke="#5E7A69" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="50" cy="56" r="8" fill="#0B6B46" fillOpacity="0.16" />
          <path d="M46 56L49 59L55 53" stroke="#0B6B46" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
