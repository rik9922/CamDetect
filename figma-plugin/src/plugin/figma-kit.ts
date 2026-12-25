import { COLORS, RADIUS, TYPE_SCALE, COLOR_TOKENS, SPACING, UVI_PREFIX, type TypeRole } from './tokens';
import type { BadgeTone } from './types';

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export interface TokenRegistryResult {
  variableCount: number;
  paintStyleCount: number;
  textStyleCount: number;
  effectStyleCount: number;
}

const tokenRegistry = {
  colorVarsByHex: new Map<string, Variable>(),
  spacingVarsByPx: new Map<number, Variable>(),
  radiusVarsByPx: new Map<number, Variable>(),
  textStylesByRole: new Map<TypeRole, TextStyle>(),
  effectStylesByKey: new Map<'card' | 'float' | 'drawer' | 'focus', EffectStyle>(),
};

type StyleOp =
  | { kind: 'text'; node: TextNode; styleId: string }
  | { kind: 'effect'; node: FrameNode; styleId: string };

const pendingStyleOps: StyleOp[] = [];

export function resetPendingStyleOps(): void {
  pendingStyleOps.length = 0;
}

export async function flushStyleBindings(): Promise<{ textApplied: number; effectApplied: number }> {
  let textApplied = 0;
  let effectApplied = 0;
  const ops = pendingStyleOps.splice(0, pendingStyleOps.length);
  const chunkSize = 200;
  for (let i = 0; i < ops.length; i += chunkSize) {
    const chunk = ops.slice(i, i + chunkSize);
    await Promise.all(
      chunk.map(async (op) => {
        try {
          if (op.kind === 'text') {
            await op.node.setTextStyleIdAsync(op.styleId);
            textApplied++;
          } else {
            await op.node.setEffectStyleIdAsync(op.styleId);
            effectApplied++;
          }
        } catch {
          // Node may have been removed before flush (e.g. replaced during component wrap)
        }
      })
    );
  }
  return { textApplied, effectApplied };
}

const componentRegistry = {
  buttons: new Map<string, ComponentNode>(),
  badges: new Map<string, ComponentNode>(),
  toggles: new Map<string, ComponentNode>(),
  buildingComponents: false,
};

export function setBuildingComponents(flag: boolean): void {
  componentRegistry.buildingComponents = flag;
}

export function resetComponentRegistry(): void {
  componentRegistry.buttons.clear();
  componentRegistry.badges.clear();
  componentRegistry.toggles.clear();
}

export function registerComponentVariant(
  kind: 'button' | 'badge' | 'toggle',
  key: string,
  comp: ComponentNode
): void {
  if (kind === 'button') componentRegistry.buttons.set(key, comp);
  else if (kind === 'badge') componentRegistry.badges.set(key, comp);
  else componentRegistry.toggles.set(key, comp);
}

export async function discoverPage00Components(page00Name: string): Promise<number> {
  const p00 = figma.root.children.find((p) => p.name === page00Name);
  if (!p00) return 0;
  await p00.loadAsync();
  let found = 0;
  const sets = p00.findAllWithCriteria({ types: ['COMPONENT_SET'] });
  for (const s of sets) {
    if (s.name === `${UVI_PREFIX} Component / Button`) {
      for (const ch of s.children) {
        if (ch.type === 'COMPONENT') {
          const m = ch.name.match(/Variant=([^,]+),\s*State=default/);
          if (m) {
            componentRegistry.buttons.set(m[1], ch);
            found++;
          }
        }
      }
    } else if (s.name === `${UVI_PREFIX} Component / Status Badge`) {
      for (const ch of s.children) {
        if (ch.type === 'COMPONENT') {
          const m = ch.name.match(/Tone=(.+)/);
          if (m) {
            componentRegistry.badges.set(m[1], ch);
            found++;
          }
        }
      }
    } else if (s.name === `${UVI_PREFIX} Component / Toggle`) {
      for (const ch of s.children) {
        if (ch.type === 'COMPONENT') {
          const m = ch.name.match(/State=(.+)/);
          if (m) {
            componentRegistry.toggles.set(m[1], ch);
            found++;
          }
        }
      }
    }
  }
  return found;
}

export function solid(hex: string, opacity = 1): SolidPaint {
  const base: SolidPaint = {
    type: 'SOLID',
    color: hexToRgb(hex),
    opacity,
  };
  if (opacity === 1 && typeof figma !== 'undefined' && figma.variables && typeof figma.variables.setBoundVariableForPaint === 'function') {
    const v = tokenRegistry.colorVarsByHex.get(hex.toUpperCase());
    if (v) {
      return figma.variables.setBoundVariableForPaint(base, 'color', v);
    }
  }
  return base;
}

export function dropShadow(
  offsetY: number,
  radius: number,
  alpha: number,
  hex = '#15231F',
  offsetX = 0,
  spread = 0
): DropShadowEffect {
  const rgb = hexToRgb(hex);
  return {
    type: 'DROP_SHADOW',
    color: { r: rgb.r, g: rgb.g, b: rgb.b, a: alpha },
    offset: { x: offsetX, y: offsetY },
    radius,
    spread,
    visible: true,
    blendMode: 'NORMAL',
  };
}

export class FontManager {
  private available = new Set<string>();
  private resolvedCache = new Map<string, FontName>();
  private loadedKeys = new Set<string>();
  public usedFonts = new Set<string>();
  public warnings: string[] = [];

