export const PAGE_NAMES = {
  p00: '00 — Foundations & Design System',
  p01: '01 — Core Studio',
  p02: '02 — Experiences & Operations',
} as const;

export const UVI_PREFIX = '[UVI]';

export const COLORS = {
  // Brand Teal
  teal: '#147D73',
  tealHover: '#0F655D',
  tealDeep: '#0B4A44',
  tealSoft: '#E7F3F1',
  tealTint: '#CBE5E1',

  // Accent Lime
  lime: '#9CCB48',
  limeDark: '#6F9928',
  limeSoft: '#F0F7E4',
  limeBorder: '#D4E7AF',

  // Dark Forest Sidebar
  forest: '#15231F',
  forestElevated: '#1C2F2A',
  forestHover: '#233A34',
  forestBorder: '#2A423B',
  forestText: '#EBF1EE',
  forestMuted: '#94ACA5',

  // Light Surfaces & Neutrals
  canvas: '#F4F6F2',
  surface: '#FFFFFF',
  surfaceSub: '#F9FAF8',
  surfaceMuted: '#EEF1EC',
  border: '#DDE3DC',
  borderStrong: '#C5CFC4',

  // Ink / Text
  ink: '#15231F',
  inkSecondary: '#43544E',
  inkMuted: '#647670',
  inkSubtle: '#859690',
  white: '#FFFFFF',

  // Semantic Status
  live: '#1B8E5A',
  liveSoft: '#E6F5EE',
  liveBorder: '#B9E2CE',

  warning: '#C47A14',
  warningSoft: '#FDF3E3',
  warningBorder: '#F2D5A5',

  error: '#C63D38',
  errorSoft: '#FCECEB',
  errorBorder: '#F0BFBC',

  info: '#246BCE',
  infoSoft: '#EAF2FD',
  infoBorder: '#BBD6F8',

  purple: '#6B58B8',
  purpleSoft: '#F1EEFC',
  purpleBorder: '#D2C8F2',

  // Data Visualisation & CV Overlay Colors
  cvPerson: '#147D73',
  cvHand: '#6F9928',
  cvPose: '#246BCE',
  cvObject: '#C47A14',
  cvZone: '#6B58B8',
  cvTrajectory: '#0D9488',
  cvAlert: '#D95F3B',

  // Dark Camera Viewport Base
  stageBg: '#1C2623',
  stageSurface: '#24312D',
  stageBorder: '#32423D',
} as const;

export const LAYOUT = {
  desktopW: 1440,
  desktopH: 1000,
  sidebarW: 240,
  headerH: 64,
  narrowW: 1024,
  tabletW: 768,
  tabletH: 1024,
  artboardGapX: 80,
  artboardGapY: 88,
  sectionPadX: 56,
  sectionPadY: 56,
} as const;

export const SPACING = {
  s0: 0,
  s2: 2,
  s4: 4,
  s8: 8,
  s12: 12,
  s16: 16,
  s20: 20,
  s24: 24,
  s32: 32,
  s40: 40,
  s48: 48,
  s64: 64,
} as const;

export const RADIUS = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  x2: 16,
  x3: 20,
  full: 9999,
} as const;

export type TypeRole =
  | 'displayXL'
  | 'headingLG'
  | 'headingMD'
  | 'headingSM'
  | 'title'
  | 'body'
  | 'bodyMedium'
  | 'bodySemi'
  | 'caption'
  | 'captionMedium'
  | 'micro'
  | 'metricXL'
  | 'metricMD'
  | 'mono';

export interface TypeSpec {
  name: string;
  family: 'Manrope' | 'Inter';
  weight: 400 | 500 | 600 | 700;
  size: number;
  lineHeight: number;
  letterSpacing: number;
}

