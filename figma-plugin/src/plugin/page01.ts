import { ANON_TRACK_NOTE, COLORS, LAYOUT, RADIUS, UVI_PREFIX } from './tokens';
import {
  badge,
  barChart,
  button,
  card,
  circle,
  divider,
  frame,
  importSvg,
  inputField,
  kpiCard,
  makeSectionBanner,
  progressBar,
  rect,
  simpleTable,
  sparklineSvg,
  text,
  toggle,
  wrapInSection,
} from './figma-kit';
import {
  buildCameraStage,
  buildOverlayLegend,
  cameraHardwareSvg,
  emptyStateIllustrationSvg,
  handLandmarksSvg,
  icon,
  poseSkeletonSvg,
  uviMarkSvg,
} from './assets';
import { buildDesktopShell, buildOnboardingShell } from './chrome';
import type { BadgeTone, PageBuildContext, ScreenKey } from './types';

const COL_GAP = LAYOUT.artboardGapX;
const ROW_GAP = LAYOUT.artboardGapY;
const DESK_STEP_X = LAYOUT.desktopW + COL_GAP;
const DESK_STEP_Y = LAYOUT.desktopH + ROW_GAP;

function placeRowBanner(ctx: PageBuildContext, title: string, subtitle: string, tag: string, y: number, cols = 4): number {
  const b = makeSectionBanner(title, subtitle, cols * LAYOUT.desktopW + (cols - 1) * COL_GAP, tag);
  b.x = 0;
  b.y = y;
  ctx.page.appendChild(b);
  return y + Math.max(b.height, 120) + 40;
}

function liveStateStrip(ctx: PageBuildContext, activeKey: ScreenKey, w: number): FrameNode {
  const strip = frame({
    name: 'Live Studio State Switcher',
    layout: 'HORIZONTAL',
    w,
    gap: 8,
    pad: [8, 12],
    fill: COLORS.surface,
    stroke: COLORS.border,
    radius: RADIUS.xl,
    crossAlign: 'CENTER',
    wrap: true,
  });
  strip.appendChild(text('Studio State:', 'micro', { color: COLORS.inkMuted }));
  const states: Array<[ScreenKey, string]> = [
    ['live-default', 'Default'],
    ['live-expanded', 'Expanded Stage'],
    ['live-panel', 'Intelligence Panel'],
    ['live-event-selected', 'Event Selected'],
    ['live-paused', 'Paused / Disconnected'],
    ['live-overloaded', 'Overloaded'],
    ['live-unavailable', 'Camera Unavailable'],
  ];
  for (const [k, lbl] of states) {
    const active = k === activeKey;
    const chip = frame({
      name: `State / ${lbl}`,
      layout: 'HORIZONTAL',
      pad: [5, 10],
      fill: active ? COLORS.teal : COLORS.surfaceSub,
      stroke: active ? COLORS.teal : COLORS.border,
      radius: RADIUS.md,
    });
    chip.appendChild(text(lbl, 'micro', { color: active ? COLORS.white : COLORS.inkSecondary }));
    strip.appendChild(chip);
    if (!active) {
      ctx.pendingLinks.push({ sourceNode: chip, targetKey: k, navigation: 'NAVIGATE', label: `State → ${lbl}` });
    }
  }
  return strip;
}

