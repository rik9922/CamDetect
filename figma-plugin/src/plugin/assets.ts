import { COLORS, RADIUS } from './tokens';
import { badge, card, circle, frame, importSvg, rect, text } from './figma-kit';

export function uviMarkSvg(primary: string = COLORS.teal, accent: string = COLORS.lime, inner: string = '#FFFFFF', size = 32): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="${size}" height="${size}">
    <path d="M18 2L31.5 9.8V26.2L18 34L4.5 26.2V9.8L18 2Z" fill="${primary}"/>
    <path d="M7.5 18C10.5 12.6 14 10.6 18 10.6C22 10.6 25.5 12.6 28.5 18C25.5 23.4 22 25.4 18 25.4C14 25.4 10.5 23.4 7.5 18Z" fill="${inner}" opacity="0.96"/>
    <circle cx="18" cy="18" r="5.2" fill="${primary}"/>
    <circle cx="18" cy="18" r="2.4" fill="${accent}"/>
    <circle cx="20.2" cy="15.8" r="1.2" fill="${inner}"/>
  </svg>`;
}

export const ICON_NAMES = [
  'overview',
  'camera',
  'camera-off',
  'live',
  'play',
  'pause',
  'stop',
  'refresh',
  'settings',
  'shield',
  'lock',
  'eye',
  'eye-off',
  'hand',
  'pose',
  'motion',
  'user-track',
  'object-box',
  'environment',
  'sparkles',
  'timeline',
  'analytics',
  'heatmap',
  'trajectory',
  'cpu',
  'memory',
  'model',
  'automation',
  'experience',
  'warning',
  'error',
  'check',
  'info',
  'download',
  'trash',
  'export',
  'search',
  'filter',
  'close',
  'chevron-right',
  'menu',
  'expand',
  'wifi-off',
  'layers',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

const ICON_BODY: Record<IconName, string> = {
  overview: `<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>`,
  camera: `<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10.5L21 7.8V16.2L16 13.5Z"/>`,
  'camera-off': `<path d="M3 3L21 21"/><path d="M10.5 7H14A2 2 0 0 1 16 9V11.5"/><path d="M16 10.5L21 7.8V16.2L18 14.5"/><path d="M15.5 17H5A2 2 0 0 1 3 15V9A2 2 0 0 1 5 7H6.5"/>`,
  live: `<circle cx="12" cy="12" r="3"/><path d="M7.5 7.5A6.5 6.5 0 0 0 7.5 16.5"/><path d="M16.5 7.5A6.5 6.5 0 0 1 16.5 16.5"/><path d="M4.5 4.5A10.5 10.5 0 0 0 4.5 19.5"/><path d="M19.5 4.5A10.5 10.5 0 0 1 19.5 19.5"/>`,
  play: `<path d="M7 5L19 12L7 19V5Z"/>`,
  pause: `<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>`,
  stop: `<rect x="6" y="6" width="12" height="12" rx="2"/>`,
  refresh: `<path d="M20 12A8 8 0 1 1 17.5 6.2"/><path d="M20 4V9H15"/>`,
  settings: `<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8V5.2M12 18.8V21.2M4.8 4.8L6.5 6.5M17.5 17.5L19.2 19.2M2.8 12H5.2M18.8 12H21.2M4.8 19.2L6.5 17.5M17.5 6.5L19.2 4.8"/>`,
  shield: `<path d="M12 3L19.5 6.2V11.8C19.5 16.6 16.3 20.1 12 21.5C7.7 20.1 4.5 16.6 4.5 11.8V6.2L12 3Z"/><path d="M9 12.2L11.2 14.4L15.4 9.8"/>`,
  lock: `<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5"/>`,
  eye: `<path d="M2.5 12C5 7.5 8.5 5.5 12 5.5C15.5 5.5 19 7.5 21.5 12C19 16.5 15.5 18.5 12 18.5C8.5 18.5 5 16.5 2.5 12Z"/><circle cx="12" cy="12" r="3"/>`,
  'eye-off': `<path d="M3 3L21 21"/><path d="M10.5 6C11 5.9 11.5 5.8 12 5.8C15.5 5.8 19 7.8 21.5 12C20.5 13.8 19.3 15.2 18 16.2"/><path d="M14.2 14.2A3 3 0 0 1 9.8 9.8"/><path d="M6.2 7.8C4.8 8.9 3.6 10.3 2.5 12C5 16.2 8.5 18.2 12 18.2C13.3 18.2 14.6 17.9 15.8 17.4"/>`,
  hand: `<path d="M8 12V6.5A1.5 1.5 0 0 1 11 6.5V11"/><path d="M11 11V4.8A1.5 1.5 0 0 1 14 4.8V11"/><path d="M14 11V6.2A1.5 1.5 0 0 1 17 6.2V13.5C17 17.5 14.8 20.5 11.2 20.5C8.2 20.5 6 18.4 5.2 15.2L4.2 11.8A1.4 1.4 0 0 1 6.9 11L8 13"/>`,
  pose: `<circle cx="12" cy="5.2" r="2.2"/><path d="M12 7.6V14.2"/><path d="M6.5 10.2L12 9.4L17.5 10.2"/><path d="M12 14.2L8.5 20.2"/><path d="M12 14.2L15.5 20.2"/>`,
  motion: `<path d="M4 16L8.5 11.5L12.5 14.5L19.5 7.5"/><path d="M15 7.5H19.5V12"/>`,
  'user-track': `<circle cx="12" cy="8.2" r="3"/><path d="M6.5 19A5.5 5.5 0 0 1 17.5 19"/><path d="M3 6V3H6M18 3H21V6M21 18V21H18M6 21H3V18"/>`,
  'object-box': `<path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"/><path d="M4 7.5L12 12L20 7.5"/><path d="M12 12V21"/>`,
  environment: `<circle cx="12" cy="12" r="4"/><path d="M12 2.8V5M12 19V21.2M4.8 4.8L6.4 6.4M17.6 17.6L19.2 19.2M2.8 12H5M19 12H21.2M4.8 19.2L6.4 17.6M17.6 6.4L19.2 4.8"/>`,
  sparkles: `<path d="M12 3L14.2 9.8L21 12L14.2 14.2L12 21L9.8 14.2L3 12L9.8 9.8L12 3Z"/>`,
  timeline: `<circle cx="6" cy="7" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="6" cy="17" r="2"/><path d="M11 7H20M11 12H18M11 17H16"/>`,
  analytics: `<path d="M4 19.5H20"/><rect x="6" y="11" width="3" height="6" rx="0.8"/><rect x="10.8" y="7" width="3" height="10" rx="0.8"/><rect x="15.6" y="9.5" width="3" height="7.5" rx="0.8"/>`,
  heatmap: `<circle cx="9" cy="10" r="4.5"/><circle cx="15.5" cy="13.5" r="4"/><circle cx="12" cy="15.5" r="2.2"/>`,
  trajectory: `<circle cx="5.5" cy="17.5" r="2"/><circle cx="18.5" cy="6.5" r="2"/><path d="M7.5 16.5C11 15 10 9.5 16.5 7.5" stroke-dasharray="2.5 2"/>`,
  cpu: `<rect x="7" y="7" width="10" height="10" rx="1.8"/><rect x="10" y="10" width="4" height="4" rx="0.6"/><path d="M9.5 3.5V7M14.5 3.5V7M9.5 17V20.5M14.5 17V20.5M3.5 9.5H7M3.5 14.5H7M17 9.5H20.5M17 14.5H20.5"/>`,
  memory: `<rect x="3" y="7.5" width="18" height="9" rx="1.5"/><path d="M7 16.5V19M12 16.5V19M17 16.5V19M7.5 10.5V13.5M12 10.5V13.5M16.5 10.5V13.5"/>`,
  model: `<path d="M12 3.2L19.8 7.6V16.4L12 20.8L4.2 16.4V7.6L12 3.2Z"/><path d="M12 3.2V20.8M4.2 7.6L19.8 16.4M19.8 7.6L4.2 16.4" opacity="0.55"/>`,
  automation: `<path d="M13 2.5L5.5 13H11.5L10.5 21.5L18.5 10.5H12.5L13 2.5Z"/>`,
  experience: `<rect x="3" y="7" width="18" height="10.5" rx="4.5"/><path d="M8 10.5V14.5M6 12.5H10"/><circle cx="15.5" cy="11.2" r="0.9"/><circle cx="17.5" cy="13.2" r="0.9"/>`,
  warning: `<path d="M12 3.5L21 19.5H3L12 3.5Z"/><path d="M12 9.5V13.8M12 16.6V16.9"/>`,
  error: `<circle cx="12" cy="12" r="9"/><path d="M9 9L15 15M15 9L9 15"/>`,
  check: `<circle cx="12" cy="12" r="9"/><path d="M8.5 12.2L11 14.7L15.8 9.6"/>`,
  info: `<circle cx="12" cy="12" r="9"/><path d="M12 11V16.2M12 7.8V8.1"/>`,
  download: `<path d="M12 4V15"/><path d="M7.5 10.8L12 15.3L16.5 10.8"/><path d="M4.5 19H19.5"/>`,
  trash: `<path d="M4.5 6.8H19.5"/><path d="M9 6.8V4.6H15V6.8"/><path d="M6.8 6.8L7.6 19.5H16.4L17.2 6.8"/><path d="M10.2 10.5V16M13.8 10.5V16"/>`,
  export: `<path d="M12 15V4"/><path d="M7.5 8.2L12 3.7L16.5 8.2"/><path d="M4.5 14V19.2H19.5V14"/>`,
  search: `<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.6 15.6L20.2 20.2"/>`,
  filter: `<path d="M4 6H20L14 12.8V18.2L10 19.8V12.8L4 6Z"/>`,
  close: `<path d="M6 6L18 18M18 6L6 18"/>`,
  'chevron-right': `<path d="M9 6L15 12L9 18"/>`,
  menu: `<path d="M4 7H20M4 12H20M4 17H20"/>`,
  expand: `<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/>`,
  'wifi-off': `<path d="M3 3L21 21"/><path d="M8.5 15.5A5.5 5.5 0 0 1 15.5 15.5"/><path d="M5 12A10.2 10.2 0 0 1 11 9.1M15.8 9.9A10.2 10.2 0 0 1 19 12"/><circle cx="12" cy="18.6" r="1.2"/>`,
  layers: `<path d="M12 3.5L21 8.5L12 13.5L3 8.5L12 3.5Z"/><path d="M3 13L12 18L21 13"/><path d="M3 17L12 22L21 17"/>`,
};