  async init(): Promise<void> {
    try {
      const fonts = await figma.listAvailableFontsAsync();
      for (const f of fonts) {
        this.available.add(`${f.fontName.family}::${f.fontName.style}`);
      }
    } catch {
      this.warnings.push('Could not enumerate installed fonts; using Inter fallback.');
    }

    // Preload common weights
    const roles: TypeRole[] = ['displayXL', 'headingMD', 'headingSM', 'body', 'bodyMedium', 'bodySemi', 'captionMedium'];
    for (const r of roles) {
      await this.resolveAndLoad(TYPE_SCALE[r].family, TYPE_SCALE[r].weight);
    }
  }

  private styleCandidates(weight: 400 | 500 | 600 | 700): string[] {
    if (weight === 700) return ['Bold', 'ExtraBold', 'Extra Bold', 'SemiBold', 'Semi Bold', 'Regular'];
    if (weight === 600) return ['SemiBold', 'Semi Bold', 'Demi Bold', 'Bold', 'Medium', 'Regular'];
    if (weight === 500) return ['Medium', 'SemiBold', 'Semi Bold', 'Regular'];
    return ['Regular', 'Book', 'Normal'];
  }

  async resolveAndLoad(family: string, weight: 400 | 500 | 600 | 700): Promise<FontName> {
    const cacheKey = `${family}::${weight}`;
    const existing = this.resolvedCache.get(cacheKey);
    if (existing) return existing;

    const familyTry = family === 'Inter' ? ['Inter', 'Roboto', 'Helvetica Neue'] : [family, 'Inter', 'Roboto', 'Helvetica Neue'];
    const styles = this.styleCandidates(weight);

    let chosen: FontName | null = null;
    if (this.available.size > 0) {
      for (const fam of familyTry) {
        for (const st of styles) {
          if (this.available.has(`${fam}::${st}`)) {
            chosen = { family: fam, style: st };
            break;
          }
        }
        if (chosen) break;
      }
    }

    if (!chosen) {
      chosen = { family: 'Inter', style: weight >= 700 ? 'Bold' : weight >= 600 ? 'Semi Bold' : weight >= 500 ? 'Medium' : 'Regular' };
    }

    const loadKey = `${chosen.family}::${chosen.style}`;
    if (!this.loadedKeys.has(loadKey)) {
      try {
        await figma.loadFontAsync(chosen);
        this.loadedKeys.add(loadKey);
      } catch {
        const fallback: FontName = { family: 'Inter', style: 'Regular' };
        if (!this.loadedKeys.has('Inter::Regular')) {
          await figma.loadFontAsync(fallback);
          this.loadedKeys.add('Inter::Regular');
        }
        chosen = fallback;
        this.warnings.push(`Font "${loadKey}" failed to load; fell back to Inter Regular.`);
      }
    }

    if (chosen.family !== family && family === 'Manrope' && !this.warnings.some((w) => w.includes('Manrope'))) {
      this.warnings.push(`Manrope not installed locally in Figma; substituted with ${chosen.family}.`);
    }

    this.resolvedCache.set(cacheKey, chosen);
    this.usedFonts.add(`${chosen.family} ${chosen.style}`);
    return chosen;
  }

  getResolved(role: TypeRole): FontName {
    const spec = TYPE_SCALE[role];
    return (
      this.resolvedCache.get(`${spec.family}::${spec.weight}`) ||
      this.resolvedCache.get(`Inter::${spec.weight}`) || { family: 'Inter', style: 'Regular' }
    );
  }
}

export const fonts = new FontManager();

const COLOR_VAR_SCOPES: Record<string, VariableScope[]> = {
  // Brand
  'brand/teal': ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR', 'TEXT_FILL'],
  'brand/teal-hover': ['FRAME_FILL', 'SHAPE_FILL'],
  'brand/teal-deep': ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR'],
  'brand/teal-soft': ['FRAME_FILL', 'SHAPE_FILL'],
  'brand/teal-tint': ['STROKE_COLOR'],
  // Accent
  'accent/lime': ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR'],
  'accent/lime-dark': ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR'],
  'accent/lime-soft': ['FRAME_FILL', 'SHAPE_FILL'],
  'accent/lime-border': ['STROKE_COLOR'],
  // Sidebar
  'sidebar/forest': ['FRAME_FILL', 'SHAPE_FILL'],
  'sidebar/elevated': ['FRAME_FILL', 'SHAPE_FILL'],
  'sidebar/hover': ['FRAME_FILL', 'SHAPE_FILL'],
  'sidebar/border': ['STROKE_COLOR'],
  // Surface
  'surface/canvas': ['FRAME_FILL'],
  'surface/card': ['FRAME_FILL', 'SHAPE_FILL'],
  'surface/subtle': ['FRAME_FILL', 'SHAPE_FILL'],
  'surface/muted': ['FRAME_FILL', 'SHAPE_FILL'],
  // Border
  'border/default': ['STROKE_COLOR'],
  'border/strong': ['STROKE_COLOR'],
  // Text
  'text/primary': ['TEXT_FILL'],
  'text/secondary': ['TEXT_FILL'],
  'text/muted': ['TEXT_FILL'],
  'text/subtle': ['TEXT_FILL'],
  // Status
  'status/live': ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR'],
  'status/live-soft': ['FRAME_FILL', 'SHAPE_FILL'],
  'status/warning': ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR'],
  'status/warning-soft': ['FRAME_FILL', 'SHAPE_FILL'],
  'status/error': ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR'],
  'status/error-soft': ['FRAME_FILL', 'SHAPE_FILL'],
  'status/info': ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR'],
  'status/info-soft': ['FRAME_FILL', 'SHAPE_FILL'],
  'status/phase-gated': ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR'],
  'status/phase-gated-soft': ['FRAME_FILL', 'SHAPE_FILL'],
};

