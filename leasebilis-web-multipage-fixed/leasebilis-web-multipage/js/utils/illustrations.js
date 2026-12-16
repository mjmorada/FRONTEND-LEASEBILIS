export function getBrandLogoSVG() {
  return `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V10.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
      <path d="M9 21V13H15V21" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
    </svg>
  `;
}

export function getHeroIllustrationSVG() {
  return `
    <svg viewBox="0 0 420 260" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Modern residential buildings">
      <rect width="420" height="260" rx="16" fill="#0F2D21"/>
      <circle cx="345" cy="58" r="28" fill="#277355" fill-opacity="0.45"/>
      <rect x="34" y="90" width="96" height="140" rx="8" fill="#1E5942"/>
      <rect x="48" y="108" width="22" height="22" rx="4" fill="#A7D7C2"/>
      <rect x="84" y="108" width="22" height="22" rx="4" fill="#A7D7C2"/>
      <rect x="48" y="144" width="22" height="22" rx="4" fill="#A7D7C2"/>
      <rect x="84" y="144" width="22" height="22" rx="4" fill="#E6F2EC"/>
      <rect x="66" y="192" width="32" height="38" rx="4" fill="#0D261C"/>

      <rect x="148" y="48" width="132" height="182" rx="10" fill="#E6F2EC"/>
      <rect x="166" y="70" width="36" height="28" rx="5" fill="#164432"/>
      <rect x="218" y="70" width="36" height="28" rx="5" fill="#164432"/>
      <rect x="166" y="112" width="36" height="28" rx="5" fill="#277355"/>
      <rect x="218" y="112" width="36" height="28" rx="5" fill="#164432"/>
      <rect x="166" y="154" width="88" height="20" rx="4" fill="#C2CFC8"/>
      <rect x="194" y="186" width="40" height="44" rx="5" fill="#133628"/>

      <rect x="296" y="112" width="90" height="118" rx="8" fill="#277355"/>
      <rect x="312" y="130" width="24" height="22" rx="4" fill="#E6F2EC"/>
      <rect x="346" y="130" width="24" height="22" rx="4" fill="#E6F2EC"/>
      <rect x="312" y="164" width="58" height="18" rx="4" fill="#A7D7C2"/>
      <rect x="20" y="228" width="380" height="10" rx="5" fill="#164432"/>
    </svg>
  `;
}

export function getPropertySVG(variant = 'condo') {
  const palettes = {
    condo: { bg: '#E6F2EC', primary: '#164432', accent: '#277355', window: '#FFFFFF' },
    apartment: { bg: '#EDF4F0', primary: '#1E5942', accent: '#3B8A68', window: '#F2F8F5' },
    townhouse: { bg: '#EBF2EE', primary: '#133628', accent: '#2E7D5B', window: '#FFFFFF' },
    studio: { bg: '#E8F1EC', primary: '#1A4D38', accent: '#4A9C79', window: '#FFFFFF' }
  };
  const p = palettes[variant] || palettes.condo;

  return `
    <svg viewBox="0 0 360 190" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
      <rect width="360" height="190" fill="${p.bg}"/>
      <circle cx="300" cy="42" r="24" fill="${p.accent}" fill-opacity="0.18"/>
      <rect x="44" y="66" width="92" height="104" rx="6" fill="${p.accent}" fill-opacity="0.35"/>
      <rect x="114" y="34" width="136" height="136" rx="8" fill="${p.primary}"/>
      <rect x="132" y="54" width="28" height="22" rx="4" fill="${p.window}"/>
      <rect x="168" y="54" width="28" height="22" rx="4" fill="${p.window}"/>
      <rect x="204" y="54" width="28" height="22" rx="4" fill="${p.window}"/>
      <rect x="132" y="88" width="28" height="22" rx="4" fill="${p.window}"/>
      <rect x="168" y="88" width="28" height="22" rx="4" fill="${p.accent}"/>
      <rect x="204" y="88" width="28" height="22" rx="4" fill="${p.window}"/>
      <rect x="166" y="130" width="32" height="40" rx="4" fill="${p.bg}"/>
      <rect x="262" y="84" width="58" height="86" rx="6" fill="${p.accent}" fill-opacity="0.45"/>
      <rect x="20" y="168" width="320" height="8" rx="4" fill="${p.primary}" fill-opacity="0.22"/>
    </svg>
  `;
}