export function iconSvg(name: IconName, color: string = COLORS.ink, size = 18): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_BODY[name]}</svg>`;
}

export function icon(name: IconName, color: string = COLORS.ink, size = 18): FrameNode {
  return importSvg(iconSvg(name, color, size), `Icon / ${name}`, size, size);
}

/**
 * Editorial flat-vector camera scenes (no raster/base64, 100% editable Figma vectors).
 */
export function cameraSceneSvg(variant: 'studio' | 'living' | 'workshop' | 'lowlight' = 'studio', w = 640, h = 360): string {
  if (variant === 'living') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="${w}" height="${h}">
      <rect width="640" height="360" fill="#DDE4DC"/>
      <rect y="245" width="640" height="115" fill="#C4B9A8"/>
      <rect x="44" y="42" width="176" height="150" rx="6" fill="#EAF2F4" stroke="#F8FAF8" stroke-width="8"/>
      <line x1="132" y1="42" x2="132" y2="192" stroke="#F8FAF8" stroke-width="5"/>
      <rect x="420" y="70" width="150" height="92" rx="4" fill="#ECEEE8" stroke="#9AA59C" stroke-width="4"/>
      <circle cx="495" cy="116" r="24" fill="#B5CEC9"/>
      <rect x="200" y="196" width="230" height="68" rx="14" fill="#6F8C84"/>
      <rect x="190" y="232" width="250" height="44" rx="10" fill="#5B756E"/>
      <rect x="206" y="274" width="12" height="18" fill="#4B4339"/>
      <rect x="412" y="274" width="12" height="18" fill="#4B4339"/>
      <rect x="498" y="220" width="46" height="58" rx="6" fill="#C89E7A"/>
      <ellipse cx="521" cy="202" rx="28" ry="24" fill="#4D7E5C"/>
      <ellipse cx="504" cy="190" rx="16" ry="20" fill="#5E956D"/>
      <circle cx="315" cy="166" r="24" fill="#2F3B37"/>
      <rect x="285" y="192" width="60" height="72" rx="22" fill="#3B544E"/>
    </svg>`;
  }
  if (variant === 'workshop') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="${w}" height="${h}">
      <rect width="640" height="360" fill="#D8DDD8"/>
      <rect y="232" width="640" height="128" fill="#9FA59F"/>
      <rect x="60" y="48" width="520" height="118" rx="4" fill="#C6CCC7" stroke="#AEB6AF" stroke-width="2"/>
      <rect x="90" y="68" width="76" height="14" rx="3" fill="#7D8C85"/>
      <rect x="180" y="68" width="54" height="56" rx="4" fill="#E3E6E2"/>
      <rect x="420" y="72" width="126" height="76" rx="6" fill="#B5BDB7"/>
      <rect x="86" y="206" width="468" height="26" rx="4" fill="#7A6B5D"/>
      <rect x="116" y="232" width="22" height="92" fill="#524941"/>
      <rect x="502" y="232" width="22" height="92" fill="#524941"/>
      <rect x="180" y="176" width="64" height="30" rx="4" fill="#2D6A62"/>
      <rect x="372" y="168" width="56" height="38" rx="4" fill="#C47A14"/>
      <rect x="442" y="186" width="28" height="20" rx="3" fill="#465A54"/>
      <circle cx="305" cy="146" r="24" fill="#32413C"/>
      <rect x="275" y="172" width="60" height="84" rx="20" fill="#234843"/>
    </svg>`;
  }
  if (variant === 'lowlight') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="${w}" height="${h}">
      <rect width="640" height="360" fill="#1F2926"/>
      <rect y="250" width="640" height="110" fill="#161E1C"/>
      <rect x="70" y="54" width="160" height="122" rx="4" fill="#283531" stroke="#364641" stroke-width="4"/>
      <circle cx="480" cy="96" r="72" fill="#324A42" opacity="0.5"/>
      <rect x="466" y="106" width="28" height="96" rx="4" fill="#2C3B36"/>
      <rect x="442" y="200" width="76" height="12" rx="4" fill="#3A4B45"/>
      <rect x="120" y="220" width="380" height="18" rx="4" fill="#2A3431"/>
      <rect x="176" y="178" width="84" height="44" rx="4" fill="#31413C"/>
      <circle cx="326" cy="158" r="25" fill="#40524C"/>
      <rect x="292" y="186" width="68" height="88" rx="22" fill="#2F3F3A"/>
    </svg>`;
  }
  // Default: bright light-first desk studio
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="${w}" height="${h}">
    <rect width="640" height="360" fill="#E3E8E2"/>
    <rect x="0" y="264" width="640" height="96" fill="#D2D8D1"/>
    <rect x="38" y="34" width="150" height="156" rx="6" fill="#F2F6F4" stroke="#FFFFFF" stroke-width="6"/>
    <line x1="113" y1="34" x2="113" y2="190" stroke="#FFFFFF" stroke-width="4"/>
    <line x1="38" y1="112" x2="188" y2="112" stroke="#FFFFFF" stroke-width="4"/>
    <rect x="458" y="54" width="142" height="96" rx="6" fill="#D5DDD7" stroke="#F8FAF8" stroke-width="5"/>
    <rect x="478" y="74" width="52" height="54" rx="4" fill="#B5CEC9"/>
    <rect x="542" y="88" width="38" height="40" rx="4" fill="#C7D9B4"/>
    <rect x="498" y="218" width="52" height="46" rx="6" fill="#C89E7A"/>
    <ellipse cx="524" cy="196" rx="30" ry="26" fill="#4B7F5B"/>
    <ellipse cx="508" cy="182" rx="16" ry="22" fill="#639A73"/>
    <rect x="110" y="246" width="416" height="22" rx="5" fill="#B7A38E"/>
    <rect x="140" y="268" width="16" height="68" fill="#8C7B6A"/>
    <rect x="476" y="268" width="16" height="68" fill="#8C7B6A"/>
    <rect x="166" y="206" width="84" height="40" rx="4" fill="#354641"/>
    <rect x="172" y="211" width="72" height="29" rx="2" fill="#4D6860"/>
    <rect x="150" y="244" width="116" height="6" rx="3" fill="#2A3733"/>
    <rect x="404" y="220" width="24" height="26" rx="3" fill="#FFFFFF" stroke="#C5CFC4" stroke-width="2"/>
    <path d="M428 226H434A5 5 0 0 1 434 238H428" fill="none" stroke="#C5CFC4" stroke-width="2"/>
    <circle cx="320" cy="144" r="30" fill="#2F3F3A"/>
    <path d="M276 246C276 196 294 176 320 176C346 176 364 196 364 246Z" fill="#1F5952"/>
    <path d="M354 202L386 168" stroke="#2F3F3A" stroke-width="14" stroke-linecap="round"/>
    <circle cx="394" cy="158" r="14" fill="#C9A287"/>
  </svg>`;
}

export function cameraHardwareSvg(kind: 'builtin' | 'usb' | 'replay' | 'rtsp', size = 84): string {
  if (kind === 'usb') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
      <rect x="14" y="14" width="68" height="32" rx="16" fill="#24332F"/>
      <circle cx="48" cy="30" r="11" fill="#15231F" stroke="#5A726B" stroke-width="2"/>
      <circle cx="48" cy="30" r="6" fill="#147D73"/>
      <circle cx="46" cy="28" r="2" fill="#9CCB48"/>
      <circle cx="66" cy="24" r="2.5" fill="#9CCB48"/>
      <rect x="42" y="46" width="12" height="10" fill="#3B4F49"/>
      <rect x="26" y="56" width="44" height="8" rx="4" fill="#24332F"/>
    </svg>`;
  }
  if (kind === 'replay') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
      <rect x="12" y="10" width="72" height="52" rx="8" fill="#E7F3F1" stroke="#147D73" stroke-width="2"/>
      <rect x="20" y="18" width="56" height="28" rx="4" fill="#15231F"/>
      <path d="M43 24L57 32L43 40V24Z" fill="#9CCB48"/>
      <rect x="20" y="52" width="56" height="4" rx="2" fill="#CBE5E1"/>
      <rect x="20" y="52" width="28" height="4" rx="2" fill="#147D73"/>
    </svg>`;
  }
  if (kind === 'rtsp') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
      <path d="M22 24H74C74 42 62 56 48 56C34 56 22 42 22 24Z" fill="#FFFFFF" stroke="#6B58B8" stroke-width="2"/>
      <rect x="18" y="18" width="60" height="8" rx="4" fill="#6B58B8"/>
      <circle cx="48" cy="39" r="10" fill="#15231F"/>
      <circle cx="48" cy="39" r="5" fill="#6B58B8"/>
      <circle cx="46" cy="37" r="1.8" fill="#E7E2FA"/>
    </svg>`;
  }
  // Built-in laptop camera
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
    <rect x="16" y="12" width="64" height="42" rx="4" fill="#24332F"/>
    <rect x="21" y="17" width="54" height="32" rx="2" fill="#E7F3F1"/>
    <circle cx="48" cy="14.5" r="2" fill="#9CCB48"/>
    <path d="M8 54H88L82 62H14L8 54Z" fill="#C5CFC4"/>
    <circle cx="48" cy="33" r="9" fill="#147D73" opacity="0.22"/>
    <circle cx="48" cy="33" r="4" fill="#147D73"/>
  </svg>`;
}

export function handLandmarksSvg(size = 110): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}">
    <path d="M60 100L42 84L30 68L22 54" stroke="#9CCB48" stroke-width="2.2" fill="none"/>
    <path d="M60 100L48 64L46 42L44 22" stroke="#9CCB48" stroke-width="2.2" fill="none"/>
    <path d="M60 100L60 60L60 36L60 14" stroke="#9CCB48" stroke-width="2.2" fill="none"/>
    <path d="M60 100L72 64L74 42L76 22" stroke="#9CCB48" stroke-width="2.2" fill="none"/>
    <path d="M60 100L82 72L90 54L96 38" stroke="#9CCB48" stroke-width="2.2" fill="none"/>
    <path d="M48 64L60 60L72 64L82 72" stroke="#147D73" stroke-width="1.6" stroke-dasharray="3 2" fill="none"/>
    <circle cx="60" cy="100" r="4" fill="#147D73" stroke="#FFFFFF" stroke-width="1.2"/>
    <circle cx="42" cy="84" r="3" fill="#9CCB48"/><circle cx="30" cy="68" r="3" fill="#9CCB48"/><circle cx="22" cy="54" r="3.2" fill="#FFFFFF" stroke="#6F9928" stroke-width="1.5"/>
    <circle cx="48" cy="64" r="3" fill="#9CCB48"/><circle cx="46" cy="42" r="3" fill="#9CCB48"/><circle cx="44" cy="22" r="3.2" fill="#FFFFFF" stroke="#6F9928" stroke-width="1.5"/>
    <circle cx="60" cy="60" r="3" fill="#9CCB48"/><circle cx="60" cy="36" r="3" fill="#9CCB48"/><circle cx="60" cy="14" r="3.2" fill="#FFFFFF" stroke="#6F9928" stroke-width="1.5"/>
    <circle cx="72" cy="64" r="3" fill="#9CCB48"/><circle cx="74" cy="42" r="3" fill="#9CCB48"/><circle cx="76" cy="22" r="3.2" fill="#FFFFFF" stroke="#6F9928" stroke-width="1.5"/>
    <circle cx="82" cy="72" r="3" fill="#9CCB48"/><circle cx="90" cy="54" r="3" fill="#9CCB48"/><circle cx="96" cy="38" r="3.2" fill="#FFFFFF" stroke="#6F9928" stroke-width="1.5"/>
  </svg>`;
}