function toCssVarSyntax(varName: string): string {
  const slug = varName
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `var(--uvi-${slug})`;
}

export async function ensureDesignTokens(): Promise<TokenRegistryResult> {
  tokenRegistry.colorVarsByHex.clear();
  tokenRegistry.spacingVarsByPx.clear();
  tokenRegistry.radiusVarsByPx.clear();
  tokenRegistry.textStylesByRole.clear();
  tokenRegistry.effectStylesByKey.clear();

  const existingCollections = await figma.variables.getLocalVariableCollectionsAsync();
  const existingVars = await figma.variables.getLocalVariablesAsync();

  const ensureCollection = (name: string): VariableCollection => {
    const found = existingCollections.find((c) => c.name === name);
    if (found) return found;
    const col = figma.variables.createVariableCollection(name);
    // Starter plan limit: strictly 1 mode per collection (rename default mode, NEVER call addMode)
    if (col.modes.length > 0) {
      col.renameMode(col.modes[0].modeId, 'Light');
    }
    return col;
  };

  const upsertVar = (
    collection: VariableCollection,
    name: string,
    type: VariableResolvedDataType,
    value: VariableValue,
    description: string,
    scopes: VariableScope[]
  ): Variable => {
    const modeId = collection.modes[0].modeId;
    const cssSyntax = toCssVarSyntax(name);
    const existing = existingVars.find((v) => v.variableCollectionId === collection.id && v.name === name);
    if (existing) {
      existing.setValueForMode(modeId, value);
      existing.description = description;
      existing.scopes = scopes;
      existing.setVariableCodeSyntax('WEB', cssSyntax);
      return existing;
    }
    const created = figma.variables.createVariable(name, collection, type);
    created.setValueForMode(modeId, value);
    created.description = description;
    created.scopes = scopes;
    created.setVariableCodeSyntax('WEB', cssSyntax);
    existingVars.push(created);
    return created;
  };

  let variableCount = 0;

  // Color collection
  const colorCol = ensureCollection('UVI/Color');
  for (const tok of COLOR_TOKENS) {
    const scopes = COLOR_VAR_SCOPES[tok.varName];
    if (!scopes || scopes.length === 0) {
      throw new Error(`Missing explicit VariableScope mapping for color token "${tok.varName}"`);
    }
    const v = upsertVar(colorCol, tok.varName, 'COLOR', hexToRgb(tok.hex), tok.desc, scopes);
    if (!tokenRegistry.colorVarsByHex.has(tok.hex.toUpperCase())) {
      tokenRegistry.colorVarsByHex.set(tok.hex.toUpperCase(), v);
    }
    variableCount++;
  }

  // Spacing collection
  const spaceCol = ensureCollection('UVI/Spacing');
  const spaceEntries: Array<[string, number, string, VariableScope[]]> = [
    ['space/0', SPACING.s0, 'Zero spacing', ['GAP']],
    ['space/2', SPACING.s2, 'Hairline gap', ['GAP']],
    ['space/4', SPACING.s4, 'Tight micro gap', ['GAP']],
    ['space/8', SPACING.s8, 'Compact element gap', ['GAP']],
    ['space/12', SPACING.s12, 'Default control gap', ['GAP']],
    ['space/16', SPACING.s16, 'Card inner padding (compact)', ['GAP']],
    ['space/20', SPACING.s20, 'Card inner padding (default)', ['GAP']],
    ['space/24', SPACING.s24, 'Section gap / panel padding', ['GAP']],
    ['space/32', SPACING.s32, 'Major layout gutter', ['GAP']],
    ['space/40', SPACING.s40, 'Hero separation', ['GAP']],
    ['space/48', SPACING.s48, 'Large band spacing', ['GAP']],
    ['space/64', SPACING.s64, 'Top header height / major margin', ['GAP', 'WIDTH_HEIGHT']],
    ['layout/sidebar-w', 240, 'Fixed desktop sidebar width', ['WIDTH_HEIGHT']],
    ['layout/header-h', 64, 'Fixed top header bar height', ['WIDTH_HEIGHT']],
  ];
  for (const [k, v, d, scopes] of spaceEntries) {
    const variable = upsertVar(spaceCol, k, 'FLOAT', v, d, scopes);
    if (k.startsWith('space/')) {
      tokenRegistry.spacingVarsByPx.set(v, variable);
    }
    variableCount++;
  }

  // Radius collection
  const radiusCol = ensureCollection('UVI/Radius');
  const radiusEntries: Array<[string, number, string]> = [
    ['radius/xs', RADIUS.xs, 'Micro tags & checkboxes'],
    ['radius/sm', RADIUS.sm, 'Compact chips & badges'],
    ['radius/md', RADIUS.md, 'Buttons, inputs & nav pills'],
    ['radius/lg', RADIUS.lg, 'Inner cards & controls'],
    ['radius/xl', RADIUS.xl, 'Primary cards & panels'],
    ['radius/2xl', RADIUS.x2, 'Dialogs, drawers & camera stage'],
    ['radius/3xl', RADIUS.x3, 'Hero showcase frames'],
    ['radius/full', RADIUS.full, 'Pills & circular dots'],
  ];
  for (const [k, v, d] of radiusEntries) {
    const variable = upsertVar(radiusCol, k, 'FLOAT', v, d, ['CORNER_RADIUS']);
    tokenRegistry.radiusVarsByPx.set(v, variable);
    variableCount++;
  }

  // Typography scale collection
  const typeCol = ensureCollection('UVI/Typography');
  for (const [role, spec] of Object.entries(TYPE_SCALE)) {
    upsertVar(typeCol, `font-size/${role}`, 'FLOAT', spec.size, `${spec.family} ${spec.weight} (${spec.lineHeight}px lh)`, ['FONT_SIZE']);
    variableCount++;
  }

  // Paint Styles
  const existingPaints = await figma.getLocalPaintStylesAsync();
  let paintStyleCount = 0;
  for (const tok of COLOR_TOKENS) {
    let st = existingPaints.find((p) => p.name === tok.styleName);
    if (!st) {
      st = figma.createPaintStyle();
      st.name = tok.styleName;
      existingPaints.push(st);
    }
    st.paints = [solid(tok.hex)];
    st.description = tok.desc;
    paintStyleCount++;
  }

  // Text Styles
  const existingTexts = await figma.getLocalTextStylesAsync();
  let textStyleCount = 0;
  for (const [role, spec] of Object.entries(TYPE_SCALE) as Array<[TypeRole, typeof TYPE_SCALE[TypeRole]]>) {
    const fn = await fonts.resolveAndLoad(spec.family, spec.weight);
    let st = existingTexts.find((t) => t.name === spec.name);
    if (!st) {
      st = figma.createTextStyle();
      st.name = spec.name;
      existingTexts.push(st);
    }
    st.fontName = fn;
    st.fontSize = spec.size;
    st.lineHeight = { value: spec.lineHeight, unit: 'PIXELS' };
    st.letterSpacing = { value: spec.letterSpacing, unit: 'PIXELS' };
    st.description = `${role} (${spec.family} ${spec.weight})`;
    tokenRegistry.textStylesByRole.set(role, st);
    textStyleCount++;
  }

  // Effect Styles
  const existingEffects = await figma.getLocalEffectStylesAsync();
  const effectDefs: Array<{ key: 'card' | 'float' | 'drawer' | 'focus'; name: string; effects: Effect[]; desc: string }> = [
    { key: 'card', name: 'UVI/Shadow/Card', effects: [dropShadow(1, 3, 0.05), dropShadow(4, 12, 0.03)], desc: 'Subtle resting elevation for light cards' },
    { key: 'float', name: 'UVI/Shadow/Float', effects: [dropShadow(6, 20, 0.08), dropShadow(1, 4, 0.04)], desc: 'Popovers, menus & floating legends' },
    { key: 'drawer', name: 'UVI/Shadow/Drawer', effects: [dropShadow(0, 32, 0.14, '#15231F', -8)], desc: 'Slide-over inspector drawer & modal dialog' },
    { key: 'focus', name: 'UVI/Shadow/Focus', effects: [dropShadow(0, 0, 0.25, COLORS.teal, 0, 3)], desc: 'Accessible keyboard focus ring indicator' },
  ];
  let effectStyleCount = 0;
  for (const ed of effectDefs) {
    let st = existingEffects.find((e) => e.name === ed.name);
    if (!st) {
      st = figma.createEffectStyle();
      st.name = ed.name;
      existingEffects.push(st);
    }
    st.effects = ed.effects;
    st.description = ed.desc;
    tokenRegistry.effectStylesByKey.set(ed.key, st);
    effectStyleCount++;
  }

  return { variableCount, paintStyleCount, textStyleCount, effectStyleCount };
}