export const TYPE_SCALE: Record<TypeRole, TypeSpec> = {
  displayXL: { name: 'UVI/Display/XL', family: 'Manrope', weight: 700, size: 36, lineHeight: 42, letterSpacing: -0.6 },
  headingLG: { name: 'UVI/Heading/LG', family: 'Manrope', weight: 700, size: 28, lineHeight: 34, letterSpacing: -0.4 },
  headingMD: { name: 'UVI/Heading/MD', family: 'Manrope', weight: 700, size: 22, lineHeight: 28, letterSpacing: -0.3 },
  headingSM: { name: 'UVI/Heading/SM', family: 'Manrope', weight: 600, size: 18, lineHeight: 24, letterSpacing: -0.2 },
  title: { name: 'UVI/Title/Base', family: 'Manrope', weight: 600, size: 15, lineHeight: 21, letterSpacing: -0.1 },
  body: { name: 'UVI/Body/Regular', family: 'Inter', weight: 400, size: 13, lineHeight: 19, letterSpacing: 0 },
  bodyMedium: { name: 'UVI/Body/Medium', family: 'Inter', weight: 500, size: 13, lineHeight: 19, letterSpacing: 0 },
  bodySemi: { name: 'UVI/Body/SemiBold', family: 'Inter', weight: 600, size: 13, lineHeight: 19, letterSpacing: 0 },
  caption: { name: 'UVI/Caption/Regular', family: 'Inter', weight: 400, size: 12, lineHeight: 16, letterSpacing: 0 },
  captionMedium: { name: 'UVI/Caption/Medium', family: 'Inter', weight: 600, size: 12, lineHeight: 16, letterSpacing: 0.1 },
  micro: { name: 'UVI/Micro/Label', family: 'Inter', weight: 600, size: 11, lineHeight: 14, letterSpacing: 0.2 },
  metricXL: { name: 'UVI/Metric/XL', family: 'Manrope', weight: 700, size: 28, lineHeight: 32, letterSpacing: -0.5 },
  metricMD: { name: 'UVI/Metric/MD', family: 'Manrope', weight: 700, size: 20, lineHeight: 24, letterSpacing: -0.3 },
  mono: { name: 'UVI/Data/Code', family: 'Inter', weight: 500, size: 11, lineHeight: 16, letterSpacing: 0.1 },
};

export interface ColorTokenDef {
  varName: string;
  styleName: string;
  hex: string;
  group: string;
  desc: string;
}

