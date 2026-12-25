import { COLOR_TOKENS, COLORS, RADIUS, SPACING, TYPE_SCALE, UVI_PREFIX, type TypeRole } from './tokens';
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
  registerComponentVariant,
  setBuildingComponents,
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
  cameraSceneSvg,
  emptyStateIllustrationSvg,
  handLandmarksSvg,
  icon,
  ICON_NAMES,
  poseSkeletonSvg,
  trajectorySvg,
  uviMarkSvg,
} from './assets';
import type { BadgeTone, PageBuildContext } from './types';

function makeComponentFromFrame(f: FrameNode, name: string, description?: string): ComponentNode {
  const c = figma.createComponentFromNode(f);
  c.name = name;
  if (description) c.description = description;
  return c;
}

function makeVariantSet(
  page: PageNode,
  variants: ComponentNode[],
  setName: string,
  x: number,
  y: number,
  maxWidth: number,
  gap = 16
): ComponentSetNode {
  const set = figma.combineAsVariants(variants, page);
  set.name = setName;
  set.layoutMode = 'HORIZONTAL';
  set.layoutWrap = 'WRAP';
  set.itemSpacing = gap;
  set.counterAxisSpacing = gap;
  set.paddingTop = 20;
  set.paddingRight = 20;
  set.paddingBottom = 20;
  set.paddingLeft = 20;
  // In Figma Desktop, layoutWrap='WRAP' requires FIXED primary axis width to wrap cleanly.
  set.resize(maxWidth, 100);
  set.primaryAxisSizingMode = 'FIXED';
  set.counterAxisSizingMode = 'AUTO';
  set.fills = [{ type: 'SOLID', color: { r: 0.976, g: 0.98, b: 0.973 } }];
  set.strokes = [{ type: 'SOLID', color: { r: 0.867, g: 0.89, b: 0.863 } }];
  set.strokeWeight = 1;
  set.cornerRadius = RADIUS.xl;
  set.x = x;
  set.y = y;
  return set;
}

