import { COLORS, LAYOUT, PRIVACY_PILL_TEXT, RADIUS, SAMPLE_DISCLAIMER } from './tokens';
import { badge, button, circle, divider, frame, importSvg, rect, text } from './figma-kit';
import { icon, uviMarkSvg, type IconName } from './assets';
import type { NavSectionId, PageBuildContext, ScreenKey } from './types';

interface NavItemDef {
  id: NavSectionId;
  label: string;
  icon: IconName;
  pageGroup: 'p01' | 'p02';
  target: ScreenKey;
}

const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: 'CORE STUDIO',
    items: [
      { id: 'overview', label: 'Overview', icon: 'overview', pageGroup: 'p01', target: 'overview' },
      { id: 'live', label: 'Live Studio', icon: 'live', pageGroup: 'p01', target: 'live-default' },
      { id: 'cameras', label: 'Cameras', icon: 'camera', pageGroup: 'p01', target: 'cam-setup' },
      { id: 'modules', label: 'Modules', icon: 'layers', pageGroup: 'p01', target: 'mod-catalogue' },
      { id: 'events', label: 'Events & Timeline', icon: 'timeline', pageGroup: 'p01', target: 'events-timeline' },
      { id: 'ai', label: 'AI Companion', icon: 'sparkles', pageGroup: 'p01', target: 'ai-workspace' },
    ],
  },
  {
    title: 'EXPERIENCES & OPS',
    items: [
      { id: 'experiences', label: 'Experiences', icon: 'experience', pageGroup: 'p02', target: 'exp-gallery' },
      { id: 'automations', label: 'Automations', icon: 'automation', pageGroup: 'p02', target: 'auto-overview' },
      { id: 'analytics', label: 'Analytics', icon: 'analytics', pageGroup: 'p02', target: 'ana-overview' },
      { id: 'models', label: 'Models', icon: 'model', pageGroup: 'p02', target: 'mdl-catalogue' },
      { id: 'runtime', label: 'Runtime', icon: 'cpu', pageGroup: 'p02', target: 'run-overview' },
      { id: 'privacy', label: 'Privacy & Security', icon: 'shield', pageGroup: 'p02', target: 'priv-centre' },
      { id: 'settings', label: 'Settings', icon: 'settings', pageGroup: 'p02', target: 'set-general' },
    ],
  },
];

export interface DesktopShellOpts {
  name: string;
  screenKey: ScreenKey;
  pageGroup: 'p01' | 'p02';
  activeNav: NavSectionId;
  headerTitle: string;
  headerSubtitle?: string;
  headerStatusText?: string;
  headerStatusTone?: 'live' | 'warning' | 'error' | 'teal' | 'purple' | 'neutral';
  showSampleBadge?: boolean;
  runtimeStatusLabel?: string;
  runtimeStatusColor?: string;
  x: number;
  y: number;
}

export interface DesktopShellResult {
  artboard: FrameNode;
  content: FrameNode;
  contentW: number;
  contentH: number;
  stopButton: FrameNode | InstanceNode;
}