export function poseSkeletonSvg(size = 110): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 130" width="${size}" height="${Math.round(size * 1.18)}">
    <path d="M35 38H75M55 24V38M35 38L24 62L18 82M75 38L88 52L96 34M35 38L42 74H68L75 38M42 74L38 100L34 122M68 74L72 100L76 122" stroke="#246BCE" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <circle cx="55" cy="16" r="8" fill="#EAF2FD" stroke="#246BCE" stroke-width="2.4"/>
    <circle cx="35" cy="38" r="3.8" fill="#FFFFFF" stroke="#246BCE" stroke-width="2"/>
    <circle cx="75" cy="38" r="3.8" fill="#FFFFFF" stroke="#246BCE" stroke-width="2"/>
    <circle cx="24" cy="62" r="3.2" fill="#246BCE"/>
    <circle cx="18" cy="82" r="3.2" fill="#9CCB48"/>
    <circle cx="88" cy="52" r="3.2" fill="#246BCE"/>
    <circle cx="96" cy="34" r="3.2" fill="#9CCB48"/>
    <circle cx="42" cy="74" r="3.5" fill="#FFFFFF" stroke="#246BCE" stroke-width="2"/>
    <circle cx="68" cy="74" r="3.5" fill="#FFFFFF" stroke="#246BCE" stroke-width="2"/>
    <circle cx="38" cy="100" r="3.2" fill="#246BCE"/>
    <circle cx="72" cy="100" r="3.2" fill="#246BCE"/>
    <circle cx="34" cy="122" r="3.2" fill="#246BCE"/>
    <circle cx="76" cy="122" r="3.2" fill="#246BCE"/>
  </svg>`;
}

export function trajectorySvg(w = 220, h = 110): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 110" width="${w}" height="${h}">
    <path d="M22 86C58 84 72 48 112 52C146 55 158 26 196 24" stroke="#0D9488" stroke-width="2.6" stroke-dasharray="6 4" fill="none" stroke-linecap="round"/>
    <circle cx="22" cy="86" r="5" fill="#147D73" opacity="0.4"/>
    <circle cx="78" cy="60" r="3.5" fill="#0D9488" opacity="0.7"/>
    <circle cx="122" cy="52" r="4" fill="#0D9488" opacity="0.85"/>
    <circle cx="196" cy="24" r="6" fill="#9CCB48" stroke="#15231F" stroke-width="1.8"/>
  </svg>`;
}