export interface FrameOpts {
  name: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  fill?: string | null;
  stroke?: string | null;
  strokeWeight?: number;
  radius?: number;
  layout?: 'HORIZONTAL' | 'VERTICAL' | 'NONE';
  gap?: number;
  pad?: number | [number, number] | [number, number, number, number];
  align?: 'MIN' | 'CENTER' | 'MAX' | 'SPACE_BETWEEN';
  crossAlign?: 'MIN' | 'CENTER' | 'MAX' | 'BASELINE';
  clip?: boolean;
  wrap?: boolean;
  shadow?: 'card' | 'float' | 'drawer';
  opacity?: number;
}

export function frame(opts: FrameOpts): FrameNode {
  const f = figma.createFrame();
  f.name = opts.name;
  f.x = opts.x ?? 0;
  f.y = opts.y ?? 0;

  if (opts.fill === null) {
    f.fills = [];
  } else if (opts.fill !== undefined) {
    f.fills = [solid(opts.fill)];
  } else {
    f.fills = [];
  }

  if (opts.stroke) {
    f.strokes = [solid(opts.stroke)];
    f.strokeWeight = opts.strokeWeight ?? 1;
    f.strokeAlign = 'INSIDE';
  } else {
    f.strokes = [];
  }

  if (opts.radius !== undefined) {
    f.cornerRadius = opts.radius;
    const rv = tokenRegistry.radiusVarsByPx.get(opts.radius);
    if (rv && typeof f.setBoundVariable === 'function') {
      f.setBoundVariable('topLeftRadius', rv);
      f.setBoundVariable('topRightRadius', rv);
      f.setBoundVariable('bottomLeftRadius', rv);
      f.setBoundVariable('bottomRightRadius', rv);
    }
  }

  if (opts.opacity !== undefined) {
    f.opacity = opts.opacity;
  }

  f.clipsContent = opts.clip ?? false;

  if (opts.shadow === 'card') {
    f.effects = [dropShadow(1, 3, 0.05), dropShadow(4, 12, 0.03)];
    const es = tokenRegistry.effectStylesByKey.get('card');
    if (es) pendingStyleOps.push({ kind: 'effect', node: f, styleId: es.id });
  } else if (opts.shadow === 'float') {
    f.effects = [dropShadow(6, 20, 0.09), dropShadow(1, 4, 0.04)];
    const es = tokenRegistry.effectStylesByKey.get('float');
    if (es) pendingStyleOps.push({ kind: 'effect', node: f, styleId: es.id });
  } else if (opts.shadow === 'drawer') {
    f.effects = [dropShadow(0, 32, 0.14, '#15231F', -8)];
    const es = tokenRegistry.effectStylesByKey.get('drawer');
    if (es) pendingStyleOps.push({ kind: 'effect', node: f, styleId: es.id });
  }

  const w = opts.w;
  const h = opts.h;

  if (opts.layout && opts.layout !== 'NONE') {
    f.layoutMode = opts.layout;
    f.itemSpacing = opts.gap ?? 0;
    const gv = opts.gap !== undefined ? tokenRegistry.spacingVarsByPx.get(opts.gap) : undefined;
    if (gv && typeof f.setBoundVariable === 'function') {
      f.setBoundVariable('itemSpacing', gv);
    }
    const p = opts.pad ?? 0;
    if (typeof p === 'number') {
      f.paddingTop = p;
      f.paddingRight = p;
      f.paddingBottom = p;
      f.paddingLeft = p;
      const pv = p > 0 ? tokenRegistry.spacingVarsByPx.get(p) : undefined;
      if (pv && typeof f.setBoundVariable === 'function') {
        f.setBoundVariable('paddingTop', pv);
        f.setBoundVariable('paddingRight', pv);
        f.setBoundVariable('paddingBottom', pv);
        f.setBoundVariable('paddingLeft', pv);
      }
    } else if (p.length === 2) {
      f.paddingTop = p[0];
      f.paddingBottom = p[0];
      f.paddingLeft = p[1];
      f.paddingRight = p[1];
    } else {
      f.paddingTop = p[0];
      f.paddingRight = p[1];
      f.paddingBottom = p[2];
      f.paddingLeft = p[3];
    }
    f.primaryAxisAlignItems = opts.align ?? 'MIN';
    f.counterAxisAlignItems = opts.crossAlign ?? 'MIN';
    if (opts.wrap) {
      f.layoutWrap = 'WRAP';
      f.counterAxisSpacing = opts.gap ?? 0;
    }

    if (w !== undefined && h !== undefined) {
      f.resize(w, h);
      f.primaryAxisSizingMode = 'FIXED';
      f.counterAxisSizingMode = 'FIXED';
    } else if (w !== undefined) {
      f.resize(w, Math.max(h ?? 40, 1));
      if (opts.layout === 'HORIZONTAL') {
        f.primaryAxisSizingMode = 'FIXED';
        f.counterAxisSizingMode = 'AUTO';
      } else {
        f.primaryAxisSizingMode = 'AUTO';
        f.counterAxisSizingMode = 'FIXED';
      }
    } else if (h !== undefined) {
      f.resize(Math.max(w ?? 40, 1), h);
      if (opts.layout === 'HORIZONTAL') {
        f.primaryAxisSizingMode = 'AUTO';
        f.counterAxisSizingMode = 'FIXED';
      } else {
        f.primaryAxisSizingMode = 'FIXED';
        f.counterAxisSizingMode = 'AUTO';
      }
    } else {
      f.primaryAxisSizingMode = 'AUTO';
      f.counterAxisSizingMode = 'AUTO';
    }
  } else {
    f.resize(w ?? 100, h ?? 100);
  }

  return f;
}