export function buildDesktopShell(ctx: PageBuildContext, opts: DesktopShellOpts): DesktopShellResult {
  const artboard = frame({
    name: opts.name,
    layout: 'HORIZONTAL',
    x: opts.x,
    y: opts.y,
    w: LAYOUT.desktopW,
    h: LAYOUT.desktopH,
    fill: COLORS.canvas,
    clip: true,
    shadow: 'float',
  });

  // 240px Dark Forest Sidebar
  const sidebar = frame({
    name: 'Sidebar (240px)',
    layout: 'VERTICAL',
    w: LAYOUT.sidebarW,
    h: LAYOUT.desktopH,
    fill: COLORS.forest,
    pad: [18, 14, 16, 14],
    align: 'SPACE_BETWEEN',
  });

  const sbTop = frame({ name: 'Sidebar Top', layout: 'VERTICAL', w: 212, gap: 18 });

  // Brand lockup
  const brand = frame({
    name: 'Brand Lockup',
    layout: 'HORIZONTAL',
    w: 212,
    gap: 10,
    pad: [4, 6],
    crossAlign: 'CENTER',
  });
  brand.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 30), 'UVI Mark', 30, 30));
  const brandText = frame({ name: 'Brand Text', layout: 'VERTICAL', gap: 1 });
  brandText.appendChild(text('UVI Studio', 'title', { color: COLORS.white }));
  brandText.appendChild(text('Local Visual Intelligence', 'micro', { color: COLORS.forestMuted }));
  brand.appendChild(brandText);
  sbTop.appendChild(brand);

  sbTop.appendChild(divider(212, COLORS.forestBorder));

  // Nav groups
  for (const grp of NAV_GROUPS) {
    const gFrame = frame({ name: `Nav Group / ${grp.title}`, layout: 'VERTICAL', w: 212, gap: 3 });
    const gLbl = frame({ name: 'Group Label', layout: 'HORIZONTAL', pad: [2, 8, 4, 8] });
    gLbl.appendChild(text(grp.title, 'micro', { color: COLORS.forestMuted }));
    gFrame.appendChild(gLbl);

    for (const item of grp.items) {
      const isActive = item.id === opts.activeNav;
      const row = frame({
        name: `Nav / ${item.label}`,
        layout: 'HORIZONTAL',
        w: 212,
        h: 36,
        pad: [0, 10],
        gap: 10,
        fill: isActive ? COLORS.teal : null,
        radius: RADIUS.md,
        crossAlign: 'CENTER',
      });
      row.appendChild(icon(item.icon, isActive ? COLORS.white : COLORS.forestMuted, 16));
      row.appendChild(text(item.label, isActive ? 'captionMedium' : 'caption', { color: isActive ? COLORS.white : COLORS.forestText }));
      gFrame.appendChild(row);

      // Wire ONLY same-page navigation links to guarantee valid Figma prototype links
      if (item.pageGroup === opts.pageGroup && item.target !== opts.screenKey) {
        ctx.pendingLinks.push({
          sourceNode: row,
          targetKey: item.target,
          navigation: 'NAVIGATE',
          label: `Sidebar → ${item.label}`,
        });
      }
    }
    sbTop.appendChild(gFrame);
  }

  sidebar.appendChild(sbTop);

  // Sidebar footer — local runtime & privacy status (NO personal profile, NO logout, NO upsell)
  const sbFoot = frame({
    name: 'Sidebar Footer',
    layout: 'VERTICAL',
    w: 212,
    gap: 8,
    pad: 12,
    fill: COLORS.forestElevated,
    stroke: COLORS.forestBorder,
    radius: RADIUS.xl,
  });
  const rtRow = frame({ name: 'Runtime Row', layout: 'HORIZONTAL', gap: 6, crossAlign: 'CENTER' });
  rtRow.appendChild(circle('Status Dot', 7, opts.runtimeStatusColor ?? COLORS.lime));
  rtRow.appendChild(text(opts.runtimeStatusLabel ?? 'Local Runtime · Ready', 'micro', { color: COLORS.white }));
  sbFoot.appendChild(rtRow);
  sbFoot.appendChild(text('127.0.0.1 loopback · Zero cloud', 'micro', { color: COLORS.forestMuted }));
  sbFoot.appendChild(divider(188, COLORS.forestBorder));
  const verRow = frame({ name: 'Version Row', layout: 'HORIZONTAL', w: 188, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  verRow.appendChild(text('UVI v1.0.0 (Local)', 'micro', { color: COLORS.forestMuted }));
  verRow.appendChild(text('Docs', 'micro', { color: COLORS.lime }));
  sbFoot.appendChild(verRow);
  sidebar.appendChild(sbFoot);

  artboard.appendChild(sidebar);

  // Right column (1200px)
  const mainColW = LAYOUT.desktopW - LAYOUT.sidebarW;
  const mainCol = frame({
    name: 'Main Column',
    layout: 'VERTICAL',
    w: mainColW,
    h: LAYOUT.desktopH,
    fill: COLORS.canvas,
  });

  // 64px Top Header
  const header = frame({
    name: 'Top Header (64px)',
    layout: 'HORIZONTAL',
    w: mainColW,
    h: LAYOUT.headerH,
    pad: [0, 24],
    fill: COLORS.surface,
    align: 'SPACE_BETWEEN',
    crossAlign: 'CENTER',
  });

  const hLeft = frame({ name: 'Header Left', layout: 'HORIZONTAL', gap: 12, crossAlign: 'CENTER' });
  const titleWrap = frame({ name: 'Title Wrap', layout: 'VERTICAL', gap: 1 });
  titleWrap.appendChild(text(opts.headerTitle, 'headingSM', { color: COLORS.ink }));
  if (opts.headerSubtitle) {
    titleWrap.appendChild(text(opts.headerSubtitle, 'micro', { color: COLORS.inkMuted }));
  }
  hLeft.appendChild(titleWrap);
  if (opts.headerStatusText) {
    hLeft.appendChild(badge(opts.headerStatusText, opts.headerStatusTone ?? 'neutral', true, false));
  }
  if (opts.showSampleBadge) {
    hLeft.appendChild(badge(SAMPLE_DISCLAIMER, 'warning', false, true));
  }
  header.appendChild(hLeft);

  const hRight = frame({ name: 'Header Right', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
  const privPill = frame({
    name: 'Privacy Status Pill',
    layout: 'HORIZONTAL',
    gap: 6,
    pad: [5, 10],
    fill: COLORS.tealSoft,
    stroke: COLORS.tealTint,
    radius: RADIUS.full,
    crossAlign: 'CENTER',
  });
  privPill.appendChild(icon('shield', COLORS.teal, 14));
  privPill.appendChild(text(PRIVACY_PILL_TEXT, 'micro', { color: COLORS.tealDeep }));
  hRight.appendChild(privPill);

  const stopButton = button('Stop All', 'danger', {
    h: 34,
    iconNode: icon('stop', COLORS.white, 13),
  });
  hRight.appendChild(stopButton);

  if (opts.pageGroup === 'p01' && opts.screenKey !== 'live-paused') {
    ctx.pendingLinks.push({
      sourceNode: stopButton,
      targetKey: 'live-paused',
      navigation: 'NAVIGATE',
      label: 'Stop All → Paused State',
    });
  } else if (opts.pageGroup === 'p02' && opts.screenKey !== 'priv-centre') {
    ctx.pendingLinks.push({
      sourceNode: privPill,
      targetKey: 'priv-centre',
      navigation: 'NAVIGATE',
      label: 'Privacy Pill → Privacy Centre',
    });
  }

  header.appendChild(hRight);
  mainCol.appendChild(header);
  mainCol.appendChild(divider(mainColW, COLORS.border));

  // Content workspace
  const contentH = LAYOUT.desktopH - LAYOUT.headerH - 1;
  const content = frame({
    name: 'Content Area',
    layout: 'VERTICAL',
    w: mainColW,
    h: contentH,
    pad: [20, 24, 20, 24],
    gap: 16,
    fill: COLORS.canvas,
    clip: true,
  });
  mainCol.appendChild(content);
  artboard.appendChild(mainCol);

  ctx.screens.set(opts.screenKey, artboard);
  ctx.stats.screenCount++;

  return {
    artboard,
    content,
    contentW: mainColW - 48,
    contentH: contentH - 40,
    stopButton,
  };
}

/**
 * Clean centered onboarding frame (no sidebar distraction, light-first studio aesthetic).
 */
export function buildOnboardingShell(
  ctx: PageBuildContext,
  opts: {
    name: string;
    screenKey: ScreenKey;
    stepIndex: number;
    totalSteps: number;
    title: string;
    subtitle: string;
    x: number;
    y: number;
  }
): { artboard: FrameNode; body: FrameNode; footer: FrameNode } {
  const artboard = frame({
    name: opts.name,
    layout: 'VERTICAL',
    x: opts.x,
    y: opts.y,
    w: LAYOUT.desktopW,
    h: LAYOUT.desktopH,
    fill: COLORS.canvas,
    clip: true,
    shadow: 'float',
  });

  // Top bar
  const top = frame({
    name: 'Onboarding Header',
    layout: 'HORIZONTAL',
    w: LAYOUT.desktopW,
    h: 64,
    pad: [0, 32],
    fill: COLORS.surface,
    align: 'SPACE_BETWEEN',
    crossAlign: 'CENTER',
  });
  const brand = frame({ name: 'Brand', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
  brand.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 28), 'UVI Mark', 28, 28));
  brand.appendChild(text('Universal Visual Intelligence', 'title', { color: COLORS.ink }));
  brand.appendChild(badge('Local-First Setup', 'teal', true, true));
  top.appendChild(brand);

  const steps = frame({ name: 'Step Dots', layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER' });
  for (let i = 1; i <= opts.totalSteps; i++) {
    const active = i === opts.stepIndex;
    const done = i < opts.stepIndex;
    const pill = rect(`Step ${i}`, active ? 28 : 10, 8, active ? COLORS.teal : done ? COLORS.lime : COLORS.borderStrong, RADIUS.full);
    steps.appendChild(pill);
  }
  steps.appendChild(text(`Step ${opts.stepIndex} of ${opts.totalSteps}`, 'captionMedium', { color: COLORS.inkMuted }));
  top.appendChild(steps);
  artboard.appendChild(top);
  artboard.appendChild(divider(LAYOUT.desktopW));

  // Center wrapper
  const centerWrap = frame({
    name: 'Center Wrap',
    layout: 'VERTICAL',
    w: LAYOUT.desktopW,
    h: LAYOUT.desktopH - 65,
    pad: [36, 48],
    align: 'CENTER',
    crossAlign: 'CENTER',
  });

  const panel = frame({
    name: 'Onboarding Card',
    layout: 'VERTICAL',
    w: 960,
    fill: COLORS.surface,
    stroke: COLORS.border,
    radius: RADIUS.x3,
    pad: 32,
    gap: 24,
    shadow: 'float',
  });

  const head = frame({ name: 'Step Heading', layout: 'VERTICAL', gap: 8, w: 896 });
  head.appendChild(badge(`First-Run Onboarding · 0${opts.stepIndex}`, 'teal', false, true));
  head.appendChild(text(opts.title, 'headingLG', { color: COLORS.ink }));
  head.appendChild(text(opts.subtitle, 'body', { color: COLORS.inkSecondary, width: 820 }));
  panel.appendChild(head);

  const body = frame({ name: 'Step Body', layout: 'VERTICAL', w: 896, gap: 16 });
  panel.appendChild(body);

  panel.appendChild(divider(896));
  const footer = frame({
    name: 'Step Footer',
    layout: 'HORIZONTAL',
    w: 896,
    align: 'SPACE_BETWEEN',
    crossAlign: 'CENTER',
  });
  panel.appendChild(footer);

  centerWrap.appendChild(panel);
  artboard.appendChild(centerWrap);

  ctx.screens.set(opts.screenKey, artboard);
  ctx.stats.screenCount++;
  return { artboard, body, footer };
}