export function zoneHeatmapSvg(w = 560, h = 280): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 280" width="${w}" height="${h}">
    <rect width="560" height="280" rx="10" fill="#E3E8E2"/>
    <rect x="34" y="28" width="120" height="110" fill="#F2F6F4" stroke="#FFFFFF" stroke-width="3"/>
    <rect x="92" y="190" width="376" height="24" rx="4" fill="#C4B6A6"/>
    <ellipse cx="272" cy="142" rx="112" ry="74" fill="#246BCE" opacity="0.18"/>
    <ellipse cx="282" cy="138" rx="82" ry="56" fill="#147D73" opacity="0.32"/>
    <ellipse cx="290" cy="134" rx="52" ry="38" fill="#9CCB48" opacity="0.50"/>
    <ellipse cx="294" cy="132" rx="28" ry="20" fill="#C47A14" opacity="0.62"/>
    <ellipse cx="296" cy="132" rx="14" ry="11" fill="#C63D38" opacity="0.72"/>
    <ellipse cx="178" cy="186" rx="54" ry="30" fill="#147D73" opacity="0.25"/>
    <ellipse cx="178" cy="186" rx="28" ry="16" fill="#9CCB48" opacity="0.42"/>
    <ellipse cx="408" cy="176" rx="46" ry="28" fill="#246BCE" opacity="0.22"/>
    <rect x="200" y="70" width="180" height="130" rx="6" fill="none" stroke="#6B58B8" stroke-width="2" stroke-dasharray="6 4"/>
  </svg>`;
}

export function emptyStateIllustrationSvg(
  kind: 'no-camera' | 'permission' | 'paused' | 'no-events' | 'no-model' | 'game' | 'offline' | 'privacy',
  size = 96
): string {
  const accentMap: Record<typeof kind, string> = {
    'no-camera': COLORS.error,
    permission: COLORS.info,
    paused: COLORS.warning,
    'no-events': COLORS.teal,
    'no-model': COLORS.purple,
    game: COLORS.limeDark,
    offline: COLORS.warning,
    privacy: COLORS.teal,
  };
  const ac = accentMap[kind];
  const glyphMap: Record<typeof kind, string> = {
    'no-camera': `<rect x="26" y="34" width="32" height="24" rx="5" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M58 41L70 35V57L58 51Z" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M24 24L72 72" stroke="${ac}" stroke-width="3" stroke-linecap="round"/>`,
    permission: `<rect x="30" y="28" width="36" height="40" rx="6" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><circle cx="48" cy="43" r="6" fill="${ac}" opacity="0.25"/><path d="M40 57H56" stroke="${ac}" stroke-width="2.5" stroke-linecap="round"/>`,
    paused: `<circle cx="48" cy="48" r="24" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><rect x="39" y="37" width="6" height="22" rx="2" fill="${ac}"/><rect x="51" y="37" width="6" height="22" rx="2" fill="${ac}"/>`,
    'no-events': `<rect x="26" y="28" width="44" height="40" rx="6" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M34 42H62M34 50H54M34 58H46" stroke="${ac}" stroke-width="2.4" stroke-linecap="round"/>`,
    'no-model': `<path d="M48 24L70 36V60L48 72L26 60V36L48 24Z" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M48 48V72M26 36L48 48L70 36" stroke="${ac}" stroke-width="2" stroke-dasharray="3 2"/>`,
    game: `<circle cx="48" cy="48" r="26" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><circle cx="48" cy="48" r="16" fill="none" stroke="${COLORS.lime}" stroke-width="3"/><circle cx="48" cy="48" r="6" fill="${COLORS.teal}"/>`,
    offline: `<path d="M26 44A32 32 0 0 1 70 44" fill="none" stroke="${ac}" stroke-width="2.5" stroke-linecap="round"/><path d="M35 53A19 19 0 0 1 61 53" fill="none" stroke="${ac}" stroke-width="2.5" stroke-linecap="round"/><circle cx="48" cy="64" r="3.5" fill="${ac}"/><path d="M26 26L70 70" stroke="${COLORS.error}" stroke-width="2.8" stroke-linecap="round"/>`,
    privacy: `<path d="M48 22L70 31V47C70 61 60 71 48 75C36 71 26 61 26 47V31L48 22Z" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M40 48L46 54L57 41" fill="none" stroke="${COLORS.limeDark}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}">
    <circle cx="48" cy="48" r="44" fill="#F4F6F2" stroke="#DDE3DC" stroke-width="1.5"/>
    ${glyphMap[kind]}
  </svg>`;
}