export function rect(
  name: string,
  w: number,
  h: number,
  fill: string | null,
  radius = 0,
  stroke?: string,
  strokeWeight = 1
): RectangleNode {
  const r = figma.createRectangle();
  r.name = name;
  r.resize(Math.max(1, w), Math.max(1, h));
  r.fills = fill ? [solid(fill)] : [];
  r.cornerRadius = radius;
  if (stroke) {
    r.strokes = [solid(stroke)];
    r.strokeWeight = strokeWeight;
    r.strokeAlign = 'INSIDE';
  }
  return r;
}

export function circle(name: string, size: number, fill: string | null, stroke?: string, strokeWeight = 1): EllipseNode {
  const e = figma.createEllipse();
  e.name = name;
  e.resize(Math.max(1, size), Math.max(1, size));
  e.fills = fill ? [solid(fill)] : [];
  if (stroke) {
    e.strokes = [solid(stroke)];
    e.strokeWeight = strokeWeight;
    e.strokeAlign = 'INSIDE';
  }
  return e;
}

export interface TextOpts {
  color?: string;
  align?: 'LEFT' | 'CENTER' | 'RIGHT';
  width?: number;
  maxLines?: number;
  opacity?: number;
  name?: string;
}

export function text(content: string, role: TypeRole = 'body', opts: TextOpts = {}): TextNode {
  const spec = TYPE_SCALE[role];
  const t = figma.createText();
  t.name = opts.name ?? (content.length > 36 ? content.slice(0, 36) + '…' : content);
  t.fontName = fonts.getResolved(role);
  t.fontSize = spec.size;
  t.lineHeight = { value: spec.lineHeight, unit: 'PIXELS' };
  t.letterSpacing = { value: spec.letterSpacing, unit: 'PIXELS' };
  t.characters = content;
  t.fills = [solid(opts.color ?? COLORS.ink)];
  if (opts.align) t.textAlignHorizontal = opts.align;
  if (opts.opacity !== undefined) t.opacity = opts.opacity;
  if (opts.width !== undefined) {
    t.textAutoResize = 'HEIGHT';
    t.resize(Math.max(10, opts.width), spec.lineHeight);
  } else {
    t.textAutoResize = 'WIDTH_AND_HEIGHT';
  }
  const ts = tokenRegistry.textStylesByRole.get(role);
  if (ts) pendingStyleOps.push({ kind: 'text', node: t, styleId: ts.id });
  return t;
}

