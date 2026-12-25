import { describe, expect, test } from 'bun:test';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createMockFigma, walkNodes } from './mock-figma';

const ROOT = join(import.meta.dir, '..');
const CODE_PATH = join(ROOT, 'dist/code.js');
const UI_PATH = join(ROOT, 'dist/ui.html');
const MANIFEST_PATH = join(ROOT, 'manifest.json');

async function executeBuiltPlugin(mock: ReturnType<typeof createMockFigma>, options: any) {
  const code = readFileSync(CODE_PATH, 'utf8');
  const html = readFileSync(UI_PATH, 'utf8');
  const beforeLen = mock.state.postedMessages.length;

  const runner = new Function('figma', '__html__', code);
  runner(mock.figma, html);

  await mock.figma.ui.onmessage({
    type: 'generate',
    options,
  });

  const batch = mock.state.postedMessages.slice(beforeLen);
  const errors = batch.filter((m) => m.type === 'error');
  const complete = batch.find((m) => m.type === 'complete');
  return { errors, complete };
}

const DEFAULT_OPTS = {
  preserveExisting: true,
  generatePage00: true,
  generatePage01: true,
  generatePage02: true,
  wirePrototypes: true,
  zoomToContent: true,
};

describe('UVI Figma Plugin — Build & Manifest Compliance', () => {
  test('manifest.json conforms to Figma dynamic-page offline plugin spec', () => {
    const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));
    expect(manifest.api).toBe('1.0.0');
    expect(manifest.documentAccess).toBe('dynamic-page');
    expect(manifest.networkAccess).toEqual({ allowedDomains: ['none'] });
    expect(manifest.main).toBe('dist/code.js');
    expect(manifest.ui).toBe('dist/ui.html');
    expect(existsSync(CODE_PATH)).toBe(true);
    expect(existsSync(UI_PATH)).toBe(true);
  });

  test('built bundle and source contain zero MCP-only helpers or addMode()', () => {
    const code = readFileSync(CODE_PATH, 'utf8');
    expect(code).not.toMatch(/createAutoLayout\s*\(/);
    expect(code).not.toMatch(/\.query\s*\(/);
    expect(code).not.toMatch(/\.addMode\s*\(/);
    expect(code).not.toMatch(/getLocalVariables\s*\(\s*\)/);
    expect(code).not.toMatch(/getLocalVariableCollections\s*\(\s*\)/);
    expect(code).not.toMatch(/getLocalPaintStyles\s*\(\s*\)/);
    expect(code).not.toMatch(/getLocalTextStyles\s*\(\s*\)/);
    expect(code).not.toMatch(/getLocalEffectStyles\s*\(\s*\)/);
    expect(code).not.toMatch(/fetch\s*\(/);
  });

  test('plugin UI defaults preserveExisting checkbox to checked', () => {
    const html = readFileSync(UI_PATH, 'utf8');
    expect(html).toMatch(/id="preserveExisting"\s+checked/);
    expect(html).toContain('Preserve non-UVI canvas content');
  });
});

describe('UVI Figma Plugin — Full End-to-End Generation', () => {
  test('generates all 3 pages, tokens, styles, icons, components, 73 screens & prototype flows under Starter limits', async () => {
    const mock = createMockFigma({ includeManrope: true, initialPages: ['Page 1'], maxPages: 3 });
    const { errors, complete } = await executeBuiltPlugin(mock, DEFAULT_OPTS);

    expect(errors).toEqual([]);
    expect(complete).toBeDefined();
    expect(complete.type).toBe('complete');

    // Starter plan: strictly <= 3 pages (reused "Page 1" instead of creating 4th page!)
    expect(mock.state.root.children.length).toBe(3);
    expect(mock.state.root.children.map((p) => p.name)).toEqual([
      '00 — Foundations & Design System',
      '01 — Core Studio',
      '02 — Experiences & Operations',
    ]);

    // Starter plan: strictly 1 variable mode per collection
    expect(mock.state.collections.length).toBe(4);
    for (const col of mock.state.collections) {
      expect(col.modes.length).toBe(1);
      expect(col.modes[0].name).toBe('Light');
    }

    // Design tokens & styles
    expect(complete.variableCount).toBe(69);
    expect(complete.paintStyleCount).toBe(33);
    expect(complete.textStyleCount).toBe(14);
    expect(complete.effectStyleCount).toBe(4);
    expect(complete.warnings).toEqual([]);

    // Variable scopes & Web CSS code syntax compliance
    const webSyntaxes = new Set<string>();
    const colorScopeSet = new Set(['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR', 'EFFECT_COLOR']);
    const floatScopeSet = new Set([
      'TEXT_CONTENT',
      'CORNER_RADIUS',
      'WIDTH_HEIGHT',
      'GAP',
      'STROKE_FLOAT',
      'EFFECT_FLOAT',
      'OPACITY',
      'FONT_WEIGHT',
      'FONT_SIZE',
      'LINE_HEIGHT',
      'LETTER_SPACING',
      'PARAGRAPH_SPACING',
      'PARAGRAPH_INDENT',
    ]);
    for (const v of mock.state.variables) {
      expect(Array.isArray(v.scopes)).toBe(true);
      expect(v.scopes.length).toBeGreaterThan(0);
      expect(v.scopes).not.toContain('ALL_SCOPES');
      expect(v.scopes).not.toContain('ALL_FILLS');
      expect(v.codeSyntax.WEB).toMatch(/^var\(--uvi-[a-z0-9-]+\)$/);
      webSyntaxes.add(v.codeSyntax.WEB);

      for (const sc of v.scopes) {
        if (v.resolvedType === 'COLOR') expect(colorScopeSet.has(sc)).toBe(true);
        if (v.resolvedType === 'FLOAT') expect(floatScopeSet.has(sc)).toBe(true);
      }

      if (v.name === 'brand/teal-deep') {
        expect(v.scopes).toEqual(['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR']);
      } else if (v.name === 'accent/lime') {
        expect(v.scopes).toEqual(['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR']);
      } else if (v.name.startsWith('text/')) {
        expect(v.scopes).toEqual(['TEXT_FILL']);
      } else if (v.name.startsWith('border/')) {
        expect(v.scopes).toEqual(['STROKE_COLOR']);
      } else if (v.name.startsWith('radius/')) {
        expect(v.scopes).toEqual(['CORNER_RADIUS']);
      } else if (v.name.startsWith('font-size/')) {
        expect(v.scopes).toEqual(['FONT_SIZE']);
      } else if (v.name.startsWith('space/')) {
        expect(v.scopes).toContain('GAP');
      } else if (v.name.startsWith('layout/')) {
        expect(v.scopes).toEqual(['WIDTH_HEIGHT']);
      }
    }
    expect(webSyntaxes.size).toBe(69);

    // Assets & components
    expect(complete.iconCount).toBe(44);
    expect(complete.componentSetCount).toBe(7);
    expect(complete.componentCount).toBe(48);
    expect(mock.state.svgCount).toBeGreaterThan(100);

    // Screens: 37 on Page 01 + 36 on Page 02 = 73 total
    expect(complete.screenCount).toBe(73);

    // Real Figma SectionNodes across all 3 pages (4 on P00 + 6 on P01 + 7 on P02 = 17)
    let sectionCount = 0;
    let boundVariableNodes = 0;
    let styledTextNodes = 0;
    let styledEffectNodes = 0;
    let instanceCount = 0;
    for (const page of mock.state.root.children) {
      for (const ch of page.children) {
        if (ch.type === 'SECTION') sectionCount++;
      }
      walkNodes(page, (node) => {
        const hasNodeBound = Object.keys(node.boundVariables || {}).length > 0;
        const hasPaintBound = (node.fills || []).some((f: any) => f?.boundVariables?.color) || (node.strokes || []).some((s: any) => s?.boundVariables?.color);
        if (hasNodeBound || hasPaintBound) boundVariableNodes++;
        if (node.type === 'TEXT' && node.textStyleId) styledTextNodes++;
        if (node.effectStyleId) styledEffectNodes++;
        if (node.type === 'INSTANCE') instanceCount++;
      });
    }
    expect(sectionCount).toBe(17);
    expect(boundVariableNodes).toBeGreaterThanOrEqual(500);
    expect(styledTextNodes).toBeGreaterThanOrEqual(500);
    expect(styledEffectNodes).toBeGreaterThanOrEqual(100);
    expect(instanceCount).toBeGreaterThanOrEqual(150);

    // Prototype flows & same-page target integrity
    expect(complete.flowStartingPointCount).toBe(7); // Journeys A–D (4) + E–G (3)
    expect(complete.prototypeLinkCount).toBeGreaterThanOrEqual(650);

    // Every wrapped horizontal auto-layout frame (incl. ComponentSets) MUST use FIXED primaryAxisSizingMode
    // so Figma Desktop wraps rows instead of stretching onto one colliding line.
    const validTriggers = new Set([
      'ON_CLICK',
      'ON_HOVER',
      'ON_PRESS',
      'ON_DRAG',
      'AFTER_TIMEOUT',
      'MOUSE_UP',
      'MOUSE_DOWN',
      'MOUSE_ENTER',
      'MOUSE_LEAVE',
      'ON_KEY_DOWN',
      'ON_MEDIA_HIT',
      'ON_MEDIA_END',
    ]);
    const validTransitions = new Set(['DISSOLVE', 'SMART_ANIMATE', 'SCROLL_ANIMATE', 'MOVE_IN', 'MOVE_OUT', 'PUSH', 'SLIDE_IN', 'SLIDE_OUT']);
    const validEasings = new Set([
      'EASE_IN',
      'EASE_OUT',
      'EASE_IN_AND_OUT',
      'LINEAR',
      'EASE_IN_BACK',
      'EASE_OUT_BACK',
      'EASE_IN_AND_OUT_BACK',
      'CUSTOM_CUBIC_BEZIER',
      'GENTLE',
      'QUICK',
      'BOUNCY',
      'SLOW',
      'CUSTOM_SPRING',
    ]);
    const allowedNodeActionKeys = new Set([
      'type',
      'destinationId',
      'navigation',
      'transition',
      'overlayRelativePosition',
      'resetVideoPosition',
      'resetScrollPosition',
      'resetInteractiveComponents',
    ]);

    for (const page of mock.state.root.children) {
      walkNodes(page, (node) => {
        if (node.layoutWrap === 'WRAP') {
          expect(node.primaryAxisSizingMode).toBe('FIXED');
        }
        // No duplicate ON_CLICK reactions on the same node
        expect(node._reactions.length).toBeLessThanOrEqual(1);
        // Camera Stage uses auto-layout Stage Top Overlay when meta pill exists
        if (node.name === 'Camera Stage') {
          const directPill = node.children.find((c) => c.name === 'Stage Meta Pill');
          expect(directPill).toBeUndefined();
        }
        // Validate paint colors (no alpha `a` inside SolidPaint.color)
        for (const pList of [node.fills, node.strokes, node.backgrounds]) {
          for (const p of pList ?? []) {
            if (p?.type === 'SOLID') {
              expect('a' in p.color).toBe(false);
            }
          }
        }
        // Validate TextNode lineHeight / letterSpacing are objects, never bare numbers
        if (node.type === 'TEXT') {
          expect(typeof node.lineHeight).toBe('object');
          expect(typeof node.letterSpacing).toBe('object');
        }
      });
    }

    for (const page of mock.state.root.children) {
      const pageFrameIds = new Set<string>();
      walkNodes(page, (n) => {
        if (n.type === 'FRAME') pageFrameIds.add(n.id);
      });
      for (const fp of page.flowStartingPoints) {
        expect(pageFrameIds.has(fp.nodeId)).toBe(true);
      }
      walkNodes(page, (node) => {
        for (const rx of node._reactions) {
          expect(validTriggers.has(rx.trigger?.type)).toBe(true);
          for (const act of rx.actions ?? []) {
            if (act.type === 'NODE') {
              expect('preserveScrollPosition' in act).toBe(false);
              for (const k of Object.keys(act)) {
                expect(allowedNodeActionKeys.has(k)).toBe(true);
              }
              expect(typeof act.resetScrollPosition).toBe('boolean');
              if (act.transition !== null) {
                expect(validTransitions.has(act.transition.type)).toBe(true);
                expect(validEasings.has(act.transition.easing?.type)).toBe(true);
              }
              if (act.destinationId) {
                expect(pageFrameIds.has(act.destinationId)).toBe(true);
              }
            }
          }
        }
      });
    }

    // Validate style paint colors and text style lineHeight/letterSpacing objects
    for (const ps of mock.state.paintStyles) {
      for (const p of ps.paints ?? []) {
        if (p?.type === 'SOLID') {
          expect('a' in p.color).toBe(false);
        }
      }
    }
    for (const ts of mock.state.textStyles) {
      expect(typeof ts.lineHeight).toBe('object');
      expect(typeof ts.letterSpacing).toBe('object');
    }
  });

  test('verifies complete screen inventory, 9 model states, 6 module details & 7 Live Studio states', async () => {
    const mock = createMockFigma({ includeManrope: true, initialPages: ['Page 1'] });
    const { errors } = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(errors).toEqual([]);

    const [p00, p01, p02] = mock.state.root.children;
    const collectNames = (page: any) => {
      const out: string[] = [];
      walkNodes(page, (n) => {
        out.push(n.name);
      });
      return out.join('\n');
    };
    const p00Names = collectNames(p00);
    const p01Names = collectNames(p01);
    const p02Names = collectNames(p02);

    // Page 00 sections
    for (const req of [
      'Brand & Logo Variations',
      'Colour Palette & Semantic Tokens',
      'Typography System',
      'Spacing, Radius & Elevation',
      'Iconography Library',
      'Camera & Environment Vector Scenes',
      'Editable CV Overlays & Legend',
      'Experience & Empty-State Illustrations',
      'Component / Button',
      'Component / Status Badge',
      'Component / Toggle',
      'Component / Input',
      'Component / Toast',
      'Micro-Interaction & Lifecycle State Matrices',
    ]) {
      expect(p00Names).toContain(req);
    }

    // Page 01: 33 required screens
    for (const req of [
      'Onboarding 01',
      'Onboarding 02',
      'Onboarding 03',
      'Onboarding 04',
      'Onboarding 05',
      'Overview Dashboard',
      'Live Studio — Default',
      'Live Studio — Expanded Stage',
      'Live Studio — Intelligence Side Panel',
      'Live Studio — Event Detail Selected',
      'Live Studio — Paused / Disconnected',
      'Live Studio — Processing Overloaded',
      'Live Studio — Camera Unavailable',
      'Camera Setup',
      'Camera Management',
      'Camera Source Details',
      'Camera Test',
      'Camera Permission Dialog',
      'Camera Permission Denied',
      'Multi-Camera Grid & Focus (Phase-gated P16)',
      'Multi-Camera Focus View (Phase-gated P16)',
      'Intelligence Modules Catalogue',
      'Module Detail — Human Intelligence',
      'Module Detail — Hands & Gestures',
      'Module Detail — Pose & Posture',
      'Module Detail — Motion Analysis',
      'Module Detail — Object Intelligence',
      'Module Detail — Environment Intelligence',
      'Events & Timeline',
      'Event Details Drawer',
      'Event Evidence Details',
      'AI Companion — Workspace & Suggested Prompts',
      'AI Companion — Evidence References',
      'Responsive — Live Studio (1024px Web)',
      'Responsive — Overview (1024px Web)',
      'Responsive — Live Studio (768px Tablet Web)',
      'Responsive — Events & AI Companion (768px Tablet Web)',
    ]) {
      expect(p01Names).toContain(req);
    }

    // Page 02: 36 required screens
    for (const req of [
      'Experiences Gallery',
      'Experience Details',
      'Gesture Game Workspace',
      'Experience Preview',
      'Automation Overview / List',
      'Create Automation & Trigger Selection',
      'Condition Builder',
      'Action Selection & Cooldowns',
      'Automation Preview & Test Mode',
      'Execution History & Detail',
      'Rule Error State',
      'Analytics Overview',
      'Event Analytics',
      'Activity Timeline',
      'Zone Heatmap',
      'Trajectory Visualisation',
      'Reports',
      'Export Dialog',
      'Model Catalogue (9 Lifecycle States)',
      'Model Details',
      'Model Installation & Verification',
      'Installed Models',
      'Processing Profiles',
      'Runtime Overview',
      'Performance Monitoring',
      'Worker Diagnostics',
      'Privacy Centre',
      'Data Retention',
      'Data Deletion Confirmation',
      'Security & Local Access',
      'Settings — General',
      'Settings — Camera',
      'Settings — Processing',
      'Settings — Appearance & Accessibility',
      'Offline & Error States',
      'Troubleshooting',
    ]) {
      expect(p02Names).toContain(req);
    }

    // Confirm ALL 9 model lifecycle states appear in Model Catalogue text
    const mdlScreen = p02.findOne((c) => c.type === 'FRAME' && c.name.includes('Model Catalogue'))!;
    const mdlText: string[] = [];
    walkNodes(mdlScreen, (n) => {
      if (n.type === 'TEXT') mdlText.push(n.characters);
    });
    const joinedMdl = mdlText.join(' | ');
    for (const st of ['AVAILABLE', 'DOWNLOADING', 'VERIFYING', 'INSTALLED', 'LOADING', 'READY', 'FAILED', 'DISABLED', 'REMOVED']) {
      expect(joinedMdl).toContain(st);
    }
  });

  test('enforces strict product correctness policy across all generated text & status badges', async () => {
    const mock = createMockFigma({ includeManrope: true, initialPages: ['Page 1'] });
    const { errors } = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(errors).toEqual([]);

    const allTexts: string[] = [];
    for (const p of mock.state.root.children) {
      walkNodes(p, (n) => {
        if (n.type === 'TEXT') allTexts.push(n.characters);
      });
    }
    const corpus = allTexts.join('\n');

    const forbidden = [
      /welcome back,\s*ritik/i,
      /\britik\b/i,
      /ritik@/i,
      /profile\s*&\s*dashboard/i,
      /\bedit profile\b/i,
      /\blogout\b/i,
      /unlock more possibilities/i,
      /smiling face detected/i,
      /great energy in the room/i,
      /having a great time/i,
      /prank mode/i,
      /dance mode/i,
      /\b98%\b/,
      /\b99%\b/,
      /100%\s*(accuracy|accurate|uptime)/i,
      /dark mode/i,
      /\biphone\b/i,
      /\bandroid app\b/i,
    ];
    for (const re of forbidden) {
      expect(corpus).not.toMatch(re);
    }

    // Never show a green LIVE badge on Paused / Overloaded / Unavailable / Denied / Rule Error / Offline screens
    const liveGreenR = 0x1b / 255;
    const liveGreenG = 0x8e / 255;
    for (const page of [mock.state.root.children[1], mock.state.root.children[2]]) {
      const pageScreens: any[] = [];
      for (const ch of page.children) {
        if (ch.type === 'SECTION') {
          for (const sc of ch.children) {
            if (sc.type === 'FRAME') pageScreens.push(sc);
          }
        } else if (ch.type === 'FRAME') {
          pageScreens.push(ch);
        }
      }
      for (const screen of pageScreens) {
        if (!/(Paused|Overloaded|Unavailable|Permission Denied|Rule Error|Offline)/i.test(screen.name)) continue;
        walkNodes(screen, (n) => {
          if (n.type === 'TEXT' && /^LIVE(\s*·|\s*$)/.test(n.characters.trim())) {
            throw new Error(`Found forbidden LIVE status text "${n.characters}" inside "${screen.name}"`);
          }
          if (n.name.startsWith('Badge / LIVE')) {
            throw new Error(`Found forbidden LIVE badge "${n.name}" inside "${screen.name}"`);
          }
          if (n.name === 'Dot' && Array.isArray(n.fills) && n.fills[0]?.type === 'SOLID') {
            const c = n.fills[0].color;
            if (Math.abs(c.r - liveGreenR) < 0.02 && Math.abs(c.g - liveGreenG) < 0.02) {
              throw new Error(`Found forbidden green LIVE dot inside "${screen.name}"`);
            }
          }
        });
      }
    }

    // Privacy pill & Sample data markers exist
    expect(corpus).toContain('Raw Video Not Saved by Default');
    expect(corpus).toContain('Sample data');
    expect(corpus).toContain('Phase-gated');
  });

  test('idempotent re-run preserves non-UVI content and replaces [UVI] nodes without duplicating variables/styles', async () => {
    const mock = createMockFigma({
      includeManrope: true,
      initialPages: ['01 — Core Studio'],
    });
    const page1 = mock.state.root.children[0];
    const userNote = mock.addNonUviFrame(page1, 'My Existing Sketch (Keep Me)');

    // Run 1
    const run1 = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(run1.errors).toEqual([]);
    expect(run1.complete.preservedNonUviNodeCount).toBe(1);
    expect(page1.children.includes(userNote)).toBe(true);
    const varCount1 = mock.state.variables.length;
    const pStyle1 = mock.state.paintStyles.length;
    const tStyle1 = mock.state.textStyles.length;
    const eStyle1 = mock.state.effectStyles.length;
    const screenCount1 = page1.children.filter((c) => c.name.startsWith('[UVI]')).length;

    // Confirm ZERO generated top-level nodes lack the [UVI] prefix (besides our kept user frame)
    for (const p of mock.state.root.children) {
      for (const child of p.children) {
        if (child !== userNote) {
          expect(child.name.startsWith('[UVI]')).toBe(true);
        }
      }
    }

    // Run 2 (idempotent re-run)
    const run2 = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(run2.errors).toEqual([]);
    expect(run2.complete.preservedNonUviNodeCount).toBe(1);
    expect(run2.complete.replacedUviNodeCount).toBe(17); // 17 real Figma SectionNodes replaced idempotently
    expect(page1.children.includes(userNote)).toBe(true);
    expect(mock.state.root.children.length).toBe(3);
    expect(mock.state.variables.length).toBe(varCount1);
    expect(mock.state.paintStyles.length).toBe(pStyle1);
    expect(mock.state.textStyles.length).toBe(tStyle1);
    expect(mock.state.effectStyles.length).toBe(eStyle1);
    expect(page1.children.filter((c) => c.name.startsWith('[UVI]')).length).toBe(screenCount1);
  });

  test('falls back cleanly to Inter when Manrope is unavailable in Figma Desktop', async () => {
    const mock = createMockFigma({ includeManrope: false, initialPages: ['Page 1'] });
    const { errors, complete } = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(errors).toEqual([]);
    expect(complete.screenCount).toBe(73);
    expect(complete.warnings.some((w: string) => w.includes('Manrope'))).toBe(true);
  });

  test('protects Starter plan files with 3 non-empty non-UVI pages instead of deleting user content', async () => {
    const mock = createMockFigma({
      includeManrope: true,
      initialPages: ['Existing A', 'Existing B', 'Existing C'],
      maxPages: 3,
    });
    for (const p of mock.state.root.children) {
      mock.addNonUviFrame(p, 'Important User Frame');
    }
    const { errors, complete } = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(complete).toBeUndefined();
    expect(errors.length).toBe(1);
    expect(errors[0].message).toContain('Starter plan allows a maximum of 3 pages');
    // Confirm ZERO user frames were touched
    for (const p of mock.state.root.children) {
      expect(p.children.length).toBe(1);
      expect(p.children[0].name).toBe('Important User Frame');
    }
  });

  test('partial page runs reach 100% progress and re-running with wirePrototypes=false prunes stale flowStartingPoints', async () => {
    // Partial Page 00 run with wirePrototypes=true
    const mock00 = createMockFigma({ includeManrope: true, initialPages: ['Page 1'] });
    await executeBuiltPlugin(mock00, {
      preserveExisting: true,
      generatePage00: true,
      generatePage01: false,
      generatePage02: false,
      wirePrototypes: true,
      zoomToContent: true,
    });
    const progs00 = mock00.state.postedMessages.filter((m) => m.type === 'progress');
    expect(progs00[progs00.length - 1].step).toBe(progs00[progs00.length - 1].total);

    // Full run followed by Page 01 regeneration with wirePrototypes=false
    const mockFull = createMockFigma({ includeManrope: true, initialPages: ['Page 1'] });
    await executeBuiltPlugin(mockFull, DEFAULT_OPTS);
    const p01 = mockFull.state.root.children.find((p) => p.name === '01 — Core Studio')!;
    expect(p01.flowStartingPoints.length).toBe(4);

    await executeBuiltPlugin(mockFull, {
      preserveExisting: true,
      generatePage00: false,
      generatePage01: true,
      generatePage02: false,
      wirePrototypes: false,
      zoomToContent: true,
    });
    const progs01 = mockFull.state.postedMessages.filter((m) => m.type === 'progress');
    expect(progs01[progs01.length - 1].step).toBe(progs01[progs01.length - 1].total);

    const aliveIds = new Set(p01.children.map((c) => c.id));
    for (const fp of p01.flowStartingPoints) {
      expect(aliveIds.has(fp.nodeId)).toBe(true);
    }
    expect(p01.flowStartingPoints.length).toBe(0);
  });

  test('mock Figma rejects invalid NODE reaction keys like preserveScrollPosition', async () => {
    const mock = createMockFigma({ includeManrope: true, initialPages: ['Page 1'] });
    const node = mock.figma.createFrame();
    await expect(
      node.setReactionsAsync([
        {
          trigger: { type: 'ON_CLICK' },
          actions: [
            {
              type: 'NODE',
              destinationId: 'frame:999',
              navigation: 'NAVIGATE',
              transition: { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.18 },
              preserveScrollPosition: false,
            },
          ],
        },
      ])
    ).rejects.toThrow(/preserveScrollPosition/);

    // Unknown action.type rejected
    await expect(
      node.setReactionsAsync([
        {
          trigger: { type: 'ON_CLICK' },
          actions: [{ type: 'NAVIGATE' }],
        },
      ])
    ).rejects.toThrow(/action\.type/);

    // Missing destinationId / transition rejected
    await expect(
      node.setReactionsAsync([
        {
          trigger: { type: 'ON_CLICK' },
          actions: [{ type: 'NODE', navigation: 'NAVIGATE', transition: null }],
        },
      ])
    ).rejects.toThrow(/destinationId/);

    // Incompatible VariableScope for resolvedType rejected
    const col = mock.figma.variables.createVariableCollection('Test');
    const cVar = mock.figma.variables.createVariable('test/color', col, 'COLOR');
    const fVar = mock.figma.variables.createVariable('test/float', col, 'FLOAT');
    expect(() => {
      cVar.scopes = ['CORNER_RADIUS'];
    }).toThrow(/Incompatible VariableScope/);
    expect(() => {
      fVar.scopes = ['FRAME_FILL'];
    }).toThrow(/Incompatible VariableScope/);
  });

  test('idempotent re-run repairs legacy ALL_SCOPES variables missing WEB code syntax', async () => {
    const mock = createMockFigma({ includeManrope: true, initialPages: ['Page 1'] });
    const col = mock.figma.variables.createVariableCollection('UVI/Color');
    col.renameMode(col.modes[0].modeId, 'Light');
    const legacy = mock.figma.variables.createVariable('text/primary', col, 'COLOR');
    legacy.setValueForMode(col.modes[0].modeId, { r: 0, g: 0, b: 0 });
    expect(legacy.scopes).toEqual(['ALL_SCOPES']);
    expect(legacy.codeSyntax.WEB).toBeUndefined();

    const { errors, complete } = await executeBuiltPlugin(mock, DEFAULT_OPTS);
    expect(errors).toEqual([]);
    expect(complete.warnings).toEqual([]);
    expect(legacy.scopes).toEqual(['TEXT_FILL']);
    expect(legacy.codeSyntax.WEB).toBe('var(--uvi-text-primary)');
  });

  test('plugin UI uses safe textContent for warnings and exposes cancel during generation', () => {
    const html = readFileSync(UI_PATH, 'utf8');
    expect(html).not.toContain('reportWarn.innerHTML');
    expect(html).toContain("type: 'cancel'");
    expect(html).toContain("closeBtn.textContent = 'Cancel'");
  });
});