export interface StageOverlayOpts {
  w: number;
  h: number;
  scene?: 'studio' | 'living' | 'workshop' | 'lowlight';
  showPersonBox?: boolean;
  showHand?: boolean;
  showPose?: boolean;
  showObjects?: boolean;
  showZone?: boolean;
  showTrajectory?: boolean;
  showEventMarker?: boolean;
  statusText?: string;
  statusTone?: 'live' | 'warning' | 'error' | 'neutral';
  metaText?: string;
  dimmed?: boolean;
}

/**
 * Builds a complete editable camera viewport stage with layered editable CV overlays.
 */
export function buildCameraStage(opts: StageOverlayOpts): FrameNode {
  const stage = frame({
    name: 'Camera Stage',
    layout: 'NONE',
    w: opts.w,
    h: opts.h,
    fill: COLORS.stageBg,
    stroke: COLORS.borderStrong,
    radius: RADIUS.x2,
    clip: true,
  });

  const scene = importSvg(cameraSceneSvg(opts.scene ?? 'studio', opts.w, opts.h), 'Scene Vector Backdrop', opts.w, opts.h);
  if (opts.dimmed) scene.opacity = 0.45;
  stage.appendChild(scene);

  const sx = opts.w / 640;
  const sy = opts.h / 360;

  // Configured Zone polygon
  if (opts.showZone) {
    const zone = frame({
      name: 'Overlay / Zone A',
      layout: 'NONE',
      x: Math.round(92 * sx),
      y: Math.round(145 * sy),
      w: Math.round(448 * sx),
      h: Math.round(165 * sy),
      fill: null,
      stroke: COLORS.cvZone,
      strokeWeight: 2,
      radius: 8,
    });
    zone.fills = [{ type: 'SOLID', color: { r: 0x6b / 255, g: 0x58 / 255, b: 0xb8 / 255 }, opacity: 0.12 }];
    zone.dashPattern = [6, 4];
    stage.appendChild(zone);
    const zLbl = frame({
      name: 'Zone Label',
      layout: 'HORIZONTAL',
      x: Math.round(98 * sx),
      y: Math.round(150 * sy),
      pad: [2, 6],
      fill: COLORS.cvZone,
      radius: 4,
    });
    zLbl.appendChild(text('Zone A · Desk Entry (camera-rel)', 'micro', { color: COLORS.white }));
    stage.appendChild(zLbl);
  }

  // Trajectory trail (preserve 220:110 = 2:1 viewBox aspect ratio)
  if (opts.showTrajectory) {
    const tw = Math.round(210 * sx);
    const th = Math.max(24, Math.round(tw * 0.5));
    const tr = importSvg(trajectorySvg(tw, th), 'Overlay / Trajectory Trail', tw, th);
    tr.x = Math.round(115 * sx);
    tr.y = Math.round(120 * sy);
    stage.appendChild(tr);
  }

  // Object bounding boxes
  if (opts.showObjects) {
    const laptop = frame({
      name: 'Overlay / Object Laptop',
      layout: 'NONE',
      x: Math.round(152 * sx),
      y: Math.round(198 * sy),
      w: Math.round(106 * sx),
      h: Math.round(56 * sy),
      fill: null,
      stroke: COLORS.cvObject,
      strokeWeight: 2,
      radius: 4,
    });
    stage.appendChild(laptop);
    const lTag = frame({
      name: 'Tag Laptop',
      layout: 'HORIZONTAL',
      x: Math.round(152 * sx),
      y: Math.round(178 * sy),
      pad: [2, 6],
      fill: COLORS.cvObject,
      radius: 4,
    });
    lTag.appendChild(text('laptop · 0.86', 'micro', { color: COLORS.white }));
    stage.appendChild(lTag);

    const cup = frame({
      name: 'Overlay / Object Cup',
      layout: 'NONE',
      x: Math.round(398 * sx),
      y: Math.round(214 * sy),
      w: Math.round(42 * sx),
      h: Math.round(36 * sy),
      fill: null,
      stroke: COLORS.cvObject,
      strokeWeight: 2,
      radius: 4,
    });
    stage.appendChild(cup);
    const cTag = frame({
      name: 'Tag Cup',
      layout: 'HORIZONTAL',
      x: Math.round(398 * sx),
      y: Math.round(194 * sy),
      pad: [2, 6],
      fill: COLORS.cvObject,
      radius: 4,
    });
    cTag.appendChild(text('cup · 0.79', 'micro', { color: COLORS.white }));
    stage.appendChild(cTag);
  }

  // Person Bounding Box + Anonymous Track ID
  if (opts.showPersonBox) {
    const pbox = frame({
      name: 'Overlay / Anonymous Person 01',
      layout: 'NONE',
      x: Math.round(260 * sx),
      y: Math.round(102 * sy),
      w: Math.round(138 * sx),
      h: Math.round(158 * sy),
      fill: null,
      stroke: COLORS.cvPerson,
      strokeWeight: 2.5,
      radius: 6,
    });
    stage.appendChild(pbox);
    const pTag = frame({
      name: 'Track Tag',
      layout: 'HORIZONTAL',
      gap: 4,
      x: Math.round(260 * sx),
      y: Math.round(78 * sy),
      pad: [3, 8],
      fill: COLORS.cvPerson,
      radius: 4,
      crossAlign: 'CENTER',
    });
    pTag.appendChild(text('Person 01 · temp · TTL 18s', 'micro', { color: COLORS.white }));
    stage.appendChild(pTag);
  }

  // Pose Skeleton
  if (opts.showPose) {
    const pose = importSvg(poseSkeletonSvg(Math.round(96 * sx)), 'Overlay / Pose Skeleton', Math.round(96 * sx), Math.round(114 * sy));
    pose.x = Math.round(272 * sx);
    pose.y = Math.round(122 * sy);
    pose.opacity = 0.92;
    stage.appendChild(pose);
  }

  // 21-point Hand landmarks + Finger Count callout
  if (opts.showHand) {
    const hand = importSvg(handLandmarksSvg(Math.round(76 * sx)), 'Overlay / 21-pt Hand Landmarks', Math.round(76 * sx), Math.round(76 * sx));
    hand.x = Math.round(358 * sx);
    hand.y = Math.round(112 * sy);
    stage.appendChild(hand);

    const hTag = frame({
      name: 'Finger Count Callout',
      layout: 'HORIZONTAL',
      gap: 4,
      x: Math.round(418 * sx),
      y: Math.round(114 * sy),
      pad: [3, 8],
      fill: COLORS.lime,
      radius: 4,
      crossAlign: 'CENTER',
    });
    hTag.appendChild(text('5 fingers (R)', 'micro', { color: COLORS.ink }));
    stage.appendChild(hTag);
  }

  // Confirmed Event Marker
  if (opts.showEventMarker) {
    const marker = frame({
      name: 'Overlay / Confirmed Event Marker',
      layout: 'HORIZONTAL',
      gap: 6,
      x: Math.round(14),
      y: Math.round(opts.h - 42),
      pad: [5, 10],
      fill: COLORS.forest,
      stroke: COLORS.forestBorder,
      radius: RADIUS.full,
      crossAlign: 'CENTER',
    });
    marker.appendChild(circle('Evt Dot', 7, COLORS.lime));
    marker.appendChild(text('Confirmed: Open Palm Held (1.4s) · f#1842', 'micro', { color: COLORS.white }));
    stage.appendChild(marker);
  }

  // Top overlay bar (status chip left + negotiated camera meta pill right, zero manual width guessing)
  if (opts.statusText || opts.metaText) {
    const topBar = frame({
      name: 'Stage Top Overlay',
      layout: 'HORIZONTAL',
      x: 14,
      y: 14,
      w: Math.max(60, opts.w - 28),
      align: opts.statusText && opts.metaText ? 'SPACE_BETWEEN' : opts.metaText ? 'MAX' : 'MIN',
      crossAlign: 'CENTER',
      fill: null,
    });
    if (opts.statusText) {
      const tone = opts.statusTone ?? 'neutral';
      topBar.appendChild(badge(opts.statusText, tone, true, false));
    }
    if (opts.metaText) {
      const mPill = frame({
        name: 'Stage Meta Pill',
        layout: 'HORIZONTAL',
        gap: 6,
        pad: [4, 10],
        fill: COLORS.forest,
        radius: RADIUS.full,
        opacity: 0.9,
        crossAlign: 'CENTER',
      });
      mPill.appendChild(text(opts.metaText, 'micro', { color: COLORS.forestText }));
      topBar.appendChild(mPill);
    }
    stage.appendChild(topBar);
  }

  return stage;
}