export function appendFill(parent: FrameNode, child: SceneNode): void {
  parent.appendChild(child);
  if ('layoutSizingHorizontal' in child && parent.layoutMode === 'VERTICAL') {
    (child as FrameNode).layoutSizingHorizontal = 'FILL';
  } else if ('layoutSizingHorizontal' in child && parent.layoutMode === 'HORIZONTAL') {
    (child as FrameNode).layoutGrow = 1;
  }
}

export function badgeStyle(tone: BadgeTone): { bg: string; fg: string; border: string; dot?: string } {
  switch (tone) {
    case 'teal':
      return { bg: COLORS.tealSoft, fg: COLORS.tealDeep, border: COLORS.tealTint, dot: COLORS.teal };
    case 'lime':
      return { bg: COLORS.limeSoft, fg: '#4B6B16', border: COLORS.limeBorder, dot: COLORS.limeDark };
    case 'live':
      return { bg: COLORS.liveSoft, fg: '#136B44', border: COLORS.liveBorder, dot: COLORS.live };
    case 'warning':
      return { bg: COLORS.warningSoft, fg: '#8B520A', border: COLORS.warningBorder, dot: COLORS.warning };
    case 'error':
      return { bg: COLORS.errorSoft, fg: '#962824', border: COLORS.errorBorder, dot: COLORS.error };
    case 'info':
      return { bg: COLORS.infoSoft, fg: '#1B529E', border: COLORS.infoBorder, dot: COLORS.info };
    case 'purple':
      return { bg: COLORS.purpleSoft, fg: '#4F3E94', border: COLORS.purpleBorder, dot: COLORS.purple };
    case 'dark':
      return { bg: COLORS.forestElevated, fg: COLORS.forestText, border: COLORS.forestBorder, dot: COLORS.lime };
    case 'neutral':
    default:
      return { bg: COLORS.surfaceMuted, fg: COLORS.inkSecondary, border: COLORS.border };
  }
}

export function badge(label: string, tone: BadgeTone = 'neutral', showDot = false, compact = false): FrameNode | InstanceNode {
  if (!componentRegistry.buildingComponents && !compact && tone !== 'dark') {
    const main = componentRegistry.badges.get(tone);
    if (main && typeof main.createInstance === 'function') {
      const inst = main.createInstance();
      inst.name = `Badge / ${label}`;
      const txt = inst.findOne((n) => n.type === 'TEXT') as TextNode | null;
      if (txt) txt.characters = label;
      const dot = inst.findOne((n) => n.name === 'Dot');
      if (dot) dot.visible = showDot;
      return inst;
    }
  }
  const s = badgeStyle(tone);
  const f = frame({
    name: `Badge / ${label}`,
    layout: 'HORIZONTAL',
    gap: compact ? 4 : 6,
    pad: compact ? [2, 7] : [4, 10],
    fill: s.bg,
    stroke: s.border,
    radius: RADIUS.full,
    crossAlign: 'CENTER',
  });
  if (showDot && s.dot) {
    f.appendChild(circle('Dot', compact ? 5 : 6, s.dot));
  }
  f.appendChild(text(label, 'micro', { color: s.fg }));
  return f;
}

export function button(
  label: string,
  variant: 'primary' | 'secondary' | 'danger' | 'ghost' | 'tealSoft' = 'primary',
  opts: { w?: number; h?: number; iconNode?: SceneNode; disabled?: boolean } = {}
): FrameNode | InstanceNode {
  if (!componentRegistry.buildingComponents && !opts.iconNode && !opts.disabled && variant !== 'tealSoft') {
    const main = componentRegistry.buttons.get(variant);
    if (main && typeof main.createInstance === 'function') {
      const inst = main.createInstance();
      inst.name = `Button / ${label}`;
      const txt = inst.findOne((n) => n.type === 'TEXT') as TextNode | null;
      if (txt) txt.characters = label;
      if (opts.w !== undefined || opts.h !== undefined) {
        inst.resize(opts.w ?? inst.width, opts.h ?? inst.height);
        if (opts.w !== undefined) inst.primaryAxisSizingMode = 'FIXED';
      }
      return inst;
    }
  }
  let bg: string | null = COLORS.teal;
  let fg: string = COLORS.white;
  let stroke: string | undefined;

  if (variant === 'secondary') {
    bg = COLORS.surface;
    fg = COLORS.ink;
    stroke = COLORS.borderStrong;
  } else if (variant === 'danger') {
    bg = COLORS.error;
    fg = COLORS.white;
  } else if (variant === 'ghost') {
    bg = null;
    fg = COLORS.inkSecondary;
  } else if (variant === 'tealSoft') {
    bg = COLORS.tealSoft;
    fg = COLORS.tealDeep;
    stroke = COLORS.tealTint;
  }

  const f = frame({
    name: `Button / ${label}`,
    layout: 'HORIZONTAL',
    gap: 8,
    pad: [0, 14],
    w: opts.w,
    h: opts.h ?? 36,
    fill: bg,
    stroke,
    radius: RADIUS.md,
    align: 'CENTER',
    crossAlign: 'CENTER',
    opacity: opts.disabled ? 0.5 : 1,
  });
  if (opts.iconNode) f.appendChild(opts.iconNode);
  f.appendChild(text(label, 'captionMedium', { color: fg }));
  return f;
}

