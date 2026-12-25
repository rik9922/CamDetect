import { COLORS, LAYOUT, PRIVACY_PILL_TEXT, RADIUS, UVI_PREFIX } from './tokens';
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
  emptyStateIllustrationSvg,
  handLandmarksSvg,
  icon,
  trajectorySvg,
  zoneHeatmapSvg,
} from './assets';
import { buildDesktopShell } from './chrome';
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

export async function buildPage02(ctx: PageBuildContext): Promise<void> {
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
  // SECTION G — EXPERIENCES (4 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Experiences (4 screens)');
  startSection('G — Experiences');
  y = placeRowBanner(
    ctx,
    'G · Experiences (4 Screens)',
    'Journey E (part 1): Opt-in, rate-limited interactive experiences triggered strictly by confirmed events. Instant stop supported.',
    'JOURNEY E · 4 SCREENS',
    y,
    4
  );

  // 01 Experiences Gallery
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 01 — Experiences Gallery`,
      screenKey: 'exp-gallery',
      pageGroup: 'p02',
      activeNav: 'experiences',
      headerTitle: 'Experiences Gallery',
      headerSubtitle: 'Opt-in interactive studio experiences — visible, reversible & rate-limited',
      headerStatusText: 'Opt-In Only',
      headerStatusTone: 'lime',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const grid = frame({ name: 'Exp Grid', layout: 'HORIZONTAL', w: contentW, gap: 16, wrap: true });
    const cw = Math.floor((contentW - 16) / 2);
    const exps: Array<[string, string, string, BadgeTone, ScreenKey]> = [
      ['Gesture Target Game', 'Match displayed finger counts (1–5) using validated hand gestures. Rate-limited with instant Stop.', 'Hands & Gestures', 'lime', 'exp-game'],
      ['Overlay Reaction Effects', 'Trigger clean geometric rings or subtle lime highlights on confirmed open-palm events.', 'Hands / Motion', 'teal', 'exp-details'],
      ['Local Sound Cue Responder', 'Play a gentle local Web Audio chime when Zone A entry is confirmed (muted by default).', 'Human / Zones', 'info', 'exp-details'],
      ['Motion Rhythm Counter', 'Count repeated arm-raise or hand-wave intervals from replay or live streams (non-medical).', 'Pose / Motion', 'warning', 'exp-preview'],
    ];
    for (const [title, desc, dep, tone, tgt] of exps) {
      const c = card({ name: title, w: cw, pad: 20, gap: 12 });
      const top = frame({ name: 'Top', layout: 'HORIZONTAL', w: cw - 40, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      top.appendChild(badge(dep, tone, true, true));
      top.appendChild(toggle(title === 'Gesture Target Game'));
      c.appendChild(top);
      c.appendChild(text(title, 'headingSM', { color: COLORS.ink }));
      c.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary, width: cw - 40 }));
      const foot = frame({ name: 'Foot', layout: 'HORIZONTAL', w: cw - 40, gap: 10 });
      const openBtn = button('Open Workspace', 'primary', { h: 34 });
      const prevBtn = button('Preview Test', 'secondary', { h: 34 });
      foot.appendChild(openBtn);
      foot.appendChild(prevBtn);
      c.appendChild(foot);
      ctx.pendingLinks.push({ sourceNode: openBtn, targetKey: tgt, navigation: 'NAVIGATE' });
      ctx.pendingLinks.push({ sourceNode: prevBtn, targetKey: 'exp-preview', navigation: 'NAVIGATE' });
      grid.appendChild(c);
    }
    content.appendChild(grid);

    const policy = card({ name: 'Safety Policy', layout: 'HORIZONTAL', w: contentW, pad: 14, gap: 10, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: 'CENTER' });
    policy.appendChild(icon('shield', COLORS.teal, 16));
    policy.appendChild(text('Experiences subscribe ONLY to confirmed events (never raw noisy frames). Humiliating, deceptive, or emotion-inferring modes are excluded by product policy.', 'caption', { color: COLORS.tealDeep, width: contentW - 60 }));
    content.appendChild(policy);
    page.appendChild(artboard);
  }

  // 02 Experience Details
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 02 — Experience Details`,
      screenKey: 'exp-details',
      pageGroup: 'p02',
      activeNav: 'experiences',
      headerTitle: 'Experience Details — Overlay Reaction Effects',
      headerSubtitle: 'Subscribes to confirmed gesture.open_palm events with 2.0s cooldown',
      headerStatusText: 'Configured',
      headerStatusTone: 'teal',
      x: 1 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Details', w: 690, pad: 20, gap: 14 });
    left.appendChild(buildCameraStage({ w: 650, h: 340, scene: 'studio', showHand: true, showEventMarker: true, statusText: 'Experience Sandbox', statusTone: 'teal' }));
    left.appendChild(text('Trigger: Confirmed gesture.open_palm (min 6 frames, right or left hand).\nReaction: Render a 600ms lime confirmation ring in the camera stage.\nSafety: Max 15 triggers / minute circuit breaker.', 'caption', { color: COLORS.inkSecondary, width: 650 }));
    grid.appendChild(left);

    const right = card({ name: 'Controls', w: contentW - 706, pad: 20, gap: 12 });
    right.appendChild(text('Experience Controls', 'title', { color: COLORS.ink }));
    right.appendChild(inputField('2.0 seconds', contentW - 746, { label: 'Cooldown Interval' }));
    right.appendChild(inputField('15 triggers / min', contentW - 746, { label: 'Rate Limit' }));
    const sRow = frame({ name: 'Sound', layout: 'HORIZONTAL', w: contentW - 746, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    sRow.appendChild(text('Optional Local Sound Cue', 'captionMedium', { color: COLORS.ink }));
    sRow.appendChild(toggle(false));
    right.appendChild(sRow);
    const launch = button('Launch Preview Test Mode', 'primary', { w: contentW - 746, h: 38 });
    right.appendChild(launch);
    ctx.pendingLinks.push({ sourceNode: launch, targetKey: 'exp-preview', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 03 Gesture Game Workspace
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 03 — Gesture Game Workspace`,
      screenKey: 'exp-game',
      pageGroup: 'p02',
      activeNav: 'experiences',
      headerTitle: 'Gesture Target Game',
      headerSubtitle: 'Match target finger counts using validated hand landmarks · Opt-in & reversible',
      headerStatusText: 'Game Standby',
      headerStatusTone: 'lime',
      showSampleBadge: true,
      x: 2 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Game Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const stageCol = card({ name: 'Stage', w: 720, pad: 16, gap: 12 });
    stageCol.appendChild(buildCameraStage({ w: 688, h: 388, scene: 'studio', showHand: true, statusText: 'Opt-In Challenge · Sample', statusTone: 'lime', metaText: '5 fingers matched' }));
    const ctrl = frame({ name: 'Ctrl', layout: 'HORIZONTAL', w: 688, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    ctrl.appendChild(button('Pause & Stop Game', 'danger', { h: 36 }));
    ctrl.appendChild(button('Switch to Replay Test', 'secondary', { h: 36 }));
    stageCol.appendChild(ctrl);
    grid.appendChild(stageCol);

    const hud = card({ name: 'Challenge HUD', w: contentW - 736, pad: 20, gap: 14, align: 'CENTER', crossAlign: 'CENTER' });
    hud.appendChild(badge('TARGET GESTURE', 'lime', true));
    hud.appendChild(importSvg(emptyStateIllustrationSvg('game', 84), 'Target', 84, 84));
    hud.appendChild(text('Show 5 Fingers', 'headingLG', { color: COLORS.ink }));
    hud.appendChild(text('Hold steady for 0.8s (debounced)', 'caption', { color: COLORS.inkMuted }));
    hud.appendChild(progressBar(75, 280, COLORS.limeDark, 10));
    hud.appendChild(divider(contentW - 776));
    hud.appendChild(text('Session Score: 4 / 5 (Sample data)', 'title', { color: COLORS.tealDeep }));
    hud.appendChild(text('No images or scores are uploaded anywhere.', 'micro', { color: COLORS.inkMuted }));
    grid.appendChild(hud);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 04 Experience Preview
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 04 — Experience Preview`,
      screenKey: 'exp-preview',
      pageGroup: 'p02',
      activeNav: 'experiences',
      headerTitle: 'Experience Preview & Test Mode',
      headerSubtitle: 'Simulate confirmed events against deterministic replay before enabling live',
      headerStatusText: 'Test Sandbox',
      headerStatusTone: 'info',
      x: 3 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Prev', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Replay Stage', w: 690, pad: 18, gap: 12 });
    left.appendChild(buildCameraStage({ w: 654, h: 368, scene: 'studio', showHand: true, showEventMarker: true, statusText: 'REPLAY TEST · Synthetic Event', statusTone: 'info' }));
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 10 });
    btns.appendChild(button('Fire Test Open Palm', 'primary', { h: 34 }));
    btns.appendChild(button('Fire Test Zone Entry', 'secondary', { h: 34 }));
    const autoBtn = button('View Automations →', 'tealSoft', { h: 34 });
    btns.appendChild(autoBtn);
    left.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: autoBtn, targetKey: 'auto-overview', navigation: 'NAVIGATE' });
    grid.appendChild(left);

    const log = card({ name: 'Dry-Run Log', w: contentW - 706, pad: 18, gap: 10 });
    log.appendChild(text('Simulated Reaction Trace', 'title', { color: COLORS.ink }));
    log.appendChild(importSvg(handLandmarksSvg(92), 'Hand', 92, 92));
    log.appendChild(text('• 14:05:01 — Injected gesture.open_palm\n• 14:05:01 — Cooldown check: PASS\n• 14:05:01 — Triggered local overlay ring\n• 14:05:02 — Duplicate within 2.0s: SUPPRESSED', 'caption', { color: COLORS.inkSecondary, width: contentW - 742 }));
    grid.appendChild(log);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  y += DESK_STEP_Y;

  // =========================================================================
  // SECTION H — AUTOMATIONS (7 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Automations (7 screens)');
  startSection('H — Automations');
  y = placeRowBanner(
    ctx,
    'H · Automations (7 Screens)',
    'Journey E (part 2): Safe local-only rule builder with explicit allowlist, cooldowns, circuit breaker, test mode & execution audit.',
    'AUTOMATIONS · 7 SCREENS',
    y,
    4
  );

  // 05 Automation Overview / List
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 05 — Automation Overview / List`,
      screenKey: 'auto-overview',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Automations',
      headerSubtitle: 'Event-driven rules restricted to harmless local allowlisted actions',
      headerStatusText: '2 Rules Active',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const top = frame({ name: 'Top', layout: 'HORIZONTAL', w: contentW, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    top.appendChild(text('Configured Rules (Sample data)', 'title', { color: COLORS.ink }));
    const create = button('+ Create Automation', 'primary', { h: 36 });
    top.appendChild(create);
    content.appendChild(top);
    ctx.pendingLinks.push({ sourceNode: create, targetKey: 'auto-create', navigation: 'NAVIGATE' });

    content.appendChild(
      simpleTable(
        ['Rule Name', 'Trigger Event', 'Local Action', 'Cooldown', 'Status'],
        [280, 260, 240, 140, 232],
        [
          ['Desk Focus Chime', 'gesture.open_palm (confirmed)', 'Local toast + subtle chime', '10 s', badge('Active', 'teal', true, true)],
          ['Zone A Counter Log', 'zone.entered (Zone A)', 'Append local audit record', '5 s', badge('Active', 'teal', true, true)],
          ['Low-Light Alert', 'env.low_light (sustained)', 'Banner caution indicator', '60 s', badge('Paused', 'neutral', false, true)],
          ['Loop Test Guard', 'action.overlay_ring', 'Blocked by recursion check', '—', badge('Rule Error', 'error', true, true)],
        ],
        'Automation Rules Table'
      )
    );
    const bar = frame({ name: 'Bar', layout: 'HORIZONTAL', gap: 10 });
    const hBtn = button('Execution History', 'secondary', { h: 34 });
    const eBtn = button('Inspect Rule Error', 'secondary', { h: 34 });
    bar.appendChild(hBtn);
    bar.appendChild(eBtn);
    content.appendChild(bar);
    ctx.pendingLinks.push({ sourceNode: hBtn, targetKey: 'auto-history', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: eBtn, targetKey: 'auto-error', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 06 Create Automation & Trigger Selection
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 06 — Create Automation & Trigger Selection`,
      screenKey: 'auto-create',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Create Automation · Step 1: Trigger',
      headerSubtitle: 'Select a validated event type (raw per-frame detections cannot trigger rules)',
      headerStatusText: 'Step 1 of 4',
      headerStatusTone: 'info',
      x: 1 * DESK_STEP_X,
      y,
    });
    content.appendChild(inputField('Desk Focus Notification', contentW, { label: 'Rule Name' }));
    const grid = frame({ name: 'Triggers', layout: 'HORIZONTAL', w: contentW, gap: 16, wrap: true });
    const tw = Math.floor((contentW - 16) / 2);
    for (const [title, desc, sel] of [
      ['Confirmed Hand Gesture', 'e.g., open palm held, 3 fingers, thumbs up (smoothed)', true],
      ['Zone Entry / Exit', 'Anonymous person track enters or leaves configured Zone A', false],
      ['Object Proximity Change', 'Hand near selected object (spatial only, no intent)', false],
      ['Lighting / Visibility Quality', 'Sustained low-light or glare warning flag', false],
    ] as Array<[string, string, boolean]>) {
      const c = card({ name: title, w: tw, pad: 18, gap: 6, fill: sel ? COLORS.tealSoft : COLORS.surface, stroke: sel ? COLORS.teal : COLORS.border });
      c.appendChild(text(title, 'title', { color: COLORS.ink }));
      c.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary, width: tw - 36 }));
      c.appendChild(badge(sel ? 'Selected Trigger' : 'Choose', sel ? 'teal' : 'neutral', sel, true));
      grid.appendChild(c);
    }
    content.appendChild(grid);
    const next = button('Next: Condition Builder →', 'primary', { h: 38 });
    content.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'auto-condition', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 07 Condition Builder
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 07 — Condition Builder`,
      screenKey: 'auto-condition',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Create Automation · Step 2: Conditions',
      headerSubtitle: 'Constrain triggers with camera source, duration, handedness & confidence thresholds',
      headerStatusText: 'Step 2 of 4',
      headerStatusTone: 'info',
      x: 2 * DESK_STEP_X,
      y,
    });
    const builder = card({ name: 'Builder', w: contentW, pad: 22, gap: 14 });
    builder.appendChild(text('ALL of the following conditions must match:', 'title', { color: COLORS.ink }));
    for (const [field, op, val] of [
      ['Camera Source', 'equals', 'Built-in Camera (local)'],
      ['Event Lifecycle', 'equals', 'CONFIRMED'],
      ['Minimum Duration', 'greater than or equal', '1000 ms'],
      ['Handedness', 'equals', 'Any (Left or Right)'],
    ]) {
      const r = frame({ name: field, layout: 'HORIZONTAL', w: contentW - 44, gap: 12, pad: 12, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, crossAlign: 'CENTER' });
      r.appendChild(badge(field, 'teal', false, true));
      r.appendChild(text(op, 'caption', { color: COLORS.inkMuted }));
      r.appendChild(badge(val, 'neutral', false, true));
      builder.appendChild(r);
    }
    builder.appendChild(button('+ Add Condition', 'secondary', { h: 34 }));
    content.appendChild(builder);
    const next = button('Next: Action Selection & Cooldowns →', 'primary', { h: 38 });
    content.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'auto-action', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 08 Action Selection & Cooldowns (SAFE LOCAL ACTIONS ONLY)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 08 — Action Selection & Cooldowns`,
      screenKey: 'auto-action',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Create Automation · Step 3: Safe Local Actions',
      headerSubtitle: 'Strict allowlist: no shell execution, no external webhooks, no file writes or physical device control',
      headerStatusText: 'Step 3 of 4',
      headerStatusTone: 'teal',
      x: 3 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Allowlist', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Actions', w: 660, pad: 20, gap: 12 });
    left.appendChild(text('Allowlisted Local Actions', 'title', { color: COLORS.ink }));
    for (const [t, d, on] of [
      ['Show Local Studio Toast', 'Compact banner notification inside browser tab', true],
      ['Highlight Camera Overlay', 'Brief 600ms lime border ring around stage', true],
      ['Play Local Sound Cue', 'Gentle synthesized chime (Web Audio API)', false],
      ['Append Audit Log Entry', 'Structured event metadata only (no images)', true],
    ] as Array<[string, string, boolean]>) {
      const r = frame({ name: t, layout: 'HORIZONTAL', w: 620, pad: 12, fill: on ? COLORS.tealSoft : COLORS.surfaceSub, stroke: on ? COLORS.tealTint : COLORS.border, radius: RADIUS.lg, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      const info = frame({ name: 'Info', layout: 'VERTICAL', gap: 2 });
      info.appendChild(text(t, 'bodySemi', { color: COLORS.ink }));
      info.appendChild(text(d, 'micro', { color: COLORS.inkSecondary }));
      r.appendChild(info);
      r.appendChild(toggle(on));
      left.appendChild(r);
    }
    grid.appendChild(left);

    const right = card({ name: 'Cooldowns', w: contentW - 676, pad: 20, gap: 12 });
    right.appendChild(text('Rate Limits & Circuit Breaker', 'title', { color: COLORS.ink }));
    right.appendChild(inputField('10 seconds', contentW - 716, { label: 'Cooldown After Match' }));
    right.appendChild(inputField('20 executions / hour', contentW - 716, { label: 'Max Executions Cap' }));
    right.appendChild(text('Blocked by policy:\n• Arbitrary shell / CLI commands\n• External HTTP / webhook calls\n• Unrestricted filesystem writes', 'caption', { color: COLORS.error, width: contentW - 716 }));
    const next = button('Next: Preview & Test Mode →', 'primary', { w: contentW - 716, h: 38 });
    right.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'auto-preview', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 09 Automation Preview & Test Mode (row +1, col 0)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 09 — Automation Preview & Test Mode`,
      screenKey: 'auto-preview',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Automation Preview & Test Mode',
      headerSubtitle: 'Dry-run rule evaluation showing exactly why a rule matched or was skipped',
      headerStatusText: 'Dry-Run Mode',
      headerStatusTone: 'info',
      x: 0,
      y: y + DESK_STEP_Y,
    });
    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Rule Summary', w: 560, pad: 20, gap: 10 });
    left.appendChild(text('Rule: Desk Focus Notification', 'title', { color: COLORS.ink }));
    left.appendChild(text('IF gesture.open_palm CONFIRMED ≥ 1000ms\nTHEN Show Local Toast + Overlay Ring\nLIMIT 10s cooldown · 20/hr max', 'mono', { color: COLORS.tealDeep, width: 520 }));
    left.appendChild(button('Run Synthetic Test Match', 'primary', { h: 38 }));
    grid.appendChild(left);

    const right = card({ name: 'Evaluation Trace', w: contentW - 576, pad: 20, gap: 10 });
    right.appendChild(text('Diagnostic Trace', 'title', { color: COLORS.ink }));
    right.appendChild(
      simpleTable(
        ['Check', 'Result'],
        [360, 176],
        [
          ['Lifecycle == CONFIRMED', badge('PASS', 'live', true, true)],
          ['Duration >= 1000 ms (1400 ms)', badge('PASS', 'live', true, true)],
          ['Action allowlist verified', badge('PASS', 'live', true, true)],
          ['Recursion / loop guard', badge('PASS', 'live', true, true)],
        ],
        'Eval Trace'
      )
    );
    const save = button('Save Rule & Open History', 'primary', { h: 36 });
    right.appendChild(save);
    ctx.pendingLinks.push({ sourceNode: save, targetKey: 'auto-history', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 10 Execution History & Detail (row +1, col 1)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 10 — Execution History & Detail`,
      screenKey: 'auto-history',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Execution History & Detail',
      headerSubtitle: 'Local audit trail of matched, throttled & skipped automation runs',
      headerStatusText: 'Audit Trail',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 1 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    content.appendChild(
      simpleTable(
        ['Time', 'Rule', 'Evidence Event', 'Outcome', 'Notes'],
        [180, 240, 230, 160, 342],
        [
          ['14:02:18', 'Desk Focus Chime', 'evt_01J9G4K8', badge('Executed', 'live', true, true), 'Local toast + overlay ring'],
          ['14:02:21', 'Desk Focus Chime', 'evt_01J9G4M1', badge('Cooldown', 'warning', true, true), 'Suppressed (3s < 10s)'],
          ['14:01:44', 'Zone A Counter Log', 'evt_01J9G4F0', badge('Executed', 'live', true, true), 'Metadata appended locally'],
          ['13:52:09', 'Loop Test Guard', 'internal.ring', badge('Blocked', 'error', true, true), 'Self-trigger prevented'],
        ],
        'Execution Log'
      )
    );
    const errBtn = button('Inspect Blocked Rule Error →', 'secondary', { h: 36 });
    content.appendChild(errBtn);
    ctx.pendingLinks.push({ sourceNode: errBtn, targetKey: 'auto-error', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 11 Rule Error State (row +1, col 2)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 11 — Rule Error State`,
      screenKey: 'auto-error',
      pageGroup: 'p02',
      activeNav: 'automations',
      headerTitle: 'Rule Error — Circuit Breaker Tripped',
      headerSubtitle: 'Loop Test Guard was disabled automatically to prevent recursive execution',
      headerStatusText: 'RULE ERROR',
      headerStatusTone: 'error',
      runtimeStatusLabel: '1 Rule Disabled',
      runtimeStatusColor: COLORS.error,
      x: 2 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    const err = card({ name: 'Error Card', w: contentW, pad: 26, gap: 12, fill: COLORS.errorSoft, stroke: COLORS.errorBorder });
    err.appendChild(badge('CIRCUIT BREAKER · RECURSION BLOCKED', 'error', true));
    err.appendChild(text('Self-Trigger Loop Prevented', 'headingMD', { color: '#962824' }));
    err.appendChild(text('Rule "Loop Test Guard" subscribed to its own output action (action.overlay_ring). UVI automatically disabled the rule after 1 guard check.', 'body', { color: '#7D2320', width: contentW - 80 }));
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 10 });
    const edit = button('Edit Trigger Condition', 'primary', { h: 36 });
    const back = button('Back to Rules List', 'secondary', { h: 36 });
    btns.appendChild(edit);
    btns.appendChild(back);
    err.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: edit, targetKey: 'auto-condition', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: back, targetKey: 'auto-overview', navigation: 'NAVIGATE' });
    content.appendChild(err);
    page.appendChild(artboard);
  }

  y += 2 * DESK_STEP_Y;

  // =========================================================================
  // SECTION I — ANALYTICS & REPORTS (7 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Analytics & Reports (7 screens)');
  startSection('I — Analytics & Reports');
  y = placeRowBanner(
    ctx,
    'I · Analytics & Reports (7 Screens)',
    'Journey F: Sample-labelled validated metrics, timelines, camera-relative zone heatmaps, trajectories, reports & export dialog.',
    'JOURNEY F · 7 SCREENS',
    y,
    4
  );

  // 12 Analytics Overview
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 12 — Analytics Overview`,
      screenKey: 'ana-overview',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Analytics Overview',
      headerSubtitle: 'Reproducible counts from confirmed local events · Camera-relative semantics',
      headerStatusText: 'Sample data',
      headerStatusTone: 'warning',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const kw = Math.floor((contentW - 48) / 4);
    const kpis = frame({ name: 'KPIs', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    kpis.appendChild(kpiCard('Confirmed Events', '142', 'Last 24h · n=142', kw, { badgeLabel: 'Sample', tone: 'warning', spark: [12, 18, 22, 16, 26, 28, 20] }));
    kpis.appendChild(kpiCard('Zone Entries', '38', 'Zone A · temp tracks', kw, { badgeLabel: 'Sample', tone: 'teal' }));
    kpis.appendChild(kpiCard('Gestures Validated', '64', 'Smoothed ≥6 frames', kw, { badgeLabel: 'Sample', tone: 'lime' }));
    kpis.appendChild(kpiCard('Median Event Dur.', '1.3 s', 'p50 duration', kw, { badgeLabel: 'Sample', tone: 'info' }));
    content.appendChild(kpis);

    const mid = frame({ name: 'Charts', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Bar', w: 690, pad: 18, gap: 12 });
    left.appendChild(text('Events by Category (Sample data · 24h)', 'title', { color: COLORS.ink }));
    left.appendChild(
      barChart(
        [
          { label: 'Human', value: 38, color: COLORS.teal },
          { label: 'Hands', value: 64, color: COLORS.lime },
          { label: 'Pose', value: 14, color: COLORS.info },
          { label: 'Motion', value: 18, color: COLORS.cvTrajectory },
          { label: 'Object', value: 8, color: COLORS.warning },
        ],
        654,
        220
      )
    );
    mid.appendChild(left);

    const right = card({ name: 'Zone Mini', w: contentW - 706, pad: 18, gap: 10 });
    right.appendChild(text('Zone Heatmap Preview (camera-rel)', 'title', { color: COLORS.ink }));
    right.appendChild(importSvg(zoneHeatmapSvg(contentW - 742, 200), 'Heatmap', contentW - 742, 200));
    const navRow = frame({ name: 'Nav', layout: 'HORIZONTAL', w: contentW - 742, gap: 8, wrap: true });
    const b1 = button('Heatmap', 'secondary', { h: 30 });
    const b2 = button('Trajectories', 'secondary', { h: 30 });
    const b3 = button('Export', 'primary', { h: 30 });
    navRow.appendChild(b1);
    navRow.appendChild(b2);
    navRow.appendChild(b3);
    right.appendChild(navRow);
    ctx.pendingLinks.push({ sourceNode: b1, targetKey: 'ana-heatmap', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: b2, targetKey: 'ana-trajectory', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: b3, targetKey: 'ana-export', navigation: 'NAVIGATE' });
    mid.appendChild(right);
    content.appendChild(mid);
    page.appendChild(artboard);
  }

  // 13 Event Analytics
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 13 — Event Analytics`,
      screenKey: 'ana-events',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Event Analytics',
      headerSubtitle: 'Category breakdown, debounce suppression ratio & sample coverage',
      headerStatusText: 'Sample data',
      headerStatusTone: 'warning',
      showSampleBadge: true,
      x: 1 * DESK_STEP_X,
      y,
    });
    content.appendChild(
      simpleTable(
        ['Category', 'Confirmed', 'Suppressed (Debounce)', 'Median Dur.', 'Coverage Note'],
        [200, 140, 210, 150, 452],
        [
          ['Hands & Gestures', '64', '19 transient filtered', '1.2 s', 'Daylight desk replay + live sample'],
          ['Human / Zones', '38', '6 brief dips filtered', '4.8 s', 'Single camera Zone A'],
          ['Motion', '18', '4 short bursts filtered', '2.1 s', 'Camera-relative centroid delta'],
          ['Pose (approx.)', '14', '8 hysteresis filtered', '3.5 s', 'Non-diagnostic posture labels'],
          ['Objects', '8', '3 flicker filtered', '6.2 s', 'laptop & cup classes'],
        ],
        'Category Analytics'
      )
    );
    const btn = button('View Activity Timeline →', 'primary', { h: 36 });
    content.appendChild(btn);
    ctx.pendingLinks.push({ sourceNode: btn, targetKey: 'ana-timeline', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 14 Activity Timeline
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 14 — Activity Timeline`,
      screenKey: 'ana-timeline',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Activity Timeline',
      headerSubtitle: 'Event start/end separated from processing latency timestamps',
      headerStatusText: 'Sample data',
      headerStatusTone: 'warning',
      showSampleBadge: true,
      x: 2 * DESK_STEP_X,
      y,
    });
    const tlCard = card({ name: 'Timeline', w: contentW, pad: 20, gap: 14 });
    tlCard.appendChild(text('Session Timeline · 13:00 – 14:15 UTC (Sample data)', 'title', { color: COLORS.ink }));
    for (const [label, col, w] of [
      ['Person 01 (Zone A)', COLORS.teal, 620],
      ['Hands & Gestures', COLORS.lime, 340],
      ['Pose (sitting-like)', COLORS.info, 480],
      ['Motion transitions', COLORS.cvTrajectory, 260],
    ] as Array<[string, string, number]>) {
      const r = frame({ name: label, layout: 'HORIZONTAL', w: contentW - 40, gap: 16, crossAlign: 'CENTER' });
      const lbl = frame({ name: 'L', layout: 'HORIZONTAL', w: 180 });
      lbl.appendChild(text(label, 'captionMedium', { color: COLORS.inkSecondary }));
      r.appendChild(lbl);
      const track = frame({ name: 'Track', layout: 'NONE', w: contentW - 240, h: 24, fill: COLORS.surfaceMuted, radius: 6 });
      const seg = rect('Segment', w, 18, col, 4);
      seg.x = 60;
      seg.y = 3;
      track.appendChild(seg);
      r.appendChild(track);
      tlCard.appendChild(r);
    }
    content.appendChild(tlCard);
    const btn = button('Open Zone Heatmap →', 'primary', { h: 36 });
    content.appendChild(btn);
    ctx.pendingLinks.push({ sourceNode: btn, targetKey: 'ana-heatmap', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 15 Zone Heatmap
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 15 — Zone Heatmap`,
      screenKey: 'ana-heatmap',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Zone Heatmap',
      headerSubtitle: 'Opt-in spatial dwell density in camera-relative pixel coordinates (uncalibrated)',
      headerStatusText: 'Camera-Relative · Sample',
      headerStatusTone: 'warning',
      showSampleBadge: true,
      x: 3 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Map', w: 790, pad: 18, gap: 10 });
    left.appendChild(importSvg(zoneHeatmapSvg(754, 376), 'Zone Heatmap', 754, 376));
    left.appendChild(text('Coordinates are normalized [0..1] camera frame positions. No physical floor-plan meters implied.', 'micro', { color: COLORS.inkMuted }));
    grid.appendChild(left);

    const right = card({ name: 'Legend', w: contentW - 806, pad: 18, gap: 12 });
    right.appendChild(text('Zone Summary (Sample)', 'title', { color: COLORS.ink }));
    right.appendChild(text('Zone A (Desk Entry): 38 entries · 72% dwell share\nOpt-in collection: Enabled for this session', 'caption', { color: COLORS.inkSecondary, width: contentW - 842 }));
    const next = button('Trajectory Visualisation →', 'primary', { w: contentW - 842, h: 36 });
    right.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'ana-trajectory', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 16 Trajectory Visualisation (row +1, col 0)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 16 — Trajectory Visualisation`,
      screenKey: 'ana-trajectory',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Trajectory Visualisation',
      headerSubtitle: 'Bounded anonymous centroid paths within a single camera session',
      headerStatusText: 'Single Camera Only',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0,
      y: y + DESK_STEP_Y,
    });
    const c = card({ name: 'Traj Card', w: contentW, pad: 20, gap: 14 });
    c.appendChild(buildCameraStage({ w: contentW - 40, h: 420, scene: 'studio', showZone: true, showTrajectory: true, showPersonBox: true, statusText: 'Trajectory Overlay · Sample', statusTone: 'teal' }));
    const row = frame({ name: 'Row', layout: 'HORIZONTAL', w: contentW - 40, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    row.appendChild(importSvg(trajectorySvg(128, 64), 'Traj Sample', 128, 64));
    row.appendChild(text('Tracks never cross between cameras and reset immediately when a session ends.', 'caption', { color: COLORS.inkSecondary, width: 520 }));
    const rep = button('Open Reports →', 'primary', { h: 36 });
    row.appendChild(rep);
    ctx.pendingLinks.push({ sourceNode: rep, targetKey: 'ana-reports', navigation: 'NAVIGATE' });
    c.appendChild(row);
    content.appendChild(c);
    page.appendChild(artboard);
  }

  // 17 Reports (row +1, col 1)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 17 — Reports`,
      screenKey: 'ana-reports',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Reports',
      headerSubtitle: 'Structured local summaries ready for reproducible JSON / CSV export',
      headerStatusText: 'Local Only',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 1 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    content.appendChild(
      simpleTable(
        ['Report', 'Period', 'Format', 'Records', 'Action'],
        [300, 200, 140, 140, 372],
        [
          ['Daily Confirmed Events Summary', 'Last 24h', 'CSV / JSON', '142', button('Export…', 'primary', { h: 28 })],
          ['Hand Gesture Calibration Audit', 'Replay Set #1', 'JSON', '48', button('Export…', 'secondary', { h: 28 })],
          ['Session Runtime Telemetry', 'Last Session', 'JSON', '610', button('Export…', 'secondary', { h: 28 })],
        ],
        'Reports Table'
      )
    );
    const exp = button('Open Export Dialog →', 'primary', { h: 38 });
    content.appendChild(exp);
    ctx.pendingLinks.push({ sourceNode: exp, targetKey: 'ana-export', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 18 Export Dialog (row +1, col 2)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 18 — Export Dialog`,
      screenKey: 'ana-export',
      pageGroup: 'p02',
      activeNav: 'analytics',
      headerTitle: 'Export Local Data',
      headerSubtitle: 'User-initiated export · Explicit warning before including any saved snapshots',
      headerStatusText: 'Metadata Default',
      headerStatusTone: 'teal',
      x: 2 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    const wrap = frame({ name: 'Center', layout: 'VERTICAL', w: contentW, h: 720, align: 'CENTER', crossAlign: 'CENTER' });
    const dlg = card({ name: 'Export Modal', w: 580, pad: 28, gap: 14, shadow: 'drawer' });
    dlg.appendChild(text('Export Confirmed Event Records', 'headingSM', { color: COLORS.ink }));
    dlg.appendChild(inputField('JSON (schema uvi.event.v1)', 524, { label: 'Export Format' }));
    dlg.appendChild(inputField('Last 24 hours (142 records · ~84 KB)', 524, { label: 'Date Range' }));
    const sRow = frame({ name: 'Stills Toggle', layout: 'HORIZONTAL', w: 524, pad: 12, fill: COLORS.warningSoft, stroke: COLORS.warningBorder, radius: RADIUS.md, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    sRow.appendChild(text('Include explicitly saved stills (0 saved)', 'captionMedium', { color: '#8B520A' }));
    sRow.appendChild(toggle(false));
    dlg.appendChild(sRow);
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', w: 524, gap: 10, align: 'MAX' });
    const cancel = button('Cancel', 'secondary', { h: 36 });
    const go = button('Download Local File', 'primary', { h: 36, iconNode: icon('export', COLORS.white, 14) });
    btns.appendChild(cancel);
    btns.appendChild(go);
    dlg.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: cancel, targetKey: 'ana-reports', navigation: 'NAVIGATE' });
    wrap.appendChild(dlg);
    content.appendChild(wrap);
    page.appendChild(artboard);
  }

  y += 2 * DESK_STEP_Y;

  // =========================================================================
  // SECTION J — MODELS & PROCESSING (5 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Models & Processing (5 screens)');
  startSection('J — Models & Processing');
  y = placeRowBanner(
    ctx,
    'J · Models & Processing (5 Screens)',
    'Journey G (part 1): Model Catalogue showing ALL 9 lifecycle states & licence verification, Model Details, SHA-256 Verification, Installed Models & Processing Profiles.',
    'JOURNEY G · 5 SCREENS',
    y,
    5
  );

  // 19 Model Catalogue (ALL 9 LIFECYCLE STATES)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 19 — Model Catalogue (9 Lifecycle States)`,
      screenKey: 'mdl-catalogue',
      pageGroup: 'p02',
      activeNav: 'models',
      headerTitle: 'Model Catalogue',
      headerSubtitle: 'All 9 lifecycle states · Separate code vs weight licence verification · SHA-256 required',
      headerStatusText: 'No Auto-Download',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const tbl = simpleTable(
      ['Model', 'Task', 'Lifecycle State', 'Code / Weight Licence', 'Size'],
      [280, 170, 180, 382, 140],
      [
        ['MediaPipe Hand Landmarker', 'Hands / 21-pt', badge('READY', 'live', true, true), 'Apache-2.0 / Check model card', '12.4 MB'],
        ['Person Detector (ONNX)', 'Human', badge('INSTALLED', 'teal', true, true), 'Apache-2.0 / Verified weights', '26.8 MB'],
        ['MediaPipe Pose Landmarker', 'Pose', badge('LOADING', 'warning', true, true), 'Apache-2.0 / Check model card', '28.1 MB'],
        ['Common-Object Detector', 'Objects', badge('VERIFYING', 'warning', true, true), 'Apache-2.0 / Pending review', '42.0 MB'],
        ['Local VLM (Qwen-VL cand.)', 'Companion', badge('DOWNLOADING', 'info', true, true), 'Check exact checkpoint licence', '2.8 GB'],
        ['Temporal Action (cand.)', 'Motion', badge('AVAILABLE', 'info', true, true), 'UNDER_EVALUATION', '84.0 MB'],
        ['Legacy Prototype Pack', 'Archived', badge('FAILED', 'error', true, true), 'Hash mismatch detected', '18.2 MB'],
        ['Low-Light Enhancer (opt.)', 'Environment', badge('DISABLED', 'neutral', false, true), 'MIT / User disabled', '9.6 MB'],
        ['Deprecated Test Weights', 'Removed', badge('REMOVED', 'neutral', false, true), 'Manifest kept for audit', '0 MB'],
      ],
      'Model Registry (All 9 States)'
    );
    content.appendChild(tbl);
    const acts = frame({ name: 'Acts', layout: 'HORIZONTAL', gap: 10 });
    const dBtn = button('Inspect Model Details →', 'primary', { h: 36 });
    const iBtn = button('Install & Hash Check →', 'secondary', { h: 36 });
    const insBtn = button('Installed Models', 'secondary', { h: 36 });
    const profBtn = button('Processing Profiles', 'tealSoft', { h: 36 });
    acts.appendChild(dBtn);
    acts.appendChild(iBtn);
    acts.appendChild(insBtn);
    acts.appendChild(profBtn);
    content.appendChild(acts);
    ctx.pendingLinks.push({ sourceNode: dBtn, targetKey: 'mdl-details', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: iBtn, targetKey: 'mdl-install', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: insBtn, targetKey: 'mdl-installed', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: profBtn, targetKey: 'mdl-profiles', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 20 Model Details
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 20 — Model Details`,
      screenKey: 'mdl-details',
      pageGroup: 'p02',
      activeNav: 'models',
      headerTitle: 'Model Details — MediaPipe Hand Landmarker',
      headerSubtitle: 'Exact manifest provenance, licences, SHA-256 & hardware contract',
      headerStatusText: 'READY',
      headerStatusTone: 'live',
      x: 1 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Grid', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const left = card({ name: 'Manifest', w: 690, pad: 20, gap: 10 });
    left.appendChild(text('Manifest & Licence Record', 'title', { color: COLORS.ink }));
    for (const [k, v] of [
      ['Model ID', 'mediapipe.hand_landmarker.v1'],
      ['Code / Runtime Licence', 'Apache-2.0 (Google MediaPipe SDK)'],
      ['Weight Asset Licence', 'Verified in MODEL_ASSET_REGISTER.md'],
      ['Expected SHA-256', '8f4d9c2b…77a1e21c (verified)'],
      ['Size on Disk', '12.4 MB (weights not committed to Git)'],
      ['Backend Observed', 'CPU / WebAssembly SIMD (local)'],
      ['Warm Latency (Sample)', '~18 ms median on baseline'],
    ]) {
      const r = frame({ name: k, layout: 'HORIZONTAL', w: 650, align: 'SPACE_BETWEEN' });
      r.appendChild(text(k, 'caption', { color: COLORS.inkMuted }));
      r.appendChild(text(v, 'captionMedium', { color: COLORS.ink }));
      left.appendChild(r);
      left.appendChild(divider(650));
    }
    grid.appendChild(left);

    const right = card({ name: 'Actions', w: contentW - 706, pad: 20, gap: 12 });
    right.appendChild(text('Lifecycle Actions', 'title', { color: COLORS.ink }));
    right.appendChild(badge('READY · Warm in Worker', 'live', true));
    right.appendChild(button('Unload from Memory', 'secondary', { w: contentW - 746, h: 36 }));
    right.appendChild(button('Disable Module', 'secondary', { w: contentW - 746, h: 36 }));
    const verify = button('Re-run SHA-256 Verification →', 'primary', { w: contentW - 746, h: 36 });
    right.appendChild(verify);
    ctx.pendingLinks.push({ sourceNode: verify, targetKey: 'mdl-install', navigation: 'NAVIGATE' });
    grid.appendChild(right);
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 21 Model Installation & Verification (Hash Check)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 21 — Model Installation & Verification`,
      screenKey: 'mdl-install',
      pageGroup: 'p02',
      activeNav: 'models',
      headerTitle: 'Model Installation & Verification',
      headerSubtitle: 'Explicit size, source & licence disclosure followed by mandatory SHA-256 check',
      headerStatusText: 'VERIFYING',
      headerStatusTone: 'warning',
      x: 2 * DESK_STEP_X,
      y,
    });
    const st = card({ name: 'Install Card', w: contentW, pad: 24, gap: 14 });
    st.appendChild(text('Installing: Common-Object Detector (42.0 MB)', 'headingSM', { color: COLORS.ink }));
    st.appendChild(text('Step 1: Licence & size accepted  →  Step 2: Download complete (100%)  →  Step 3: Verifying SHA-256 hash before enabling load…', 'caption', { color: COLORS.inkSecondary }));
    st.appendChild(progressBar(78, contentW - 48, COLORS.teal, 10));
    const code = frame({ name: 'Hash Box', layout: 'VERTICAL', w: contentW - 48, pad: 14, fill: COLORS.forest, radius: RADIUS.lg, gap: 4 });
    code.appendChild(text('EXPECTED  sha256: 4a10f9d8e2b7...6120c3a8', 'mono', { color: COLORS.forestMuted }));
    code.appendChild(text('OBSERVED  sha256: 4a10f9d8e2b7...6120c3a8  [MATCH OK]', 'mono', { color: COLORS.lime }));
    st.appendChild(code);
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 10 });
    btns.appendChild(button('Cancel & Remove Partial', 'danger', { h: 36 }));
    const done = button('Open Installed Models →', 'primary', { h: 36 });
    btns.appendChild(done);
    st.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: done, targetKey: 'mdl-installed', navigation: 'NAVIGATE' });
    content.appendChild(st);
    page.appendChild(artboard);
  }

  // 22 Installed Models
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 22 — Installed Models`,
      screenKey: 'mdl-installed',
      pageGroup: 'p02',
      activeNav: 'models',
      headerTitle: 'Installed Models',
      headerSubtitle: 'Local model storage footprint & explicit load/unload controls',
      headerStatusText: '39.2 MB Local',
      headerStatusTone: 'teal',
      x: 3 * DESK_STEP_X,
      y,
    });
    content.appendChild(
      simpleTable(
        ['Model', 'State', 'Hash', 'Disk', 'Action'],
        [320, 170, 220, 130, 312],
        [
          ['MediaPipe Hand Landmarker', badge('READY', 'live', true, true), 'SHA-256 Verified', '12.4 MB', button('Unload', 'secondary', { h: 28 })],
          ['Person Detector (ONNX)', badge('INSTALLED', 'teal', true, true), 'SHA-256 Verified', '26.8 MB', button('Load', 'primary', { h: 28 })],
          ['Low-Light Enhancer', badge('DISABLED', 'neutral', false, true), 'SHA-256 Verified', '9.6 MB', button('Enable', 'secondary', { h: 28 })],
        ],
        'Installed Models'
      )
    );
    const prof = button('Configure Processing Profiles →', 'primary', { h: 36 });
    content.appendChild(prof);
    ctx.pendingLinks.push({ sourceNode: prof, targetKey: 'mdl-profiles', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 23 Processing Profiles
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 23 — Processing Profiles`,
      screenKey: 'mdl-profiles',
      pageGroup: 'p02',
      activeNav: 'models',
      headerTitle: 'Processing Profiles',
      headerSubtitle: 'Bounded queue sizes & per-task sampling budgets protect preview responsiveness',
      headerStatusText: 'Balanced Active',
      headerStatusTone: 'teal',
      x: 4 * DESK_STEP_X,
      y,
    });
    const grid = frame({ name: 'Profiles', layout: 'HORIZONTAL', w: contentW, gap: 16, wrap: true });
    const pw = Math.floor((contentW - 16) / 2);
    for (const [title, fps, q, desc, active] of [
      ['Low-Resource', '8 FPS infer', 'Queue max: 2', 'Prioritizes battery & thermal headroom. Person + Hands only.', false],
      ['Balanced (Recommended)', '14 FPS infer', 'Queue max: 4', 'Best preview/analysis balance on 16 GB Apple Silicon.', true],
      ['High-Detail', '20 FPS infer', 'Queue max: 4', 'Enables Pose & Objects at higher CPU/RAM usage.', false],
      ['Custom Profile', 'Per-module', 'Bounded', 'Fine-tune individual task sampling & ROI crop.', false],
    ] as Array<[string, string, string, string, boolean]>) {
      const c = card({ name: title, w: pw, pad: 20, gap: 10, fill: active ? COLORS.tealSoft : COLORS.surface, stroke: active ? COLORS.teal : COLORS.border });
      const top = frame({ name: 'Top', layout: 'HORIZONTAL', w: pw - 40, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      top.appendChild(text(title, 'title', { color: COLORS.ink }));
      top.appendChild(badge(active ? 'Active' : fps, active ? 'teal' : 'neutral', active, true));
      c.appendChild(top);
      c.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary, width: pw - 40 }));
      c.appendChild(text(`${fps} · ${q} · Drop oldest on overload`, 'micro', { color: COLORS.inkMuted }));
      grid.appendChild(c);
    }
    content.appendChild(grid);
    const rt = button('Open Runtime Overview →', 'primary', { h: 36 });
    content.appendChild(rt);
    ctx.pendingLinks.push({ sourceNode: rt, targetKey: 'run-overview', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  y += DESK_STEP_Y;

  // =========================================================================
  // SECTION K — RUNTIME & DIAGNOSTICS (3 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Runtime & Diagnostics (3 screens)');
  startSection('K — Runtime & Diagnostics');
  y = placeRowBanner(
    ctx,
    'K · Runtime & Diagnostics (3 Screens)',
    'Journey G (part 2): Local Runtime Overview, separate Preview vs Inference Performance Monitoring, and isolated Worker Diagnostics.',
    'RUNTIME · 3 SCREENS',
    y,
    3
  );

  // 24 Runtime Overview
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 24 — Runtime Overview`,
      screenKey: 'run-overview',
      pageGroup: 'p02',
      activeNav: 'runtime',
      headerTitle: 'Runtime Overview',
      headerSubtitle: 'Local gateway (127.0.0.1:4310) + isolated Python vision worker supervisor',
      headerStatusText: 'All Local Services Ready',
      headerStatusTone: 'teal',
      showSampleBadge: true,
      x: 0,
      y,
    });
    const kw = Math.floor((contentW - 48) / 4);
    const row = frame({ name: 'KPIs', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    row.appendChild(kpiCard('Gateway Bind', '127.0.0.1', 'Loopback only', kw, { badgeLabel: 'Secure', tone: 'teal' }));
    row.appendChild(kpiCard('Python Workers', '1 / 1', 'Healthy · 0 restarts', kw, { badgeLabel: 'Isolated', tone: 'lime' }));
    row.appendChild(kpiCard('WebSocket Events', '0 frames', 'Metadata only', kw, { badgeLabel: 'Clean', tone: 'info' }));
    row.appendChild(kpiCard('Session Uptime', '42m 10s', 'Sample session', kw, { badgeLabel: 'Sample', tone: 'warning' }));
    content.appendChild(row);
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', gap: 10 });
    const pBtn = button('Performance Monitoring →', 'primary', { h: 36 });
    const wBtn = button('Worker Diagnostics →', 'secondary', { h: 36 });
    btns.appendChild(pBtn);
    btns.appendChild(wBtn);
    content.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: pBtn, targetKey: 'run-perf', navigation: 'NAVIGATE' });
    ctx.pendingLinks.push({ sourceNode: wBtn, targetKey: 'run-worker', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 25 Performance Monitoring
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 25 — Performance Monitoring`,
      screenKey: 'run-perf',
      pageGroup: 'p02',
      activeNav: 'runtime',
      headerTitle: 'Performance Monitoring',
      headerSubtitle: 'Preview FPS and inference FPS reported independently with queue depth & p50/p95',
      headerStatusText: 'Sample Telemetry',
      headerStatusTone: 'warning',
      showSampleBadge: true,
      x: 1 * DESK_STEP_X,
      y,
    });
    const kw = Math.floor((contentW - 48) / 4);
    const kpis = frame({ name: 'KPIs', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    kpis.appendChild(kpiCard('Preview FPS', '30.0', 'Non-blocking video', kw, { spark: [29, 30, 30, 29.8, 30], sparkColor: COLORS.live }));
    kpis.appendChild(kpiCard('Inference FPS', '14.2', 'Scheduled tasks', kw, { spark: [12, 14, 15, 13.8, 14.2], sparkColor: COLORS.teal }));
    kpis.appendChild(kpiCard('Latency p50 / p95', '28 / 44 ms', 'Capture → event', kw, { badgeLabel: 'Sample', tone: 'warning' }));
    kpis.appendChild(kpiCard('Queue / Drops', '1 / 4 · 0', 'Bounded buffer', kw, { badgeLabel: 'Healthy', tone: 'teal' }));
    content.appendChild(kpis);
    content.appendChild(
      barChart(
        [
          { label: 'Human', value: 16, color: COLORS.teal },
          { label: 'Hands', value: 18, color: COLORS.lime },
          { label: 'Pose', value: 24, color: COLORS.info },
          { label: 'Object', value: 22, color: COLORS.warning },
          { label: 'Motion', value: 3, color: COLORS.cvTrajectory },
        ],
        contentW,
        180
      )
    );
    const next = button('Open Worker Diagnostics →', 'secondary', { h: 36 });
    content.appendChild(next);
    ctx.pendingLinks.push({ sourceNode: next, targetKey: 'run-worker', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 26 Worker Diagnostics
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 26 — Worker Diagnostics`,
      screenKey: 'run-worker',
      pageGroup: 'p02',
      activeNav: 'runtime',
      headerTitle: 'Worker Diagnostics',
      headerSubtitle: 'Isolated worker process health, restart limits & redacted structured logs',
      headerStatusText: 'IPC Healthy',
      headerStatusTone: 'teal',
      x: 2 * DESK_STEP_X,
      y,
    });
    const logs = frame({ name: 'Redacted Logs', layout: 'VERTICAL', w: contentW, pad: 18, fill: COLORS.forest, radius: RADIUS.xl, gap: 6 });
    logs.appendChild(text('STRUCTURED LOGS · REDACTED (no frames, tokens or personal data)', 'micro', { color: COLORS.lime }));
    logs.appendChild(
      text(
        '14:02:18.402 INFO  [worker-vision] event confirmed id=evt_01J9G4K8 type=gesture.open_palm frames=1821..1842\n14:02:18.405 INFO  [gateway] ws broadcast type=event.confirmed bytes=284\n14:02:19.010 INFO  [scheduler] queue_depth=1/4 dropped=0 preview_fps=30.0 infer_fps=14.2\n14:02:19.200 INFO  [privacy] raw_video_saved=false loopback_only=true',
        'mono',
        { color: COLORS.forestText, width: contentW - 36 }
      )
    );
    content.appendChild(logs);
    const priv = button('Open Privacy Centre →', 'primary', { h: 36 });
    content.appendChild(priv);
    ctx.pendingLinks.push({ sourceNode: priv, targetKey: 'priv-centre', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  y += DESK_STEP_Y;

  // =========================================================================
  // SECTION L — PRIVACY & SECURITY (4 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Privacy & Security (4 screens)');
  startSection('L — Privacy & Security');
  y = placeRowBanner(
    ctx,
    'L · Privacy & Security (4 Screens)',
    'Journey G (part 3): Privacy Centre (Raw Video Not Saved by Default + Stop All), Data Retention, Data Deletion Confirmation & Security / Local Access.',
    'PRIVACY · 4 SCREENS',
    y,
    4
  );

  // 27 Privacy Centre
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 27 — Privacy Centre`,
      screenKey: 'priv-centre',
      pageGroup: 'p02',
      activeNav: 'privacy',
      headerTitle: 'Privacy Centre',
      headerSubtitle: 'User-controlled processing, zero cloud transmission & instant teardown',
      headerStatusText: PRIVACY_PILL_TEXT,
      headerStatusTone: 'teal',
      x: 0,
      y,
    });
    const hero = card({ name: 'Privacy Hero', layout: 'HORIZONTAL', w: contentW, pad: 22, gap: 20, fill: COLORS.tealSoft, stroke: COLORS.tealTint, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    const hl = frame({ name: 'HL', layout: 'HORIZONTAL', gap: 16, crossAlign: 'CENTER' });
    hl.appendChild(importSvg(emptyStateIllustrationSvg('privacy', 72), 'Shield', 72, 72));
    const tx = frame({ name: 'TX', layout: 'VERTICAL', gap: 4 });
    tx.appendChild(text(PRIVACY_PILL_TEXT, 'headingMD', { color: COLORS.tealDeep }));
    tx.appendChild(text('Frames stay in ephemeral local RAM. No facial matching, emotion inference, or external telemetry.', 'caption', { color: COLORS.tealDeep, width: 580 }));
    hl.appendChild(tx);
    hero.appendChild(hl);
    hero.appendChild(button('Stop All Processing', 'danger', { h: 42, iconNode: icon('stop', COLORS.white, 15) }));
    content.appendChild(hero);

    const grid = frame({ name: 'Nav Cards', layout: 'HORIZONTAL', w: contentW, gap: 16 });
    const cw = Math.floor((contentW - 32) / 3);
    for (const [title, desc, tgt] of [
      ['Data Retention Policy', 'Configure metadata expiry (default 14 days) and storage caps.', 'priv-retention'],
      ['Delete Local Data', 'Delete single event, date range, or full local database.', 'priv-delete'],
      ['Security & Local Access', '127.0.0.1 binding, origin checks & session token rotation.', 'priv-security'],
    ] as Array<[string, string, ScreenKey]>) {
      const c = card({ name: title, w: cw, pad: 20, gap: 10 });
      c.appendChild(text(title, 'title', { color: COLORS.ink }));
      c.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary, width: cw - 40 }));
      const b = button('Open →', 'secondary', { h: 32 });
      c.appendChild(b);
      grid.appendChild(c);
      ctx.pendingLinks.push({ sourceNode: b, targetKey: tgt, navigation: 'NAVIGATE' });
    }
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 28 Data Retention
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 28 — Data Retention`,
      screenKey: 'priv-retention',
      pageGroup: 'p02',
      activeNav: 'privacy',
      headerTitle: 'Data Retention',
      headerSubtitle: 'Per-class expiry rules keeping local storage minimal & bounded',
      headerStatusText: 'Metadata Only',
      headerStatusTone: 'teal',
      x: 1 * DESK_STEP_X,
      y,
    });
    content.appendChild(
      simpleTable(
        ['Data Class', 'Default Policy', 'Current Storage', 'Auto-Expiry'],
        [290, 290, 220, 352],
        [
          ['Raw Video / Live Frames', 'Never stored (RAM only)', '0 B', 'Immediate drop after infer'],
          ['Temporary Person Tracks', 'Session-scoped only', '0 B on stop', 'Expire on stop / 30s lost'],
          ['Confirmed Event Metadata', 'Keep 14 days locally', '1.4 MB (Sample)', 'Pruned daily'],
          ['AI Companion Chat Text', 'Keep 7 days (no images)', '24 KB (Sample)', 'User deletable anytime'],
        ],
        'Retention Policy'
      )
    );
    const del = button('Manage Data Deletion →', 'danger', { h: 36 });
    content.appendChild(del);
    ctx.pendingLinks.push({ sourceNode: del, targetKey: 'priv-delete', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  // 29 Data Deletion Confirmation
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 29 — Data Deletion Confirmation`,
      screenKey: 'priv-delete',
      pageGroup: 'p02',
      activeNav: 'privacy',
      headerTitle: 'Data Deletion Confirmation',
      headerSubtitle: 'Irreversible local deletion covering metadata, references & derived analytics',
      headerStatusText: 'Confirmation Required',
      headerStatusTone: 'error',
      x: 2 * DESK_STEP_X,
      y,
    });
    const wrap = frame({ name: 'Center', layout: 'VERTICAL', w: contentW, h: 720, align: 'CENTER', crossAlign: 'CENTER' });
    const dlg = card({ name: 'Delete Modal', w: 580, pad: 28, gap: 14, shadow: 'drawer', stroke: COLORS.errorBorder });
    dlg.appendChild(badge('DESTRUCTIVE LOCAL ACTION', 'error', true));
    dlg.appendChild(text('Delete All Local Event Records?', 'headingSM', { color: COLORS.ink }));
    dlg.appendChild(text('This permanently deletes 142 event records, 38 zone summaries and AI chat history from your local database. Model weights and settings are preserved.', 'caption', { color: COLORS.inkSecondary, width: 524 }));
    dlg.appendChild(inputField('Type DELETE to confirm', 524, { label: 'Confirmation', state: 'error' }));
    const btns = frame({ name: 'Btns', layout: 'HORIZONTAL', w: 524, gap: 10, align: 'MAX' });
    const cancel = button('Cancel', 'secondary', { h: 36 });
    const delBtn = button('Delete Permanently', 'danger', { h: 36 });
    btns.appendChild(cancel);
    btns.appendChild(delBtn);
    dlg.appendChild(btns);
    ctx.pendingLinks.push({ sourceNode: cancel, targetKey: 'priv-centre', navigation: 'NAVIGATE' });
    wrap.appendChild(dlg);
    content.appendChild(wrap);
    page.appendChild(artboard);
  }

  // 30 Security & Local Access
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 30 — Security & Local Access`,
      screenKey: 'priv-security',
      pageGroup: 'p02',
      activeNav: 'privacy',
      headerTitle: 'Security & Local Access',
      headerSubtitle: 'Loopback isolation, origin/Host validation & per-session pairing token',
      headerStatusText: 'Loopback Only',
      headerStatusTone: 'teal',
      x: 3 * DESK_STEP_X,
      y,
    });
    content.appendChild(
      simpleTable(
        ['Control', 'Status', 'Detail'],
        [290, 180, 682],
        [
          ['Bind Address', badge('Enforced', 'live', true, true), '127.0.0.1:4310 (no LAN exposure by default)'],
          ['Origin & Host Validation', badge('Enforced', 'live', true, true), 'Strict allowlist prevents DNS rebinding & cross-origin drive-by'],
          ['Session Capability Token', badge('Active', 'teal', true, true), 'Per-session random token (never placed in URL query strings)'],
          ['Wildcard CORS', badge('Disabled', 'teal', false, true), 'No Access-Control-Allow-Origin: * on privileged routes'],
          ['Outbound Telemetry', badge('Zero', 'live', true, true), 'Normal operation performs zero external requests'],
        ],
        'Security Controls'
      )
    );
    const set = button('Open Settings →', 'primary', { h: 36 });
    content.appendChild(set);
    ctx.pendingLinks.push({ sourceNode: set, targetKey: 'set-general', navigation: 'NAVIGATE' });
    page.appendChild(artboard);
  }

  y += DESK_STEP_Y;

  // =========================================================================
  // SECTION M — SETTINGS & SUPPORT (6 SCREENS)
  // =========================================================================
  await ctx.yieldStep('Page 02: Settings & Support (6 screens)');
  startSection('M — Settings & Support');
  y = placeRowBanner(
    ctx,
    'M · Settings & Support (6 Screens)',
    'General, Camera, Processing, Appearance & Accessibility (light-first ONLY — no dark-mode default toggle), Offline & Error States, and Troubleshooting.',
    'SETTINGS · 6 SCREENS',
    y,
    4
  );

  const settingsTabs = (active: ScreenKey, w: number) => {
    const bar = frame({ name: 'Settings Tabs', layout: 'HORIZONTAL', w, gap: 8 });
    for (const [k, lbl] of [
      ['set-general', 'General'],
      ['set-camera', 'Camera'],
      ['set-processing', 'Processing'],
      ['set-appearance', 'Appearance & Accessibility'],
      ['sup-offline', 'Offline & Errors'],
      ['sup-troubleshoot', 'Troubleshooting'],
    ] as Array<[ScreenKey, string]>) {
      const on = k === active;
      const tb = frame({ name: lbl, layout: 'HORIZONTAL', pad: [7, 14], fill: on ? COLORS.teal : COLORS.surface, stroke: on ? COLORS.teal : COLORS.border, radius: RADIUS.md });
      tb.appendChild(text(lbl, 'micro', { color: on ? COLORS.white : COLORS.inkSecondary }));
      bar.appendChild(tb);
      if (!on) ctx.pendingLinks.push({ sourceNode: tb, targetKey: k, navigation: 'NAVIGATE' });
    }
    return bar;
  };

  // 31 Settings — General
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 31 — Settings — General`,
      screenKey: 'set-general',
      pageGroup: 'p02',
      activeNav: 'settings',
      headerTitle: 'Settings · General',
      headerSubtitle: 'Local-first application preferences & language',
      headerStatusText: 'Saved Locally',
      headerStatusTone: 'teal',
      x: 0,
      y,
    });
    content.appendChild(settingsTabs('set-general', contentW));
    const c = card({ name: 'General', w: contentW, pad: 22, gap: 14 });
    c.appendChild(inputField('English (UTC timestamps)', 460, { label: 'Language & Timezone' }));
    c.appendChild(inputField('Overview Dashboard', 460, { label: 'Default Landing Screen' }));
    const r1 = frame({ name: 'R1', layout: 'HORIZONTAL', w: contentW - 44, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
    r1.appendChild(text('Auto-open last camera session on launch', 'body', { color: COLORS.ink }));
    r1.appendChild(toggle(false));
    c.appendChild(r1);
    content.appendChild(c);
    page.appendChild(artboard);
  }

  // 32 Settings — Camera
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 32 — Settings — Camera`,
      screenKey: 'set-camera',
      pageGroup: 'p02',
      activeNav: 'settings',
      headerTitle: 'Settings · Camera',
      headerSubtitle: 'Default capture constraints, mirroring & reconnect policy',
      headerStatusText: 'Video Only',
      headerStatusTone: 'teal',
      x: 1 * DESK_STEP_X,
      y,
    });
    content.appendChild(settingsTabs('set-camera', contentW));
    const c = card({ name: 'Cam Settings', w: contentW, pad: 22, gap: 14 });
    c.appendChild(inputField('1920 × 1080 (ideal)', 460, { label: 'Default Resolution' }));
    c.appendChild(inputField('30 FPS (ideal)', 460, { label: 'Default Frame Rate' }));
    for (const [lbl, on] of [
      ['Mirror preview display (coords remain unmirrored)', true],
      ['Disable audio capture permanently', true],
      ['Show camera active indicator pill', true],
    ] as Array<[string, boolean]>) {
      const r = frame({ name: lbl, layout: 'HORIZONTAL', w: contentW - 44, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      r.appendChild(text(lbl, 'body', { color: COLORS.ink }));
      r.appendChild(toggle(on));
      c.appendChild(r);
    }
    content.appendChild(c);
    page.appendChild(artboard);
  }

  // 33 Settings — Processing
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 33 — Settings — Processing`,
      screenKey: 'set-processing',
      pageGroup: 'p02',
      activeNav: 'settings',
      headerTitle: 'Settings · Processing',
      headerSubtitle: 'Backpressure policy, hardware acceleration & worker caps',
      headerStatusText: 'Balanced Profile',
      headerStatusTone: 'teal',
      x: 2 * DESK_STEP_X,
      y,
    });
    content.appendChild(settingsTabs('set-processing', contentW));
    const c = card({ name: 'Proc Settings', w: contentW, pad: 22, gap: 14 });
    c.appendChild(inputField('Balanced (14 FPS infer · queue 4)', 460, { label: 'Active Profile' }));
    c.appendChild(inputField('Drop oldest stale frame', 460, { label: 'Overload Drop Policy' }));
    c.appendChild(inputField('CPU + Auto Fallback (observed)', 460, { label: 'Execution Backend' }));
    content.appendChild(c);
    page.appendChild(artboard);
  }

  // 34 Settings — Appearance & Accessibility (LIGHT-FIRST ONLY — no dark-mode default toggle!)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 34 — Settings — Appearance & Accessibility`,
      screenKey: 'set-appearance',
      pageGroup: 'p02',
      activeNav: 'settings',
      headerTitle: 'Settings · Appearance & Accessibility',
      headerSubtitle: 'Light-first studio surface system, reduced motion, contrast & keyboard navigation',
      headerStatusText: 'Light-First',
      headerStatusTone: 'lime',
      x: 3 * DESK_STEP_X,
      y,
    });
    content.appendChild(settingsTabs('set-appearance', contentW));
    const c = card({ name: 'A11y Settings', w: contentW, pad: 22, gap: 14 });
    c.appendChild(badge('Light-First Studio Surface (Reference Board 2)', 'teal', true));
    for (const [lbl, on] of [
      ['Respect prefers-reduced-motion', true],
      ['Always show high-contrast keyboard focus rings', true],
      ['Use text + icon labels alongside status colour', true],
      ['Show uncalibrated detector scores on overlays', false],
    ] as Array<[string, boolean]>) {
      const r = frame({ name: lbl, layout: 'HORIZONTAL', w: contentW - 44, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      r.appendChild(text(lbl, 'body', { color: COLORS.ink }));
      r.appendChild(toggle(on));
      c.appendChild(r);
    }
    content.appendChild(c);
    page.appendChild(artboard);
  }

  // 35 Offline & Error States (row +1, col 0)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 35 — Offline & Error States`,
      screenKey: 'sup-offline',
      pageGroup: 'p02',
      activeNav: 'settings',
      headerTitle: 'Offline & Error States',
      headerSubtitle: 'Local camera & installed models continue working with internet disconnected',
      headerStatusText: 'OFFLINE · LOCAL READY',
      headerStatusTone: 'warning',
      runtimeStatusLabel: 'Offline (Local Only)',
      runtimeStatusColor: COLORS.warning,
      x: 0,
      y: y + DESK_STEP_Y,
    });
    content.appendChild(settingsTabs('sup-offline', contentW));
    const grid = frame({ name: 'Err Grid', layout: 'HORIZONTAL', w: contentW, gap: 16, wrap: true });
    const cw = Math.floor((contentW - 16) / 2);
    for (const [ill, title, desc, tone] of [
      ['offline', 'Internet Disconnected', 'Local inference keeps running. Only new model downloads pause until reconnected.', 'warning'],
      ['no-model', 'Model Hash Mismatch', 'Quarantined download; SHA-256 did not match manifest. Safe retry available.', 'error'],
      ['paused', 'Local Database Unavailable', 'Live preview continues safely while event persistence retries.', 'warning'],
      ['no-camera', 'Worker Process Crashed', 'Supervisor isolated crash, cleared queue & offers one-click restart.', 'error'],
    ] as Array<['offline' | 'no-model' | 'paused' | 'no-camera', string, string, BadgeTone]>) {
      const c = card({ name: title, layout: 'HORIZONTAL', w: cw, pad: 18, gap: 14, crossAlign: 'CENTER' });
      c.appendChild(importSvg(emptyStateIllustrationSvg(ill, 64), title, 64, 64));
      const tx = frame({ name: 'TX', layout: 'VERTICAL', gap: 4 });
      tx.appendChild(badge(tone === 'error' ? 'Recoverable Error' : 'Degraded Mode', tone, true, true));
      tx.appendChild(text(title, 'title', { color: COLORS.ink }));
      tx.appendChild(text(desc, 'caption', { color: COLORS.inkSecondary, width: cw - 130 }));
      c.appendChild(tx);
      grid.appendChild(c);
    }
    content.appendChild(grid);
    page.appendChild(artboard);
  }

  // 36 Troubleshooting (row +1, col 1)
  {
    const { artboard, content, contentW } = buildDesktopShell(ctx, {
      name: `${UVI_PREFIX} 36 — Troubleshooting`,
      screenKey: 'sup-troubleshoot',
      pageGroup: 'p02',
      activeNav: 'settings',
      headerTitle: 'Troubleshooting & Self-Checks',
      headerSubtitle: 'Actionable local recovery guides without leaking video or tokens',
      headerStatusText: 'Diagnostics Ready',
      headerStatusTone: 'teal',
      x: 1 * DESK_STEP_X,
      y: y + DESK_STEP_Y,
    });
    content.appendChild(settingsTabs('sup-troubleshoot', contentW));
    content.appendChild(
      simpleTable(
        ['Issue', 'Likely Cause', 'Recommended Action'],
        [260, 340, 552],
        [
          ['Camera permission denied', 'Browser localhost blocked', 'Open site settings → Camera → Allow → Retry prompt'],
          ['Camera busy / unavailable', 'Another app holds stream', 'Close video-call app or switch to Replay clip'],
          ['High latency / drops', 'Too many heavy modules', 'Switch profile to Low-Resource or lower sampling FPS'],
          ['Model failed verification', 'Interrupted or corrupt file', 'Delete partial asset & re-run download with hash check'],
          ['Local API 403 error', 'Origin / token mismatch', 'Reload studio from official localhost launcher'],
        ],
        'Troubleshooting Matrix'
      )
    );
    const bar = frame({ name: 'Bar', layout: 'HORIZONTAL', gap: 10 });
    bar.appendChild(button('Export Redacted Diagnostics Bundle', 'primary', { h: 36, iconNode: icon('export', COLORS.white, 14) }));
    bar.appendChild(button('Re-run Runtime Preflight', 'secondary', { h: 36, iconNode: icon('refresh', COLORS.ink, 14) }));
    content.appendChild(bar);
    page.appendChild(artboard);
  }
  endSections();
}