function moduleQuickCard(
  ctx: PageBuildContext,
  title: string,
  subtitle: string,
  model: string,
  latency: string,
  ic: Parameters<typeof icon>[0],
  enabled: boolean,
  w: number,
  target: ScreenKey
): FrameNode {
  const c = card({ name: `Module / ${title}`, w, pad: 16, gap: 10 });
  const top = frame({ name: 'Top', layout: 'HORIZONTAL', w: w - 32, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  const lead = frame({ name: 'Lead', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
  const icBox = frame({ name: 'Icon', layout: 'HORIZONTAL', w: 36, h: 36, fill: enabled ? COLORS.tealSoft : COLORS.surfaceMuted, radius: RADIUS.md, align: 'CENTER', crossAlign: 'CENTER' });
  icBox.appendChild(icon(ic, enabled ? COLORS.teal : COLORS.inkMuted, 18));
  lead.appendChild(icBox);
  const tWrap = frame({ name: 'Title', layout: 'VERTICAL', gap: 2 });
  tWrap.appendChild(text(title, 'title', { color: COLORS.ink }));
  tWrap.appendChild(text(model, 'micro', { color: COLORS.inkMuted }));
  lead.appendChild(tWrap);
  top.appendChild(lead);
  top.appendChild(toggle(enabled));
  c.appendChild(top);
  c.appendChild(text(subtitle, 'caption', { color: COLORS.inkSecondary, width: w - 32 }));
  const foot = frame({ name: 'Foot', layout: 'HORIZONTAL', w: w - 32, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  foot.appendChild(badge(enabled ? `Ready · ${latency}` : 'Disabled', enabled ? 'teal' : 'neutral', enabled, true));
  const link = frame({ name: 'Open Details', layout: 'HORIZONTAL', gap: 4, crossAlign: 'CENTER' });
  link.appendChild(text('Inspect', 'micro', { color: COLORS.tealDeep }));
  link.appendChild(icon('chevron-right', COLORS.tealDeep, 12));
  foot.appendChild(link);
  c.appendChild(foot);
  ctx.pendingLinks.push({ sourceNode: link, targetKey: target, navigation: 'NAVIGATE', label: `Open ${title}` });
  return c;
}

export async function buildPage01(ctx: PageBuildContext): Promise<void> {
  const page = ctx.page;
  let y = 0;

  let activeSectionTitle: string | null = null;
  let sectionStartIds = new Set<string>();
  const startSection = (title: string) => {
    if (activeSectionTitle) {
      const added = page.children.filter((c) => !sectionStartIds.has(c.id) && c.type !== 'SECTION');
      wrapInSection(page, activeSectionTitle, added, 48);
      y += 140;
    }
    activeSectionTitle = title;
    sectionStartIds = new Set(page.children.map((c) => c.id));
  };
  const endSections = () => {
    if (activeSectionTitle) {
      const added = page.children.filter((c) => !sectionStartIds.has(c.id) && c.type !== 'SECTION');
      wrapInSection(page, activeSectionTitle, added, 48);
      activeSectionTitle = null;
    }
  };

  // =========================================================================
  // SECTION A — FIRST-RUN ONBOARDING (5 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 01: First-run onboarding (5 screens)');
  startSection('A — Onboarding');
  y = placeRowBanner(
    ctx,
    'A · First-Run Onboarding (5 Screens)',
    'Journey A: Local-first welcome → System check → Privacy consent → Camera permission → Starter modules & ready.',
    'JOURNEY A · 5 SCREENS',
    y,
    5
  );

  // Onboarding 01
  {
    const { artboard, body, footer } = buildOnboardingShell(ctx, {
      name: `${UVI_PREFIX} 01 — Onboarding 01 — Welcome`,
      screenKey: 'onb-01',
      stepIndex: 1,
      totalSteps: 5,
      title: 'Welcome to Universal Visual Intelligence',
      subtitle: 'Observe continuously, measure first, and explain only what visual evidence supports — running locally on your machine with no mandatory cloud account.',
      x: 0 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Pillars', layout: 'HORIZONTAL', w: 896, gap: 16 });
    const pillars: Array<[Parameters<typeof icon>[0], string, string]> = [
      ['shield', 'Local-First Processing', 'Video stays in local memory on 127.0.0.1. Raw video is not saved by default.'],
      ['user-track', 'Anonymous Tracks Only', 'Temporary session-scoped track IDs. No facial matching or cross-camera re-ID.'],
      ['check', 'Evidence-Backed Events', 'Every confirmed event links to source frames, timestamps and model version.'],
    ];
    for (const [ic, t, d] of pillars) {
      const p = card({ name: t, w: 288, pad: 20, gap: 10, fill: COLORS.surfaceSub });
      const ib = frame({ name: 'IB', layout: 'HORIZONTAL', w: 40, h: 40, fill: COLORS.tealSoft, radius: RADIUS.lg, align: 'CENTER', crossAlign: 'CENTER' });
      ib.appendChild(icon(ic, COLORS.teal, 20));
      p.appendChild(ib);
      p.appendChild(text(t, 'title', { color: COLORS.ink }));
      p.appendChild(text(d, 'caption', { color: COLORS.inkSecondary, width: 248 }));
      grid.appendChild(p);
    }
    body.appendChild(grid);

    const preview = card({ name: 'Principle Callout', layout: 'HORIZONTAL', w: 896, pad: 18, gap: 16, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: 'CENTER' });
    preview.appendChild(importSvg(emptyStateIllustrationSvg('privacy', 64), 'Privacy Shield', 64, 64));
    const pTxt = frame({ name: 'Text', layout: 'VERTICAL', gap: 4 });
    pTxt.appendChild(text('No cloud AI APIs, no paid subscriptions, no hidden recording', 'title', { color: COLORS.tealDeep }));
    pTxt.appendChild(text('Models are downloaded only after you review their exact size, source, SHA-256 hash and licence. Offline operation works once assets are installed.', 'caption', { color: COLORS.tealDeep, width: 760 }));
    preview.appendChild(pTxt);
    body.appendChild(preview);

    footer.appendChild(text('Web Studio · v1.0.0 Local Baseline', 'caption', { color: COLORS.inkMuted }));
    const nextBtn = button('Continue to Runtime Check', 'primary', { h: 40, iconNode: icon('chevron-right', COLORS.white, 15) });
    footer.appendChild(nextBtn);
    ctx.pendingLinks.push({ sourceNode: nextBtn, targetKey: 'onb-02', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // Onboarding 02 — System & Runtime Check
  {
    const { artboard, body, footer } = buildOnboardingShell(ctx, {
      name: `${UVI_PREFIX} 02 — Onboarding 02 — System & Runtime Check`,
      screenKey: 'onb-02',
      stepIndex: 2,
      totalSteps: 5,
      title: 'System & Local Runtime Check',
      subtitle: 'Observed host capabilities reported directly by the local gateway (127.0.0.1). No benchmark numbers are fabricated.',
      x: 1 * DESK_STEP_X,
      y,
    });
    const tbl = simpleTable(
      ['Check', 'Observed Status', 'Result', 'Notes'],
      [230, 290, 130, 246],
      [
        ['Local Gateway (127.0.0.1)', 'Loopback bound · Origin validated', badge('Pass', 'live', true, true), 'Session token active'],
        ['Browser Secure Context', 'http://localhost · MediaDevices OK', badge('Pass', 'live', true, true), 'Camera API supported'],
        ['Hardware Baseline', 'Apple Silicon · 16 GB Unified RAM', badge('Detected', 'teal', true, true), 'Sample target profile'],
        ['Local Vision Worker', 'Python isolated subprocess ready', badge('Ready', 'teal', true, true), 'Bounded IPC queue'],
        ['Local VLM Runtime (Optional)', 'Ollama not detected yet', badge('Optional', 'neutral', false, true), 'Configure later in Models'],
      ],
      'Runtime Preflight Table'
    );
    body.appendChild(tbl);
    const note = card({ name: 'Note', w: 896, fill: COLORS.warningSoft, stroke: COLORS.warningBorder, pad: 14, gap: 4 });
    note.appendChild(text('Hardware Note (Sample data)', 'captionMedium', { color: '#8B520A' }));
    note.appendChild(text('Multi-camera & heavier temporal models remain gated behind benchmark verification on your actual device.', 'caption', { color: '#8B520A', width: 868 }));
    body.appendChild(note);

    const back = button('Back', 'secondary', { h: 40 });
    const next = button('Continue to Privacy Consent', 'primary', { h: 40, iconNode: icon('chevron-right', COLORS.white, 15) });
    footer.appendChild(back);
    footer.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: back, targetKey: 'onb-01', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'onb-03', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // Onboarding 03 — Privacy & Local Storage Consent
  {
    const { artboard, body, footer } = buildOnboardingShell(ctx, {
      name: `${UVI_PREFIX} 03 — Onboarding 03 — Privacy Consent`,
      screenKey: 'onb-03',
      stepIndex: 3,
      totalSteps: 5,
      title: 'Privacy & Local Storage Defaults',
      subtitle: 'Review what UVI processes, what stays ephemeral, and confirm your local-only defaults before enabling any camera.',
      x: 2 * DESK_STEP_X,
      y,
    });
    const rows: Array<[string, string, boolean, boolean]> = [
      ['Raw video not saved by default', 'Live frames are processed in memory and immediately discarded after inference.', true, true],
      ['Event metadata storage only', 'Store validated event timestamps, category, and frame IDs locally (SQLite/Postgres).', true, false],
      ['Disable facial landmark regions', 'Omit unnecessary face-region keypoints from pose overlays.', true, false],
      ['No external telemetry or analytics', 'Zero outbound video, event, or usage telemetry.', true, true],
    ];
    for (const [title, desc, on, locked] of rows) {
      const r = card({ name: title, layout: 'HORIZONTAL', w: 896, pad: 16, align: 'SPACE_BETWEEN', crossAlign: 'CENTER', fill: COLORS.surfaceSub });
      const left = frame({ name: 'Info', layout: 'VERTICAL', gap: 3, w: 740 });
      const tRow = frame({ name: 'TRow', layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER' });
      tRow.appendChild(text(title, 'title', { color: COLORS.ink }));
      if (locked) tRow.appendChild(badge('Enforced default', 'teal', false, true));
      left.appendChild(tRow);
      left.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary, width: 720 }));
      r.appendChild(left);
      r.appendChild(toggle(on, locked));
      body.appendChild(r);
    }

    const back = button('Back', 'secondary', { h: 40 });
    const next = button('Confirm Defaults & Pick Camera', 'primary', { h: 40, iconNode: icon('chevron-right', COLORS.white, 15) });
    footer.appendChild(back);
    footer.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: back, targetKey: 'onb-02', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'onb-04', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // Onboarding 04 — Camera Selection & Permission
  {
    const { artboard, body, footer } = buildOnboardingShell(ctx, {
      name: `${UVI_PREFIX} 04 — Onboarding 04 — Camera Selection`,
      screenKey: 'onb-04',
      stepIndex: 4,
      totalSteps: 5,
      title: 'Choose Your First Camera Source',
      subtitle: 'UVI never activates a camera silently. Choose a device or load a deterministic replay clip to test safely first.',
      x: 3 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Sources', layout: 'HORIZONTAL', w: 896, gap: 16 });
    const sources: Array<['builtin' | 'usb' | 'replay', string, string, boolean]> = [
      ['builtin', 'Built-in Camera', 'FaceTime HD · Browser MediaDevices', true],
      ['usb', 'USB Webcam', 'External UVC · up to 1080p / 30 FPS', false],
      ['replay', 'Replay Video Clip', 'Deterministic test source (labelled)', false],
    ];
    for (const [k, t, d, sel] of sources) {
      const sc = card({
        name: t,
        w: 288,
        pad: 20,
        gap: 10,
        fill: sel ? COLORS.tealSoft : COLORS.surface,
        stroke: sel ? COLORS.teal : COLORS.border,
        crossAlign: 'CENTER',
      });
      sc.appendChild(importSvg(cameraHardwareSvg(k, 88), t, 88, 66));
      sc.appendChild(text(t, 'title', { color: COLORS.ink }));
      sc.appendChild(text(d, 'caption', { color: COLORS.inkSecondary, align: 'CENTER', width: 240 }));
      sc.appendChild(badge(sel ? 'Selected' : 'Select source', sel ? 'teal' : 'neutral', sel, true));
      grid.appendChild(sc);
    }
    body.appendChild(grid);
    const perm = card({ name: 'Permission Explanation', layout: 'HORIZONTAL', w: 896, pad: 14, gap: 12, fill: COLORS.infoSoft, stroke: COLORS.infoBorder, crossAlign: 'CENTER' });
    perm.appendChild(icon('info', COLORS.info, 18));
    perm.appendChild(text('Your browser will display an explicit permission prompt. Clicking Stop All immediately releases camera tracks so the indicator LED turns off.', 'caption', { color: '#1B529E', width: 790 }));
    body.appendChild(perm);

    const back = button('Back', 'secondary', { h: 40 });
    const next = button('Grant Permission & Continue', 'primary', { h: 40, iconNode: icon('camera', COLORS.white, 15) });
    footer.appendChild(back);
    footer.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: back, targetKey: 'onb-03', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'onb-05', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // Onboarding 05 — Starter Module Pack & Ready
  {
    const { artboard, body, footer } = buildOnboardingShell(ctx, {
      name: `${UVI_PREFIX} 05 — Onboarding 05 — Starter Modules & Ready`,
      screenKey: 'onb-05',
      stepIndex: 5,
      totalSteps: 5,
      title: 'Enable Starter Modules & Launch Studio',
      subtitle: 'Start with a light balanced pack so your live preview remains responsive. Additional models can be added later.',
      x: 4 * DESK_STEP_X,
      y,
    });
    const mGrid = frame({ name: 'Starter Modules', layout: 'HORIZONTAL', w: 896, gap: 14, wrap: true });
    for (const [t, desc, on, status] of [
      ['Human Detection & Tracking', 'Anonymous temp tracks + count', true, 'Recommended'],
      ['Hands & Finger Counting', '21-pt landmarks + gestures', true, 'Recommended'],
      ['Pose & Posture', 'Observable joint angles (approx.)', false, 'Optional'],
      ['Common Objects', 'Laptop, cup, chair + zones', false, 'Optional'],
    ] as Array<[string, string, boolean, string]>) {
      const mc = card({ name: t, layout: 'HORIZONTAL', w: 441, pad: 16, align: 'SPACE_BETWEEN', crossAlign: 'CENTER', fill: on ? COLORS.tealSoft : COLORS.surfaceSub, stroke: on ? COLORS.tealTint : COLORS.border });
      const info = frame({ name: 'Info', layout: 'VERTICAL', gap: 3, w: 340 });
      info.appendChild(text(t, 'title', { color: COLORS.ink }));
      info.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary }));
      info.appendChild(badge(status, on ? 'teal' : 'neutral', false, true));
      mc.appendChild(info);
      mc.appendChild(toggle(on));
      mGrid.appendChild(mc);
    }
    body.appendChild(mGrid);

    const ready = card({ name: 'Ready Summary', layout: 'HORIZONTAL', w: 896, pad: 16, fill: COLORS.limeSoft, stroke: COLORS.limeBorder, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const rl = frame({ name: 'RL', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
    rl.appendChild(icon('check', COLORS.limeDark, 20));
    rl.appendChild(text('Balanced profile selected · Local-only · Zero cloud calls', 'bodySemi', { color: '#4B6B16' }));
    ready.appendChild(rl);
    ready.appendChild(badge('Ready to Open', 'lime', false, true));
    body.appendChild(ready);

    const back = button('Back', 'secondary', { h: 40 });
    const open = button('Open Overview Dashboard', 'primary', { h: 40, iconNode: icon('overview', COLORS.white, 15) });
    footer.appendChild(back);
    footer.appendChild(open);
    ctx.pendingLinks.push({ sourceNode: back, targetKey: 'onb-04', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: open, targetKey: 'overview', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  y += DESK_STEP_Y;

  // =========================================================================
  // SECTION B — OVERVIEW & LIVE STUDIO (8 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 01: Overview & Live Studio (8 screens)');
  startSection('B — Overview & Live Studio');
  y = placeRowBanner(
    ctx,
    'B · Overview & Live Studio (8 Screens)',
    'Journey B: Overview Dashboard + Live Studio active states (Default, Expanded, Intelligence Panel, Event Selected) and honest non-live states (Paused, Overloaded, Unavailable).',
    'JOURNEY B · 8 SCREENS',
    y,
    4
  );

  // Overview Dashboard (row 0, col 0)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 06 — Overview Dashboard`,
      screenKey: 'overview',
      pageGroup: 'p01',
      activeNav: 'overview',
      headerTitle: 'Overview Dashboard',
      headerSubtitle: 'Universal Visual Intelligence · Local Studio Summary',
      headerStatusText: 'Local Runtime · Ready',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0 * DESK_STEP_X,
      y,
    });

    // Welcome hero (product-neutral — NO "Welcome Back, Ritik!", NO upsell!)
    const hero = frame({
      name: 'Studio Hero',
      layout: 'HORIZONTAL',
      w: contentW,
      pad: [22, 26],
      fill: COLORS.forest,
      radius: RADIUS.x2,
      align: 'SPACE_BETWEEN',
      crossAlign: 'CENTER',
    });
    const hl = frame({ name: 'Hero Left', layout: 'VERTICAL', gap: 6, w: 660 });
    hl.appendChild(badge('Local-First · 127.0.0.1:4310', 'dark', true, true));
    hl.appendChild(text('Universal Visual Intelligence Studio', 'headingLG', { color: COLORS.white }));
    hl.appendChild(text('1 camera configured, 2 perception modules ready. Raw video is not saved by default.', 'body', { color: COLORS.forestMuted, width: 620 }));
    hero.appendChild(hl);

    const hr = frame({ name: 'Hero Actions', layout: 'HORIZONTAL', gap: 10 });
    const startBtn = button('Open Live Studio', 'primary', { h: 42, iconNode: icon('live', COLORS.white, 16) });
    const camBtn = button('Camera Setup', 'secondary', { h: 42, iconNode: icon('camera', COLORS.ink, 16) });
    hr.appendChild(camBtn);
    hr.appendChild(startBtn);
    hero.appendChild(hr);
    content.appendChild(hero);
    ctx.pendingLinks.push({ sourceNode: startBtn, targetKey: 'live-default', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: camBtn, targetKey: 'cam-setup', navigation: 'NAVIGATE' });

    // KPI row
    const kpiRow = frame({ name: 'KPI Row', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const kw = Math.floor((contentW - 48) / 4);
    kpiRow.appendChild(kpiCard('Connected Cameras', '1 / 1', 'Built-in HD ready', kw, { badgeLabel: 'Local', tone: 'teal' }));
    kpiRow.appendChild(kpiCard('Enabled Modules', '2', 'Human + Hands active', kw, { badgeLabel: 'Balanced', tone: 'lime' }));
    kpiRow.appendChild(kpiCard('Confirmed Events (1h)', '18', 'Temporal validated · Sample', kw, { badgeLabel: 'Sample', tone: 'warning', spark: [2, 5, 4, 7, 6, 8, 9] }));
    kpiRow.appendChild(kpiCard('Host Memory Used', '3.2 GB', 'CPU 18% · Sample data', kw, { badgeLabel: 'Healthy', tone: 'teal', spark: [2.8, 3.0, 3.1, 3.2, 3.1, 3.2] }));
    content.appendChild(kpiRow);

    // Middle split: Last Camera Session + Enabled Modules
    const mid = frame({ name: 'Mid Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const leftCol = frame({ name: 'Left', layout: 'VERTICAL', w: 690, gap: 16 });

    const modCard = card({ name: 'Enabled Modules', w: 690, pad: 18, gap: 12 });
    const mh = frame({ name: 'MH', layout: 'HORIZONTAL', w: 654, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    mh.appendChild(text('Intelligence Modules', 'title', { color: COLORS.ink }));
    const viewAllMod = button('View All 6 Modules', 'ghost', { h: 28 });
    mh.appendChild(viewAllMod);
    modCard.appendChild(mh);
    ctx.pendingLinks.push({ sourceNode: viewAllMod, targetKey: 'mod-catalogue', navigation: 'NAVIGATE' });

    const mWrap = frame({ name: 'Mod Grid', layout: 'HORIZONTAL', w: 654, gap: 10, wrap: true });
    for (const [label, st, ic, on, key] of [
      ['Human', 'Ready', 'user-track', true, 'mod-human'],
      ['Hands', 'Ready', 'hand', true, 'mod-hands'],
      ['Pose', 'Off', 'pose', false, 'mod-pose'],
      ['Motion', 'Off', 'motion', false, 'mod-motion'],
      ['Objects', 'Off', 'object-box', false, 'mod-object'],
      ['Environment', 'Off', 'environment', false, 'mod-environment'],
    ] as Array<[string, string, Parameters<typeof icon>[0], boolean, ScreenKey]>) {
      const tile = frame({ name: label, layout: 'VERTICAL', w: 100, pad: 10, gap: 6, fill: on ? COLORS.tealSoft : COLORS.surfaceSub, stroke: on ? COLORS.tealTint : COLORS.border, radius: RADIUS.lg, crossAlign: 'CENTER' });
      tile.appendChild(icon(ic, on ? COLORS.teal : COLORS.inkMuted, 20));
      tile.appendChild(text(label, 'micro', { color: COLORS.ink }));
      tile.appendChild(badge(st, on ? 'teal' : 'neutral', on, true));
      mWrap.appendChild(tile);
      ctx.pendingLinks.push({ sourceNode: tile, targetKey: key, navigation: 'NAVIGATE' });
    }
    modCard.appendChild(mWrap);
    leftCol.appendChild(modCard);

    // Recent Confirmed Events
    const evCard = card({ name: 'Recent Confirmed Events', w: 690, pad: 18, gap: 10 });
    const eh = frame({ name: 'EH', layout: 'HORIZONTAL', w: 654, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    eh.appendChild(text('Recent Confirmed Events (Sample data)', 'title', { color: COLORS.ink }));
    const evBtn = button('Open Timeline', 'ghost', { h: 28 });
    eh.appendChild(evBtn);
    evCard.appendChild(eh);
    ctx.pendingLinks.push({ sourceNode: evBtn, targetKey: 'events-timeline', navigation: 'NAVIGATE' });
    evCard.appendChild(
      simpleTable(
        ['Event', 'Category', 'Track', 'Time'],
        [274, 120, 150, 110],
        [
          ['Open palm held (1.4s)', badge('Gesture', 'lime', false, true), 'Person 01 (temp)', '14:02:18'],
          ['Entered Zone A', badge('Human', 'teal', false, true), 'Person 01 (temp)', '14:01:44'],
          ['3 fingers shown (0.9s)', badge('Gesture', 'lime', false, true), 'Person 01 (temp)', '13:59:12'],
          ['Desk movement settled', badge('Motion', 'info', false, true), 'Person 01 (temp)', '13:56:04'],
        ],
        'Recent Events Table'
      )
    );
    leftCol.appendChild(evCard);
    mid.appendChild(leftCol);

    // Right column: Last Camera Session + Quick Resource
    const rightCol = frame({ name: 'Right', layout: 'VERTICAL', w: contentW - 706, gap: 16 });
    const sess = card({ name: 'Last Camera Session', w: contentW - 706, pad: 16, gap: 10 });
    sess.appendChild(text('Last Camera Session', 'title', { color: COLORS.ink }));
    sess.appendChild(buildCameraStage({ w: contentW - 738, h: 210, scene: 'studio', showPersonBox: true, showHand: true, statusText: 'Session Ended', statusTone: 'neutral', metaText: '1920×1080 · 30 FPS' }));
    sess.appendChild(text('Camera 1 (Built-in HD) · Ephemeral preview · No frames saved', 'caption', { color: COLORS.inkMuted, width: contentW - 738 }));
    rightCol.appendChild(sess);

    const res = card({ name: 'Resource Summary', w: contentW - 706, pad: 16, gap: 10 });
    res.appendChild(text('Local Resource Summary (Sample data)', 'title', { color: COLORS.ink }));
    for (const [lbl, val, pct, col] of [
      ['CPU Load', '18%', 18, COLORS.teal],
      ['GPU / Metal', '34%', 34, COLORS.limeDark],
      ['Unified RAM', '3.2 / 16 GB', 20, COLORS.info],
    ] as Array<[string, string, number, string]>) {
      const rr = frame({ name: lbl, layout: 'VERTICAL', gap: 4, w: contentW - 738 });
      const rt = frame({ name: 'Top', layout: 'HORIZONTAL', w: contentW - 738, align: 'SPACE_BETWEEN' });
      rt.appendChild(text(lbl, 'caption', { color: COLORS.inkSecondary }));
      rt.appendChild(text(val, 'captionMedium', { color: COLORS.ink }));
      rr.appendChild(rt);
      rr.appendChild(progressBar(pct, contentW - 738, col, 7));
      res.appendChild(rr);
    }
    rightCol.appendChild(res);
    mid.appendChild(rightCol);
    content.appendChild(mid);

    page.appendChild(artboard);
  }

  // Helper to build the 4 active Live Studio variations
  const buildLiveActive = (
    key: ScreenKey,
    title: string,
    col: number,
    rowOffset: number,
    variant: 'default' | 'expanded' | 'panel' | 'event-selected'
  ) => {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} ${title}`,
      screenKey: key,
      pageGroup: 'p01',
      activeNav: 'live',
      headerTitle: 'Live Studio',
      headerSubtitle: 'Built-in Camera · 1920×1080 · Ephemeral Local Stream',
      headerStatusText: 'LIVE · Streaming',
      headerStatusTone: 'live',
      showSampleBadge: true,
      x: col * DESK_STEP_X,
      y: y + rowOffset * DESK_STEP_Y,
    });

    content.appendChild(liveStateStrip(ctx, key, contentW));

    const bodyRow = frame({ name: 'Studio Body', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const stageW = variant === 'expanded' ? contentW : 790;
    const stageH = variant === 'expanded' ? 560 : 456;

    const stageCol = frame({ name: 'Stage Column', layout: 'VERTICAL', w: stageW, gap: 12 });
    stageCol.appendChild(
      buildCameraStage({
        w: stageW,
        h: stageH,
        scene: 'studio',
        showPersonBox: true,
        showHand: true,
        showPose: variant === 'panel',
        showObjects: variant === 'panel' || variant === 'event-selected',
        showZone: true,
        showTrajectory: variant === 'panel',
        showEventMarker: variant === 'event-selected' || variant === 'default',
        statusText: 'LIVE · Local Only',
        statusTone: 'live',
        metaText: '30 FPS preview · 14 FPS infer',
      })
    );

    // Compact live telemetry & overlay toolbar
    const bar = card({ name: 'Stage Controls', layout: 'HORIZONTAL', w: stageW, pad: [12, 16], align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const bLeft = frame({ name: 'Metrics', layout: 'HORIZONTAL', gap: 16, crossAlign: 'CENTER' });
    bLeft.appendChild(text('Preview: 30 FPS', 'captionMedium', { color: COLORS.ink }));
    bLeft.appendChild(text('Analysis: 14.2 FPS', 'captionMedium', { color: COLORS.tealDeep }));
    bLeft.appendChild(text('Queue: 1/4', 'caption', { color: COLORS.inkMuted }));
    bLeft.appendChild(text('Dropped: 0', 'caption', { color: COLORS.inkMuted }));
    bar.appendChild(bLeft);

    const bRight = frame({ name: 'Controls', layout: 'HORIZONTAL', gap: 8 });
    const expBtn = button(variant === 'expanded' ? 'Show Feed' : 'Expand', 'secondary', { h: 32, iconNode: icon('expand', COLORS.ink, 13) });
    const aiBtn = button('Ask AI', 'tealSoft', { h: 32, iconNode: icon('sparkles', COLORS.tealDeep, 13) });
    bRight.appendChild(expBtn);
    bRight.appendChild(aiBtn);
    bar.appendChild(bRight);
    ctx.pendingLinks.push({ sourceNode: expBtn, targetKey: variant === 'expanded' ? 'live-default' : 'live-expanded', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: aiBtn, targetKey: 'ai-companion', navigation: 'NAVIGATE' });
    stageCol.appendChild(bar);

    if (variant !== 'expanded') {
      // Bottom compact timeline bar
      const tl = card({ name: 'Live Observation Bar', w: stageW, pad: 14, gap: 8 });
      const th = frame({ name: 'TH', layout: 'HORIZONTAL', w: stageW - 28, align: 'SPACE_BETWEEN' });
      th.appendChild(text('Temporal Event Strip (last 60s · Sample data)', 'captionMedium', { color: COLORS.ink }));
      th.appendChild(text(ANON_TRACK_NOTE, 'micro', { color: COLORS.inkMuted }));
      tl.appendChild(th);
      const strip = frame({ name: 'Bars', layout: 'HORIZONTAL', w: stageW - 28, gap: 4 });
      const colors = [COLORS.surfaceMuted, COLORS.teal, COLORS.teal, COLORS.surfaceMuted, COLORS.lime, COLORS.lime, COLORS.surfaceMuted, COLORS.info, COLORS.surfaceMuted, COLORS.teal, COLORS.lime, COLORS.surfaceMuted];
      for (let i = 0; i < 36; i++) {
        strip.appendChild(rect(`Seg ${i}`, Math.floor((stageW - 28 - 35 * 4) / 36), 18, colors[i % colors.length], 3));
      }
      tl.appendChild(strip);
      const chips = frame({ name: 'Chips', layout: 'HORIZONTAL', gap: 10 });
      chips.appendChild(badge('1 Person (temp)', 'teal', true, true));
      chips.appendChild(badge('5 Fingers (R)', 'lime', true, true));
      chips.appendChild(badge('Sitting-like (approx.)', 'info', false, true));
      chips.appendChild(badge('2 Objects', 'warning', false, true));
      tl.appendChild(chips);
      stageCol.appendChild(tl);
    }

    bodyRow.appendChild(stageCol);

    if (variant !== 'expanded') {
      const sideW = contentW - stageW - 16;
      const side = card({ name: 'Live Intelligence Panel', w: sideW, h: 634, pad: 16, gap: 12 });
      const sHead = frame({ name: 'SH', layout: 'HORIZONTAL', w: sideW - 32, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      sHead.appendChild(text(variant === 'event-selected' ? 'Selected Event Evidence' : variant === 'panel' ? 'Intelligence Inspector' : 'Live Intelligence Feed', 'title', { color: COLORS.ink }));
      sHead.appendChild(badge('Sample', 'warning', false, true));
      side.appendChild(sHead);

      if (variant === 'event-selected') {
        side.appendChild(badge('CONFIRMED · Open Palm Held', 'teal', true));
        side.appendChild(text('Observed for 1.4s across frames #1821–#1842 on Built-in Camera (temp track Person 01).', 'caption', { color: COLORS.inkSecondary, width: sideW - 32 }));
        side.appendChild(divider(sideW - 32));
        for (const [k, v] of [
          ['Category', 'Hands & Gestures'],
          ['Finger Count', '5 (Right hand · smoothed)'],
          ['Model / Ver.', 'MediaPipe Hand Landmarker v1'],
          ['Rule Debounce', 'Min 6 frames · Cooldown 2.0s'],
          ['Raw Image', 'Not persisted (ephemeral)'],
          ['Track Scope', 'Session-local · expires on stop'],
        ]) {
          const kv = frame({ name: k, layout: 'HORIZONTAL', w: sideW - 32, align: 'SPACE_BETWEEN' });
          kv.appendChild(text(k, 'micro', { color: COLORS.inkMuted }));
          kv.appendChild(text(v, 'captionMedium', { color: COLORS.ink }));
          side.appendChild(kv);
        }
        const evBtn = button('Open Evidence Details', 'primary', { w: sideW - 32, h: 36 });
        side.appendChild(evBtn);
        ctx.pendingLinks.push({ sourceNode: evBtn, targetKey: 'event-evidence', navigation: 'NAVIGATE' });
      } else if (variant === 'panel') {
        side.appendChild(text('Active Modules & Tracks', 'captionMedium', { color: COLORS.inkSecondary }));
        for (const [lbl, val, on] of [
          ['Human Detection', '1 track (Person 01)', true],
          ['Hands & Gestures', '5 fingers (R)', true],
          ['Pose Estimation', 'Sitting-like (approx.)', true],
          ['Object Detection', 'laptop, cup', true],
        ] as Array<[string, string, boolean]>) {
          const row = frame({ name: lbl, layout: 'HORIZONTAL', w: sideW - 32, pad: [8, 10], fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.md, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
          const rl = frame({ name: 'RL', layout: 'VERTICAL', gap: 1 });
          rl.appendChild(text(lbl, 'captionMedium', { color: COLORS.ink }));
          rl.appendChild(text(val, 'micro', { color: COLORS.inkMuted }));
          row.appendChild(rl);
          row.appendChild(toggle(on));
          side.appendChild(row);
        }
        side.appendChild(divider(sideW - 32));
        side.appendChild(text('Overlay Legend', 'captionMedium', { color: COLORS.inkSecondary }));
        side.appendChild(text('• Teal: Temp person track\n• Lime: 21-pt hand landmarks\n• Blue: Pose skeleton\n• Amber: Object boxes', 'caption', { color: COLORS.inkMuted, width: sideW - 32 }));
      } else {
        const events: Array<[string, string, string, BadgeTone]> = [
          ['Open palm held (1.4s)', 'Person 01 · Right hand · f#1842', 'CONFIRMED', 'teal'],
          ['Entered Zone A', 'Desk entry · 0.8s debounce', 'CONFIRMED', 'teal'],
          ['Hand near cup', 'Spatial overlap · intent unknown', 'OBSERVING', 'warning'],
          ['3 fingers shown', 'Smoothed gesture · f#1790', 'RESOLVED', 'neutral'],
        ];
        for (const [t, d, st, tone] of events) {
          const ec = frame({ name: t, layout: 'VERTICAL', w: sideW - 32, pad: 12, gap: 4, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg });
          const et = frame({ name: 'ET', layout: 'HORIZONTAL', w: sideW - 56, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
          et.appendChild(badge(st, tone, true, true));
          et.appendChild(text('Inspect →', 'micro', { color: COLORS.tealDeep }));
          ec.appendChild(et);
          ec.appendChild(text(t, 'captionMedium', { color: COLORS.ink }));
          ec.appendChild(text(d, 'micro', { color: COLORS.inkMuted }));
          side.appendChild(ec);
          ctx.pendingLinks.push({ sourceNode: ec, targetKey: 'live-event-selected', navigation: 'NAVIGATE' });
        }
        const tlBtn = button('View Full Timeline', 'secondary', { w: sideW - 32, h: 34 });
        side.appendChild(tlBtn);
        ctx.pendingLinks.push({ sourceNode: tlBtn, targetKey: 'events-timeline', navigation: 'NAVIGATE' });
      }
      bodyRow.appendChild(side);
    }

    content.appendChild(bodyRow);
    page.appendChild(artboard);
  };

  buildLiveActive('live-default', '07 — Live Studio — Default', 1, 0, 'default');
  buildLiveActive('live-expanded', '08 — Live Studio — Expanded Stage', 2, 0, 'expanded');
  buildLiveActive('live-panel', '09 — Live Studio — Intelligence Side Panel', 3, 0, 'panel');
  buildLiveActive('live-event-selected', '10 — Live Studio — Event Detail Selected', 0, 1, 'event-selected');

  // Helper for Honest Non-Live Live Studio States (STRICT: NO green LIVE badge!)
  const buildLiveNonActive = (
    key: ScreenKey,
    title: string,
    col: number,
    statusLabel: string,
    tone: 'warning' | 'error',
    ill: 'paused' | 'no-camera' | 'offline',
    headline: string,
    detail: string,
    actionLabel: string,
    actionTarget: ScreenKey,
    extraRows: Array<[string, string]>
  ) => {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} ${title}`,
      screenKey: key,
      pageGroup: 'p01',
      activeNav: 'live',
      headerTitle: 'Live Studio',
      headerSubtitle: 'Honest non-active state · Preview & processing status verified',
      headerStatusText: statusLabel,
      headerStatusTone: tone,
      runtimeStatusLabel: tone === 'error' ? 'Camera Unavailable' : 'Processing Throttled / Paused',
      runtimeStatusColor: tone === 'error' ? COLORS.error : COLORS.warning,
      x: col * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });

    content.appendChild(liveStateStrip(ctx, key, contentW));

    const stage = card({
      name: 'Non-Live Stage',
      w: contentW,
      h: 460,
      fill: tone === 'error' ? '#FDF7F7' : '#FDFBF6',
      stroke: tone === 'error' ? COLORS.errorBorder : COLORS.warningBorder,
      align: 'CENTER',
      crossAlign: 'CENTER',
      gap: 14,
      pad: 32,
    });
    stage.appendChild(importSvg(emptyStateIllustrationSvg(ill, 96), headline, 96, 96));
    stage.appendChild(badge(statusLabel, tone, true));
    stage.appendChild(text(headline, 'headingMD', { color: COLORS.ink, align: 'CENTER' }));
    stage.appendChild(text(detail, 'body', { color: COLORS.inkSecondary, align: 'CENTER', width: 580 }));
    const aRow = frame({ name: 'Actions', layout: 'HORIZONTAL', gap: 12 });
    const prim = button(actionLabel, 'primary', { h: 40 });
    const sec = button('Open Troubleshooting', 'secondary', { h: 40 });
    aRow.appendChild(sec);
    aRow.appendChild(prim);
    stage.appendChild(aRow);
    ctx.pendingLinks.push({ sourceNode: prim, targetKey: actionTarget, navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: sec, targetKey: 'cam-setup', navigation: 'NAVIGATE' });
    content.appendChild(stage);

    const diagRow = frame({ name: 'Diagnostics Row', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const dW = Math.floor((contentW - (extraRows.length - 1) * 16) / extraRows.length);
    for (const [k, v] of extraRows) {
      const dc = card({ name: k, w: dW, pad: 16, gap: 4 });
      dc.appendChild(text(k, 'micro', { color: COLORS.inkMuted }));
      dc.appendChild(text(v, 'title', { color: COLORS.ink }));
      diagRow.appendChild(dc);
    }
    content.appendChild(diagRow);
    page.appendChild(artboard);
  };

  buildLiveNonActive(
    'live-paused',
    '11 — Live Studio — Paused / Disconnected',
    1,
    'PAUSED · DISCONNECTED',
    'warning',
    'paused',
    'Stream Paused — Tracks Released',
    'Camera tracks are stopped and stale overlays were cleared. No video frames are being acquired or analysed. Click Resume Stream to restart explicitly.',
    'Resume Stream',
    'live-default',
    [
      ['Camera Tracks', 'Stopped (LED off)'],
      ['Inference Queue', '0 / 4 (flushed)'],
      ['Active Overlays', 'Cleared'],
      ['Raw Video Saved', 'None'],
    ]
  );

  buildLiveNonActive(
    'live-overloaded',
    '12 — Live Studio — Processing Overloaded',
    2,
    'OVERLOADED · THROTTLED',
    'warning',
    'offline',
    'Processing Overloaded — Backpressure Active',
    'Bounded queue reached 4/4 capacity. Lower-priority Pose & Object modules are temporarily throttled to protect preview responsiveness and host RAM.',
    'Switch to Low-Resource',
    'live-default',
    [
      ['Preview FPS', '28 FPS (protected)'],
      ['Inference FPS', '4.1 FPS (throttled)'],
      ['Dropped Frames', '42 stale dropped'],
      ['Backpressure Policy', 'Drop oldest frame'],
    ]
  );

  buildLiveNonActive(
    'live-unavailable',
    '13 — Live Studio — Camera Unavailable',
    3,
    'CAMERA UNAVAILABLE',
    'error',
    'no-camera',
    'Selected Camera Is Unavailable',
    'Built-in Camera could not be opened (busy in another app or disconnected). UVI will not substitute fake footage or show stale detections.',
    'Switch Camera Source',
    'cam-setup',
    [
      ['Last Error', 'NotReadableError'],
      ['Retry Status', 'Paused (user action)'],
      ['Fallback Replay', 'Available in Setup'],
      ['Active Events', 'Suspended'],
    ]
  );

  y += 2 * DESK_STEP_Y;

  // =========================================================================
  // SECTION C — CAMERAS (8 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 01: Camera screens (8 screens)');
  startSection('C — Cameras & Multi-Camera');
  y = placeRowBanner(
    ctx,
    'C · Cameras (8 Screens)',
    'Journey C: Camera Setup, Management, Source Details, Camera Test, Permission Dialog & Denied, plus Phase-gated Multi-Camera Grid & Focus (P16).',
    'JOURNEY C · 8 SCREENS',
    y,
    4
  );

  // Camera Setup
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 14 — Camera Setup`,
      screenKey: 'cam-setup',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Camera Setup',
      headerSubtitle: 'Discover local sources, inspect capabilities & grant permission explicitly',
      headerStatusText: '1 Camera Ready',
      headerStatusTone: 'teal',
      x: 0 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Setup Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Available Devices', w: 660, pad: 20, gap: 14 });
    const lh = frame({ name: 'LH', layout: 'HORIZONTAL', w: 620, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    lh.appendChild(text('Discovered Sources', 'title', { color: COLORS.ink }));
    lh.appendChild(button('Refresh List', 'secondary', { h: 30, iconNode: icon('refresh', COLORS.ink, 13) }));
    left.appendChild(lh);

    for (const [k, t, sub, st, tone, act] of [
      ['builtin', 'Built-in Camera (FaceTime HD)', 'Browser MediaDevices · 1920×1080 max', 'Available', 'teal', 'Open Test'],
      ['usb', 'USB Webcam (UVC External)', '1280×720 · 30 FPS · Not started', 'Available', 'lime', 'Connect'],
      ['replay', 'Replay Video Clip (Test)', 'Deterministic sample MP4 · Labelled', 'Replay', 'info', 'Load Clip'],
      ['rtsp', 'Network / RTSP Camera', 'Disabled by default until P16 gate', 'Phase-gated', 'purple', 'Locked (P16)'],
    ] as Array<['builtin' | 'usb' | 'replay' | 'rtsp', string, string, string, BadgeTone, string]>) {
      const row = frame({ name: t, layout: 'HORIZONTAL', w: 620, pad: 12, gap: 14, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      const rl = frame({ name: 'RL', layout: 'HORIZONTAL', gap: 12, crossAlign: 'CENTER' });
      rl.appendChild(importSvg(cameraHardwareSvg(k, 58), t, 58, 44));
      const info = frame({ name: 'Info', layout: 'VERTICAL', gap: 2 });
      info.appendChild(text(t, 'bodySemi', { color: COLORS.ink }));
      info.appendChild(text(sub, 'micro', { color: COLORS.inkMuted }));
      rl.appendChild(info);
      row.appendChild(rl);
      const rr = frame({ name: 'RR', layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER' });
      rr.appendChild(badge(st, tone, true, true));
      const btn = button(act, k === 'rtsp' ? 'ghost' : 'primary', { h: 30, disabled: k === 'rtsp' });
      rr.appendChild(btn);
      row.appendChild(rr);
      left.appendChild(row);
      if (k === 'builtin') ctx.pendingLinks.push({ sourceNode: btn, targetKey: 'cam-test', navigation: 'NAVIGATE' });
      if (k === 'usb') ctx.pendingLinks.push({ sourceNode: btn, targetKey: 'cam-perm-dialog', navigation: 'NAVIGATE' });
    }
    grid.appendChild(left);

    const right = card({ name: 'Preview & Constraints', w: contentW - 676, pad: 20, gap: 12 });
    right.appendChild(text('Negotiated Preview', 'title', { color: COLORS.ink }));
    right.appendChild(buildCameraStage({ w: contentW - 716, h: 250, scene: 'studio', statusText: 'Preview Standby', statusTone: 'neutral', metaText: 'Ideal 1080p @ 30 FPS' }));
    right.appendChild(inputField('1920 × 1080 (ideal)', contentW - 716, { label: 'Requested Resolution' }));
    right.appendChild(inputField('30 FPS (ideal)', contentW - 716, { label: 'Requested Frame Rate' }));
    const acts = frame({ name: 'Acts', layout: 'HORIZONTAL', w: contentW - 716, gap: 10 });
    const mgmt = button('Manage All', 'secondary', { h: 38 });
    const test = button('Run Camera Test', 'primary', { h: 38 });
    acts.appendChild(mgmt);
    acts.appendChild(test);
    right.appendChild(acts);
    ctx.pendingLinks.push({ sourceNode: mgmt, targetKey: 'cam-management', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: test, targetKey: 'cam-test', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);

    const note = card({ name: 'Privacy Banner', layout: 'HORIZONTAL', w: contentW, pad: 14, gap: 10, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: 'CENTER' });
    note.appendChild(icon('shield', COLORS.teal, 16));
    note.appendChild(text('Device IDs are browser-scoped and may rotate across sessions. UVI never saves raw video or enables cameras without user action.', 'caption', { color: COLORS.tealDeep, width: contentW - 60 }));
    content.appendChild(note);
    page.appendChild(artboard);
  }

  // Camera Management
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 15 — Camera Management`,
      screenKey: 'cam-management',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Camera Management',
      headerSubtitle: 'Independent camera sessions, health metrics & teardown state',
      headerStatusText: 'Single-Camera Active',
      headerStatusTone: 'teal',
      x: 1 * DESK_STEP_X,
      y,
    });
    const topAct = frame({ name: 'Actions', layout: 'HORIZONTAL', w: contentW, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    topAct.appendChild(text('Configured Sources (Sample data)', 'title', { color: COLORS.ink }));
    const aBtns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 10 });
    const multiBtn = button('Multi-Camera Grid (P16)', 'tealSoft', { h: 36 });
    const addBtn = button('Add Source', 'primary', { h: 36 });
    aBtns.appendChild(multiBtn);
    aBtns.appendChild(addBtn);
    topAct.appendChild(aBtns);
    content.appendChild(topAct);
    ctx.pendingLinks.push({ sourceNode: multiBtn, targetKey: 'cam-multi', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: addBtn, targetKey: 'cam-setup', navigation: 'NAVIGATE' });

    const tbl = simpleTable(
      ['Source', 'Type', 'Negotiated', 'Session State', 'Health', 'Action'],
      [250, 140, 180, 160, 210, 212],
      [
        ['Built-in Camera', 'MediaDevices', '1920×1080 · 30 FPS', badge('Standby', 'teal', true, true), '0 drops · Last OK 2m ago', button('Inspect', 'secondary', { h: 28 })],
        ['USB Webcam (Desk)', 'MediaDevices', '1280×720 · 30 FPS', badge('Disconnected', 'neutral', false, true), 'Awaiting permission', button('Grant', 'secondary', { h: 28 })],
        ['Replay — Hand Test', 'Replay File', '1280×720 · 25 FPS', badge('Replay Ready', 'info', true, true), 'Deterministic SHA verified', button('Open', 'secondary', { h: 28 })],
        ['RTSP Lobby Feed', 'Network (P16)', 'Disabled', badge('Phase-gated', 'purple', false, true), 'Licence check pending', button('Locked', 'ghost', { h: 28, disabled: true })],
      ],
      'Camera Inventory'
    );
    content.appendChild(tbl);
    const detBtn = button('Open Camera Source Details →', 'primary', { h: 38 });
    content.appendChild(detBtn);
    ctx.pendingLinks.push({ sourceNode: detBtn, targetKey: 'cam-details', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // Camera Source Details
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 16 — Camera Source Details`,
      screenKey: 'cam-details',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Camera Source Details',
      headerSubtitle: 'Built-in Camera (FaceTime HD) · Session-isolated adapter',
      headerStatusText: 'Available',
      headerStatusTone: 'teal',
      x: 2 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Specs', w: 560, pad: 20, gap: 10 });
    left.appendChild(text('Observed MediaTrackSettings', 'title', { color: COLORS.ink }));
    for (const [k, v] of [
      ['Adapter', 'BrowserCameraAdapter (getUserMedia)'],
      ['Width × Height', '1920 × 1080 px (negotiated)'],
      ['Frame Rate', '30.0 FPS (hardware ceiling)'],
      ['Mirror Preview', 'Enabled (display only; coords unmirrored)'],
      ['Audio Track', 'Disabled (video-only capture)'],
      ['Reconnect Policy', 'Exponential backoff (max 3 attempts)'],
      ['Recording', 'Off · Raw Video Not Saved by Default'],
    ]) {
      const r = frame({ name: k, layout: 'HORIZONTAL', w: 520, align: 'SPACE_BETWEEN' });
      r.appendChild(text(k, 'caption', { color: COLORS.inkMuted }));
      r.appendChild(text(v, 'captionMedium', { color: COLORS.ink }));
      left.appendChild(r);
      left.appendChild(divider(520));
    }
    grid.appendChild(left);

    const right = card({ name: 'Preview & Controls', w: contentW - 576, pad: 20, gap: 12 });
    right.appendChild(buildCameraStage({ w: contentW - 616, h: 290, scene: 'studio', statusText: 'Standby', statusTone: 'neutral', metaText: 'No active tracks' }));
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 10 });
    const testBtn = button('Run Diagnostics Test', 'primary', { h: 36 });
    const studioBtn = button('Open in Live Studio', 'secondary', { h: 36 });
    btns.appendChild(testBtn);
    btns.appendChild(studioBtn);
    right.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: testBtn, targetKey: 'cam-test', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: studioBtn, targetKey: 'live-default', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // Camera Test
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 17 — Camera Test`,
      screenKey: 'cam-test',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Camera Test',
      headerSubtitle: 'Verify stream stability, negotiated FPS & lighting visibility before starting analysis',
      headerStatusText: 'Test Passed',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 3 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Test Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Test Preview', w: 690, pad: 18, gap: 12 });
    left.appendChild(buildCameraStage({ w: 654, h: 368, scene: 'studio', statusText: 'TEST STREAM · Local', statusTone: 'teal', metaText: '29.8 FPS · 1920×1080' }));
    const act = frame({ name: 'Acts', layout: 'HORIZONTAL', w: 654, align: 'SPACE_BETWEEN' });
    act.appendChild(button('Stop Test & Release LED', 'danger', { h: 36 }));
    const launch = button('Launch Live Studio', 'primary', { h: 36 });
    act.appendChild(launch);
    left.appendChild(act);
    ctx.pendingLinks.push({ sourceNode: launch, targetKey: 'live-default', navigation: 'NAVIGATE' });
    grid.appendChild(left);

    const right = card({ name: 'Checklist', w: contentW - 706, pad: 18, gap: 12 });
    right.appendChild(text('Diagnostic Checks (Sample data)', 'title', { color: COLORS.ink }));
    for (const [k, v, tone] of [
      ['Permission granted', 'OK', 'live'],
      ['Resolution negotiated', '1920×1080', 'teal'],
      ['Frame cadence', '29.8 FPS', 'teal'],
      ['Lighting / visibility', 'Good daylight', 'lime'],
      ['Dropped frames (10s)', '0 drops', 'teal'],
      ['Track teardown test', 'Verified', 'teal'],
    ] as Array<[string, string, BadgeTone]>) {
      const r = frame({ name: k, layout: 'HORIZONTAL', w: contentW - 742, pad: [10, 12], fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.md, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      r.appendChild(text(k, 'captionMedium', { color: COLORS.ink }));
      r.appendChild(badge(v, tone, true, true));
      right.appendChild(r);
    }
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // Camera Permission Dialog (row +1, col 0)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 18 — Camera Permission Dialog`,
      screenKey: 'cam-perm-dialog',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Camera Permission Request',
      headerSubtitle: 'Explicit browser permission required before opening any video stream',
      headerStatusText: 'Awaiting Permission',
      headerStatusTone: 'info',
      x: 0 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    const wrap = frame({ name: 'Modal Center', layout: 'VERTICAL', w: contentW, h: 720, align: 'CENTER', crossAlign: 'CENTER' });
    const modal = card({ name: 'Permission Modal', w: 560, pad: 28, gap: 16, shadow: 'drawer', crossAlign: 'CENTER' });
    modal.appendChild(importSvg(emptyStateIllustrationSvg('permission', 80), 'Permission', 80, 80));
    modal.appendChild(text('Allow Camera Access for Local Studio?', 'headingMD', { color: COLORS.ink, align: 'CENTER' }));
    modal.appendChild(text('UVI requests video-only access from your selected camera. Frames stay on this device (127.0.0.1) and are never saved unless you explicitly export a snapshot.', 'body', { color: COLORS.inkSecondary, align: 'CENTER', width: 480 }));
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 12 });
    const deny = button('Simulate Denied', 'secondary', { h: 40 });
    const allow = button('Allow Camera', 'primary', { h: 40 });
    btns.appendChild(deny);
    btns.appendChild(allow);
    modal.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: deny, targetKey: 'cam-perm-denied', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: allow, targetKey: 'cam-test', navigation: 'NAVIGATE' });
    wrap.appendChild(modal);
    content.appendChild(wrap);
    page.appendChild(artboard);
  }

  // Camera Permission Denied (row +1, col 1)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 19 — Camera Permission Denied`,
      screenKey: 'cam-perm-denied',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Camera Permission Denied',
      headerSubtitle: 'No camera tracks opened · Recovery steps available below',
      headerStatusText: 'PERMISSION DENIED',
      headerStatusTone: 'error',
      runtimeStatusLabel: 'Camera Access Blocked',
      runtimeStatusColor: COLORS.error,
      x: 1 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    const st = card({ name: 'Denied Card', w: contentW, pad: 28, gap: 16, fill: COLORS.errorSoft, stroke: COLORS.errorBorder, align: 'CENTER', crossAlign: 'CENTER' });
    st.appendChild(importSvg(emptyStateIllustrationSvg('no-camera', 88), 'Denied', 88, 88));
    st.appendChild(badge('PERMISSION DENIED · NotAllowedError', 'error', true));
    st.appendChild(text('Browser Blocked Camera Access', 'headingMD', { color: '#962824', align: 'CENTER' }));
    st.appendChild(text('To enable live capture, open your browser site settings for localhost and change Camera to "Allow". You can also explore UVI right now using a deterministic Replay clip.', 'body', { color: '#7D2320', align: 'CENTER', width: 620 }));
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 12 });
    const retry = button('Retry Permission Prompt', 'primary', { h: 40 });
    const replay = button('Use Replay Clip Instead', 'secondary', { h: 40 });
    btns.appendChild(replay);
    btns.appendChild(retry);
    st.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: retry, targetKey: 'cam-perm-dialog', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: replay, targetKey: 'cam-setup', navigation: 'NAVIGATE' });
    content.appendChild(st);
    page.appendChild(artboard);
  }

  // Multi-Camera Grid & Focus (Phase-gated P16) (row +1, col 2)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 20 — Multi-Camera Grid & Focus (Phase-gated P16)`,
      screenKey: 'cam-multi',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Multi-Camera Grid & Focus',
      headerSubtitle: 'Independent sessions · Zero cross-camera person re-identification',
      headerStatusText: 'Phase-gated · P16',
      headerStatusTone: 'purple',
      showSampleBadge: true,
      x: 2 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    const gate = card({ name: 'Phase Gate Banner', layout: 'HORIZONTAL', w: contentW, pad: 12, gap: 10, fill: COLORS.purpleSoft, stroke: COLORS.purpleBorder, crossAlign: 'CENTER' });
    gate.appendChild(badge('PHASE-GATED · P16', 'purple', true, true));
    gate.appendChild(text('Preview concept only. Multi-camera RTSP & concurrent session limits require P16 hardware benchmarks and codec licence review.', 'caption', { color: '#4F3E94', width: contentW - 340 }));
    const toFocusBtn = button('Switch to Focus View →', 'secondary', { h: 30 });
    gate.appendChild(toFocusBtn);
    ctx.pendingLinks.push({ sourceNode: toFocusBtn, targetKey: 'cam-multi-focus', navigation: 'NAVIGATE' });
    content.appendChild(gate);

    const grid = frame({ name: '2x2 Grid', layout: 'HORIZONTAL', w: contentW, gap: 16, wrap: true });
    const cw = Math.floor((contentW - 16) / 2);
    const cams: Array<['studio' | 'living' | 'workshop' | 'lowlight', string, string, 'teal' | 'warning' | 'neutral']> = [
      ['studio', 'Cam 1 · Desk Studio (Session A)', '1080p · 30 FPS · Independent track space', 'teal'],
      ['living', 'Cam 2 · Living Room (Session B)', '720p · 25 FPS · Independent track space', 'teal'],
      ['workshop', 'Cam 3 · Workshop Bench (P16 RTSP)', 'Standby · Licence review required', 'neutral'],
      ['lowlight', 'Cam 4 · Low-Light Test (Replay)', 'Visibility caution · 20 FPS', 'warning'],
    ];
    for (const [sc, label, meta, tone] of cams) {
      const cc = card({ name: label, w: cw, pad: 10, gap: 8 });
      cc.appendChild(buildCameraStage({ w: cw - 20, h: 256, scene: sc, showPersonBox: sc === 'studio' || sc === 'living', statusText: tone === 'neutral' ? 'Standby (P16)' : tone === 'warning' ? 'Low Light' : 'Session Sample', statusTone: tone === 'teal' ? 'neutral' : tone, metaText: sc === 'studio' ? 'Track A-01' : sc === 'living' ? 'Track B-01' : undefined }));
      const row = frame({ name: 'R', layout: 'HORIZONTAL', w: cw - 20, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      row.appendChild(text(label, 'captionMedium', { color: COLORS.ink }));
      row.appendChild(text(meta, 'micro', { color: COLORS.inkMuted }));
      cc.appendChild(row);
      grid.appendChild(cc);
    }
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // Multi-Camera Focus View (Phase-gated P16) (row +1, col 3)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 21 — Multi-Camera Focus View (Phase-gated P16)`,
      screenKey: 'cam-multi-focus',
      pageGroup: 'p01',
      activeNav: 'cameras',
      headerTitle: 'Multi-Camera Focus View',
      headerSubtitle: 'Single focused session stage + isolated filmstrip tiles (no cross-camera re-ID)',
      headerStatusText: 'Phase-gated · P16',
      headerStatusTone: 'purple',
      showSampleBadge: true,
      x: 3 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    const gate = card({ name: 'Focus Gate Banner', layout: 'HORIZONTAL', w: contentW, pad: 12, gap: 10, fill: COLORS.purpleSoft, stroke: COLORS.purpleBorder, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const gL = frame({ name: 'GL', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
    gL.appendChild(badge('PHASE-GATED · P16', 'purple', true, true));
    gL.appendChild(text('Focus concept only. Each camera keeps its own temporary session track space.', 'caption', { color: '#4F3E94' }));
    gate.appendChild(gL);
    const backGridBtn = button('← Back to 2×2 Grid', 'secondary', { h: 30 });
    gate.appendChild(backGridBtn);
    ctx.pendingLinks.push({ sourceNode: backGridBtn, targetKey: 'cam-multi', navigation: 'NAVIGATE' });
    content.appendChild(gate);

    const layoutRow = frame({ name: 'Focus Layout', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const primaryW = 790;
    const focusCard = card({ name: 'Focused Camera Stage', w: primaryW, pad: 14, gap: 10 });
    focusCard.appendChild(buildCameraStage({ w: primaryW - 28, h: 468, scene: 'studio', showPersonBox: true, showHand: true, showZone: true, statusText: 'Session A · Sample', statusTone: 'neutral', metaText: '1080p · 30 FPS · Track A-01 (isolated)' }));
    const fMeta = frame({ name: 'Focus Meta', layout: 'HORIZONTAL', w: primaryW - 28, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    fMeta.appendChild(text('Cam 1 · Desk Studio (Independent Session A)', 'title', { color: COLORS.ink }));
    fMeta.appendChild(badge('Isolated Track Space', 'teal', true, true));
    focusCard.appendChild(fMeta);
    layoutRow.appendChild(focusCard);

    const stripW = contentW - primaryW - 16;
    const strip = frame({ name: 'Other Camera Filmstrip', layout: 'VERTICAL', w: stripW, gap: 12 });
    const others: Array<['living' | 'workshop' | 'lowlight', string, string]> = [
      ['living', 'Cam 2 · Living Room', 'Session B · Standby'],
      ['workshop', 'Cam 3 · Workshop Bench', 'RTSP · P16 Review'],
      ['lowlight', 'Cam 4 · Low-Light Replay', 'Visibility Caution'],
    ];
    for (const [sc, lbl, sub] of others) {
      const tc = card({ name: lbl, w: stripW, pad: 10, gap: 6 });
      tc.appendChild(buildCameraStage({ w: stripW - 20, h: 122, scene: sc, statusText: sub, statusTone: sc === 'lowlight' ? 'warning' : 'neutral' }));
      tc.appendChild(text(lbl, 'captionMedium', { color: COLORS.ink }));
      strip.appendChild(tc);
    }
    layoutRow.appendChild(strip);
    content.appendChild(layoutRow);
    page.appendChild(artboard);
  }

  y += 2 * DESK_STEP_Y;

  // =========================================================================
  // SECTION D — INTELLIGENCE MODULES (7 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 01: Intelligence Modules + 6 detail screens');
  startSection('D — Intelligence Modules');
  y = placeRowBanner(
    ctx,
    'D · Intelligence Modules (Catalogue + 6 Dedicated Detail Screens)',
    'Human, Hands & Gestures, Pose & Posture, Motion, Object, and Environment intelligence packs with honest resource cost & limitations.',
    'MODULES · 7 SCREENS',
    y,
    4
  );

  // Modules Catalogue
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 21 — Intelligence Modules Catalogue`,
      screenKey: 'mod-catalogue',
      pageGroup: 'p01',
      activeNav: 'modules',
      headerTitle: 'Intelligence Modules',
      headerSubtitle: 'Enable only the capabilities you need — balanced resource budgets protect preview FPS',
      headerStatusText: '2 of 6 Active',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const grid = frame({ name: 'Module Grid', layout: 'HORIZONTAL', w: contentW, gap: 16, wrap: true });
    const mw = Math.floor((contentW - 16) / 2);
    grid.appendChild(moduleQuickCard(ctx, 'Human Intelligence', 'Person detection, temporary anonymous tracking, count & zone entry/exit.', 'Person Detector (ONNX) · temp track', '~16 ms', 'user-track', true, mw, 'mod-human'));
    grid.appendChild(moduleQuickCard(ctx, 'Hands & Gestures', '21-pt hand landmarks, handedness, finger counting & temporal gestures.', 'MediaPipe Hand Landmarker', '~18 ms', 'hand', true, mw, 'mod-hands'));
    grid.appendChild(moduleQuickCard(ctx, 'Pose & Posture', 'Body keypoints & approximate observable posture (non-diagnostic).', 'MediaPipe Pose Landmarker', '~24 ms', 'pose', false, mw, 'mod-pose'));
    grid.appendChild(moduleQuickCard(ctx, 'Motion Analysis', 'Position delta, direction & bounded trajectory trails (camera-rel).', 'Temporal Track Buffer (CPU)', '~3 ms', 'motion', false, mw, 'mod-motion'));
    grid.appendChild(moduleQuickCard(ctx, 'Object Intelligence', 'Common objects (laptop, cup, chair) & spatial zone relationships.', 'Common-Object Detector', '~22 ms', 'object-box', false, mw, 'mod-object'));
    grid.appendChild(moduleQuickCard(ctx, 'Environment Intelligence', 'Scene change & lighting/visibility quality indicators only.', 'Histogram & Quality Check', '~2 ms', 'environment', false, mw, 'mod-environment'));
    content.appendChild(grid);

    const budget = card({ name: 'Budget Summary', layout: 'HORIZONTAL', w: contentW, pad: 16, align: 'SPACE_BETWEEN', crossAlign: 'CENTER', fill: COLORS.tealSoft, stroke: COLORS.tealTint });
    budget.appendChild(text('Estimated pipeline load: ~34 ms / frame (Balanced profile · 14 FPS analysis target · Sample data)', 'captionMedium', { color: COLORS.tealDeep }));
    budget.appendChild(badge('No facial identity / emotion modules', 'teal', false, true));
    content.appendChild(budget);
    page.appendChild(artboard);
  }

  // 6 Dedicated Module Detail Screens
  const moduleSpecs: Array<{
    key: ScreenKey;
    idx: number;
    title: string;
    model: string;
    ic: Parameters<typeof icon>[0];
    enabled: boolean;
    latency: string;
    summary: string;
    capabilities: string[];
    limits: string[];
    col: number;
    rowOff: number;
    showSvg?: 'hand' | 'pose';
  }> = [
    {
      key: 'mod-human',
      idx: 22,
      title: 'Human Intelligence',
      model: 'Approved Person Detector + IoU/Kalman Temp Tracker',
      ic: 'user-track',
      enabled: true,
      latency: '~16 ms warm (Sample)',
      summary: 'Detects visible people and assigns short-lived, random session-scoped track IDs (e.g., Person 01) for counts and zone entry/exit.',
      capabilities: ['Visible person bounding boxes', 'Temporary anonymous session IDs', 'Zone entry / exit with debounce', 'Per-camera count summaries'],
      limits: ['NO facial recognition or face matching', 'NO cross-camera person re-identification', 'Occlusion can cause temporary ID reset'],
      col: 1,
      rowOff: 0,
    },
    {
      key: 'mod-hands',
      idx: 23,
      title: 'Hands & Gestures',
      model: 'MediaPipe Hand Landmarker (21 keypoints)',
      ic: 'hand',
      enabled: true,
      latency: '~18 ms warm (Sample)',
      summary: 'Extracts 21-point hand skeletons, computes geometric finger counts (left/right & mirror aware), and applies temporal smoothing before emitting gesture events.',
      capabilities: ['21-point hand landmark overlay', 'Geometric finger count (0–5)', 'Open palm, fist, thumbs-up presets', '6-frame debounce & cooldown'],
      limits: ['Partial occlusion reduces accuracy', 'Fast motion blur may drop hand lock', 'Check weight licence separately from SDK'],
      col: 2,
      rowOff: 0,
      showSvg: 'hand',
    },
    {
      key: 'mod-pose',
      idx: 24,
      title: 'Pose & Posture',
      model: 'MediaPipe Pose Landmarker (conservative labels)',
      ic: 'pose',
      enabled: false,
      latency: '~24 ms warm (Sample)',
      summary: 'Renders body keypoints and computes joint angles to emit conservative observable posture states with hysteresis.',
      capabilities: ['Joint angle geometry utilities', 'Standing-like / sitting-like / arms-raised', 'Privacy toggle to omit face landmarks', 'Temporal hysteresis windows'],
      limits: ['Non-medical, non-diagnostic only', 'No emotion, intent or health inference', 'Camera angle impacts angle thresholds'],
      col: 3,
      rowOff: 0,
      showSvg: 'pose',
    },
    {
      key: 'mod-motion',
      idx: 25,
      title: 'Motion Analysis',
      model: 'Bounded Per-Track Temporal Buffer (CPU)',
      ic: 'motion',
      enabled: false,
      latency: '~3 ms / frame (Sample)',
      summary: 'Tracks centroid displacement, direction, and bounded motion trajectories inside a single camera view.',
      capabilities: ['Trajectory trails (max 120 samples)', 'Direction & dwell time measurement', 'Movement transition events', 'Camera-relative pixel velocity'],
      limits: ['Never displays m/s without calibration', 'Interrupted tracks reset buffer', 'Fall-like patterns are non-diagnostic'],
      col: 0,
      rowOff: 1,
    },
    {
      key: 'mod-object',
      idx: 26,
      title: 'Object Intelligence',
      model: 'Common-Object Detector (selected classes)',
      ic: 'object-box',
      enabled: false,
      latency: '~22 ms warm (Sample)',
      summary: 'Detects selected everyday objects (laptop, cup, chair, backpack) and measures spatial relationships such as hand-near-object.',
      capabilities: ['Bounding boxes with uncalibrated score', 'Temporary object tracking', 'Inside / near zone predicates', 'Hand-approaching-object geometry'],
      limits: ['Limited class list (no broad scene claims)', 'Clutter & small scale reduce recall', 'Does not infer user intent'],
      col: 1,
      rowOff: 1,
    },
    {
      key: 'mod-environment',
      idx: 27,
      title: 'Environment Intelligence',
      model: 'Histogram Lighting & Scene-Change Check',
      ic: 'environment',
      enabled: false,
      latency: '~2 ms / frame (Sample)',
      summary: 'Monitors observable scene changes, frame blur, and lighting/visibility quality so users know when detector quality may degrade.',
      capabilities: ['Low-light & glare warning flags', 'Scene change / camera bump alerts', 'Frame sharpness indicator', 'Feeds quality badge in Live Studio'],
      limits: ['Observable image metrics only', 'Not an atmospheric/hazard sensor', 'Threshold tuning may vary per webcam'],
      col: 2,
      rowOff: 1,
    },
  ];

  for (const ms of moduleSpecs) {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} ${ms.idx} — Module Detail — ${ms.title}`,
      screenKey: ms.key,
      pageGroup: 'p01',
      activeNav: 'modules',
      headerTitle: ms.title,
      headerSubtitle: ms.model,
      headerStatusText: ms.enabled ? 'Enabled · Ready' : 'Disabled',
      headerStatusTone: ms.enabled ? 'teal' : 'neutral',
      showSampleBadge: true,
      x: ms.col * DESK_STEP_X,
      y: y + ms.rowOff * DESK_STEP_Y,
    });

    const top = frame({ name: 'Top Row', layout: 'HORIZONTAL', w: contentW, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const backBtn = button('← Back to Modules', 'secondary', { h: 34 });
    top.appendChild(backBtn);
    const rBtns = frame({ name: 'RB', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
    rBtns.appendChild(text(ms.enabled ? 'Module Enabled' : 'Module Disabled', 'captionMedium', { color: COLORS.inkSecondary }));
    rBtns.appendChild(toggle(ms.enabled));
    top.appendChild(rBtns);
    content.appendChild(top);
    ctx.pendingLinks.push({ sourceNode: backBtn, targetKey: 'mod-catalogue', navigation: 'NAVIGATE' });

    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Overview', w: 690, pad: 20, gap: 14 });
    left.appendChild(text('Overview & Live Parameters', 'title', { color: COLORS.ink }));
    left.appendChild(text(ms.summary, 'body', { color: COLORS.inkSecondary, width: 650 }));
    if (ms.showSvg === 'hand') {
      const box = frame({ name: 'Spec', layout: 'HORIZONTAL', w: 650, pad: 16, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, gap: 20, crossAlign: 'CENTER' });
      box.appendChild(importSvg(handLandmarksSvg(116), 'Hand Spec', 116, 116));
      box.appendChild(text('21 landmark nodes rendered as editable vector overlay. Finger count uses vector-angle geometry with left/right mirror awareness.', 'caption', { color: COLORS.inkSecondary, width: 470 }));
      left.appendChild(box);
    } else if (ms.showSvg === 'pose') {
      const box = frame({ name: 'Spec', layout: 'HORIZONTAL', w: 650, pad: 16, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, gap: 20, crossAlign: 'CENTER' });
      box.appendChild(importSvg(poseSkeletonSvg(96), 'Pose Spec', 96, 113));
      box.appendChild(text('Conservative posture classification using joint angles + temporal hysteresis. Face landmarks can be toggled off independently.', 'caption', { color: COLORS.inkSecondary, width: 490 }));
      left.appendChild(box);
    } else {
      left.appendChild(buildCameraStage({ w: 650, h: 260, scene: 'studio', showPersonBox: ms.key === 'mod-human', showTrajectory: ms.key === 'mod-motion', showObjects: ms.key === 'mod-object', showZone: true, statusText: 'Module Preview', statusTone: 'teal' }));
    }

    left.appendChild(text('Observed Capabilities', 'captionMedium', { color: COLORS.ink }));
    for (const c of ms.capabilities) {
      left.appendChild(text(`✓  ${c}`, 'caption', { color: COLORS.inkSecondary }));
    }
    grid.appendChild(left);

    const right = frame({ name: 'Right', layout: 'VERTICAL', w: contentW - 706, gap: 16 });
    const cfg = card({ name: 'Config', w: contentW - 706, pad: 18, gap: 10 });
    cfg.appendChild(text('Task Configuration', 'title', { color: COLORS.ink }));
    cfg.appendChild(text(`Estimated latency: ${ms.latency}`, 'caption', { color: COLORS.tealDeep }));
    cfg.appendChild(inputField('0.55 (uncalibrated score)', contentW - 742, { label: 'Confidence Threshold' }));
    cfg.appendChild(inputField('10 FPS (sampled)', contentW - 742, { label: 'Sampling Rate' }));
    cfg.appendChild(inputField('2.0 seconds', contentW - 742, { label: 'Event Cooldown' }));
    right.appendChild(cfg);

    const lim = card({ name: 'Limitations', w: contentW - 706, pad: 18, gap: 8, fill: COLORS.warningSoft, stroke: COLORS.warningBorder });
    lim.appendChild(text('Known Limitations & Boundaries', 'captionMedium', { color: '#8B520A' }));
    for (const l of ms.limits) {
      lim.appendChild(text(`• ${l}`, 'caption', { color: '#8B520A', width: contentW - 742 }));
    }
    right.appendChild(lim);
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  y += 2 * DESK_STEP_Y;

  // =========================================================================
  // SECTION E — EVENTS & AI COMPANION (5 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 01: Events, Evidence & AI Companion (5 screens)');
  startSection('E — Events & AI Companion');
  y = placeRowBanner(
    ctx,
    'E · Events, Evidence & AI Companion (5 Screens)',
    'Journey D: Events & Timeline, Event Details Drawer, Event Evidence Details, AI Companion Workspace & Evidence-Grounded Conversation.',
    'JOURNEY D · 5 SCREENS',
    y,
    5
  );

  // Events & Timeline
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 28 — Events & Timeline`,
      screenKey: 'events-timeline',
      pageGroup: 'p01',
      activeNav: 'events',
      headerTitle: 'Events & Timeline',
      headerSubtitle: 'Validated events separated from transient frame detections',
      headerStatusText: 'Metadata Only',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const filterBar = frame({ name: 'Filters', layout: 'HORIZONTAL', w: contentW, gap: 10, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const tabs = frame({ name: 'Tabs', layout: 'HORIZONTAL', gap: 6 });
    for (const [lbl, on] of [['All', true], ['Human', false], ['Gesture', false], ['Pose', false], ['Motion', false], ['Object', false]] as Array<[string, boolean]>) {
      const tb = frame({ name: lbl, layout: 'HORIZONTAL', pad: [6, 12], fill: on ? COLORS.teal : COLORS.surface, stroke: on ? COLORS.teal : COLORS.border, radius: RADIUS.md });
      tb.appendChild(text(lbl, 'micro', { color: on ? COLORS.white : COLORS.inkSecondary }));
      tabs.appendChild(tb);
    }
    filterBar.appendChild(tabs);
    filterBar.appendChild(inputField('Search events…', 260));
    content.appendChild(filterBar);

    const tbl = simpleTable(
      ['Event', 'Lifecycle', 'Category', 'Track', 'Frames', 'Timestamp'],
      [270, 150, 130, 180, 170, 252],
      [
        ['Open palm held (1.4s)', badge('CONFIRMED', 'teal', true, true), 'Gesture', 'Person 01 (temp)', 'f#1821–#1842', '14:02:18.400 UTC'],
        ['Entered Zone A', badge('CONFIRMED', 'teal', true, true), 'Human', 'Person 01 (temp)', 'f#1740–#1760', '14:01:44.120 UTC'],
        ['Hand near cup', badge('OBSERVING', 'warning', true, true), 'Interaction', 'Person 01 (temp)', 'f#1840–…', '14:02:19.050 UTC'],
        ['3 fingers shown (0.9s)', badge('RESOLVED', 'lime', false, true), 'Gesture', 'Person 01 (temp)', 'f#1612–#1634', '13:59:12.880 UTC'],
        ['Posture transition', badge('EXPIRED', 'neutral', false, true), 'Pose', 'Person 01 (temp)', 'f#1410–#1448', '13:54:03.210 UTC'],
      ],
      'Event Timeline Table'
    );
    content.appendChild(tbl);
    const acts = frame({ name: 'Acts', layout: 'HORIZONTAL', gap: 10 });
    const drw = button('Open Details Drawer', 'primary', { h: 36 });
    const ev = button('Open Evidence Details', 'secondary', { h: 36 });
    const ai = button('Ask AI About Selected Event', 'tealSoft', { h: 36, iconNode: icon('sparkles', COLORS.tealDeep, 14) });
    acts.appendChild(drw);
    acts.appendChild(ev);
    acts.appendChild(ai);
    content.appendChild(acts);
    ctx.pendingLinks.push({ sourceNode: drw, targetKey: 'event-drawer', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: ev, targetKey: 'event-evidence', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: ai, targetKey: 'ai-companion', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // Event Details Drawer
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 29 — Event Details Drawer`,
      screenKey: 'event-drawer',
      pageGroup: 'p01',
      activeNav: 'events',
      headerTitle: 'Events & Timeline',
      headerSubtitle: 'Slide-over detail drawer inspecting a confirmed event',
      headerStatusText: '1 Selected',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 1 * DESK_STEP_X,
      y,
    });
    const row = frame({ name: 'Split', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const list = card({ name: 'List', w: 690, pad: 16, gap: 10 });
    list.appendChild(text('Confirmed Events (dimmed behind drawer)', 'captionMedium', { color: COLORS.inkMuted }));
    for (const [t, tm, sel] of [
      ['Open palm held (1.4s · Right hand)', '14:02:18', true],
      ['Entered Zone A (Desk Entry)', '14:01:44', false],
      ['3 fingers shown (0.9s · Right hand)', '13:59:12', false],
    ] as Array<[string, string, boolean]>) {
      const it = frame({ name: t, layout: 'HORIZONTAL', w: 658, pad: 14, fill: sel ? COLORS.tealSoft : COLORS.surfaceSub, stroke: sel ? COLORS.teal : COLORS.border, radius: RADIUS.lg, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      it.appendChild(text(t, sel ? 'bodySemi' : 'body', { color: COLORS.ink }));
      it.appendChild(text(tm, 'micro', { color: COLORS.inkMuted }));
      list.appendChild(it);
    }
    row.appendChild(list);

    const drawer = card({ name: 'Event Details Drawer', w: contentW - 706, pad: 20, gap: 12, shadow: 'drawer' });
    const dh = frame({ name: 'DH', layout: 'HORIZONTAL', w: contentW - 746, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    dh.appendChild(badge('CONFIRMED', 'teal', true));
    const close = button('Close', 'ghost', { h: 28 });
    dh.appendChild(close);
    drawer.appendChild(dh);
    ctx.pendingLinks.push({ sourceNode: close, targetKey: 'events-timeline', navigation: 'NAVIGATE' });
    drawer.appendChild(text('Open palm held (1.4s)', 'headingSM', { color: COLORS.ink }));
    drawer.appendChild(buildCameraStage({ w: contentW - 746, h: 210, scene: 'studio', showHand: true, showPersonBox: true, statusText: 'Snapshot Optional · Not Saved', statusTone: 'neutral' }));
    for (const [k, v] of [
      ['Event ID', 'evt_01J9G4K8...'],
      ['Session Track', 'Person 01 (expires on stop)'],
      ['Source Frames', 'f#1821 → f#1842 (21 frames)'],
      ['Model / Rule', 'HandLandmarker v1 / rule-palm-v2'],
      ['Uncalibrated Score', '0.88 median (task-specific)'],
    ]) {
      const kv = frame({ name: k, layout: 'HORIZONTAL', w: contentW - 746, align: 'SPACE_BETWEEN' });
      kv.appendChild(text(k, 'micro', { color: COLORS.inkMuted }));
      kv.appendChild(text(v, 'captionMedium', { color: COLORS.ink }));
      drawer.appendChild(kv);
    }
    const evBtn = button('Inspect Full Evidence →', 'primary', { w: contentW - 746, h: 36 });
    drawer.appendChild(evBtn);
    ctx.pendingLinks.push({ sourceNode: evBtn, targetKey: 'event-evidence', navigation: 'NAVIGATE' });
    row.appendChild(drawer);
    content.appendChild(row);
    page.appendChild(artboard);
  }

  // Event Evidence Details
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 30 — Event Evidence Details`,
      screenKey: 'event-evidence',
      pageGroup: 'p01',
      activeNav: 'events',
      headerTitle: 'Event Evidence Details',
      headerSubtitle: 'Provenance chain from raw frame IDs → observations → confirmed event',
      headerStatusText: 'Traceable',
      headerStatusTone: 'info',
      showSampleBadge: true,
      x: 2 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Provenance', w: 690, pad: 20, gap: 12 });
    left.appendChild(text('Temporal Validation Trace (evt_01J9G4K8)', 'title', { color: COLORS.ink }));
    left.appendChild(
      simpleTable(
        ['Stage', 'Frame / Time', 'Value', 'Rule Check'],
        [150, 160, 190, 150],
        [
          ['DETECTED', 'f#1821 · 14:02:17.0', '5 fingers (R) · 0.84', 'Above 0.55'],
          ['OBSERVING', 'f#1826 · 14:02:17.3', '6 consecutive frames', 'Window met'],
          ['CONFIRMED', 'f#1842 · 14:02:18.4', 'Held 1.4s · stable', 'Cooldown OK'],
          ['MEDIA POLICY', 'Ephemeral RAM', 'No JPEG persisted', 'Default policy'],
        ],
        'Evidence Trace'
      )
    );
    left.appendChild(buildOverlayLegend(650));
    grid.appendChild(left);

    const right = card({ name: 'Evidence JSON Packet', w: contentW - 706, pad: 20, gap: 10 });
    right.appendChild(text('Structured Event Packet (no raw frames)', 'title', { color: COLORS.ink }));
    const code = frame({ name: 'Code Box', layout: 'VERTICAL', w: contentW - 746, pad: 14, fill: COLORS.forest, radius: RADIUS.lg });
    code.appendChild(
      text(
        '{\n  "schema": "uvi.event.v1",\n  "id": "evt_01J9G4K8",\n  "type": "gesture.open_palm",\n  "state": "CONFIRMED",\n  "camera": "builtin-01",\n  "track": "temp_person_01",\n  "frames": [1821, 1842],\n  "duration_ms": 1400,\n  "raw_media_saved": false,\n  "model": "mediapipe.hand.v1"\n}',
        'mono',
        { color: COLORS.lime, width: contentW - 774 }
      )
    );
    right.appendChild(code);
    const aiBtn = button('Send Evidence Packet to AI Companion', 'primary', { w: contentW - 746, h: 38 });
    right.appendChild(aiBtn);
    ctx.pendingLinks.push({ sourceNode: aiBtn, targetKey: 'ai-companion', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // AI Companion — Workspace & Suggested Prompts
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 32 — AI Companion — Workspace & Suggested Prompts`,
      screenKey: 'ai-workspace',
      pageGroup: 'p01',
      activeNav: 'ai',
      headerTitle: 'AI Companion — Workspace',
      headerSubtitle: 'Local VLM explainer over selected evidence — ask grounded questions without cloud inference',
      headerStatusText: 'Local Model · Ready',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 3 * DESK_STEP_X,
      y,
    });
    const heroCard = card({ name: 'Workspace Hero', w: contentW, pad: 24, gap: 14, fill: COLORS.surface });
    const hh = frame({ name: 'Hero Head', layout: 'HORIZONTAL', w: contentW - 48, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const hhL = frame({ name: 'HL', layout: 'HORIZONTAL', gap: 12, crossAlign: 'CENTER' });
    const icBox = frame({ name: 'AI Icon', layout: 'HORIZONTAL', w: 42, h: 42, fill: COLORS.tealSoft, radius: RADIUS.lg, align: 'CENTER', crossAlign: 'CENTER' });
    icBox.appendChild(icon('sparkles', COLORS.teal, 20));
    hhL.appendChild(icBox);
    const ht = frame({ name: 'HT', layout: 'VERTICAL', gap: 2 });
    ht.appendChild(text('Ask About Observable Visual Evidence', 'headingMD', { color: COLORS.ink }));
    ht.appendChild(text('Answers strictly separate Observed facts, Evidence references, and Uncertainty & limits.', 'caption', { color: COLORS.inkMuted }));
    hhL.appendChild(ht);
    hh.appendChild(hhL);
    hh.appendChild(badge('Local Loopback · Zero Cloud', 'teal', true));
    heroCard.appendChild(hh);

    const promptsGrid = frame({ name: 'Suggested Prompts', layout: 'HORIZONTAL', w: contentW - 48, gap: 12, wrap: true });
    const pw = Math.floor((contentW - 60) / 2);
    const prompts: Array<[string, string]> = [
      ['What is visible in the current camera?', 'Summarize active anonymous person tracks and visible objects.'],
      ['How many temporary tracks are active?', 'Return current session count and zone occupancy snapshot.'],
      ['Describe the last confirmed event', 'Cite event ID, timestamp, module provenance & frame numbers.'],
      ['What changed recently in Zone A?', 'Compare recent confirmed entries/exits in the configured ROI.'],
    ];
    for (const [q, sub] of prompts) {
      const pc = card({ name: q, w: pw, pad: 14, gap: 6, fill: COLORS.surfaceSub, stroke: COLORS.border });
      pc.appendChild(text(q, 'bodySemi', { color: COLORS.ink }));
      pc.appendChild(text(sub, 'caption', { color: COLORS.inkMuted, width: pw - 28 }));
      const askP = button('Ask This Question →', 'secondary', { h: 30 });
      pc.appendChild(askP);
      ctx.pendingLinks.push({ sourceNode: askP, targetKey: 'ai-companion', navigation: 'NAVIGATE' });
      promptsGrid.appendChild(pc);
    }
    heroCard.appendChild(promptsGrid);

    const compRow = frame({ name: 'Composer Row', layout: 'HORIZONTAL', w: contentW - 48, gap: 10, crossAlign: 'CENTER' });
    compRow.appendChild(inputField('Ask about observed facts, counts, gestures, or recent confirmed events…', contentW - 210));
    const askNow = button('Open Conversation', 'primary', { w: 150, h: 38 });
    compRow.appendChild(askNow);
    ctx.pendingLinks.push({ sourceNode: askNow, targetKey: 'ai-companion', navigation: 'NAVIGATE' });
    heroCard.appendChild(compRow);
    content.appendChild(heroCard);

    const policy = card({ name: 'Grounded Guardrail', layout: 'HORIZONTAL', w: contentW, pad: 14, gap: 10, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: 'CENTER' });
    policy.appendChild(icon('shield', COLORS.teal, 16));
    policy.appendChild(text('Policy: Local AI cannot infer emotion, mood, intent, identity, demographics, or medical states. Frames leave memory only if you explicitly attach evidence.', 'caption', { color: COLORS.tealDeep, width: contentW - 60 }));
    content.appendChild(policy);
    page.appendChild(artboard);
  }

  // AI Companion — Evidence References
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 33 — AI Companion — Evidence References`,
      screenKey: 'ai-companion',
      pageGroup: 'p01',
      activeNav: 'ai',
      headerTitle: 'AI Companion',
      headerSubtitle: 'Local VLM explainer over selected evidence — never invents detections or infers emotion/intent',
      headerStatusText: 'Grounded · Local Only',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 4 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Chat Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const chat = card({ name: 'Conversation', w: 760, h: 820, pad: 20, gap: 14, align: 'SPACE_BETWEEN' });
    const msgs = frame({ name: 'Messages', layout: 'VERTICAL', w: 720, gap: 14 });

    // User Q
    const uq = frame({ name: 'User Q', layout: 'HORIZONTAL', w: 720, align: 'MAX' });
    const ub = frame({ name: 'Bubble', layout: 'HORIZONTAL', pad: [12, 16], fill: COLORS.teal, radius: RADIUS.xl });
    ub.appendChild(text('How many people are visible and what happened in the last confirmed event?', 'body', { color: COLORS.white, width: 460 }));
    uq.appendChild(ub);
    msgs.appendChild(uq);

    // Structured Grounded AI Response
    const ab = card({ name: 'AI Response Card', w: 640, pad: 16, gap: 10, fill: COLORS.surfaceSub, stroke: COLORS.border });
    const aHead = frame({ name: 'AH', layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER' });
    aHead.appendChild(icon('sparkles', COLORS.teal, 16));
    aHead.appendChild(text('AI Interpretation · Local Explainer (not detector source of truth)', 'captionMedium', { color: COLORS.tealDeep }));
    ab.appendChild(aHead);

    const sections: Array<[string, string, string]> = [
      ['Observed facts', 'One anonymous person track (Person 01) is visible inside Zone A with a right hand open palm held for 1.4 seconds (5 fingers detected).', COLORS.tealSoft],
      ['Evidence references', 'evt_01J9G4K8 · frames #1821–#1842 · Built-in Camera · MediaPipe Hand Landmarker v1 · 14:02:18 UTC.', COLORS.infoSoft],
      ['Uncertainty & limits', 'Not enough visual evidence to determine intent, mood, or identity. Only observable hand geometry and track count are reported.', COLORS.warningSoft],
    ];
    for (const [hdr, bodyTxt, bg] of sections) {
      const box = frame({ name: hdr, layout: 'VERTICAL', w: 608, pad: 10, gap: 3, fill: bg, radius: RADIUS.md });
      box.appendChild(text(hdr.toUpperCase(), 'micro', { color: COLORS.ink }));
      box.appendChild(text(bodyTxt, 'caption', { color: COLORS.inkSecondary, width: 588 }));
      ab.appendChild(box);
    }
    msgs.appendChild(ab);

    // Second Q showing abstention
    const uq2 = frame({ name: 'User Q2', layout: 'HORIZONTAL', w: 720, align: 'MAX' });
    const ub2 = frame({ name: 'Bubble 2', layout: 'HORIZONTAL', pad: [10, 14], fill: COLORS.teal, radius: RADIUS.xl });
    ub2.appendChild(text('What is behind the closed door off-camera?', 'body', { color: COLORS.white }));
    uq2.appendChild(ub2);
    msgs.appendChild(uq2);

    const abst = card({ name: 'Abstention', w: 540, pad: 12, gap: 4, fill: COLORS.warningSoft, stroke: COLORS.warningBorder });
    abst.appendChild(text('ABSTENTION · Insufficient Evidence', 'micro', { color: '#8B520A' }));
    abst.appendChild(text('Not enough visual evidence. That region is outside the current camera field of view.', 'caption', { color: '#8B520A', width: 516 }));
    msgs.appendChild(abst);

    chat.appendChild(msgs);

    const composer = frame({ name: 'Composer', layout: 'HORIZONTAL', w: 720, gap: 10, crossAlign: 'CENTER' });
    composer.appendChild(inputField('Ask about observed facts, counts, or recent events…', 610));
    composer.appendChild(button('Send', 'primary', { w: 98, h: 38 }));
    chat.appendChild(composer);
    grid.appendChild(chat);

    const evPanel = card({ name: 'Attached Evidence', w: contentW - 776, pad: 18, gap: 12 });
    evPanel.appendChild(text('Attached Evidence Packet', 'title', { color: COLORS.ink }));
    evPanel.appendChild(buildCameraStage({ w: contentW - 812, h: 196, scene: 'studio', showHand: true, showPersonBox: true, statusText: 'Selected Still Snapshot', statusTone: 'neutral' }));
    evPanel.appendChild(text('Images are NOT stored in chat history unless you explicitly opt in.', 'micro', { color: COLORS.inkMuted, width: contentW - 812 }));
    evPanel.appendChild(divider(contentW - 812));
    const backEv = button('Inspect Event Evidence →', 'secondary', { w: contentW - 812, h: 34 });
    evPanel.appendChild(backEv);
    ctx.pendingLinks.push({ sourceNode: backEv, targetKey: 'event-evidence', navigation: 'NAVIGATE' });
    grid.appendChild(evPanel);

    content.appendChild(grid);
    page.appendChild(artboard);
  }

  y += DESK_STEP_Y;

  // =========================================================================
  // SECTION F — RESPONSIVE WEB VIEWPORTS (1024px & 768px — NOT native mobile!)
  // =========================================================================
  await ctx.yieldStep('Page 01: Responsive web viewports (4 screens)');
  startSection('F — Responsive Web Viewports');
  y = placeRowBanner(
    ctx,
    'F · Responsive Web Viewports (1024px & 768px)',
    'Web application responsive breakpoints — narrow desktop icon rail (1024px) & tablet web layout (768px). No native mobile app.',
    'WEB RESPONSIVE · 4 SCREENS',
    y,
    3
  );

  // 1024×1000 Narrow Desktop — Live Studio
  {
    const ab = frame({ name: `${UVI_PREFIX} 34 — Responsive — Live Studio (1024px Web)`, layout: 'HORIZONTAL', x: 0, y, w: LAYOUT.narrowW, h: LAYOUT.desktopH, fill: COLORS.canvas, clip: true, shadow: 'float' });
    const rail = frame({ name: 'Icon Rail (68px)', layout: 'VERTICAL', w: 68, h: LAYOUT.desktopH, fill: COLORS.forest, pad: [18, 12], gap: 14, crossAlign: 'CENTER' });
    rail.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 30), 'Mark', 30, 30));
    rail.appendChild(divider(40, COLORS.forestBorder));
    for (const ic of ['overview', 'live', 'camera', 'layers', 'timeline', 'sparkles', 'shield', 'settings'] as const) {
      const btn = frame({ name: ic, layout: 'HORIZONTAL', w: 42, h: 42, fill: ic === 'live' ? COLORS.teal : null, radius: RADIUS.md, align: 'CENTER', crossAlign: 'CENTER' });
      btn.appendChild(icon(ic, ic === 'live' ? COLORS.white : COLORS.forestMuted, 18));
      rail.appendChild(btn);
    }
    ab.appendChild(rail);

    const col = frame({ name: 'Main', layout: 'VERTICAL', w: LAYOUT.narrowW - 68, h: LAYOUT.desktopH });
    const hdr = frame({ name: 'Header', layout: 'HORIZONTAL', w: LAYOUT.narrowW - 68, h: 64, pad: [0, 20], fill: COLORS.surface, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const hl = frame({ name: 'HL', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
    hl.appendChild(text('Live Studio · 1024px Web', 'title', { color: COLORS.ink }));
    hl.appendChild(badge('LIVE', 'live', true, true));
    hdr.appendChild(hl);
    hdr.appendChild(button('Stop All', 'danger', { h: 32 }));
    col.appendChild(hdr);
    col.appendChild(divider(LAYOUT.narrowW - 68));

    const body = frame({ name: 'Body', layout: 'VERTICAL', w: LAYOUT.narrowW - 68, pad: 20, gap: 16 });
    body.appendChild(buildCameraStage({ w: LAYOUT.narrowW - 108, h: 510, scene: 'studio', showPersonBox: true, showHand: true, showEventMarker: true, statusText: 'LIVE · Narrow Web', statusTone: 'live', metaText: '30 FPS preview · 14 FPS infer' }));
    const feed = card({ name: 'Stacked Feed', w: LAYOUT.narrowW - 108, pad: 16, gap: 10 });
    feed.appendChild(text('Recent Confirmed Events (Sample data)', 'title', { color: COLORS.ink }));
    feed.appendChild(text('• 14:02:18 — Open palm held (1.4s · Person 01 temp track)\n• 14:01:44 — Entered Zone A (Desk Entry · f#1740)', 'caption', { color: COLORS.inkSecondary, width: LAYOUT.narrowW - 140 }));
    body.appendChild(feed);
    col.appendChild(body);
    ab.appendChild(col);
    ctx.screens.set('resp-1024', ab);
    ctx.stats.screenCount++;
    page.appendChild(ab);
  }

  // 1024×1000 Narrow Desktop — Overview Dashboard
  {
    const ab = frame({ name: `${UVI_PREFIX} 35 — Responsive — Overview (1024px Web)`, layout: 'HORIZONTAL', x: LAYOUT.narrowW + COL_GAP, y, w: LAYOUT.narrowW, h: LAYOUT.desktopH, fill: COLORS.canvas, clip: true, shadow: 'float' });
    const rail = frame({ name: 'Icon Rail (68px)', layout: 'VERTICAL', w: 68, h: LAYOUT.desktopH, fill: COLORS.forest, pad: [18, 12], gap: 14, crossAlign: 'CENTER' });
    rail.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 30), 'Mark', 30, 30));
    rail.appendChild(divider(40, COLORS.forestBorder));
    for (const ic of ['overview', 'live', 'camera', 'layers', 'timeline', 'sparkles', 'shield', 'settings'] as const) {
      const btn = frame({ name: ic, layout: 'HORIZONTAL', w: 42, h: 42, fill: ic === 'overview' ? COLORS.teal : null, radius: RADIUS.md, align: 'CENTER', crossAlign: 'CENTER' });
      btn.appendChild(icon(ic, ic === 'overview' ? COLORS.white : COLORS.forestMuted, 18));
      rail.appendChild(btn);
    }
    ab.appendChild(rail);
    const col = frame({ name: 'Main', layout: 'VERTICAL', w: LAYOUT.narrowW - 68, h: LAYOUT.desktopH });
    const hdr = frame({ name: 'Header', layout: 'HORIZONTAL', w: LAYOUT.narrowW - 68, h: 64, pad: [0, 20], fill: COLORS.surface, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    hdr.appendChild(text('Overview · 1024px Web', 'title', { color: COLORS.ink }));
    hdr.appendChild(badge('Local Runtime Ready', 'teal', true, true));
    col.appendChild(hdr);
    col.appendChild(divider(LAYOUT.narrowW - 68));
    const body = frame({ name: 'Body', layout: 'VERTICAL', w: LAYOUT.narrowW - 68, pad: 20, gap: 16 });
    const kpiR = frame({ name: 'KPIs', layout: 'HORIZONTAL', w: LAYOUT.narrowW - 108, gap: 12 });
    kpiR.appendChild(kpiCard('Cameras', '1 / 1', 'Local HD ready', 296, { badgeLabel: 'Local', tone: 'teal' }));
    kpiR.appendChild(kpiCard('Modules', '2 on', 'Human + Hands', 296, { badgeLabel: 'Balanced', tone: 'lime' }));
    kpiR.appendChild(kpiCard('Events (1h)', '18', 'Sample data', 296, { badgeLabel: 'Sample', tone: 'warning' }));
    body.appendChild(kpiR);
    body.appendChild(buildCameraStage({ w: LAYOUT.narrowW - 108, h: 400, scene: 'studio', showPersonBox: true, showHand: true, statusText: 'Last Session Preview', statusTone: 'neutral', metaText: '1024px web viewport' }));
    col.appendChild(body);
    ab.appendChild(col);
    ctx.screens.set('resp-overview-1024', ab);
    ctx.stats.screenCount++;
    page.appendChild(ab);
  }

  // 768×1024 Tablet Web — Live Studio
  {
    const ab = frame({ name: `${UVI_PREFIX} 36 — Responsive — Live Studio (768px Tablet Web)`, layout: 'VERTICAL', x: 2 * (LAYOUT.narrowW + COL_GAP), y, w: LAYOUT.tabletW, h: LAYOUT.tabletH, fill: COLORS.canvas, clip: true, shadow: 'float' });
    const hdr = frame({ name: 'Top Bar', layout: 'HORIZONTAL', w: LAYOUT.tabletW, h: 64, pad: [0, 18], fill: COLORS.forest, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const hl = frame({ name: 'HL', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
    hl.appendChild(icon('menu', COLORS.white, 20));
    hl.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 26), 'Mark', 26, 26));
    hl.appendChild(text('UVI · Live Studio', 'title', { color: COLORS.white }));
    hdr.appendChild(hl);
    const hr = frame({ name: 'HR', layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER' });
    hr.appendChild(badge('LIVE', 'live', true, true));
    hr.appendChild(button('Stop', 'danger', { h: 30 }));
    hdr.appendChild(hr);
    ab.appendChild(hdr);

    const body = frame({ name: 'Body', layout: 'VERTICAL', w: LAYOUT.tabletW, pad: 20, gap: 16 });
    body.appendChild(buildCameraStage({ w: 728, h: 410, scene: 'studio', showPersonBox: true, showHand: true, statusText: 'LIVE · Web Tablet', statusTone: 'live', metaText: '768px web viewport' }));
    const metrics = frame({ name: 'Metrics', layout: 'HORIZONTAL', w: 728, gap: 12 });
    metrics.appendChild(kpiCard('Preview', '30 FPS', 'Local stream', 234, { badgeLabel: 'Sample', tone: 'lime' }));
    metrics.appendChild(kpiCard('Analysis', '14 FPS', '2 modules on', 234, { badgeLabel: 'Balanced', tone: 'teal' }));
    metrics.appendChild(kpiCard('Tracks', '1 temp', 'Anonymous', 236, { badgeLabel: 'Local', tone: 'info' }));
    body.appendChild(metrics);
    const ev = card({ name: 'Events', w: 728, pad: 16, gap: 8 });
    ev.appendChild(text('Confirmed Events (Drawer nav collapses above)', 'title', { color: COLORS.ink }));
    ev.appendChild(text('• 14:02:18 — Open palm held (1.4s · f#1842)\n• 14:01:44 — Entered Zone A (f#1740)\n• Raw video not saved by default (web app only, no native mobile app).', 'caption', { color: COLORS.inkSecondary, width: 696 }));
    body.appendChild(ev);
    body.appendChild(
      barChart(
        [
          { label: 'Human', value: 18, color: COLORS.teal },
          { label: 'Hands', value: 32, color: COLORS.lime },
          { label: 'Objects', value: 12, color: COLORS.warning },
        ],
        728,
        110
      )
    );
    ab.appendChild(body);
    ctx.screens.set('resp-768', ab);
    ctx.stats.screenCount++;
    page.appendChild(ab);
  }

  // 768×1024 Tablet Web — Events & AI Companion
  {
    const ab = frame({ name: `${UVI_PREFIX} 37 — Responsive — Events & AI Companion (768px Tablet Web)`, layout: 'VERTICAL', x: 2 * (LAYOUT.narrowW + COL_GAP) + LAYOUT.tabletW + COL_GAP, y, w: LAYOUT.tabletW, h: LAYOUT.tabletH, fill: COLORS.canvas, clip: true, shadow: 'float' });
    const hdr = frame({ name: 'Top Bar', layout: 'HORIZONTAL', w: LAYOUT.tabletW, h: 64, pad: [0, 18], fill: COLORS.forest, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const hl = frame({ name: 'HL', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
    hl.appendChild(icon('menu', COLORS.white, 20));
    hl.appendChild(text('UVI · Events & AI Companion', 'title', { color: COLORS.white }));
    hdr.appendChild(hl);
    hdr.appendChild(badge('Local Only', 'teal', true, true));
    ab.appendChild(hdr);
    const body = frame({ name: 'Body', layout: 'VERTICAL', w: LAYOUT.tabletW, pad: 20, gap: 16 });
    const evCard = card({ name: 'Events Stack', w: 728, pad: 16, gap: 10 });
    evCard.appendChild(text('Confirmed Events (768px Web · Sample data)', 'title', { color: COLORS.ink }));
    evCard.appendChild(text('• 14:02:18 — Open palm held (1.4s · Person 01 temp track · f#1842)\n• 14:01:44 — Entered Zone A (Desk Entry · f#1740)\n• 13:58:02 — Sitting-like posture observed (keypoint geometry)', 'caption', { color: COLORS.inkSecondary, width: 696 }));
    body.appendChild(evCard);
    const aiCard = card({ name: 'Grounded AI Reply', w: 728, pad: 16, gap: 10 });
    aiCard.appendChild(badge('AI Interpretation · Local Explainer', 'teal', true, true));
    const facts = frame({ name: 'Facts', layout: 'VERTICAL', w: 696, pad: 10, gap: 3, fill: COLORS.tealSoft, radius: RADIUS.md });
    facts.appendChild(text('OBSERVED FACTS', 'micro', { color: COLORS.ink }));
    facts.appendChild(text('One temporary person track (Person 01) held an open palm for 1.4s inside Zone A.', 'caption', { color: COLORS.inkSecondary, width: 676 }));
    aiCard.appendChild(facts);
    const unc = frame({ name: 'Uncertainty', layout: 'VERTICAL', w: 696, pad: 10, gap: 3, fill: COLORS.warningSoft, radius: RADIUS.md });
    unc.appendChild(text('UNCERTAINTY & LIMITS', 'micro', { color: '#8B520A' }));
    unc.appendChild(text('Does not infer identity, mood, or intent. Web application only (no native mobile app).', 'caption', { color: '#8B520A', width: 676 }));
    aiCard.appendChild(unc);
    body.appendChild(aiCard);
    ab.appendChild(body);
    ctx.screens.set('resp-events-768', ab);
    ctx.stats.screenCount++;
    page.appendChild(ab);
  }
  endSections();
}