export const COLOR_TOKENS: ColorTokenDef[] = [
  { varName: 'brand/teal', styleName: 'UVI/Brand/Teal', hex: COLORS.teal, group: 'Brand', desc: 'Primary action, active nav & brand anchor' },
  { varName: 'brand/teal-hover', styleName: 'UVI/Brand/Teal Hover', hex: COLORS.tealHover, group: 'Brand', desc: 'Hover/pressed state for primary actions' },
  { varName: 'brand/teal-deep', styleName: 'UVI/Brand/Teal Deep', hex: COLORS.tealDeep, group: 'Brand', desc: 'High-contrast teal accents' },
  { varName: 'brand/teal-soft', styleName: 'UVI/Brand/Teal Soft', hex: COLORS.tealSoft, group: 'Brand', desc: 'Soft tint for active cards & info pills' },
  { varName: 'brand/teal-tint', styleName: 'UVI/Brand/Teal Tint', hex: COLORS.tealTint, group: 'Brand', desc: 'Borders on teal-tinted chips' },
  { varName: 'accent/lime', styleName: 'UVI/Accent/Lime', hex: COLORS.lime, group: 'Accent', desc: 'Secondary visual highlight & CV landmarks' },
  { varName: 'accent/lime-dark', styleName: 'UVI/Accent/Lime Dark', hex: COLORS.limeDark, group: 'Accent', desc: 'Accessible text/stroke lime on white' },
  { varName: 'accent/lime-soft', styleName: 'UVI/Accent/Lime Soft', hex: COLORS.limeSoft, group: 'Accent', desc: 'Subtle lime surface wash' },
  { varName: 'accent/lime-border', styleName: 'UVI/Accent/Lime Border', hex: COLORS.limeBorder, group: 'Accent', desc: 'Border for lime badges' },
  { varName: 'sidebar/forest', styleName: 'UVI/Sidebar/Forest', hex: COLORS.forest, group: 'Sidebar', desc: 'Primary 240px left navigation background' },
  { varName: 'sidebar/elevated', styleName: 'UVI/Sidebar/Elevated', hex: COLORS.forestElevated, group: 'Sidebar', desc: 'Embedded status & privacy card' },
  { varName: 'sidebar/hover', styleName: 'UVI/Sidebar/Hover', hex: COLORS.forestHover, group: 'Sidebar', desc: 'Nav item hover fill' },
  { varName: 'sidebar/border', styleName: 'UVI/Sidebar/Border', hex: COLORS.forestBorder, group: 'Sidebar', desc: 'Subtle divider inside sidebar' },
  { varName: 'surface/canvas', styleName: 'UVI/Surface/Canvas', hex: COLORS.canvas, group: 'Surface', desc: 'Main light-first workspace background' },
  { varName: 'surface/card', styleName: 'UVI/Surface/Card', hex: COLORS.surface, group: 'Surface', desc: 'Cards, panels, header & dialogs' },
  { varName: 'surface/subtle', styleName: 'UVI/Surface/Subtle', hex: COLORS.surfaceSub, group: 'Surface', desc: 'Secondary panel & table header wash' },
  { varName: 'surface/muted', styleName: 'UVI/Surface/Muted', hex: COLORS.surfaceMuted, group: 'Surface', desc: 'Neutral chips & skeleton placeholders' },
  { varName: 'border/default', styleName: 'UVI/Border/Default', hex: COLORS.border, group: 'Border', desc: 'Standard hairline card & row border' },
  { varName: 'border/strong', styleName: 'UVI/Border/Strong', hex: COLORS.borderStrong, group: 'Border', desc: 'Input borders & emphasized dividers' },
  { varName: 'text/primary', styleName: 'UVI/Text/Primary', hex: COLORS.ink, group: 'Text', desc: 'Headings & primary content' },
  { varName: 'text/secondary', styleName: 'UVI/Text/Secondary', hex: COLORS.inkSecondary, group: 'Text', desc: 'Descriptions & secondary metrics' },
  { varName: 'text/muted', styleName: 'UVI/Text/Muted', hex: COLORS.inkMuted, group: 'Text', desc: 'Captions, metadata & timestamps' },
  { varName: 'text/subtle', styleName: 'UVI/Text/Subtle', hex: COLORS.inkSubtle, group: 'Text', desc: 'Placeholders & disabled labels' },
  { varName: 'status/live', styleName: 'UVI/Status/Live', hex: COLORS.live, group: 'Status', desc: 'Active camera streaming & verified pass/ready state (never on paused/error/offline)' },
  { varName: 'status/live-soft', styleName: 'UVI/Status/Live Soft', hex: COLORS.liveSoft, group: 'Status', desc: 'Live badge background tint' },
  { varName: 'status/warning', styleName: 'UVI/Status/Warning', hex: COLORS.warning, group: 'Status', desc: 'Paused, overloaded, sample data, caution' },
  { varName: 'status/warning-soft', styleName: 'UVI/Status/Warning Soft', hex: COLORS.warningSoft, group: 'Status', desc: 'Warning badge & banner background' },
  { varName: 'status/error', styleName: 'UVI/Status/Error', hex: COLORS.error, group: 'Status', desc: 'Stop All, unavailable camera, rule error' },
  { varName: 'status/error-soft', styleName: 'UVI/Status/Error Soft', hex: COLORS.errorSoft, group: 'Status', desc: 'Error badge & alert background' },
  { varName: 'status/info', styleName: 'UVI/Status/Info', hex: COLORS.info, group: 'Status', desc: 'Evidence refs, pose overlay, info' },
  { varName: 'status/info-soft', styleName: 'UVI/Status/Info Soft', hex: COLORS.infoSoft, group: 'Status', desc: 'Info chip & banner fill' },
  { varName: 'status/phase-gated', styleName: 'UVI/Status/Phase Gated', hex: COLORS.purple, group: 'Status', desc: 'Phase-gated capabilities (e.g. P16 RTSP)' },
  { varName: 'status/phase-gated-soft', styleName: 'UVI/Status/Phase Gated Soft', hex: COLORS.purpleSoft, group: 'Status', desc: 'Phase-gated badge fill' },
];

export const SAMPLE_DISCLAIMER = 'Sample data · Illustrative values';
export const PRIVACY_PILL_TEXT = 'Raw Video Not Saved by Default';
export const ANON_TRACK_NOTE = 'Temporary anonymous session tracks · No facial matching';