export function toggle(on: boolean, disabled = false): FrameNode | InstanceNode {
  if (!componentRegistry.buildingComponents) {
    const key = disabled ? 'Disabled' : on ? 'On' : 'Off';
    const main = componentRegistry.toggles.get(key);
    if (main && typeof main.createInstance === 'function') {
      const inst = main.createInstance();
      inst.name = on ? 'Toggle / On' : 'Toggle / Off';
      return inst;
    }
  }
  const track = frame({
    name: on ? 'Toggle / On' : 'Toggle / Off',
    layout: 'NONE',
    w: 38,
    h: 22,
    fill: on ? COLORS.teal : COLORS.borderStrong,
    radius: RADIUS.full,
    opacity: disabled ? 0.45 : 1,
  });
  const knob = circle('Knob', 16, COLORS.white);
  knob.x = on ? 19 : 3;
  knob.y = 3;
  track.appendChild(knob);
  return track;
}

export function progressBar(pct: number, width: number, fillHex: string = COLORS.teal, height = 7): FrameNode {
  const clamped = Math.max(0, Math.min(100, pct));
  const bg = frame({
    name: 'Progress Track',
    layout: 'NONE',
    w: width,
    h: height,
    fill: COLORS.surfaceMuted,
    radius: RADIUS.full,
    clip: true,
  });
  const bar = rect('Progress Fill', Math.max(4, Math.round((width * clamped) / 100)), height, fillHex, RADIUS.full);
  bg.appendChild(bar);
  return bg;
}

export function card(opts: Omit<FrameOpts, 'fill' | 'stroke' | 'radius'> & { fill?: string; stroke?: string; radius?: number }): FrameNode {
  return frame({
    ...opts,
    fill: opts.fill ?? COLORS.surface,
    stroke: opts.stroke ?? COLORS.border,
    radius: opts.radius ?? RADIUS.xl,
    layout: opts.layout ?? 'VERTICAL',
    pad: opts.pad ?? 18,
    gap: opts.gap ?? 12,
    shadow: opts.shadow ?? 'card',
  });
}

export function inputField(placeholder: string, w: number, opts: { label?: string; state?: 'default' | 'focused' | 'error'; h?: number } = {}): FrameNode {
  const wrap = frame({
    name: `Input / ${opts.label ?? placeholder}`,
    layout: 'VERTICAL',
    gap: 6,
    w,
  });
  if (opts.label) {
    wrap.appendChild(text(opts.label, 'captionMedium', { color: COLORS.inkSecondary }));
  }
  const stroke = opts.state === 'focused' ? COLORS.teal : opts.state === 'error' ? COLORS.error : COLORS.borderStrong;
  const box = frame({
    name: 'Field',
    layout: 'HORIZONTAL',
    w,
    h: opts.h ?? 38,
    pad: [0, 12],
    fill: COLORS.surface,
    stroke,
    strokeWeight: opts.state === 'focused' ? 1.5 : 1,
    radius: RADIUS.md,
    crossAlign: 'CENTER',
  });
  box.appendChild(
    text(placeholder, 'body', {
      color: opts.state === 'error' ? COLORS.error : COLORS.inkMuted,
    })
  );
  wrap.appendChild(box);
  return wrap;
}

export function divider(w: number, color: string = COLORS.border): RectangleNode {
  return rect('Divider', w, 1, color);
}

export function importSvg(svg: string, name: string, size?: number, h?: number): FrameNode {
  const node = figma.createNodeFromSvg(svg);
  node.name = name;
  node.fills = [];
  if (size !== undefined) {
    const targetH = h ?? size;
    node.resize(size, targetH);
  }
  return node;
}

export function makeSectionBanner(title: string, subtitle: string, width: number, tag = 'SECTION'): FrameNode {
  const b = frame({
    name: `${UVI_PREFIX} Banner — ${title}`,
    layout: 'HORIZONTAL',
    w: width,
    pad: [20, 28],
    fill: COLORS.forest,
    radius: RADIUS.x2,
    align: 'SPACE_BETWEEN',
    crossAlign: 'CENTER',
  });
  const left = frame({ name: 'Banner Left', layout: 'VERTICAL', gap: 6 });
  left.appendChild(badge(tag, 'dark', true, true));
  left.appendChild(text(title, 'headingMD', { color: COLORS.white }));
  left.appendChild(text(subtitle, 'body', { color: COLORS.forestMuted }));
  b.appendChild(left);
  b.appendChild(badge('Universal Visual Intelligence · Light-First', 'lime', false, false));
  return b;
}