export async function buildPage00(ctx: PageBuildContext): Promise<void> {
  const page = ctx.page;
  const W = 1680;
  let y = 0;

  // 00 — Overview Banner
  await ctx.yieldStep('Page 00: Design system overview');
  const hero = frame({
    name: `${UVI_PREFIX} 00 — Design System Overview`,
    layout: 'HORIZONTAL',
    x: 0,
    y,
    w: W,
    pad: [40, 48],
    fill: COLORS.forest,
    radius: RADIUS.x3,
    align: 'SPACE_BETWEEN',
    crossAlign: 'CENTER',
  });
  const hLeft = frame({ name: 'Hero Left', layout: 'VERTICAL', gap: 12, w: 980 });
  const hTop = frame({ name: 'Brand Row', layout: 'HORIZONTAL', gap: 14, crossAlign: 'CENTER' });
  hTop.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 48), 'UVI Mark Large', 48, 48));
  const hBrand = frame({ name: 'Brand Labels', layout: 'VERTICAL', gap: 2 });
  hBrand.appendChild(text('Universal Visual Intelligence', 'displayXL', { color: COLORS.white }));
  hBrand.appendChild(text('Foundations, Design System, Editable Assets & Reusable Component Library', 'headingSM', { color: COLORS.lime }));
  hTop.appendChild(hBrand);
  hLeft.appendChild(hTop);
  hLeft.appendChild(
    text(
      'Light-first visual research studio grounded in Reference Board 2 tokens: Teal #147D73, Accent Lime #9CCB48, Dark Forest #15231F sidebar, Canvas #F4F6F2, Manrope + Inter typography. Starter-plan compatible (3 pages, 1 variable mode per collection, zero cloud dependencies).',
      'body',
      { color: COLORS.forestText, width: 920 }
    )
  );
  const hPills = frame({ name: 'Meta Pills', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
  hPills.appendChild(badge('3 Pages · Starter Safe', 'dark', true));
  hPills.appendChild(badge('1 Variable Mode (Light)', 'lime'));
  hPills.appendChild(badge('44 Editable SVG Icons', 'teal'));
  hPills.appendChild(badge('No Facial Recognition / Emotion Claims', 'dark'));
  hLeft.appendChild(hPills);
  hero.appendChild(hLeft);

  const hStats = card({ name: 'System Inventory', w: 500, fill: COLORS.forestElevated, stroke: COLORS.forestBorder, pad: 22, gap: 14 });
  hStats.appendChild(text('Design System Spec Summary', 'title', { color: COLORS.white }));
  const statGrid = frame({ name: 'Stat Grid', layout: 'HORIZONTAL', w: 456, gap: 12, wrap: true });
  const inv: Array<[string, string]> = [
    ['73', 'Product Screens (P01+P02)'],
    ['44', 'Editable SVG Vector Icons'],
    ['33', 'Color Tokens & Paint Styles'],
    ['14', 'Type Styles (Manrope+Inter)'],
    ['20', 'Component Sets & Primitives'],
    ['9', 'Model Lifecycle States'],
  ];
  for (const [num, lbl] of inv) {
    const s = frame({ name: lbl, layout: 'VERTICAL', w: 222, pad: 10, gap: 2, fill: COLORS.forest, radius: RADIUS.md, stroke: COLORS.forestBorder });
    s.appendChild(text(num, 'metricMD', { color: COLORS.lime }));
    s.appendChild(text(lbl, 'micro', { color: COLORS.forestMuted }));
    statGrid.appendChild(s);
  }
  hStats.appendChild(statGrid);
  hero.appendChild(hStats);
  page.appendChild(hero);
  y += Math.max(hero.height, 340) + 56;

  // 01 — Brand & Logo Variations
  await ctx.yieldStep('Page 00: Brand & logo variations');
  const brandSec = frame({ name: `${UVI_PREFIX} 01 — Brand & Logo Variations`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  brandSec.appendChild(makeSectionBanner('Brand & Logo Variations', 'Primary hexagonal camera-iris emblem with Teal #147D73 & Lime #9CCB48 accents.', W, '01 · BRAND'));
  const logoRow = frame({ name: 'Logo Cards', layout: 'HORIZONTAL', w: W, gap: 20, wrap: true });

  const makeLogoCard = (title: string, bg: string, fg: string, subFg: string, primary: string, accent: string, inner: string, desc: string, w = 546) => {
    const lc = frame({ name: `Logo / ${title}`, layout: 'VERTICAL', w, h: 170, fill: bg, stroke: bg === COLORS.white ? COLORS.border : COLORS.forestBorder, radius: RADIUS.xl, pad: 24, align: 'SPACE_BETWEEN' });
    const lock = frame({ name: 'Lockup', layout: 'HORIZONTAL', gap: 14, crossAlign: 'CENTER' });
    lock.appendChild(importSvg(uviMarkSvg(primary, accent, inner, 44), 'Mark', 44, 44));
    const tx = frame({ name: 'Wordmark', layout: 'VERTICAL', gap: 2 });
    tx.appendChild(text('Universal Visual Intelligence', 'headingSM', { color: fg }));
    tx.appendChild(text('Local-First Camera Intelligence Studio', 'caption', { color: subFg }));
    lock.appendChild(tx);
    lc.appendChild(lock);
    const bot = frame({ name: 'Meta', layout: 'HORIZONTAL', w: w - 48, align: 'SPACE_BETWEEN' });
    bot.appendChild(text(title, 'micro', { color: subFg }));
    bot.appendChild(text(desc, 'micro', { color: subFg }));
    lc.appendChild(bot);
    return lc;
  };

  logoRow.appendChild(makeLogoCard('Primary Horizontal · Light', COLORS.white, COLORS.ink, COLORS.inkMuted, COLORS.teal, COLORS.lime, COLORS.white, 'Default web header / docs'));
  logoRow.appendChild(makeLogoCard('Primary Horizontal · Dark Forest', COLORS.forest, COLORS.white, COLORS.forestMuted, COLORS.teal, COLORS.lime, COLORS.white, 'Sidebar & splash panels'));
  logoRow.appendChild(makeLogoCard('Monochrome · Dark', COLORS.canvas, COLORS.ink, COLORS.inkMuted, COLORS.ink, COLORS.ink, COLORS.white, 'Print & legal notices'));
  logoRow.appendChild(makeLogoCard('Monochrome · White', COLORS.tealDeep, COLORS.white, '#CBE5E1', COLORS.white, '#CBE5E1', COLORS.tealDeep, 'Dark overlays / watermarks'));

  // Compact icon marks card
  const marks = card({ name: 'Logo / Compact Marks & App Tiles', w: 546, h: 170, pad: 24, align: 'SPACE_BETWEEN' });
  marks.appendChild(text('Compact Mark & App Tile Sizes (48 · 36 · 24px)', 'captionMedium', { color: COLORS.ink }));
  const mRow = frame({ name: 'Marks Row', layout: 'HORIZONTAL', gap: 20, crossAlign: 'CENTER' });
  const tile = frame({ name: 'App Tile Light', layout: 'HORIZONTAL', w: 56, h: 56, fill: COLORS.tealSoft, stroke: COLORS.tealTint, radius: 14, align: 'CENTER', crossAlign: 'CENTER' });
  tile.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 34), 'Tile Icon', 34, 34));
  mRow.appendChild(tile);
  const tileD = frame({ name: 'App Tile Dark', layout: 'HORIZONTAL', w: 56, h: 56, fill: COLORS.forest, radius: 14, align: 'CENTER', crossAlign: 'CENTER' });
  tileD.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 34), 'Tile Dark Icon', 34, 34));
  mRow.appendChild(tileD);
  mRow.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 48), 'Mark 48', 48, 48));
  mRow.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 36), 'Mark 36', 36, 36));
  mRow.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 24), 'Mark 24', 24, 24));
  marks.appendChild(mRow);
  marks.appendChild(text('Clear space: minimum 0.5× mark width around perimeter. Do not distort or rotate.', 'micro', { color: COLORS.inkMuted }));
  logoRow.appendChild(marks);

  brandSec.appendChild(logoRow);
  page.appendChild(brandSec);
  y += Math.max(brandSec.height, 490) + 56;

  // 02 — Colour Palette & Semantic Tokens
  await ctx.yieldStep('Page 00: Colour palette & semantic tokens');
  const colSec = frame({ name: `${UVI_PREFIX} 02 — Colour Palette & Semantic Tokens`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  colSec.appendChild(makeSectionBanner('Colour Palette & Semantic Tokens', '33 local Figma Variables (1 Light mode) + matching Paint Styles. Contrast-checked light surfaces.', W, '02 · COLOUR'));
  const groups = ['Brand', 'Accent', 'Sidebar', 'Surface', 'Border', 'Text', 'Status'];
  const grpWrap = frame({ name: 'Color Groups', layout: 'VERTICAL', w: W, gap: 16 });
  for (const g of groups) {
    const tokens = COLOR_TOKENS.filter((t) => t.group === g);
    const row = frame({ name: `Group / ${g}`, layout: 'VERTICAL', w: W, gap: 8 });
    row.appendChild(text(g.toUpperCase(), 'micro', { color: COLORS.inkMuted }));
    const swatches = frame({ name: 'Swatches', layout: 'HORIZONTAL', w: W, gap: 12, wrap: true });
    for (const tok of tokens) {
      const sc = frame({ name: `Swatch / ${tok.varName}`, layout: 'VERTICAL', w: 266, fill: COLORS.surface, stroke: COLORS.border, radius: RADIUS.lg, clip: true });
      sc.appendChild(rect('Chip', 266, 54, tok.hex, 0));
      const meta = frame({ name: 'Meta', layout: 'VERTICAL', w: 266, pad: 10, gap: 3 });
      const top = frame({ name: 'Top', layout: 'HORIZONTAL', w: 246, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
      top.appendChild(text(tok.varName, 'captionMedium', { color: COLORS.ink }));
      top.appendChild(text(tok.hex, 'mono', { color: COLORS.tealDeep }));
      meta.appendChild(top);
      meta.appendChild(text(tok.desc, 'micro', { color: COLORS.inkMuted, width: 246 }));
      sc.appendChild(meta);
      swatches.appendChild(sc);
    }
    row.appendChild(swatches);
    grpWrap.appendChild(row);
  }
  colSec.appendChild(grpWrap);
  page.appendChild(colSec);
  y += Math.max(colSec.height, 1460) + 56;

  // 03 — Typography System
  await ctx.yieldStep('Page 00: Typography system');
  const typeSec = frame({ name: `${UVI_PREFIX} 03 — Typography System`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  typeSec.appendChild(makeSectionBanner('Typography System', 'Manrope (Display, Headings, Metrics) paired with Inter (Body, UI, Labels, Technical Data).', W, '03 · TYPOGRAPHY'));
  const typeCard = card({ name: 'Type Specimens', w: W, pad: 24, gap: 0 });
  const roles = Object.keys(TYPE_SCALE) as TypeRole[];
  roles.forEach((r, idx) => {
    const spec = TYPE_SCALE[r];
    const row = frame({ name: `Type / ${r}`, layout: 'HORIZONTAL', w: W - 48, pad: [12, 0], gap: 24, crossAlign: 'CENTER' });
    const meta = frame({ name: 'Meta', layout: 'VERTICAL', w: 270, gap: 2 });
    meta.appendChild(text(spec.name, 'captionMedium', { color: COLORS.tealDeep }));
    meta.appendChild(text(`${spec.family} · ${spec.weight} · ${spec.size}px / ${spec.lineHeight}px lh`, 'micro', { color: COLORS.inkMuted }));
    row.appendChild(meta);
    row.appendChild(
      text(
        r === 'mono'
          ? 'sha256:8f4d9c...21a7 · 127.0.0.1:4310 · f#1842 · 28.4 ms'
          : r === 'metricXL' || r === 'metricMD'
            ? '24.8 FPS · 14 ms · 3.2 GB'
            : 'Observe continuously. Measure first. Explain only what evidence supports.',
        r,
        { color: COLORS.ink, width: W - 360 }
      )
    );
    typeCard.appendChild(row);
    if (idx < roles.length - 1) typeCard.appendChild(divider(W - 48));
  });
  typeSec.appendChild(typeCard);
  page.appendChild(typeSec);
  y += Math.max(typeSec.height, 980) + 56;

  // 04 — Spacing, Radius & Elevation
  await ctx.yieldStep('Page 00: Spacing, radius & elevation');
  const spSec = frame({ name: `${UVI_PREFIX} 04 — Spacing, Radius & Elevation`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  spSec.appendChild(makeSectionBanner('Spacing, Radius & Elevation', '4px base grid, rounded studio cards, subtle resting shadows and standard desktop/responsive frames.', W, '04 · LAYOUT'));
  const spGrid = frame({ name: 'Layout Cards', layout: 'HORIZONTAL', w: W, gap: 20 });

  // Spacing card
  const sCard = card({ name: 'Spacing Scale', w: 546, pad: 22, gap: 10 });
  sCard.appendChild(text('Spacing Scale (4px / 8px Rhythm)', 'title', { color: COLORS.ink }));
  for (const [k, v] of Object.entries(SPACING)) {
    if (v === 0) continue;
    const row = frame({ name: k, layout: 'HORIZONTAL', gap: 12, crossAlign: 'CENTER' });
    const lbl = frame({ name: 'Lbl', layout: 'HORIZONTAL', w: 72 });
    lbl.appendChild(text(`${v}px`, 'captionMedium', { color: COLORS.inkSecondary }));
    row.appendChild(lbl);
    row.appendChild(rect('Bar', Math.max(4, v * 4), 12, COLORS.teal, 3));
    row.appendChild(text(k, 'micro', { color: COLORS.inkMuted }));
    sCard.appendChild(row);
  }
  spGrid.appendChild(sCard);

  // Radius card
  const rCard = card({ name: 'Border Radius', w: 546, pad: 22, gap: 14 });
  rCard.appendChild(text('Corner Radius Tokens', 'title', { color: COLORS.ink }));
  const rWrap = frame({ name: 'Radius Grid', layout: 'HORIZONTAL', w: 502, gap: 14, wrap: true });
  for (const [lbl, val] of [
    ['xs · 4px', RADIUS.xs],
    ['sm · 6px', RADIUS.sm],
    ['md · 8px', RADIUS.md],
    ['lg · 10px', RADIUS.lg],
    ['xl · 12px', RADIUS.xl],
    ['2xl · 16px', RADIUS.x2],
    ['3xl · 20px', RADIUS.x3],
    ['full · pill', 40],
  ] as Array<[string, number]>) {
    const box = frame({ name: lbl, layout: 'VERTICAL', w: 112, gap: 6, crossAlign: 'CENTER' });
    box.appendChild(rect('Sample', 72, 48, COLORS.tealSoft, val, COLORS.teal, 1.5));
    box.appendChild(text(lbl, 'micro', { color: COLORS.inkSecondary }));
    rWrap.appendChild(box);
  }
  rCard.appendChild(rWrap);
  spGrid.appendChild(rCard);

  // Elevation & Geometry card
  const eCard = card({ name: 'Elevation & Viewports', w: 546, pad: 22, gap: 14 });
  eCard.appendChild(text('Elevation Shadows & Shell Geometry', 'title', { color: COLORS.ink }));
  const shRow = frame({ name: 'Shadow Row', layout: 'HORIZONTAL', gap: 14 });
  for (const [lbl, sh] of [
    ['Card (resting)', 'card'],
    ['Float (popover)', 'float'],
    ['Drawer (modal)', 'drawer'],
  ] as Array<[string, 'card' | 'float' | 'drawer']>) {
    const shBox = frame({ name: lbl, layout: 'HORIZONTAL', w: 156, h: 68, fill: COLORS.surface, stroke: COLORS.border, radius: RADIUS.xl, shadow: sh, align: 'CENTER', crossAlign: 'CENTER' });
    shBox.appendChild(text(lbl, 'micro', { color: COLORS.inkSecondary }));
    shRow.appendChild(shBox);
  }
  eCard.appendChild(shRow);
  eCard.appendChild(divider(502));
  eCard.appendChild(text('• Desktop Standard: 1440×1000 (240px sidebar + 64px header + 1200px stage)', 'caption', { color: COLORS.inkSecondary, width: 502 }));
  eCard.appendChild(text('• Narrow Web Desktop: 1024×1000 (compact 68px icon rail + stacked inspector)', 'caption', { color: COLORS.inkSecondary, width: 502 }));
  eCard.appendChild(text('• Tablet Web: 768×1024 (collapsible drawer nav — web only, no native mobile app)', 'caption', { color: COLORS.inkSecondary, width: 502 }));
  spGrid.appendChild(eCard);
  spSec.appendChild(spGrid);
  page.appendChild(spSec);
  y += Math.max(spSec.height, 560) + 160;

  // 05 — Iconography Library (44 Editable SVG Icons)
  await ctx.yieldStep('Page 00: 44 editable SVG icons');
  const iconSec = frame({ name: `${UVI_PREFIX} 05 — Iconography Library (${ICON_NAMES.length} SVG Icons)`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  iconSec.appendChild(makeSectionBanner(`Iconography Library (${ICON_NAMES.length} Editable SVG Icons)`, 'Unified 24×24 stroke icons (1.8px rounded caps). Every icon is imported as editable Figma vectors.', W, '05 · ICONS'));
  const iconGrid = card({ name: 'Icon Grid', layout: 'HORIZONTAL', w: W, pad: 24, gap: 12, wrap: true });
  for (const name of ICON_NAMES) {
    const tile = frame({ name: `Icon Tile / ${name}`, layout: 'VERTICAL', w: 126, h: 78, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, align: 'CENTER', crossAlign: 'CENTER', gap: 8 });
    tile.appendChild(icon(name, COLORS.ink, 22));
    tile.appendChild(text(name, 'micro', { color: COLORS.inkMuted, align: 'CENTER' }));
    iconGrid.appendChild(tile);
    ctx.stats.iconCount++;
  }
  iconSec.appendChild(iconGrid);
  page.appendChild(iconSec);
  y += Math.max(iconSec.height, 520) + 56;

  // 06 — Camera & Environment Vector Scenes
  await ctx.yieldStep('Page 00: Camera & environment vector scenes');
  const scSec = frame({ name: `${UVI_PREFIX} 06 — Camera & Environment Vector Scenes`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  scSec.appendChild(makeSectionBanner('Camera & Environment Vector Scenes', 'Editorial vector scenes (no stock photos or base64 blobs) + camera source hardware illustrations.', W, '06 · SCENES'));
  const scenesRow = frame({ name: 'Scene Cards', layout: 'HORIZONTAL', w: W, gap: 20 });
  for (const [k, label, desc] of [
    ['studio', 'Studio Desk (Daylight)', 'Primary Live Studio reference'],
    ['living', 'Living Room (Daylight)', 'Wide room & zone entry testing'],
    ['workshop', 'Workshop Bench', 'Object interaction & clutter tests'],
    ['lowlight', 'Low-Light Visibility', 'Quality indicator caution state'],
  ] as Array<['studio' | 'living' | 'workshop' | 'lowlight', string, string]>) {
    const sc = card({ name: `Scene / ${label}`, w: 405, pad: 12, gap: 8 });
    const imgWrap = frame({ name: 'Vector Frame', layout: 'NONE', w: 381, h: 214, radius: RADIUS.lg, clip: true });
    imgWrap.appendChild(importSvg(cameraSceneSvg(k, 381, 214), label, 381, 214));
    sc.appendChild(imgWrap);
    sc.appendChild(text(label, 'captionMedium', { color: COLORS.ink }));
    sc.appendChild(text(desc, 'micro', { color: COLORS.inkMuted }));
    scenesRow.appendChild(sc);
  }
  scSec.appendChild(scenesRow);

  const hwRow = frame({ name: 'Camera Hardware', layout: 'HORIZONTAL', w: W, gap: 20 });
  for (const [kind, label, note, tone] of [
    ['builtin', 'Built-in Camera', 'Browser MediaDevices · Active', 'teal'],
    ['usb', 'USB Webcam', 'UVC device · Plug & play', 'lime'],
    ['replay', 'Replay Video Clip', 'Deterministic test source', 'info'],
    ['rtsp', 'IP / RTSP Stream', 'Phase-gated · P16', 'purple'],
  ] as Array<['builtin' | 'usb' | 'replay' | 'rtsp', string, string, BadgeTone]>) {
    const hc = card({ name: `Hardware / ${label}`, layout: 'HORIZONTAL', w: 405, pad: 16, gap: 14, crossAlign: 'CENTER' });
    hc.appendChild(importSvg(cameraHardwareSvg(kind, 88), label, 88, 66));
    const hInfo = frame({ name: 'Info', layout: 'VERTICAL', gap: 6 });
    hInfo.appendChild(text(label, 'title', { color: COLORS.ink }));
    hInfo.appendChild(text(note, 'caption', { color: COLORS.inkMuted }));
    hInfo.appendChild(badge(kind === 'rtsp' ? 'Phase-gated (P16)' : 'Supported baseline', tone, false, true));
    hc.appendChild(hInfo);
    hwRow.appendChild(hc);
  }
  scSec.appendChild(hwRow);
  page.appendChild(scSec);
  y += Math.max(scSec.height, 560) + 56;

  // 07 — Editable CV Overlays & Legend
  await ctx.yieldStep('Page 00: Editable CV overlays & legend');
  const cvSec = frame({ name: `${UVI_PREFIX} 07 — Editable CV Overlays & Legend`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  cvSec.appendChild(makeSectionBanner('Editable CV Overlays & Legend', 'Person bbox, anonymous Person 01 track, 21-pt hand landmarks, finger count, pose skeleton, object boxes, zones, trajectory & event marker.', W, '07 · OVERLAYS'));
  const cvTop = frame({ name: 'CV Row', layout: 'HORIZONTAL', w: W, gap: 20 });
  cvTop.appendChild(
    buildCameraStage({
      w: 1020,
      h: 574,
      scene: 'studio',
      showPersonBox: true,
      showHand: true,
      showPose: true,
      showObjects: true,
      showZone: true,
      showTrajectory: true,
      showEventMarker: true,
      statusText: 'LIVE · Sample Overlay Composite',
      statusTone: 'live',
      metaText: '1920×1080 · 30 FPS preview',
    })
  );
  const cvRight = frame({ name: 'CV Primitives', layout: 'VERTICAL', w: 640, gap: 16 });
  cvRight.appendChild(buildOverlayLegend(640));
  const primRow = frame({ name: 'Isolated Overlays', layout: 'HORIZONTAL', w: 640, gap: 16 });
  const hBox = card({ name: 'Hand 21-pt Landmark Specimen', w: 202, pad: 14, gap: 8, crossAlign: 'CENTER' });
  hBox.appendChild(importSvg(handLandmarksSvg(112), 'Hand Skeleton', 112, 112));
  hBox.appendChild(text('21-pt Hand Landmarks', 'captionMedium', { color: COLORS.ink }));
  hBox.appendChild(badge('5 fingers (R)', 'lime', false, true));
  primRow.appendChild(hBox);

  const pBox = card({ name: 'Pose Skeleton Specimen', w: 202, pad: 14, gap: 8, crossAlign: 'CENTER' });
  pBox.appendChild(importSvg(poseSkeletonSvg(96), 'Pose Skeleton', 96, 113));
  pBox.appendChild(text('Pose Skeleton', 'captionMedium', { color: COLORS.ink }));
  pBox.appendChild(badge('Joint angles · approx.', 'info', false, true));
  primRow.appendChild(pBox);

  const tBox = card({ name: 'Trajectory Specimen', w: 204, pad: 14, gap: 8, crossAlign: 'CENTER' });
  tBox.appendChild(importSvg(trajectorySvg(170, 85), 'Trajectory Path', 170, 85));
  tBox.appendChild(text('Trajectory Trail', 'captionMedium', { color: COLORS.ink }));
  tBox.appendChild(badge('Session-scoped', 'teal', false, true));
  primRow.appendChild(tBox);

  cvRight.appendChild(primRow);
  const noteCard = card({ name: 'Policy Callout', w: 640, fill: COLORS.tealSoft, stroke: COLORS.tealTint, pad: 14, gap: 4 });
  noteCard.appendChild(text('Strict Grounding & Privacy Rule', 'captionMedium', { color: COLORS.tealDeep }));
  noteCard.appendChild(text('Track IDs are temporary, random, and session-scoped (no cross-camera re-ID or facial matching). Detector confidence scores are uncalibrated per-task values.', 'caption', { color: COLORS.tealDeep, width: 612 }));
  cvRight.appendChild(noteCard);
  cvTop.appendChild(cvRight);
  cvSec.appendChild(cvTop);
  page.appendChild(cvSec);
  y += Math.max(cvSec.height, 710) + 56;

  // 08 — Experience & Empty-State Illustrations
  await ctx.yieldStep('Page 00: Experience & empty-state illustrations');
  const illSec = frame({ name: `${UVI_PREFIX} 08 — Experience & Empty-State Illustrations`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  illSec.appendChild(makeSectionBanner('Experience & Empty-State Illustrations', 'Consistent light-first vector illustrations for honest empty, denied, paused, offline, game and privacy states.', W, '08 · ILLUSTRATIONS'));
  const illGrid = frame({ name: 'Illustration Grid', layout: 'HORIZONTAL', w: W, gap: 18, wrap: true });
  for (const [k, label, sub] of [
    ['no-camera', 'No Camera Connected', 'Select a USB, built-in or replay source'],
    ['permission', 'Permission Needed', 'Explicit browser prompt required'],
    ['paused', 'Processing Paused', 'User stopped or paused stream'],
    ['no-events', 'No Confirmed Events', 'Waiting for temporal validation'],
    ['no-model', 'Model Not Installed', 'Review size, hash & licence first'],
    ['game', 'Gesture Game Target', 'Opt-in finger-count challenge'],
    ['offline', 'Offline Local-Only', 'All local inference continues'],
    ['privacy', 'Privacy Shield', 'Raw video not saved by default'],
  ] as Array<['no-camera' | 'permission' | 'paused' | 'no-events' | 'no-model' | 'game' | 'offline' | 'privacy', string, string]>) {
    const ic = card({ name: `Illustration / ${label}`, w: 405, pad: 20, gap: 10, crossAlign: 'CENTER' });
    ic.appendChild(importSvg(emptyStateIllustrationSvg(k, 88), label, 88, 88));
    ic.appendChild(text(label, 'title', { color: COLORS.ink, align: 'CENTER' }));
    ic.appendChild(text(sub, 'caption', { color: COLORS.inkMuted, align: 'CENTER', width: 340 }));
    illGrid.appendChild(ic);
  }
  illSec.appendChild(illGrid);
  page.appendChild(illSec);
  y += Math.max(illSec.height, 540) + 160;

  // 09 — Reusable Components & Variants (REAL Figma ComponentSets & Components!)
  await ctx.yieldStep('Page 00: Reusable components & variants');
  setBuildingComponents(true);
  const cmpBanner = makeSectionBanner('Reusable Components & Variants', 'Native Figma ComponentSets (combineAsVariants) & ComponentNodes ready for reuse across all screens.', W, '09 · COMPONENTS');
  cmpBanner.x = 0;
  cmpBanner.y = y;
  page.appendChild(cmpBanner);
  y += Math.max(cmpBanner.height, 120) + 24;

  // Row 1: Button Component Set
  const btnLbl = text('Button (ComponentSet · 12 variants)', 'title', {
    color: COLORS.ink,
    name: `${UVI_PREFIX} Label — Button (ComponentSet · 12 variants)`,
  });
  btnLbl.x = 0;
  btnLbl.y = y;
  page.appendChild(btnLbl);
  y += 28;
  const btnVariants: ComponentNode[] = [];
  for (const variant of ['primary', 'secondary', 'danger', 'ghost'] as const) {
    for (const state of ['default', 'hover', 'disabled'] as const) {
      const b = button(variant === 'danger' ? 'Stop All' : variant === 'primary' ? 'Start Studio' : variant === 'secondary' ? 'Configure' : 'Dismiss', variant, {
        disabled: state === 'disabled',
      }) as FrameNode;
      if (state === 'hover' && variant === 'primary') b.fills = [{ type: 'SOLID', color: { r: 0.059, g: 0.396, b: 0.365 } }];
      if (state === 'hover' && variant === 'secondary') b.fills = [{ type: 'SOLID', color: { r: 0.961, g: 0.969, b: 0.957 } }];
      const comp = makeComponentFromFrame(b, `Variant=${variant}, State=${state}`);
      if (state === 'default') {
        registerComponentVariant('button', variant, comp);
      }
      page.appendChild(comp);
      btnVariants.push(comp);
      ctx.stats.componentCount++;
    }
  }
  const btnSet = makeVariantSet(page, btnVariants, `${UVI_PREFIX} Component / Button`, 0, y, W);
  ctx.stats.componentSetCount++;
  y += Math.max(btnSet.height, 140) + 28;

  // Row 2: Badge & Toggle & Input & Tab Component Sets
  const badgeVariants: ComponentNode[] = [];
  for (const tone of ['teal', 'lime', 'live', 'warning', 'error', 'info', 'purple', 'neutral'] as BadgeTone[]) {
    const labelMap: Record<BadgeTone, string> = {
      teal: 'Ready',
      lime: 'Sample data',
      live: 'LIVE',
      warning: 'Overloaded',
      error: 'Unavailable',
      info: 'Evidence ref',
      purple: 'Phase-gated',
      neutral: 'Idle',
      dark: 'Local',
    };
    const bd = badge(labelMap[tone], tone, tone === 'live' || tone === 'warning' || tone === 'error') as FrameNode;
    const c = makeComponentFromFrame(bd, `Tone=${tone}`);
    registerComponentVariant('badge', tone, c);
    page.appendChild(c);
    badgeVariants.push(c);
    ctx.stats.componentCount++;
  }
  const badgeSet = makeVariantSet(page, badgeVariants, `${UVI_PREFIX} Component / Status Badge`, 0, y, 920);
  ctx.stats.componentSetCount++;

  const toggleOnComp = makeComponentFromFrame(toggle(true) as FrameNode, 'State=On');
  const toggleOffComp = makeComponentFromFrame(toggle(false) as FrameNode, 'State=Off');
  const toggleDisComp = makeComponentFromFrame(toggle(true, true) as FrameNode, 'State=Disabled');
  registerComponentVariant('toggle', 'On', toggleOnComp);
  registerComponentVariant('toggle', 'Off', toggleOffComp);
  registerComponentVariant('toggle', 'Disabled', toggleDisComp);
  const toggleVariants: ComponentNode[] = [toggleOnComp, toggleOffComp, toggleDisComp];
  toggleVariants.forEach((c) => {
    page.appendChild(c);
    ctx.stats.componentCount++;
  });
  const toggleSet = makeVariantSet(page, toggleVariants, `${UVI_PREFIX} Component / Toggle`, 960, y, 240);
  ctx.stats.componentSetCount++;

  const tabVariants: ComponentNode[] = [];
  for (const active of [true, false]) {
    const tb = frame({
      name: active ? 'Active Tab' : 'Default Tab',
      layout: 'HORIZONTAL',
      pad: [8, 14],
      fill: active ? COLORS.tealSoft : null,
      stroke: active ? COLORS.tealTint : COLORS.border,
      radius: RADIUS.md,
    });
    tb.appendChild(text(active ? 'Active Tab' : 'Inactive Tab', active ? 'captionMedium' : 'caption', { color: active ? COLORS.tealDeep : COLORS.inkMuted }));
    const c = makeComponentFromFrame(tb, `Active=${active}`);
    page.appendChild(c);
    tabVariants.push(c);
    ctx.stats.componentCount++;
  }
  const tabSet = makeVariantSet(page, tabVariants, `${UVI_PREFIX} Component / Tab Item`, 1240, y, 320);
  ctx.stats.componentSetCount++;
  y += Math.max(badgeSet.height, toggleSet.height, tabSet.height, 100) + 28;

  // Row 3: Input, Nav Item & Toast Component Sets
  const inputVariants: ComponentNode[] = [
    makeComponentFromFrame(inputField('Search cameras or events…', 240, { label: 'Default', state: 'default' }), 'State=Default'),
    makeComponentFromFrame(inputField('zone_desk_entry', 240, { label: 'Focused', state: 'focused' }), 'State=Focused'),
    makeComponentFromFrame(inputField('Invalid rule cooldown', 240, { label: 'Error', state: 'error' }), 'State=Error'),
  ];
  inputVariants.forEach((c) => {
    page.appendChild(c);
    ctx.stats.componentCount++;
  });
  const inputSet = makeVariantSet(page, inputVariants, `${UVI_PREFIX} Component / Input`, 0, y, 800);
  ctx.stats.componentSetCount++;

  const navVariants: ComponentNode[] = [];
  for (const st of ['Default', 'Active', 'Hover'] as const) {
    const nf = frame({
      name: st,
      layout: 'HORIZONTAL',
      w: 204,
      h: 36,
      pad: [0, 10],
      gap: 10,
      fill: st === 'Active' ? COLORS.teal : st === 'Hover' ? COLORS.forestHover : COLORS.forest,
      radius: RADIUS.md,
      crossAlign: 'CENTER',
    });
    nf.appendChild(icon('live', st === 'Active' ? COLORS.white : COLORS.forestMuted, 16));
    nf.appendChild(text(`Live Studio (${st})`, st === 'Active' ? 'captionMedium' : 'caption', { color: st === 'Active' ? COLORS.white : COLORS.forestText }));
    const c = makeComponentFromFrame(nf, `State=${st}`);
    page.appendChild(c);
    navVariants.push(c);
    ctx.stats.componentCount++;
  }
  const navSet = makeVariantSet(page, navVariants, `${UVI_PREFIX} Component / Nav Item`, 840, y, 700);
  ctx.stats.componentSetCount++;
  y += Math.max(inputSet.height, navSet.height, 110) + 28;

  // Row 4: Toast Component Set
  const toastVariants: ComponentNode[] = [];
  for (const [kind, bg, fg, border, icName, msg] of [
    ['Info', COLORS.infoSoft, '#1B529E', COLORS.infoBorder, 'info', 'Replay clip loaded (deterministic mode)'],
    ['Success', COLORS.liveSoft, '#136B44', COLORS.liveBorder, 'check', 'Model SHA-256 verified · Ready'],
    ['Warning', COLORS.warningSoft, '#8B520A', COLORS.warningBorder, 'warning', 'Queue high · Throttled to 12 FPS'],
    ['Error', COLORS.errorSoft, '#962824', COLORS.errorBorder, 'error', 'Camera disconnected · Retrying…'],
  ] as const) {
    const tf = frame({ name: kind, layout: 'HORIZONTAL', w: 360, pad: [12, 14], gap: 10, fill: bg, stroke: border, radius: RADIUS.lg, crossAlign: 'CENTER', shadow: 'float' });
    tf.appendChild(icon(icName, fg, 16));
    tf.appendChild(text(msg, 'captionMedium', { color: fg }));
    const c = makeComponentFromFrame(tf, `Tone=${kind}`);
    page.appendChild(c);
    toastVariants.push(c);
    ctx.stats.componentCount++;
  }
  const toastSet = makeVariantSet(page, toastVariants, `${UVI_PREFIX} Component / Toast`, 0, y, W);
  ctx.stats.componentSetCount++;
  y += Math.max(toastSet.height, 100) + 28;

  // Row 5: Composite Reusable Components (Metric Card, Module Card, Event Card, Camera Source Card, Dropdown, Table, Chart, Dialog, Drawer, Empty/Error/Loading)
  const compRowA = frame({ name: `${UVI_PREFIX} Component Showcase A`, layout: 'HORIZONTAL', x: 0, y, w: W, gap: 20, wrap: true });
  // Metric Card component
  const metricComp = makeComponentFromFrame(
    kpiCard('Analysis FPS', '14.2', 'Preview 30 FPS · Sample data', 280, { badgeLabel: 'Sample', tone: 'lime', spark: [11, 13, 12, 15, 14, 14.5, 14.2] }),
    `${UVI_PREFIX} Component / Metric Card`
  );
  compRowA.appendChild(metricComp);
  ctx.stats.componentCount++;

  // Module Card component
  const mcFrame = card({ name: 'Module Card', w: 320, pad: 16, gap: 10 });
  const mcTop = frame({ name: 'Top', layout: 'HORIZONTAL', w: 288, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  const mcLead = frame({ name: 'Lead', layout: 'HORIZONTAL', gap: 10, crossAlign: 'CENTER' });
  const mcIc = frame({ name: 'Icon Box', layout: 'HORIZONTAL', w: 34, h: 34, fill: COLORS.tealSoft, radius: RADIUS.md, align: 'CENTER', crossAlign: 'CENTER' });
  mcIc.appendChild(icon('hand', COLORS.teal, 18));
  mcLead.appendChild(mcIc);
  const mcTitle = frame({ name: 'Title', layout: 'VERTICAL', gap: 1 });
  mcTitle.appendChild(text('Hands & Gestures', 'title', { color: COLORS.ink }));
  mcTitle.appendChild(text('21-pt landmarks · MediaPipe', 'micro', { color: COLORS.inkMuted }));
  mcLead.appendChild(mcTitle);
  mcTop.appendChild(mcLead);
  mcTop.appendChild(toggle(true));
  mcFrame.appendChild(mcTop);
  mcFrame.appendChild(text('Tracks hand geometry, finger count and debounced temporal gestures.', 'caption', { color: COLORS.inkSecondary, width: 288 }));
  const mcFoot = frame({ name: 'Foot', layout: 'HORIZONTAL', w: 288, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  mcFoot.appendChild(badge('Ready · ~18 ms', 'teal', true, true));
  mcFoot.appendChild(text('Details →', 'micro', { color: COLORS.tealDeep }));
  mcFrame.appendChild(mcFoot);
  const modComp = makeComponentFromFrame(mcFrame, `${UVI_PREFIX} Component / Module Card`);
  compRowA.appendChild(modComp);
  ctx.stats.componentCount++;

  // Event Card component
  const evFrame = card({ name: 'Event Card', w: 320, pad: 14, gap: 8 });
  const evTop = frame({ name: 'Top', layout: 'HORIZONTAL', w: 292, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  evTop.appendChild(badge('CONFIRMED', 'teal', true, true));
  evTop.appendChild(text('14:02:18 · f#1842', 'micro', { color: COLORS.inkMuted }));
  evFrame.appendChild(evTop);
  evFrame.appendChild(text('Open palm held (1.4s · Right hand)', 'bodySemi', { color: COLORS.ink }));
  evFrame.appendChild(text('Camera 1 · Track Person 01 (temp) · 5 fingers observed.', 'caption', { color: COLORS.inkSecondary, width: 292 }));
  const evComp = makeComponentFromFrame(evFrame, `${UVI_PREFIX} Component / Event Card`);
  compRowA.appendChild(evComp);
  ctx.stats.componentCount++;

  // Camera Source Card component
  const camFrame = card({ name: 'Camera Source Card', w: 320, pad: 14, gap: 10 });
  const camTop = frame({ name: 'Top', layout: 'HORIZONTAL', w: 292, gap: 12, crossAlign: 'CENTER' });
  camTop.appendChild(importSvg(cameraHardwareSvg('usb', 64), 'USB Webcam', 64, 48));
  const cMeta = frame({ name: 'Meta', layout: 'VERTICAL', gap: 3 });
  cMeta.appendChild(text('USB Webcam · Desk', 'title', { color: COLORS.ink }));
  cMeta.appendChild(text('1920×1080 · 30 FPS max', 'micro', { color: COLORS.inkMuted }));
  cMeta.appendChild(badge('Available', 'teal', true, true));
  camTop.appendChild(cMeta);
  camFrame.appendChild(camTop);
  const camComp = makeComponentFromFrame(camFrame, `${UVI_PREFIX} Component / Camera Source Card`);
  compRowA.appendChild(camComp);
  ctx.stats.componentCount++;

  // Dropdown component
  const ddFrame = frame({ name: 'Dropdown', layout: 'VERTICAL', w: 260, gap: 6 });
  ddFrame.appendChild(text('Processing Profile', 'captionMedium', { color: COLORS.inkSecondary }));
  const ddBox = frame({ name: 'Select Box', layout: 'HORIZONTAL', w: 260, h: 38, pad: [0, 12], fill: COLORS.surface, stroke: COLORS.borderStrong, radius: RADIUS.md, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  ddBox.appendChild(text('Balanced (recommended)', 'body', { color: COLORS.ink }));
  ddBox.appendChild(icon('chevron-right', COLORS.inkMuted, 14));
  ddFrame.appendChild(ddBox);
  const ddComp = makeComponentFromFrame(ddFrame, `${UVI_PREFIX} Component / Dropdown`);
  compRowA.appendChild(ddComp);
  ctx.stats.componentCount++;

  // Chart Card component
  const chFrame = card({ name: 'Chart Card', w: 380, pad: 16, gap: 10 });
  const chTop = frame({ name: 'Top', layout: 'HORIZONTAL', w: 348, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  chTop.appendChild(text('Events by Category', 'title', { color: COLORS.ink }));
  chTop.appendChild(badge('Sample data', 'warning', false, true));
  chFrame.appendChild(chTop);
  chFrame.appendChild(
    barChart(
      [
        { label: 'Human', value: 48, color: COLORS.teal },
        { label: 'Hands', value: 82, color: COLORS.lime },
        { label: 'Pose', value: 34, color: COLORS.info },
        { label: 'Motion', value: 60, color: COLORS.cvTrajectory },
        { label: 'Object', value: 41, color: COLORS.warning },
      ],
      348,
      116
    )
  );
  const chComp = makeComponentFromFrame(chFrame, `${UVI_PREFIX} Component / Chart Card`);
  compRowA.appendChild(chComp);
  ctx.stats.componentCount++;

  // Data Table component
  const tblComp = makeComponentFromFrame(
    simpleTable(
      ['Event', 'Category', 'State', 'Evidence'],
      [190, 100, 110, 100],
      [
        ['Open palm held', 'Gesture', badge('Confirmed', 'teal', true, true), 'f#1842'],
        ['Entered Zone A', 'Human', badge('Observing', 'warning', true, true), 'f#1839'],
        ['Cup moved left', 'Object', badge('Expired', 'neutral', false, true), 'f#1810'],
      ],
      'Data Table'
    ),
    `${UVI_PREFIX} Component / Data Table`
  );
  compRowA.appendChild(tblComp);
  ctx.stats.componentCount++;

  // Dialog & Drawer components
  const dlgFrame = card({ name: 'Dialog', w: 340, pad: 20, gap: 12, shadow: 'drawer' });
  dlgFrame.appendChild(text('Delete Selected Events?', 'title', { color: COLORS.ink }));
  dlgFrame.appendChild(text('Removes 14 metadata records from local storage. Raw video is not saved by default.', 'caption', { color: COLORS.inkSecondary, width: 300 }));
  const dlgAct = frame({ name: 'Actions', layout: 'HORIZONTAL', w: 300, gap: 8, align: 'MAX' });
  dlgAct.appendChild(button('Cancel', 'secondary', { h: 32 }));
  dlgAct.appendChild(button('Delete Records', 'danger', { h: 32 }));
  dlgFrame.appendChild(dlgAct);
  const dlgComp = makeComponentFromFrame(dlgFrame, `${UVI_PREFIX} Component / Dialog`);
  compRowA.appendChild(dlgComp);
  ctx.stats.componentCount++;

  // Empty, Error, Loading Skeleton components
  const emptyC = card({ name: 'Empty State', w: 280, pad: 18, gap: 8, crossAlign: 'CENTER' });
  emptyC.appendChild(importSvg(emptyStateIllustrationSvg('no-events', 56), 'Empty', 56, 56));
  emptyC.appendChild(text('No confirmed events yet', 'captionMedium', { color: COLORS.ink }));
  emptyC.appendChild(text('Start Live Studio to observe events.', 'micro', { color: COLORS.inkMuted, align: 'CENTER' }));
  compRowA.appendChild(makeComponentFromFrame(emptyC, `${UVI_PREFIX} Component / Empty State`));
  ctx.stats.componentCount++;

  const errC = card({ name: 'Error State', w: 280, pad: 18, gap: 8, fill: COLORS.errorSoft, stroke: COLORS.errorBorder, crossAlign: 'CENTER' });
  errC.appendChild(icon('error', COLORS.error, 26));
  errC.appendChild(text('Camera Stream Lost', 'captionMedium', { color: '#962824' }));
  errC.appendChild(text('Check cable/permission & retry.', 'micro', { color: '#962824', align: 'CENTER' }));
  compRowA.appendChild(makeComponentFromFrame(errC, `${UVI_PREFIX} Component / Error State`));
  ctx.stats.componentCount++;

  const skelC = card({ name: 'Loading Skeleton', w: 280, pad: 18, gap: 10 });
  skelC.appendChild(rect('Skel 1', 120, 12, COLORS.surfaceMuted, 4));
  skelC.appendChild(rect('Skel 2', 240, 22, COLORS.surfaceMuted, 6));
  skelC.appendChild(rect('Skel 3', 190, 10, COLORS.surfaceMuted, 4));
  skelC.appendChild(progressBar(55, 240, COLORS.borderStrong, 6));
  compRowA.appendChild(makeComponentFromFrame(skelC, `${UVI_PREFIX} Component / Loading Skeleton`));
  ctx.stats.componentCount++;

  // Mini Sidebar Shell & Header Bar specs
  const miniHeader = frame({ name: 'Header Bar Spec', layout: 'HORIZONTAL', w: 680, h: 56, pad: [0, 16], fill: COLORS.surface, stroke: COLORS.border, radius: RADIUS.lg, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  miniHeader.appendChild(text('Top Header Bar · 64px height', 'captionMedium', { color: COLORS.ink }));
  const mhR = frame({ name: 'Right', layout: 'HORIZONTAL', gap: 8, crossAlign: 'CENTER' });
  mhR.appendChild(badge('Raw Video Not Saved by Default', 'teal', true, true));
  mhR.appendChild(button('Stop All', 'danger', { h: 30 }));
  miniHeader.appendChild(mhR);
  compRowA.appendChild(makeComponentFromFrame(miniHeader, `${UVI_PREFIX} Component / Top Header Bar`));
  ctx.stats.componentCount++;

  const miniSb = frame({ name: 'Sidebar Shell Spec', layout: 'VERTICAL', w: 220, pad: 12, gap: 8, fill: COLORS.forest, radius: RADIUS.lg });
  miniSb.appendChild(text('Sidebar Shell · 240px', 'captionMedium', { color: COLORS.white }));
  miniSb.appendChild(text('Dark Forest #15231F · Active Teal #147D73', 'micro', { color: COLORS.forestMuted }));
  miniSb.appendChild(importSvg(sparklineSvg([3, 5, 4, 7, 6, 8], COLORS.lime, COLORS.forestElevated, 196, 20), 'Runtime Spark', 196, 20));
  compRowA.appendChild(makeComponentFromFrame(miniSb, `${UVI_PREFIX} Component / Sidebar Shell`));
  ctx.stats.componentCount++;

  page.appendChild(compRowA);
  setBuildingComponents(false);
  y += Math.max(compRowA.height, 740) + 160;

  // 10 — Micro-Interaction & Lifecycle State Matrices
  await ctx.yieldStep('Page 00: Lifecycle state matrices');
  const matSec = frame({ name: `${UVI_PREFIX} 10 — Micro-Interaction & Lifecycle State Matrices`, layout: 'VERTICAL', x: 0, y, w: W, gap: 20 });
  matSec.appendChild(makeSectionBanner('Micro-Interaction & Lifecycle State Matrices', 'Canonical event states, all 9 model lifecycle states, camera session transitions & keyboard/focus rules.', W, '10 · STATES'));

  const matCard = card({ name: 'Event Lifecycle', w: W, pad: 22, gap: 14 });
  matCard.appendChild(text('Event Validation Lifecycle (Never show transient predictions as confirmed)', 'title', { color: COLORS.ink }));
  const evFlow = frame({ name: 'Flow', layout: 'HORIZONTAL', w: W - 44, gap: 12, crossAlign: 'CENTER', wrap: true });
  for (const [label, tone] of [
    ['DETECTED (raw frame)', 'neutral'],
    ['OBSERVING (temporal window)', 'warning'],
    ['CONFIRMED (evidence linked)', 'teal'],
    ['EXPIRED (timeout)', 'neutral'],
    ['RESOLVED (condition ended)', 'lime'],
    ['DISMISSED (user action)', 'purple'],
  ] as Array<[string, BadgeTone]>) {
    evFlow.appendChild(badge(label, tone, true));
    if (label !== 'DISMISSED (user action)') evFlow.appendChild(icon('chevron-right', COLORS.inkSubtle, 14));
  }
  matCard.appendChild(evFlow);
  matSec.appendChild(matCard);

  const mdlMat = card({ name: 'Model Lifecycle 9 States', w: W, pad: 22, gap: 14 });
  mdlMat.appendChild(text('Model Registry Lifecycle (All 9 Mandatory States)', 'title', { color: COLORS.ink }));
  const mdlTable = simpleTable(
    ['State', 'Badge', 'User Meaning', 'Allowed Next Action'],
    [180, 160, 760, 520],
    [
      ['AVAILABLE', badge('AVAILABLE', 'info', true, true), 'Manifest verified in registry; weights not yet downloaded.', 'Review licence/size → Download'],
      ['DOWNLOADING', badge('DOWNLOADING', 'info', true, true), 'Streaming asset over HTTPS with progress & cancel control.', 'Cancel download'],
      ['VERIFYING', badge('VERIFYING', 'warning', true, true), 'Computing SHA-256 hash before allowing any runtime load.', 'Wait (auto-transitions)'],
      ['INSTALLED', badge('INSTALLED', 'teal', true, true), 'Hash verified on local disk; ready to load on demand.', 'Load into worker / Remove'],
      ['LOADING', badge('LOADING', 'warning', true, true), 'Warming up backend (CPU / Metal / WebGPU / ONNX).', 'Cancel / wait'],
      ['READY', badge('READY', 'live', true, true), 'Warm and serving scheduled inference tasks locally.', 'Unload / Disable'],
      ['FAILED', badge('FAILED', 'error', true, true), 'Download, hash check, or runtime load failed with error code.', 'View diagnostics / Retry / Remove'],
      ['DISABLED', badge('DISABLED', 'neutral', false, true), 'Installed and valid, explicitly disabled by user or policy.', 'Enable'],
      ['REMOVED', badge('REMOVED', 'neutral', false, true), 'Weights deleted from local disk; manifest retained for audit.', 'Re-download'],
    ],
    'Model Lifecycle Table'
  );
  mdlMat.appendChild(mdlTable);
  matSec.appendChild(mdlMat);

  page.appendChild(matSec);

  // Organize Page 00 into 4 real named Figma SectionNodes
  wrapInSection(page, '01 — Brand & Foundations', [hero, brandSec, colSec, typeSec, spSec], 48);
  wrapInSection(page, '02 — Icons & Visual Assets', [iconSec, scSec, cvSec, illSec], 48);
  wrapInSection(
    page,
    '03 — Core UI Components',
    [cmpBanner, btnLbl, btnSet, badgeSet, toggleSet, tabSet, inputSet, navSet, toastSet, compRowA],
    48
  );
  wrapInSection(page, '04 — Micro-Interactions & Lifecycle States', [matSec], 48);
}