export function buildOverlayLegend(w: number): FrameNode {
  const c = card({ name: 'Overlay Legend', w, pad: 14, gap: 10 });
  c.appendChild(text('CV Overlay Legend & Confidence Semantics', 'captionMedium', { color: COLORS.ink }));
  const items: Array<[string, string, string]> = [
    [COLORS.cvPerson, 'Person Track', 'Temporary anonymous session ID (expires on stop)'],
    [COLORS.cvHand, 'Hand Landmarks', '21-pt skeleton · smoothed finger count'],
    [COLORS.cvPose, 'Pose Skeleton', 'Observable joint angles · non-diagnostic'],
    [COLORS.cvObject, 'Object Box', 'Detector score (uncalibrated, task-specific)'],
    [COLORS.cvZone, 'Zone Polygon', 'Camera-relative ROI (no physical meters)'],
    [COLORS.cvTrajectory, 'Trajectory', 'Bounded motion path within single camera'],
  ];
  for (const [col, title, desc] of items) {
    const row = frame({ name: title, layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER', w: w - 28 });
    row.appendChild(rect('Swatch', 12, 12, col, 3));
    row.appendChild(text(`${title}: `, 'micro', { color: COLORS.ink }));
    row.appendChild(text(desc, 'caption', { color: COLORS.inkMuted, width: w - 165 }));
    c.appendChild(row);
  }
  return c;
}