export function sparklineSvg(points: number[], color: string, fillHex: string, w: number, h: number): string {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(max - min, 1);
  const stepX = w / Math.max(points.length - 1, 1);
  const coords = points.map((p, i) => {
    const x = +(i * stepX).toFixed(1);
    const y = +(h - 4 - ((p - min) / span) * (h - 10)).toFixed(1);
    return `${x},${y}`;
  });
  const poly = `M ${coords.join(' L ')}`;
  const area = `${poly} L ${w},${h} L 0,${h} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <path d="${area}" fill="${fillHex}" opacity="0.55"/>
    <path d="${poly}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export function barChart(
  data: Array<{ label: string; value: number; color?: string }>,
  width: number,
  height: number
): FrameNode {
  const max = Math.max(...data.map((d) => d.value), 1);
  const wrap = frame({
    name: 'Bar Chart',
    layout: 'HORIZONTAL',
    w: width,
    h: height,
    gap: 10,
    align: 'SPACE_BETWEEN',
    crossAlign: 'MAX',
    pad: [8, 4, 0, 4],
  });
  const barW = Math.max(12, Math.floor((width - data.length * 10) / Math.max(data.length, 1)));
  const maxBarH = Math.max(24, height - 30);
  for (const d of data) {
    const col = frame({ name: `Bar / ${d.label}`, layout: 'VERTICAL', gap: 6, crossAlign: 'CENTER', w: barW });
    const bh = Math.max(6, Math.round((d.value / max) * maxBarH));
    col.appendChild(rect('Fill', Math.min(barW, 38), bh, d.color ?? COLORS.teal, 5));
    col.appendChild(text(d.label, 'micro', { color: COLORS.inkMuted, align: 'CENTER' }));
    wrap.appendChild(col);
  }
  return wrap;
}

export function simpleTable(
  headers: string[],
  colWidths: number[],
  rows: Array<Array<string | SceneNode>>,
  name = 'Data Table'
): FrameNode {
  const totalW = colWidths.reduce((a, b) => a + b, 0);
  const tbl = frame({
    name,
    layout: 'VERTICAL',
    w: totalW,
    fill: COLORS.surface,
    stroke: COLORS.border,
    radius: RADIUS.xl,
    clip: true,
  });

  const head = frame({
    name: 'Table Header',
    layout: 'HORIZONTAL',
    w: totalW,
    h: 36,
    fill: COLORS.surfaceSub,
    crossAlign: 'CENTER',
  });
  headers.forEach((h, i) => {
    const cell = frame({ name: `TH / ${h}`, layout: 'HORIZONTAL', w: colWidths[i], h: 36, pad: [0, 12], crossAlign: 'CENTER' });
    cell.appendChild(text(h, 'micro', { color: COLORS.inkMuted }));
    head.appendChild(cell);
  });
  tbl.appendChild(head);
  tbl.appendChild(divider(totalW));

  rows.forEach((r, ri) => {
    const row = frame({
      name: `Row ${ri + 1}`,
      layout: 'HORIZONTAL',
      w: totalW,
      h: 44,
      fill: ri % 2 === 1 ? '#FCFCFB' : COLORS.surface,
      crossAlign: 'CENTER',
    });
    r.forEach((val, ci) => {
      const cell = frame({ name: `TD ${ri + 1}-${ci + 1}`, layout: 'HORIZONTAL', w: colWidths[ci], h: 44, pad: [0, 12], crossAlign: 'CENTER' });
      if (typeof val === 'string') {
        cell.appendChild(text(val, ci === 0 ? 'bodyMedium' : 'caption', { color: ci === 0 ? COLORS.ink : COLORS.inkSecondary, width: colWidths[ci] - 24 }));
      } else {
        cell.appendChild(val);
      }
      row.appendChild(cell);
    });
    tbl.appendChild(row);
    if (ri < rows.length - 1) tbl.appendChild(divider(totalW));
  });

  return tbl;
}

export function kpiCard(
  label: string,
  value: string,
  sublabel: string,
  w: number,
  opts: { tone?: BadgeTone; badgeLabel?: string; spark?: number[]; sparkColor?: string } = {}
): FrameNode {
  const c = card({ name: `KPI / ${label}`, w, pad: 16, gap: 8 });
  const top = frame({ name: 'Top Row', layout: 'HORIZONTAL', w: w - 32, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  top.appendChild(text(label, 'captionMedium', { color: COLORS.inkMuted }));
  if (opts.badgeLabel) {
    top.appendChild(badge(opts.badgeLabel, opts.tone ?? 'neutral', false, true));
  }
  c.appendChild(top);
  c.appendChild(text(value, 'metricXL', { color: COLORS.ink }));
  const bot = frame({ name: 'Bottom Row', layout: 'HORIZONTAL', w: w - 32, align: 'SPACE_BETWEEN', crossAlign: 'CENTER' });
  bot.appendChild(text(sublabel, 'caption', { color: COLORS.inkMuted }));
  if (opts.spark && opts.spark.length > 1) {
    bot.appendChild(importSvg(sparklineSvg(opts.spark, opts.sparkColor ?? COLORS.teal, COLORS.tealSoft, 68, 22), 'Sparkline', 68, 22));
  }
  c.appendChild(bot);
  return c;
}

export function makeOverlayContainer(parent: FrameNode, w: number, h: number): FrameNode {
  const layer = frame({ name: 'Overlay Layer', layout: 'NONE', x: 0, y: 0, w, h, fill: null });
  parent.appendChild(layer);
  return layer;
}

export function isLiveBadgeForbidden(screenName: string): boolean {
  return /(paused|disconnected|overloaded|unavailable|denied|offline|error|troubleshoot)/i.test(screenName);
}

export function wrapInSection(page: PageNode, title: string, nodes: SceneNode[], pad = 48): SectionNode | null {
  if (nodes.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.width);
    maxY = Math.max(maxY, n.y + n.height);
  }
  const section = figma.createSection();
  section.name = `${UVI_PREFIX} Section — ${title}`;
  section.fills = [solid('#EDF1EB')];
  section.strokes = [solid('#D2DBD1')];
  section.strokeWeight = 1.5;
  section.x = minX - pad;
  section.y = minY - pad;
  const w = Math.max(100, (maxX - minX) + pad * 2);
  const h = Math.max(100, (maxY - minY) + pad * 2);
  section.resizeWithoutConstraints(w, h);
  for (const n of nodes) {
    const rx = n.x - minX + pad;
    const ry = n.y - minY + pad;
    section.appendChild(n);
    n.x = rx;
    n.y = ry;
  }
  page.appendChild(section);
  return section;
}

export function collectAliveFrameIds(page: PageNode): Set<string> {
  const ids = new Set<string>();
  const walk = (container: ChildrenMixin) => {
    for (const ch of container.children) {
      if (ch.type === 'SECTION') walk(ch as SectionNode);
      else if (ch.type === 'FRAME') ids.add(ch.id);
    }
  };
  walk(page);
  return ids;
}

export async function yieldFrame(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}
