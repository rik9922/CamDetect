(() => {
  // src/plugin/tokens.ts
  var PAGE_NAMES = {
    p00: "00 — Foundations & Design System",
    p01: "01 — Core Studio",
    p02: "02 — Experiences & Operations"
  };
  var UVI_PREFIX = "[UVI]";
  var COLORS = {
    teal: "#147D73",
    tealHover: "#0F655D",
    tealDeep: "#0B4A44",
    tealSoft: "#E7F3F1",
    tealTint: "#CBE5E1",
    lime: "#9CCB48",
    limeDark: "#6F9928",
    limeSoft: "#F0F7E4",
    limeBorder: "#D4E7AF",
    forest: "#15231F",
    forestElevated: "#1C2F2A",
    forestHover: "#233A34",
    forestBorder: "#2A423B",
    forestText: "#EBF1EE",
    forestMuted: "#94ACA5",
    canvas: "#F4F6F2",
    surface: "#FFFFFF",
    surfaceSub: "#F9FAF8",
    surfaceMuted: "#EEF1EC",
    border: "#DDE3DC",
    borderStrong: "#C5CFC4",
    ink: "#15231F",
    inkSecondary: "#43544E",
    inkMuted: "#647670",
    inkSubtle: "#859690",
    white: "#FFFFFF",
    live: "#1B8E5A",
    liveSoft: "#E6F5EE",
    liveBorder: "#B9E2CE",
    warning: "#C47A14",
    warningSoft: "#FDF3E3",
    warningBorder: "#F2D5A5",
    error: "#C63D38",
    errorSoft: "#FCECEB",
    errorBorder: "#F0BFBC",
    info: "#246BCE",
    infoSoft: "#EAF2FD",
    infoBorder: "#BBD6F8",
    purple: "#6B58B8",
    purpleSoft: "#F1EEFC",
    purpleBorder: "#D2C8F2",
    cvPerson: "#147D73",
    cvHand: "#6F9928",
    cvPose: "#246BCE",
    cvObject: "#C47A14",
    cvZone: "#6B58B8",
    cvTrajectory: "#0D9488",
    cvAlert: "#D95F3B",
    stageBg: "#1C2623",
    stageSurface: "#24312D",
    stageBorder: "#32423D"
  };
  var LAYOUT = {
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
    sectionPadY: 56
  };
  var SPACING = {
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
    s64: 64
  };
  var RADIUS = {
    xs: 4,
    sm: 6,
    md: 8,
    lg: 10,
    xl: 12,
    x2: 16,
    x3: 20,
    full: 9999
  };
  var TYPE_SCALE = {
    displayXL: { name: "UVI/Display/XL", family: "Manrope", weight: 700, size: 36, lineHeight: 42, letterSpacing: -0.6 },
    headingLG: { name: "UVI/Heading/LG", family: "Manrope", weight: 700, size: 28, lineHeight: 34, letterSpacing: -0.4 },
    headingMD: { name: "UVI/Heading/MD", family: "Manrope", weight: 700, size: 22, lineHeight: 28, letterSpacing: -0.3 },
    headingSM: { name: "UVI/Heading/SM", family: "Manrope", weight: 600, size: 18, lineHeight: 24, letterSpacing: -0.2 },
    title: { name: "UVI/Title/Base", family: "Manrope", weight: 600, size: 15, lineHeight: 21, letterSpacing: -0.1 },
    body: { name: "UVI/Body/Regular", family: "Inter", weight: 400, size: 13, lineHeight: 19, letterSpacing: 0 },
    bodyMedium: { name: "UVI/Body/Medium", family: "Inter", weight: 500, size: 13, lineHeight: 19, letterSpacing: 0 },
    bodySemi: { name: "UVI/Body/SemiBold", family: "Inter", weight: 600, size: 13, lineHeight: 19, letterSpacing: 0 },
    caption: { name: "UVI/Caption/Regular", family: "Inter", weight: 400, size: 12, lineHeight: 16, letterSpacing: 0 },
    captionMedium: { name: "UVI/Caption/Medium", family: "Inter", weight: 600, size: 12, lineHeight: 16, letterSpacing: 0.1 },
    micro: { name: "UVI/Micro/Label", family: "Inter", weight: 600, size: 11, lineHeight: 14, letterSpacing: 0.2 },
    metricXL: { name: "UVI/Metric/XL", family: "Manrope", weight: 700, size: 28, lineHeight: 32, letterSpacing: -0.5 },
    metricMD: { name: "UVI/Metric/MD", family: "Manrope", weight: 700, size: 20, lineHeight: 24, letterSpacing: -0.3 },
    mono: { name: "UVI/Data/Code", family: "Inter", weight: 500, size: 11, lineHeight: 16, letterSpacing: 0.1 }
  };
  var COLOR_TOKENS = [
    { varName: "brand/teal", styleName: "UVI/Brand/Teal", hex: COLORS.teal, group: "Brand", desc: "Primary action, active nav & brand anchor" },
    { varName: "brand/teal-hover", styleName: "UVI/Brand/Teal Hover", hex: COLORS.tealHover, group: "Brand", desc: "Hover/pressed state for primary actions" },
    { varName: "brand/teal-deep", styleName: "UVI/Brand/Teal Deep", hex: COLORS.tealDeep, group: "Brand", desc: "High-contrast teal accents" },
    { varName: "brand/teal-soft", styleName: "UVI/Brand/Teal Soft", hex: COLORS.tealSoft, group: "Brand", desc: "Soft tint for active cards & info pills" },
    { varName: "brand/teal-tint", styleName: "UVI/Brand/Teal Tint", hex: COLORS.tealTint, group: "Brand", desc: "Borders on teal-tinted chips" },
    { varName: "accent/lime", styleName: "UVI/Accent/Lime", hex: COLORS.lime, group: "Accent", desc: "Secondary visual highlight & CV landmarks" },
    { varName: "accent/lime-dark", styleName: "UVI/Accent/Lime Dark", hex: COLORS.limeDark, group: "Accent", desc: "Accessible text/stroke lime on white" },
    { varName: "accent/lime-soft", styleName: "UVI/Accent/Lime Soft", hex: COLORS.limeSoft, group: "Accent", desc: "Subtle lime surface wash" },
    { varName: "accent/lime-border", styleName: "UVI/Accent/Lime Border", hex: COLORS.limeBorder, group: "Accent", desc: "Border for lime badges" },
    { varName: "sidebar/forest", styleName: "UVI/Sidebar/Forest", hex: COLORS.forest, group: "Sidebar", desc: "Primary 240px left navigation background" },
    { varName: "sidebar/elevated", styleName: "UVI/Sidebar/Elevated", hex: COLORS.forestElevated, group: "Sidebar", desc: "Embedded status & privacy card" },
    { varName: "sidebar/hover", styleName: "UVI/Sidebar/Hover", hex: COLORS.forestHover, group: "Sidebar", desc: "Nav item hover fill" },
    { varName: "sidebar/border", styleName: "UVI/Sidebar/Border", hex: COLORS.forestBorder, group: "Sidebar", desc: "Subtle divider inside sidebar" },
    { varName: "surface/canvas", styleName: "UVI/Surface/Canvas", hex: COLORS.canvas, group: "Surface", desc: "Main light-first workspace background" },
    { varName: "surface/card", styleName: "UVI/Surface/Card", hex: COLORS.surface, group: "Surface", desc: "Cards, panels, header & dialogs" },
    { varName: "surface/subtle", styleName: "UVI/Surface/Subtle", hex: COLORS.surfaceSub, group: "Surface", desc: "Secondary panel & table header wash" },
    { varName: "surface/muted", styleName: "UVI/Surface/Muted", hex: COLORS.surfaceMuted, group: "Surface", desc: "Neutral chips & skeleton placeholders" },
    { varName: "border/default", styleName: "UVI/Border/Default", hex: COLORS.border, group: "Border", desc: "Standard hairline card & row border" },
    { varName: "border/strong", styleName: "UVI/Border/Strong", hex: COLORS.borderStrong, group: "Border", desc: "Input borders & emphasized dividers" },
    { varName: "text/primary", styleName: "UVI/Text/Primary", hex: COLORS.ink, group: "Text", desc: "Headings & primary content" },
    { varName: "text/secondary", styleName: "UVI/Text/Secondary", hex: COLORS.inkSecondary, group: "Text", desc: "Descriptions & secondary metrics" },
    { varName: "text/muted", styleName: "UVI/Text/Muted", hex: COLORS.inkMuted, group: "Text", desc: "Captions, metadata & timestamps" },
    { varName: "text/subtle", styleName: "UVI/Text/Subtle", hex: COLORS.inkSubtle, group: "Text", desc: "Placeholders & disabled labels" },
    { varName: "status/live", styleName: "UVI/Status/Live", hex: COLORS.live, group: "Status", desc: "Active camera streaming & verified pass/ready state (never on paused/error/offline)" },
    { varName: "status/live-soft", styleName: "UVI/Status/Live Soft", hex: COLORS.liveSoft, group: "Status", desc: "Live badge background tint" },
    { varName: "status/warning", styleName: "UVI/Status/Warning", hex: COLORS.warning, group: "Status", desc: "Paused, overloaded, sample data, caution" },
    { varName: "status/warning-soft", styleName: "UVI/Status/Warning Soft", hex: COLORS.warningSoft, group: "Status", desc: "Warning badge & banner background" },
    { varName: "status/error", styleName: "UVI/Status/Error", hex: COLORS.error, group: "Status", desc: "Stop All, unavailable camera, rule error" },
    { varName: "status/error-soft", styleName: "UVI/Status/Error Soft", hex: COLORS.errorSoft, group: "Status", desc: "Error badge & alert background" },
    { varName: "status/info", styleName: "UVI/Status/Info", hex: COLORS.info, group: "Status", desc: "Evidence refs, pose overlay, info" },
    { varName: "status/info-soft", styleName: "UVI/Status/Info Soft", hex: COLORS.infoSoft, group: "Status", desc: "Info chip & banner fill" },
    { varName: "status/phase-gated", styleName: "UVI/Status/Phase Gated", hex: COLORS.purple, group: "Status", desc: "Phase-gated capabilities (e.g. P16 RTSP)" },
    { varName: "status/phase-gated-soft", styleName: "UVI/Status/Phase Gated Soft", hex: COLORS.purpleSoft, group: "Status", desc: "Phase-gated badge fill" }
  ];
  var SAMPLE_DISCLAIMER = "Sample data · Illustrative values";
  var PRIVACY_PILL_TEXT = "Raw Video Not Saved by Default";
  var ANON_TRACK_NOTE = "Temporary anonymous session tracks · No facial matching";

  // src/plugin/figma-kit.ts
  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const num = parseInt(full, 16);
    return {
      r: (num >> 16 & 255) / 255,
      g: (num >> 8 & 255) / 255,
      b: (num & 255) / 255
    };
  }
  var tokenRegistry = {
    colorVarsByHex: new Map,
    spacingVarsByPx: new Map,
    radiusVarsByPx: new Map,
    textStylesByRole: new Map,
    effectStylesByKey: new Map
  };
  var pendingStyleOps = [];
  function resetPendingStyleOps() {
    pendingStyleOps.length = 0;
  }
  async function flushStyleBindings() {
    let textApplied = 0;
    let effectApplied = 0;
    const ops = pendingStyleOps.splice(0, pendingStyleOps.length);
    const chunkSize = 200;
    for (let i = 0;i < ops.length; i += chunkSize) {
      const chunk = ops.slice(i, i + chunkSize);
      await Promise.all(chunk.map(async (op) => {
        try {
          if (op.kind === "text") {
            await op.node.setTextStyleIdAsync(op.styleId);
            textApplied++;
          } else {
            await op.node.setEffectStyleIdAsync(op.styleId);
            effectApplied++;
          }
        } catch {}
      }));
    }
    return { textApplied, effectApplied };
  }
  var componentRegistry = {
    buttons: new Map,
    badges: new Map,
    toggles: new Map,
    buildingComponents: false
  };
  function setBuildingComponents(flag) {
    componentRegistry.buildingComponents = flag;
  }
  function resetComponentRegistry() {
    componentRegistry.buttons.clear();
    componentRegistry.badges.clear();
    componentRegistry.toggles.clear();
  }
  function registerComponentVariant(kind, key, comp) {
    if (kind === "button")
      componentRegistry.buttons.set(key, comp);
    else if (kind === "badge")
      componentRegistry.badges.set(key, comp);
    else
      componentRegistry.toggles.set(key, comp);
  }
  async function discoverPage00Components(page00Name) {
    const p00 = figma.root.children.find((p) => p.name === page00Name);
    if (!p00)
      return 0;
    await p00.loadAsync();
    let found = 0;
    const sets = p00.findAllWithCriteria({ types: ["COMPONENT_SET"] });
    for (const s of sets) {
      if (s.name === `${UVI_PREFIX} Component / Button`) {
        for (const ch of s.children) {
          if (ch.type === "COMPONENT") {
            const m = ch.name.match(/Variant=([^,]+),\s*State=default/);
            if (m) {
              componentRegistry.buttons.set(m[1], ch);
              found++;
            }
          }
        }
      } else if (s.name === `${UVI_PREFIX} Component / Status Badge`) {
        for (const ch of s.children) {
          if (ch.type === "COMPONENT") {
            const m = ch.name.match(/Tone=(.+)/);
            if (m) {
              componentRegistry.badges.set(m[1], ch);
              found++;
            }
          }
        }
      } else if (s.name === `${UVI_PREFIX} Component / Toggle`) {
        for (const ch of s.children) {
          if (ch.type === "COMPONENT") {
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
  function solid(hex, opacity = 1) {
    const base = {
      type: "SOLID",
      color: hexToRgb(hex),
      opacity
    };
    if (opacity === 1 && typeof figma !== "undefined" && figma.variables && typeof figma.variables.setBoundVariableForPaint === "function") {
      const v = tokenRegistry.colorVarsByHex.get(hex.toUpperCase());
      if (v) {
        return figma.variables.setBoundVariableForPaint(base, "color", v);
      }
    }
    return base;
  }
  function dropShadow(offsetY, radius, alpha, hex = "#15231F", offsetX = 0, spread = 0) {
    const rgb = hexToRgb(hex);
    return {
      type: "DROP_SHADOW",
      color: { r: rgb.r, g: rgb.g, b: rgb.b, a: alpha },
      offset: { x: offsetX, y: offsetY },
      radius,
      spread,
      visible: true,
      blendMode: "NORMAL"
    };
  }

  class FontManager {
    available = new Set;
    resolvedCache = new Map;
    loadedKeys = new Set;
    usedFonts = new Set;
    warnings = [];
    async init() {
      try {
        const fonts = await figma.listAvailableFontsAsync();
        for (const f of fonts) {
          this.available.add(`${f.fontName.family}::${f.fontName.style}`);
        }
      } catch {
        this.warnings.push("Could not enumerate installed fonts; using Inter fallback.");
      }
      const roles = ["displayXL", "headingMD", "headingSM", "body", "bodyMedium", "bodySemi", "captionMedium"];
      for (const r of roles) {
        await this.resolveAndLoad(TYPE_SCALE[r].family, TYPE_SCALE[r].weight);
      }
    }
    styleCandidates(weight) {
      if (weight === 700)
        return ["Bold", "ExtraBold", "Extra Bold", "SemiBold", "Semi Bold", "Regular"];
      if (weight === 600)
        return ["SemiBold", "Semi Bold", "Demi Bold", "Bold", "Medium", "Regular"];
      if (weight === 500)
        return ["Medium", "SemiBold", "Semi Bold", "Regular"];
      return ["Regular", "Book", "Normal"];
    }
    async resolveAndLoad(family, weight) {
      const cacheKey = `${family}::${weight}`;
      const existing = this.resolvedCache.get(cacheKey);
      if (existing)
        return existing;
      const familyTry = family === "Inter" ? ["Inter", "Roboto", "Helvetica Neue"] : [family, "Inter", "Roboto", "Helvetica Neue"];
      const styles = this.styleCandidates(weight);
      let chosen = null;
      if (this.available.size > 0) {
        for (const fam of familyTry) {
          for (const st of styles) {
            if (this.available.has(`${fam}::${st}`)) {
              chosen = { family: fam, style: st };
              break;
            }
          }
          if (chosen)
            break;
        }
      }
      if (!chosen) {
        chosen = { family: "Inter", style: weight >= 700 ? "Bold" : weight >= 600 ? "Semi Bold" : weight >= 500 ? "Medium" : "Regular" };
      }
      const loadKey = `${chosen.family}::${chosen.style}`;
      if (!this.loadedKeys.has(loadKey)) {
        try {
          await figma.loadFontAsync(chosen);
          this.loadedKeys.add(loadKey);
        } catch {
          const fallback = { family: "Inter", style: "Regular" };
          if (!this.loadedKeys.has("Inter::Regular")) {
            await figma.loadFontAsync(fallback);
            this.loadedKeys.add("Inter::Regular");
          }
          chosen = fallback;
          this.warnings.push(`Font "${loadKey}" failed to load; fell back to Inter Regular.`);
        }
      }
      if (chosen.family !== family && family === "Manrope" && !this.warnings.some((w) => w.includes("Manrope"))) {
        this.warnings.push(`Manrope not installed locally in Figma; substituted with ${chosen.family}.`);
      }
      this.resolvedCache.set(cacheKey, chosen);
      this.usedFonts.add(`${chosen.family} ${chosen.style}`);
      return chosen;
    }
    getResolved(role) {
      const spec = TYPE_SCALE[role];
      return this.resolvedCache.get(`${spec.family}::${spec.weight}`) || this.resolvedCache.get(`Inter::${spec.weight}`) || { family: "Inter", style: "Regular" };
    }
  }
  var fonts = new FontManager;
  var COLOR_VAR_SCOPES = {
    "brand/teal": ["FRAME_FILL", "SHAPE_FILL", "STROKE_COLOR", "TEXT_FILL"],
    "brand/teal-hover": ["FRAME_FILL", "SHAPE_FILL"],
    "brand/teal-deep": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"],
    "brand/teal-soft": ["FRAME_FILL", "SHAPE_FILL"],
    "brand/teal-tint": ["STROKE_COLOR"],
    "accent/lime": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"],
    "accent/lime-dark": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"],
    "accent/lime-soft": ["FRAME_FILL", "SHAPE_FILL"],
    "accent/lime-border": ["STROKE_COLOR"],
    "sidebar/forest": ["FRAME_FILL", "SHAPE_FILL"],
    "sidebar/elevated": ["FRAME_FILL", "SHAPE_FILL"],
    "sidebar/hover": ["FRAME_FILL", "SHAPE_FILL"],
    "sidebar/border": ["STROKE_COLOR"],
    "surface/canvas": ["FRAME_FILL"],
    "surface/card": ["FRAME_FILL", "SHAPE_FILL"],
    "surface/subtle": ["FRAME_FILL", "SHAPE_FILL"],
    "surface/muted": ["FRAME_FILL", "SHAPE_FILL"],
    "border/default": ["STROKE_COLOR"],
    "border/strong": ["STROKE_COLOR"],
    "text/primary": ["TEXT_FILL"],
    "text/secondary": ["TEXT_FILL"],
    "text/muted": ["TEXT_FILL"],
    "text/subtle": ["TEXT_FILL"],
    "status/live": ["FRAME_FILL", "SHAPE_FILL", "STROKE_COLOR"],
    "status/live-soft": ["FRAME_FILL", "SHAPE_FILL"],
    "status/warning": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"],
    "status/warning-soft": ["FRAME_FILL", "SHAPE_FILL"],
    "status/error": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"],
    "status/error-soft": ["FRAME_FILL", "SHAPE_FILL"],
    "status/info": ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"],
    "status/info-soft": ["FRAME_FILL", "SHAPE_FILL"],
    "status/phase-gated": ["FRAME_FILL", "SHAPE_FILL", "STROKE_COLOR"],
    "status/phase-gated-soft": ["FRAME_FILL", "SHAPE_FILL"]
  };
  function toCssVarSyntax(varName) {
    const slug = varName.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return `var(--uvi-${slug})`;
  }
  async function ensureDesignTokens() {
    tokenRegistry.colorVarsByHex.clear();
    tokenRegistry.spacingVarsByPx.clear();
    tokenRegistry.radiusVarsByPx.clear();
    tokenRegistry.textStylesByRole.clear();
    tokenRegistry.effectStylesByKey.clear();
    const existingCollections = await figma.variables.getLocalVariableCollectionsAsync();
    const existingVars = await figma.variables.getLocalVariablesAsync();
    const ensureCollection = (name) => {
      const found = existingCollections.find((c) => c.name === name);
      if (found)
        return found;
      const col = figma.variables.createVariableCollection(name);
      if (col.modes.length > 0) {
        col.renameMode(col.modes[0].modeId, "Light");
      }
      return col;
    };
    const upsertVar = (collection, name, type, value, description, scopes) => {
      const modeId = collection.modes[0].modeId;
      const cssSyntax = toCssVarSyntax(name);
      const existing = existingVars.find((v) => v.variableCollectionId === collection.id && v.name === name);
      if (existing) {
        existing.setValueForMode(modeId, value);
        existing.description = description;
        existing.scopes = scopes;
        existing.setVariableCodeSyntax("WEB", cssSyntax);
        return existing;
      }
      const created = figma.variables.createVariable(name, collection, type);
      created.setValueForMode(modeId, value);
      created.description = description;
      created.scopes = scopes;
      created.setVariableCodeSyntax("WEB", cssSyntax);
      existingVars.push(created);
      return created;
    };
    let variableCount = 0;
    const colorCol = ensureCollection("UVI/Color");
    for (const tok of COLOR_TOKENS) {
      const scopes = COLOR_VAR_SCOPES[tok.varName];
      if (!scopes || scopes.length === 0) {
        throw new Error(`Missing explicit VariableScope mapping for color token "${tok.varName}"`);
      }
      const v = upsertVar(colorCol, tok.varName, "COLOR", hexToRgb(tok.hex), tok.desc, scopes);
      if (!tokenRegistry.colorVarsByHex.has(tok.hex.toUpperCase())) {
        tokenRegistry.colorVarsByHex.set(tok.hex.toUpperCase(), v);
      }
      variableCount++;
    }
    const spaceCol = ensureCollection("UVI/Spacing");
    const spaceEntries = [
      ["space/0", SPACING.s0, "Zero spacing", ["GAP"]],
      ["space/2", SPACING.s2, "Hairline gap", ["GAP"]],
      ["space/4", SPACING.s4, "Tight micro gap", ["GAP"]],
      ["space/8", SPACING.s8, "Compact element gap", ["GAP"]],
      ["space/12", SPACING.s12, "Default control gap", ["GAP"]],
      ["space/16", SPACING.s16, "Card inner padding (compact)", ["GAP"]],
      ["space/20", SPACING.s20, "Card inner padding (default)", ["GAP"]],
      ["space/24", SPACING.s24, "Section gap / panel padding", ["GAP"]],
      ["space/32", SPACING.s32, "Major layout gutter", ["GAP"]],
      ["space/40", SPACING.s40, "Hero separation", ["GAP"]],
      ["space/48", SPACING.s48, "Large band spacing", ["GAP"]],
      ["space/64", SPACING.s64, "Top header height / major margin", ["GAP", "WIDTH_HEIGHT"]],
      ["layout/sidebar-w", 240, "Fixed desktop sidebar width", ["WIDTH_HEIGHT"]],
      ["layout/header-h", 64, "Fixed top header bar height", ["WIDTH_HEIGHT"]]
    ];
    for (const [k, v, d, scopes] of spaceEntries) {
      const variable = upsertVar(spaceCol, k, "FLOAT", v, d, scopes);
      if (k.startsWith("space/")) {
        tokenRegistry.spacingVarsByPx.set(v, variable);
      }
      variableCount++;
    }
    const radiusCol = ensureCollection("UVI/Radius");
    const radiusEntries = [
      ["radius/xs", RADIUS.xs, "Micro tags & checkboxes"],
      ["radius/sm", RADIUS.sm, "Compact chips & badges"],
      ["radius/md", RADIUS.md, "Buttons, inputs & nav pills"],
      ["radius/lg", RADIUS.lg, "Inner cards & controls"],
      ["radius/xl", RADIUS.xl, "Primary cards & panels"],
      ["radius/2xl", RADIUS.x2, "Dialogs, drawers & camera stage"],
      ["radius/3xl", RADIUS.x3, "Hero showcase frames"],
      ["radius/full", RADIUS.full, "Pills & circular dots"]
    ];
    for (const [k, v, d] of radiusEntries) {
      const variable = upsertVar(radiusCol, k, "FLOAT", v, d, ["CORNER_RADIUS"]);
      tokenRegistry.radiusVarsByPx.set(v, variable);
      variableCount++;
    }
    const typeCol = ensureCollection("UVI/Typography");
    for (const [role, spec] of Object.entries(TYPE_SCALE)) {
      upsertVar(typeCol, `font-size/${role}`, "FLOAT", spec.size, `${spec.family} ${spec.weight} (${spec.lineHeight}px lh)`, ["FONT_SIZE"]);
      variableCount++;
    }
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
    const existingTexts = await figma.getLocalTextStylesAsync();
    let textStyleCount = 0;
    for (const [role, spec] of Object.entries(TYPE_SCALE)) {
      const fn = await fonts.resolveAndLoad(spec.family, spec.weight);
      let st = existingTexts.find((t) => t.name === spec.name);
      if (!st) {
        st = figma.createTextStyle();
        st.name = spec.name;
        existingTexts.push(st);
      }
      st.fontName = fn;
      st.fontSize = spec.size;
      st.lineHeight = { value: spec.lineHeight, unit: "PIXELS" };
      st.letterSpacing = { value: spec.letterSpacing, unit: "PIXELS" };
      st.description = `${role} (${spec.family} ${spec.weight})`;
      tokenRegistry.textStylesByRole.set(role, st);
      textStyleCount++;
    }
    const existingEffects = await figma.getLocalEffectStylesAsync();
    const effectDefs = [
      { key: "card", name: "UVI/Shadow/Card", effects: [dropShadow(1, 3, 0.05), dropShadow(4, 12, 0.03)], desc: "Subtle resting elevation for light cards" },
      { key: "float", name: "UVI/Shadow/Float", effects: [dropShadow(6, 20, 0.08), dropShadow(1, 4, 0.04)], desc: "Popovers, menus & floating legends" },
      { key: "drawer", name: "UVI/Shadow/Drawer", effects: [dropShadow(0, 32, 0.14, "#15231F", -8)], desc: "Slide-over inspector drawer & modal dialog" },
      { key: "focus", name: "UVI/Shadow/Focus", effects: [dropShadow(0, 0, 0.25, COLORS.teal, 0, 3)], desc: "Accessible keyboard focus ring indicator" }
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
  function frame(opts) {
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
      f.strokeAlign = "INSIDE";
    } else {
      f.strokes = [];
    }
    if (opts.radius !== undefined) {
      f.cornerRadius = opts.radius;
      const rv = tokenRegistry.radiusVarsByPx.get(opts.radius);
      if (rv && typeof f.setBoundVariable === "function") {
        f.setBoundVariable("topLeftRadius", rv);
        f.setBoundVariable("topRightRadius", rv);
        f.setBoundVariable("bottomLeftRadius", rv);
        f.setBoundVariable("bottomRightRadius", rv);
      }
    }
    if (opts.opacity !== undefined) {
      f.opacity = opts.opacity;
    }
    f.clipsContent = opts.clip ?? false;
    if (opts.shadow === "card") {
      f.effects = [dropShadow(1, 3, 0.05), dropShadow(4, 12, 0.03)];
      const es = tokenRegistry.effectStylesByKey.get("card");
      if (es)
        pendingStyleOps.push({ kind: "effect", node: f, styleId: es.id });
    } else if (opts.shadow === "float") {
      f.effects = [dropShadow(6, 20, 0.09), dropShadow(1, 4, 0.04)];
      const es = tokenRegistry.effectStylesByKey.get("float");
      if (es)
        pendingStyleOps.push({ kind: "effect", node: f, styleId: es.id });
    } else if (opts.shadow === "drawer") {
      f.effects = [dropShadow(0, 32, 0.14, "#15231F", -8)];
      const es = tokenRegistry.effectStylesByKey.get("drawer");
      if (es)
        pendingStyleOps.push({ kind: "effect", node: f, styleId: es.id });
    }
    const w = opts.w;
    const h = opts.h;
    if (opts.layout && opts.layout !== "NONE") {
      f.layoutMode = opts.layout;
      f.itemSpacing = opts.gap ?? 0;
      const gv = opts.gap !== undefined ? tokenRegistry.spacingVarsByPx.get(opts.gap) : undefined;
      if (gv && typeof f.setBoundVariable === "function") {
        f.setBoundVariable("itemSpacing", gv);
      }
      const p = opts.pad ?? 0;
      if (typeof p === "number") {
        f.paddingTop = p;
        f.paddingRight = p;
        f.paddingBottom = p;
        f.paddingLeft = p;
        const pv = p > 0 ? tokenRegistry.spacingVarsByPx.get(p) : undefined;
        if (pv && typeof f.setBoundVariable === "function") {
          f.setBoundVariable("paddingTop", pv);
          f.setBoundVariable("paddingRight", pv);
          f.setBoundVariable("paddingBottom", pv);
          f.setBoundVariable("paddingLeft", pv);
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
      f.primaryAxisAlignItems = opts.align ?? "MIN";
      f.counterAxisAlignItems = opts.crossAlign ?? "MIN";
      if (opts.wrap) {
        f.layoutWrap = "WRAP";
        f.counterAxisSpacing = opts.gap ?? 0;
      }
      if (w !== undefined && h !== undefined) {
        f.resize(w, h);
        f.primaryAxisSizingMode = "FIXED";
        f.counterAxisSizingMode = "FIXED";
      } else if (w !== undefined) {
        f.resize(w, Math.max(h ?? 40, 1));
        if (opts.layout === "HORIZONTAL") {
          f.primaryAxisSizingMode = "FIXED";
          f.counterAxisSizingMode = "AUTO";
        } else {
          f.primaryAxisSizingMode = "AUTO";
          f.counterAxisSizingMode = "FIXED";
        }
      } else if (h !== undefined) {
        f.resize(Math.max(w ?? 40, 1), h);
        if (opts.layout === "HORIZONTAL") {
          f.primaryAxisSizingMode = "AUTO";
          f.counterAxisSizingMode = "FIXED";
        } else {
          f.primaryAxisSizingMode = "FIXED";
          f.counterAxisSizingMode = "AUTO";
        }
      } else {
        f.primaryAxisSizingMode = "AUTO";
        f.counterAxisSizingMode = "AUTO";
      }
    } else {
      f.resize(w ?? 100, h ?? 100);
    }
    return f;
  }
  function rect(name, w, h, fill, radius = 0, stroke, strokeWeight = 1) {
    const r = figma.createRectangle();
    r.name = name;
    r.resize(Math.max(1, w), Math.max(1, h));
    r.fills = fill ? [solid(fill)] : [];
    r.cornerRadius = radius;
    if (stroke) {
      r.strokes = [solid(stroke)];
      r.strokeWeight = strokeWeight;
      r.strokeAlign = "INSIDE";
    }
    return r;
  }
  function circle(name, size, fill, stroke, strokeWeight = 1) {
    const e = figma.createEllipse();
    e.name = name;
    e.resize(Math.max(1, size), Math.max(1, size));
    e.fills = fill ? [solid(fill)] : [];
    if (stroke) {
      e.strokes = [solid(stroke)];
      e.strokeWeight = strokeWeight;
      e.strokeAlign = "INSIDE";
    }
    return e;
  }
  function text(content, role = "body", opts = {}) {
    const spec = TYPE_SCALE[role];
    const t = figma.createText();
    t.name = opts.name ?? (content.length > 36 ? content.slice(0, 36) + "…" : content);
    t.fontName = fonts.getResolved(role);
    t.fontSize = spec.size;
    t.lineHeight = { value: spec.lineHeight, unit: "PIXELS" };
    t.letterSpacing = { value: spec.letterSpacing, unit: "PIXELS" };
    t.characters = content;
    t.fills = [solid(opts.color ?? COLORS.ink)];
    if (opts.align)
      t.textAlignHorizontal = opts.align;
    if (opts.opacity !== undefined)
      t.opacity = opts.opacity;
    if (opts.width !== undefined) {
      t.textAutoResize = "HEIGHT";
      t.resize(Math.max(10, opts.width), spec.lineHeight);
    } else {
      t.textAutoResize = "WIDTH_AND_HEIGHT";
    }
    const ts = tokenRegistry.textStylesByRole.get(role);
    if (ts)
      pendingStyleOps.push({ kind: "text", node: t, styleId: ts.id });
    return t;
  }
  function badgeStyle(tone) {
    switch (tone) {
      case "teal":
        return { bg: COLORS.tealSoft, fg: COLORS.tealDeep, border: COLORS.tealTint, dot: COLORS.teal };
      case "lime":
        return { bg: COLORS.limeSoft, fg: "#4B6B16", border: COLORS.limeBorder, dot: COLORS.limeDark };
      case "live":
        return { bg: COLORS.liveSoft, fg: "#136B44", border: COLORS.liveBorder, dot: COLORS.live };
      case "warning":
        return { bg: COLORS.warningSoft, fg: "#8B520A", border: COLORS.warningBorder, dot: COLORS.warning };
      case "error":
        return { bg: COLORS.errorSoft, fg: "#962824", border: COLORS.errorBorder, dot: COLORS.error };
      case "info":
        return { bg: COLORS.infoSoft, fg: "#1B529E", border: COLORS.infoBorder, dot: COLORS.info };
      case "purple":
        return { bg: COLORS.purpleSoft, fg: "#4F3E94", border: COLORS.purpleBorder, dot: COLORS.purple };
      case "dark":
        return { bg: COLORS.forestElevated, fg: COLORS.forestText, border: COLORS.forestBorder, dot: COLORS.lime };
      case "neutral":
      default:
        return { bg: COLORS.surfaceMuted, fg: COLORS.inkSecondary, border: COLORS.border };
    }
  }
  function badge(label, tone = "neutral", showDot = false, compact = false) {
    if (!componentRegistry.buildingComponents && !compact && tone !== "dark") {
      const main = componentRegistry.badges.get(tone);
      if (main && typeof main.createInstance === "function") {
        const inst = main.createInstance();
        inst.name = `Badge / ${label}`;
        const txt = inst.findOne((n) => n.type === "TEXT");
        if (txt)
          txt.characters = label;
        const dot = inst.findOne((n) => n.name === "Dot");
        if (dot)
          dot.visible = showDot;
        return inst;
      }
    }
    const s = badgeStyle(tone);
    const f = frame({
      name: `Badge / ${label}`,
      layout: "HORIZONTAL",
      gap: compact ? 4 : 6,
      pad: compact ? [2, 7] : [4, 10],
      fill: s.bg,
      stroke: s.border,
      radius: RADIUS.full,
      crossAlign: "CENTER"
    });
    if (showDot && s.dot) {
      f.appendChild(circle("Dot", compact ? 5 : 6, s.dot));
    }
    f.appendChild(text(label, "micro", { color: s.fg }));
    return f;
  }
  function button(label, variant = "primary", opts = {}) {
    if (!componentRegistry.buildingComponents && !opts.iconNode && !opts.disabled && variant !== "tealSoft") {
      const main = componentRegistry.buttons.get(variant);
      if (main && typeof main.createInstance === "function") {
        const inst = main.createInstance();
        inst.name = `Button / ${label}`;
        const txt = inst.findOne((n) => n.type === "TEXT");
        if (txt)
          txt.characters = label;
        if (opts.w !== undefined || opts.h !== undefined) {
          inst.resize(opts.w ?? inst.width, opts.h ?? inst.height);
          if (opts.w !== undefined)
            inst.primaryAxisSizingMode = "FIXED";
        }
        return inst;
      }
    }
    let bg = COLORS.teal;
    let fg = COLORS.white;
    let stroke;
    if (variant === "secondary") {
      bg = COLORS.surface;
      fg = COLORS.ink;
      stroke = COLORS.borderStrong;
    } else if (variant === "danger") {
      bg = COLORS.error;
      fg = COLORS.white;
    } else if (variant === "ghost") {
      bg = null;
      fg = COLORS.inkSecondary;
    } else if (variant === "tealSoft") {
      bg = COLORS.tealSoft;
      fg = COLORS.tealDeep;
      stroke = COLORS.tealTint;
    }
    const f = frame({
      name: `Button / ${label}`,
      layout: "HORIZONTAL",
      gap: 8,
      pad: [0, 14],
      w: opts.w,
      h: opts.h ?? 36,
      fill: bg,
      stroke,
      radius: RADIUS.md,
      align: "CENTER",
      crossAlign: "CENTER",
      opacity: opts.disabled ? 0.5 : 1
    });
    if (opts.iconNode)
      f.appendChild(opts.iconNode);
    f.appendChild(text(label, "captionMedium", { color: fg }));
    return f;
  }
  function toggle(on, disabled = false) {
    if (!componentRegistry.buildingComponents) {
      const key = disabled ? "Disabled" : on ? "On" : "Off";
      const main = componentRegistry.toggles.get(key);
      if (main && typeof main.createInstance === "function") {
        const inst = main.createInstance();
        inst.name = on ? "Toggle / On" : "Toggle / Off";
        return inst;
      }
    }
    const track = frame({
      name: on ? "Toggle / On" : "Toggle / Off",
      layout: "NONE",
      w: 38,
      h: 22,
      fill: on ? COLORS.teal : COLORS.borderStrong,
      radius: RADIUS.full,
      opacity: disabled ? 0.45 : 1
    });
    const knob = circle("Knob", 16, COLORS.white);
    knob.x = on ? 19 : 3;
    knob.y = 3;
    track.appendChild(knob);
    return track;
  }
  function progressBar(pct, width, fillHex = COLORS.teal, height = 7) {
    const clamped = Math.max(0, Math.min(100, pct));
    const bg = frame({
      name: "Progress Track",
      layout: "NONE",
      w: width,
      h: height,
      fill: COLORS.surfaceMuted,
      radius: RADIUS.full,
      clip: true
    });
    const bar = rect("Progress Fill", Math.max(4, Math.round(width * clamped / 100)), height, fillHex, RADIUS.full);
    bg.appendChild(bar);
    return bg;
  }
  function card(opts) {
    return frame({
      ...opts,
      fill: opts.fill ?? COLORS.surface,
      stroke: opts.stroke ?? COLORS.border,
      radius: opts.radius ?? RADIUS.xl,
      layout: opts.layout ?? "VERTICAL",
      pad: opts.pad ?? 18,
      gap: opts.gap ?? 12,
      shadow: opts.shadow ?? "card"
    });
  }
  function inputField(placeholder, w, opts = {}) {
    const wrap = frame({
      name: `Input / ${opts.label ?? placeholder}`,
      layout: "VERTICAL",
      gap: 6,
      w
    });
    if (opts.label) {
      wrap.appendChild(text(opts.label, "captionMedium", { color: COLORS.inkSecondary }));
    }
    const stroke = opts.state === "focused" ? COLORS.teal : opts.state === "error" ? COLORS.error : COLORS.borderStrong;
    const box = frame({
      name: "Field",
      layout: "HORIZONTAL",
      w,
      h: opts.h ?? 38,
      pad: [0, 12],
      fill: COLORS.surface,
      stroke,
      strokeWeight: opts.state === "focused" ? 1.5 : 1,
      radius: RADIUS.md,
      crossAlign: "CENTER"
    });
    box.appendChild(text(placeholder, "body", {
      color: opts.state === "error" ? COLORS.error : COLORS.inkMuted
    }));
    wrap.appendChild(box);
    return wrap;
  }
  function divider(w, color = COLORS.border) {
    return rect("Divider", w, 1, color);
  }
  function importSvg(svg, name, size, h) {
    const node = figma.createNodeFromSvg(svg);
    node.name = name;
    node.fills = [];
    if (size !== undefined) {
      const targetH = h ?? size;
      node.resize(size, targetH);
    }
    return node;
  }
  function makeSectionBanner(title, subtitle, width, tag = "SECTION") {
    const b = frame({
      name: `${UVI_PREFIX} Banner — ${title}`,
      layout: "HORIZONTAL",
      w: width,
      pad: [20, 28],
      fill: COLORS.forest,
      radius: RADIUS.x2,
      align: "SPACE_BETWEEN",
      crossAlign: "CENTER"
    });
    const left = frame({ name: "Banner Left", layout: "VERTICAL", gap: 6 });
    left.appendChild(badge(tag, "dark", true, true));
    left.appendChild(text(title, "headingMD", { color: COLORS.white }));
    left.appendChild(text(subtitle, "body", { color: COLORS.forestMuted }));
    b.appendChild(left);
    b.appendChild(badge("Universal Visual Intelligence · Light-First", "lime", false, false));
    return b;
  }
  function sparklineSvg(points, color, fillHex, w, h) {
    const max = Math.max(...points, 1);
    const min = Math.min(...points, 0);
    const span = Math.max(max - min, 1);
    const stepX = w / Math.max(points.length - 1, 1);
    const coords = points.map((p, i) => {
      const x = +(i * stepX).toFixed(1);
      const y = +(h - 4 - (p - min) / span * (h - 10)).toFixed(1);
      return `${x},${y}`;
    });
    const poly = `M ${coords.join(" L ")}`;
    const area = `${poly} L ${w},${h} L 0,${h} Z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <path d="${area}" fill="${fillHex}" opacity="0.55"/>
    <path d="${poly}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  }
  function barChart(data, width, height) {
    const max = Math.max(...data.map((d) => d.value), 1);
    const wrap = frame({
      name: "Bar Chart",
      layout: "HORIZONTAL",
      w: width,
      h: height,
      gap: 10,
      align: "SPACE_BETWEEN",
      crossAlign: "MAX",
      pad: [8, 4, 0, 4]
    });
    const barW = Math.max(12, Math.floor((width - data.length * 10) / Math.max(data.length, 1)));
    const maxBarH = Math.max(24, height - 30);
    for (const d of data) {
      const col = frame({ name: `Bar / ${d.label}`, layout: "VERTICAL", gap: 6, crossAlign: "CENTER", w: barW });
      const bh = Math.max(6, Math.round(d.value / max * maxBarH));
      col.appendChild(rect("Fill", Math.min(barW, 38), bh, d.color ?? COLORS.teal, 5));
      col.appendChild(text(d.label, "micro", { color: COLORS.inkMuted, align: "CENTER" }));
      wrap.appendChild(col);
    }
    return wrap;
  }
  function simpleTable(headers, colWidths, rows, name = "Data Table") {
    const totalW = colWidths.reduce((a, b) => a + b, 0);
    const tbl = frame({
      name,
      layout: "VERTICAL",
      w: totalW,
      fill: COLORS.surface,
      stroke: COLORS.border,
      radius: RADIUS.xl,
      clip: true
    });
    const head = frame({
      name: "Table Header",
      layout: "HORIZONTAL",
      w: totalW,
      h: 36,
      fill: COLORS.surfaceSub,
      crossAlign: "CENTER"
    });
    headers.forEach((h, i) => {
      const cell = frame({ name: `TH / ${h}`, layout: "HORIZONTAL", w: colWidths[i], h: 36, pad: [0, 12], crossAlign: "CENTER" });
      cell.appendChild(text(h, "micro", { color: COLORS.inkMuted }));
      head.appendChild(cell);
    });
    tbl.appendChild(head);
    tbl.appendChild(divider(totalW));
    rows.forEach((r, ri) => {
      const row = frame({
        name: `Row ${ri + 1}`,
        layout: "HORIZONTAL",
        w: totalW,
        h: 44,
        fill: ri % 2 === 1 ? "#FCFCFB" : COLORS.surface,
        crossAlign: "CENTER"
      });
      r.forEach((val, ci) => {
        const cell = frame({ name: `TD ${ri + 1}-${ci + 1}`, layout: "HORIZONTAL", w: colWidths[ci], h: 44, pad: [0, 12], crossAlign: "CENTER" });
        if (typeof val === "string") {
          cell.appendChild(text(val, ci === 0 ? "bodyMedium" : "caption", { color: ci === 0 ? COLORS.ink : COLORS.inkSecondary, width: colWidths[ci] - 24 }));
        } else {
          cell.appendChild(val);
        }
        row.appendChild(cell);
      });
      tbl.appendChild(row);
      if (ri < rows.length - 1)
        tbl.appendChild(divider(totalW));
    });
    return tbl;
  }
  function kpiCard(label, value, sublabel, w, opts = {}) {
    const c = card({ name: `KPI / ${label}`, w, pad: 16, gap: 8 });
    const top = frame({ name: "Top Row", layout: "HORIZONTAL", w: w - 32, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    top.appendChild(text(label, "captionMedium", { color: COLORS.inkMuted }));
    if (opts.badgeLabel) {
      top.appendChild(badge(opts.badgeLabel, opts.tone ?? "neutral", false, true));
    }
    c.appendChild(top);
    c.appendChild(text(value, "metricXL", { color: COLORS.ink }));
    const bot = frame({ name: "Bottom Row", layout: "HORIZONTAL", w: w - 32, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    bot.appendChild(text(sublabel, "caption", { color: COLORS.inkMuted }));
    if (opts.spark && opts.spark.length > 1) {
      bot.appendChild(importSvg(sparklineSvg(opts.spark, opts.sparkColor ?? COLORS.teal, COLORS.tealSoft, 68, 22), "Sparkline", 68, 22));
    }
    c.appendChild(bot);
    return c;
  }
  function wrapInSection(page, title, nodes, pad = 48) {
    if (nodes.length === 0)
      return null;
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
    section.fills = [solid("#EDF1EB")];
    section.strokes = [solid("#D2DBD1")];
    section.strokeWeight = 1.5;
    section.x = minX - pad;
    section.y = minY - pad;
    const w = Math.max(100, maxX - minX + pad * 2);
    const h = Math.max(100, maxY - minY + pad * 2);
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
  function collectAliveFrameIds(page) {
    const ids = new Set;
    const walk = (container) => {
      for (const ch of container.children) {
        if (ch.type === "SECTION")
          walk(ch);
        else if (ch.type === "FRAME")
          ids.add(ch.id);
      }
    };
    walk(page);
    return ids;
  }
  async function yieldFrame() {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  // src/plugin/assets.ts
  function uviMarkSvg(primary = COLORS.teal, accent = COLORS.lime, inner = "#FFFFFF", size = 32) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="${size}" height="${size}">
    <path d="M18 2L31.5 9.8V26.2L18 34L4.5 26.2V9.8L18 2Z" fill="${primary}"/>
    <path d="M7.5 18C10.5 12.6 14 10.6 18 10.6C22 10.6 25.5 12.6 28.5 18C25.5 23.4 22 25.4 18 25.4C14 25.4 10.5 23.4 7.5 18Z" fill="${inner}" opacity="0.96"/>
    <circle cx="18" cy="18" r="5.2" fill="${primary}"/>
    <circle cx="18" cy="18" r="2.4" fill="${accent}"/>
    <circle cx="20.2" cy="15.8" r="1.2" fill="${inner}"/>
  </svg>`;
  }
  var ICON_NAMES = [
    "overview",
    "camera",
    "camera-off",
    "live",
    "play",
    "pause",
    "stop",
    "refresh",
    "settings",
    "shield",
    "lock",
    "eye",
    "eye-off",
    "hand",
    "pose",
    "motion",
    "user-track",
    "object-box",
    "environment",
    "sparkles",
    "timeline",
    "analytics",
    "heatmap",
    "trajectory",
    "cpu",
    "memory",
    "model",
    "automation",
    "experience",
    "warning",
    "error",
    "check",
    "info",
    "download",
    "trash",
    "export",
    "search",
    "filter",
    "close",
    "chevron-right",
    "menu",
    "expand",
    "wifi-off",
    "layers"
  ];
  var ICON_BODY = {
    overview: `<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>`,
    camera: `<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10.5L21 7.8V16.2L16 13.5Z"/>`,
    "camera-off": `<path d="M3 3L21 21"/><path d="M10.5 7H14A2 2 0 0 1 16 9V11.5"/><path d="M16 10.5L21 7.8V16.2L18 14.5"/><path d="M15.5 17H5A2 2 0 0 1 3 15V9A2 2 0 0 1 5 7H6.5"/>`,
    live: `<circle cx="12" cy="12" r="3"/><path d="M7.5 7.5A6.5 6.5 0 0 0 7.5 16.5"/><path d="M16.5 7.5A6.5 6.5 0 0 1 16.5 16.5"/><path d="M4.5 4.5A10.5 10.5 0 0 0 4.5 19.5"/><path d="M19.5 4.5A10.5 10.5 0 0 1 19.5 19.5"/>`,
    play: `<path d="M7 5L19 12L7 19V5Z"/>`,
    pause: `<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>`,
    stop: `<rect x="6" y="6" width="12" height="12" rx="2"/>`,
    refresh: `<path d="M20 12A8 8 0 1 1 17.5 6.2"/><path d="M20 4V9H15"/>`,
    settings: `<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8V5.2M12 18.8V21.2M4.8 4.8L6.5 6.5M17.5 17.5L19.2 19.2M2.8 12H5.2M18.8 12H21.2M4.8 19.2L6.5 17.5M17.5 6.5L19.2 4.8"/>`,
    shield: `<path d="M12 3L19.5 6.2V11.8C19.5 16.6 16.3 20.1 12 21.5C7.7 20.1 4.5 16.6 4.5 11.8V6.2L12 3Z"/><path d="M9 12.2L11.2 14.4L15.4 9.8"/>`,
    lock: `<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5"/>`,
    eye: `<path d="M2.5 12C5 7.5 8.5 5.5 12 5.5C15.5 5.5 19 7.5 21.5 12C19 16.5 15.5 18.5 12 18.5C8.5 18.5 5 16.5 2.5 12Z"/><circle cx="12" cy="12" r="3"/>`,
    "eye-off": `<path d="M3 3L21 21"/><path d="M10.5 6C11 5.9 11.5 5.8 12 5.8C15.5 5.8 19 7.8 21.5 12C20.5 13.8 19.3 15.2 18 16.2"/><path d="M14.2 14.2A3 3 0 0 1 9.8 9.8"/><path d="M6.2 7.8C4.8 8.9 3.6 10.3 2.5 12C5 16.2 8.5 18.2 12 18.2C13.3 18.2 14.6 17.9 15.8 17.4"/>`,
    hand: `<path d="M8 12V6.5A1.5 1.5 0 0 1 11 6.5V11"/><path d="M11 11V4.8A1.5 1.5 0 0 1 14 4.8V11"/><path d="M14 11V6.2A1.5 1.5 0 0 1 17 6.2V13.5C17 17.5 14.8 20.5 11.2 20.5C8.2 20.5 6 18.4 5.2 15.2L4.2 11.8A1.4 1.4 0 0 1 6.9 11L8 13"/>`,
    pose: `<circle cx="12" cy="5.2" r="2.2"/><path d="M12 7.6V14.2"/><path d="M6.5 10.2L12 9.4L17.5 10.2"/><path d="M12 14.2L8.5 20.2"/><path d="M12 14.2L15.5 20.2"/>`,
    motion: `<path d="M4 16L8.5 11.5L12.5 14.5L19.5 7.5"/><path d="M15 7.5H19.5V12"/>`,
    "user-track": `<circle cx="12" cy="8.2" r="3"/><path d="M6.5 19A5.5 5.5 0 0 1 17.5 19"/><path d="M3 6V3H6M18 3H21V6M21 18V21H18M6 21H3V18"/>`,
    "object-box": `<path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"/><path d="M4 7.5L12 12L20 7.5"/><path d="M12 12V21"/>`,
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
    "chevron-right": `<path d="M9 6L15 12L9 18"/>`,
    menu: `<path d="M4 7H20M4 12H20M4 17H20"/>`,
    expand: `<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15"/>`,
    "wifi-off": `<path d="M3 3L21 21"/><path d="M8.5 15.5A5.5 5.5 0 0 1 15.5 15.5"/><path d="M5 12A10.2 10.2 0 0 1 11 9.1M15.8 9.9A10.2 10.2 0 0 1 19 12"/><circle cx="12" cy="18.6" r="1.2"/>`,
    layers: `<path d="M12 3.5L21 8.5L12 13.5L3 8.5L12 3.5Z"/><path d="M3 13L12 18L21 13"/><path d="M3 17L12 22L21 17"/>`
  };
  function iconSvg(name, color = COLORS.ink, size = 18) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON_BODY[name]}</svg>`;
  }
  function icon(name, color = COLORS.ink, size = 18) {
    return importSvg(iconSvg(name, color, size), `Icon / ${name}`, size, size);
  }
  function cameraSceneSvg(variant = "studio", w = 640, h = 360) {
    if (variant === "living") {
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
    if (variant === "workshop") {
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
    if (variant === "lowlight") {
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
  function cameraHardwareSvg(kind, size = 84) {
    if (kind === "usb") {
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
    if (kind === "replay") {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
      <rect x="12" y="10" width="72" height="52" rx="8" fill="#E7F3F1" stroke="#147D73" stroke-width="2"/>
      <rect x="20" y="18" width="56" height="28" rx="4" fill="#15231F"/>
      <path d="M43 24L57 32L43 40V24Z" fill="#9CCB48"/>
      <rect x="20" y="52" width="56" height="4" rx="2" fill="#CBE5E1"/>
      <rect x="20" y="52" width="28" height="4" rx="2" fill="#147D73"/>
    </svg>`;
    }
    if (kind === "rtsp") {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
      <path d="M22 24H74C74 42 62 56 48 56C34 56 22 42 22 24Z" fill="#FFFFFF" stroke="#6B58B8" stroke-width="2"/>
      <rect x="18" y="18" width="60" height="8" rx="4" fill="#6B58B8"/>
      <circle cx="48" cy="39" r="10" fill="#15231F"/>
      <circle cx="48" cy="39" r="5" fill="#6B58B8"/>
      <circle cx="46" cy="37" r="1.8" fill="#E7E2FA"/>
    </svg>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72" width="${size}" height="${Math.round(size * 0.75)}">
    <rect x="16" y="12" width="64" height="42" rx="4" fill="#24332F"/>
    <rect x="21" y="17" width="54" height="32" rx="2" fill="#E7F3F1"/>
    <circle cx="48" cy="14.5" r="2" fill="#9CCB48"/>
    <path d="M8 54H88L82 62H14L8 54Z" fill="#C5CFC4"/>
    <circle cx="48" cy="33" r="9" fill="#147D73" opacity="0.22"/>
    <circle cx="48" cy="33" r="4" fill="#147D73"/>
  </svg>`;
  }
  function handLandmarksSvg(size = 110) {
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
  function poseSkeletonSvg(size = 110) {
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
  function trajectorySvg(w = 220, h = 110) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 110" width="${w}" height="${h}">
    <path d="M22 86C58 84 72 48 112 52C146 55 158 26 196 24" stroke="#0D9488" stroke-width="2.6" stroke-dasharray="6 4" fill="none" stroke-linecap="round"/>
    <circle cx="22" cy="86" r="5" fill="#147D73" opacity="0.4"/>
    <circle cx="78" cy="60" r="3.5" fill="#0D9488" opacity="0.7"/>
    <circle cx="122" cy="52" r="4" fill="#0D9488" opacity="0.85"/>
    <circle cx="196" cy="24" r="6" fill="#9CCB48" stroke="#15231F" stroke-width="1.8"/>
  </svg>`;
  }
  function zoneHeatmapSvg(w = 560, h = 280) {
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
  function emptyStateIllustrationSvg(kind, size = 96) {
    const accentMap = {
      "no-camera": COLORS.error,
      permission: COLORS.info,
      paused: COLORS.warning,
      "no-events": COLORS.teal,
      "no-model": COLORS.purple,
      game: COLORS.limeDark,
      offline: COLORS.warning,
      privacy: COLORS.teal
    };
    const ac = accentMap[kind];
    const glyphMap = {
      "no-camera": `<rect x="26" y="34" width="32" height="24" rx="5" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M58 41L70 35V57L58 51Z" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M24 24L72 72" stroke="${ac}" stroke-width="3" stroke-linecap="round"/>`,
      permission: `<rect x="30" y="28" width="36" height="40" rx="6" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><circle cx="48" cy="43" r="6" fill="${ac}" opacity="0.25"/><path d="M40 57H56" stroke="${ac}" stroke-width="2.5" stroke-linecap="round"/>`,
      paused: `<circle cx="48" cy="48" r="24" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><rect x="39" y="37" width="6" height="22" rx="2" fill="${ac}"/><rect x="51" y="37" width="6" height="22" rx="2" fill="${ac}"/>`,
      "no-events": `<rect x="26" y="28" width="44" height="40" rx="6" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M34 42H62M34 50H54M34 58H46" stroke="${ac}" stroke-width="2.4" stroke-linecap="round"/>`,
      "no-model": `<path d="M48 24L70 36V60L48 72L26 60V36L48 24Z" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M48 48V72M26 36L48 48L70 36" stroke="${ac}" stroke-width="2" stroke-dasharray="3 2"/>`,
      game: `<circle cx="48" cy="48" r="26" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><circle cx="48" cy="48" r="16" fill="none" stroke="${COLORS.lime}" stroke-width="3"/><circle cx="48" cy="48" r="6" fill="${COLORS.teal}"/>`,
      offline: `<path d="M26 44A32 32 0 0 1 70 44" fill="none" stroke="${ac}" stroke-width="2.5" stroke-linecap="round"/><path d="M35 53A19 19 0 0 1 61 53" fill="none" stroke="${ac}" stroke-width="2.5" stroke-linecap="round"/><circle cx="48" cy="64" r="3.5" fill="${ac}"/><path d="M26 26L70 70" stroke="${COLORS.error}" stroke-width="2.8" stroke-linecap="round"/>`,
      privacy: `<path d="M48 22L70 31V47C70 61 60 71 48 75C36 71 26 61 26 47V31L48 22Z" fill="#FFFFFF" stroke="${ac}" stroke-width="2.5"/><path d="M40 48L46 54L57 41" fill="none" stroke="${COLORS.limeDark}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}">
    <circle cx="48" cy="48" r="44" fill="#F4F6F2" stroke="#DDE3DC" stroke-width="1.5"/>
    ${glyphMap[kind]}
  </svg>`;
  }
  function buildCameraStage(opts) {
    const stage = frame({
      name: "Camera Stage",
      layout: "NONE",
      w: opts.w,
      h: opts.h,
      fill: COLORS.stageBg,
      stroke: COLORS.borderStrong,
      radius: RADIUS.x2,
      clip: true
    });
    const scene = importSvg(cameraSceneSvg(opts.scene ?? "studio", opts.w, opts.h), "Scene Vector Backdrop", opts.w, opts.h);
    if (opts.dimmed)
      scene.opacity = 0.45;
    stage.appendChild(scene);
    const sx = opts.w / 640;
    const sy = opts.h / 360;
    if (opts.showZone) {
      const zone = frame({
        name: "Overlay / Zone A",
        layout: "NONE",
        x: Math.round(92 * sx),
        y: Math.round(145 * sy),
        w: Math.round(448 * sx),
        h: Math.round(165 * sy),
        fill: null,
        stroke: COLORS.cvZone,
        strokeWeight: 2,
        radius: 8
      });
      zone.fills = [{ type: "SOLID", color: { r: 107 / 255, g: 88 / 255, b: 184 / 255 }, opacity: 0.12 }];
      zone.dashPattern = [6, 4];
      stage.appendChild(zone);
      const zLbl = frame({
        name: "Zone Label",
        layout: "HORIZONTAL",
        x: Math.round(98 * sx),
        y: Math.round(150 * sy),
        pad: [2, 6],
        fill: COLORS.cvZone,
        radius: 4
      });
      zLbl.appendChild(text("Zone A · Desk Entry (camera-rel)", "micro", { color: COLORS.white }));
      stage.appendChild(zLbl);
    }
    if (opts.showTrajectory) {
      const tw = Math.round(210 * sx);
      const th = Math.max(24, Math.round(tw * 0.5));
      const tr = importSvg(trajectorySvg(tw, th), "Overlay / Trajectory Trail", tw, th);
      tr.x = Math.round(115 * sx);
      tr.y = Math.round(120 * sy);
      stage.appendChild(tr);
    }
    if (opts.showObjects) {
      const laptop = frame({
        name: "Overlay / Object Laptop",
        layout: "NONE",
        x: Math.round(152 * sx),
        y: Math.round(198 * sy),
        w: Math.round(106 * sx),
        h: Math.round(56 * sy),
        fill: null,
        stroke: COLORS.cvObject,
        strokeWeight: 2,
        radius: 4
      });
      stage.appendChild(laptop);
      const lTag = frame({
        name: "Tag Laptop",
        layout: "HORIZONTAL",
        x: Math.round(152 * sx),
        y: Math.round(178 * sy),
        pad: [2, 6],
        fill: COLORS.cvObject,
        radius: 4
      });
      lTag.appendChild(text("laptop · 0.86", "micro", { color: COLORS.white }));
      stage.appendChild(lTag);
      const cup = frame({
        name: "Overlay / Object Cup",
        layout: "NONE",
        x: Math.round(398 * sx),
        y: Math.round(214 * sy),
        w: Math.round(42 * sx),
        h: Math.round(36 * sy),
        fill: null,
        stroke: COLORS.cvObject,
        strokeWeight: 2,
        radius: 4
      });
      stage.appendChild(cup);
      const cTag = frame({
        name: "Tag Cup",
        layout: "HORIZONTAL",
        x: Math.round(398 * sx),
        y: Math.round(194 * sy),
        pad: [2, 6],
        fill: COLORS.cvObject,
        radius: 4
      });
      cTag.appendChild(text("cup · 0.79", "micro", { color: COLORS.white }));
      stage.appendChild(cTag);
    }
    if (opts.showPersonBox) {
      const pbox = frame({
        name: "Overlay / Anonymous Person 01",
        layout: "NONE",
        x: Math.round(260 * sx),
        y: Math.round(102 * sy),
        w: Math.round(138 * sx),
        h: Math.round(158 * sy),
        fill: null,
        stroke: COLORS.cvPerson,
        strokeWeight: 2.5,
        radius: 6
      });
      stage.appendChild(pbox);
      const pTag = frame({
        name: "Track Tag",
        layout: "HORIZONTAL",
        gap: 4,
        x: Math.round(260 * sx),
        y: Math.round(78 * sy),
        pad: [3, 8],
        fill: COLORS.cvPerson,
        radius: 4,
        crossAlign: "CENTER"
      });
      pTag.appendChild(text("Person 01 · temp · TTL 18s", "micro", { color: COLORS.white }));
      stage.appendChild(pTag);
    }
    if (opts.showPose) {
      const pose = importSvg(poseSkeletonSvg(Math.round(96 * sx)), "Overlay / Pose Skeleton", Math.round(96 * sx), Math.round(114 * sy));
      pose.x = Math.round(272 * sx);
      pose.y = Math.round(122 * sy);
      pose.opacity = 0.92;
      stage.appendChild(pose);
    }
    if (opts.showHand) {
      const hand = importSvg(handLandmarksSvg(Math.round(76 * sx)), "Overlay / 21-pt Hand Landmarks", Math.round(76 * sx), Math.round(76 * sx));
      hand.x = Math.round(358 * sx);
      hand.y = Math.round(112 * sy);
      stage.appendChild(hand);
      const hTag = frame({
        name: "Finger Count Callout",
        layout: "HORIZONTAL",
        gap: 4,
        x: Math.round(418 * sx),
        y: Math.round(114 * sy),
        pad: [3, 8],
        fill: COLORS.lime,
        radius: 4,
        crossAlign: "CENTER"
      });
      hTag.appendChild(text("5 fingers (R)", "micro", { color: COLORS.ink }));
      stage.appendChild(hTag);
    }
    if (opts.showEventMarker) {
      const marker = frame({
        name: "Overlay / Confirmed Event Marker",
        layout: "HORIZONTAL",
        gap: 6,
        x: Math.round(14),
        y: Math.round(opts.h - 42),
        pad: [5, 10],
        fill: COLORS.forest,
        stroke: COLORS.forestBorder,
        radius: RADIUS.full,
        crossAlign: "CENTER"
      });
      marker.appendChild(circle("Evt Dot", 7, COLORS.lime));
      marker.appendChild(text("Confirmed: Open Palm Held (1.4s) · f#1842", "micro", { color: COLORS.white }));
      stage.appendChild(marker);
    }
    if (opts.statusText || opts.metaText) {
      const topBar = frame({
        name: "Stage Top Overlay",
        layout: "HORIZONTAL",
        x: 14,
        y: 14,
        w: Math.max(60, opts.w - 28),
        align: opts.statusText && opts.metaText ? "SPACE_BETWEEN" : opts.metaText ? "MAX" : "MIN",
        crossAlign: "CENTER",
        fill: null
      });
      if (opts.statusText) {
        const tone = opts.statusTone ?? "neutral";
        topBar.appendChild(badge(opts.statusText, tone, true, false));
      }
      if (opts.metaText) {
        const mPill = frame({
          name: "Stage Meta Pill",
          layout: "HORIZONTAL",
          gap: 6,
          pad: [4, 10],
          fill: COLORS.forest,
          radius: RADIUS.full,
          opacity: 0.9,
          crossAlign: "CENTER"
        });
        mPill.appendChild(text(opts.metaText, "micro", { color: COLORS.forestText }));
        topBar.appendChild(mPill);
      }
      stage.appendChild(topBar);
    }
    return stage;
  }
  function buildOverlayLegend(w) {
    const c = card({ name: "Overlay Legend", w, pad: 14, gap: 10 });
    c.appendChild(text("CV Overlay Legend & Confidence Semantics", "captionMedium", { color: COLORS.ink }));
    const items = [
      [COLORS.cvPerson, "Person Track", "Temporary anonymous session ID (expires on stop)"],
      [COLORS.cvHand, "Hand Landmarks", "21-pt skeleton · smoothed finger count"],
      [COLORS.cvPose, "Pose Skeleton", "Observable joint angles · non-diagnostic"],
      [COLORS.cvObject, "Object Box", "Detector score (uncalibrated, task-specific)"],
      [COLORS.cvZone, "Zone Polygon", "Camera-relative ROI (no physical meters)"],
      [COLORS.cvTrajectory, "Trajectory", "Bounded motion path within single camera"]
    ];
    for (const [col, title, desc] of items) {
      const row = frame({ name: title, layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER", w: w - 28 });
      row.appendChild(rect("Swatch", 12, 12, col, 3));
      row.appendChild(text(`${title}: `, "micro", { color: COLORS.ink }));
      row.appendChild(text(desc, "caption", { color: COLORS.inkMuted, width: w - 165 }));
      c.appendChild(row);
    }
    return c;
  }

  // src/plugin/page00.ts
  function makeComponentFromFrame(f, name, description) {
    const c = figma.createComponentFromNode(f);
    c.name = name;
    if (description)
      c.description = description;
    return c;
  }
  function makeVariantSet(page, variants, setName, x, y, maxWidth, gap = 16) {
    const set = figma.combineAsVariants(variants, page);
    set.name = setName;
    set.layoutMode = "HORIZONTAL";
    set.layoutWrap = "WRAP";
    set.itemSpacing = gap;
    set.counterAxisSpacing = gap;
    set.paddingTop = 20;
    set.paddingRight = 20;
    set.paddingBottom = 20;
    set.paddingLeft = 20;
    set.resize(maxWidth, 100);
    set.primaryAxisSizingMode = "FIXED";
    set.counterAxisSizingMode = "AUTO";
    set.fills = [{ type: "SOLID", color: { r: 0.976, g: 0.98, b: 0.973 } }];
    set.strokes = [{ type: "SOLID", color: { r: 0.867, g: 0.89, b: 0.863 } }];
    set.strokeWeight = 1;
    set.cornerRadius = RADIUS.xl;
    set.x = x;
    set.y = y;
    return set;
  }
  async function buildPage00(ctx) {
    const page = ctx.page;
    const W = 1680;
    let y = 0;
    await ctx.yieldStep("Page 00: Design system overview");
    const hero = frame({
      name: `${UVI_PREFIX} 00 — Design System Overview`,
      layout: "HORIZONTAL",
      x: 0,
      y,
      w: W,
      pad: [40, 48],
      fill: COLORS.forest,
      radius: RADIUS.x3,
      align: "SPACE_BETWEEN",
      crossAlign: "CENTER"
    });
    const hLeft = frame({ name: "Hero Left", layout: "VERTICAL", gap: 12, w: 980 });
    const hTop = frame({ name: "Brand Row", layout: "HORIZONTAL", gap: 14, crossAlign: "CENTER" });
    hTop.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 48), "UVI Mark Large", 48, 48));
    const hBrand = frame({ name: "Brand Labels", layout: "VERTICAL", gap: 2 });
    hBrand.appendChild(text("Universal Visual Intelligence", "displayXL", { color: COLORS.white }));
    hBrand.appendChild(text("Foundations, Design System, Editable Assets & Reusable Component Library", "headingSM", { color: COLORS.lime }));
    hTop.appendChild(hBrand);
    hLeft.appendChild(hTop);
    hLeft.appendChild(text("Light-first visual research studio grounded in Reference Board 2 tokens: Teal #147D73, Accent Lime #9CCB48, Dark Forest #15231F sidebar, Canvas #F4F6F2, Manrope + Inter typography. Starter-plan compatible (3 pages, 1 variable mode per collection, zero cloud dependencies).", "body", { color: COLORS.forestText, width: 920 }));
    const hPills = frame({ name: "Meta Pills", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
    hPills.appendChild(badge("3 Pages · Starter Safe", "dark", true));
    hPills.appendChild(badge("1 Variable Mode (Light)", "lime"));
    hPills.appendChild(badge("44 Editable SVG Icons", "teal"));
    hPills.appendChild(badge("No Facial Recognition / Emotion Claims", "dark"));
    hLeft.appendChild(hPills);
    hero.appendChild(hLeft);
    const hStats = card({ name: "System Inventory", w: 500, fill: COLORS.forestElevated, stroke: COLORS.forestBorder, pad: 22, gap: 14 });
    hStats.appendChild(text("Design System Spec Summary", "title", { color: COLORS.white }));
    const statGrid = frame({ name: "Stat Grid", layout: "HORIZONTAL", w: 456, gap: 12, wrap: true });
    const inv = [
      ["73", "Product Screens (P01+P02)"],
      ["44", "Editable SVG Vector Icons"],
      ["33", "Color Tokens & Paint Styles"],
      ["14", "Type Styles (Manrope+Inter)"],
      ["20", "Component Sets & Primitives"],
      ["9", "Model Lifecycle States"]
    ];
    for (const [num, lbl] of inv) {
      const s = frame({ name: lbl, layout: "VERTICAL", w: 222, pad: 10, gap: 2, fill: COLORS.forest, radius: RADIUS.md, stroke: COLORS.forestBorder });
      s.appendChild(text(num, "metricMD", { color: COLORS.lime }));
      s.appendChild(text(lbl, "micro", { color: COLORS.forestMuted }));
      statGrid.appendChild(s);
    }
    hStats.appendChild(statGrid);
    hero.appendChild(hStats);
    page.appendChild(hero);
    y += Math.max(hero.height, 340) + 56;
    await ctx.yieldStep("Page 00: Brand & logo variations");
    const brandSec = frame({ name: `${UVI_PREFIX} 01 — Brand & Logo Variations`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    brandSec.appendChild(makeSectionBanner("Brand & Logo Variations", "Primary hexagonal camera-iris emblem with Teal #147D73 & Lime #9CCB48 accents.", W, "01 · BRAND"));
    const logoRow = frame({ name: "Logo Cards", layout: "HORIZONTAL", w: W, gap: 20, wrap: true });
    const makeLogoCard = (title, bg, fg, subFg, primary, accent, inner, desc, w = 546) => {
      const lc = frame({ name: `Logo / ${title}`, layout: "VERTICAL", w, h: 170, fill: bg, stroke: bg === COLORS.white ? COLORS.border : COLORS.forestBorder, radius: RADIUS.xl, pad: 24, align: "SPACE_BETWEEN" });
      const lock = frame({ name: "Lockup", layout: "HORIZONTAL", gap: 14, crossAlign: "CENTER" });
      lock.appendChild(importSvg(uviMarkSvg(primary, accent, inner, 44), "Mark", 44, 44));
      const tx = frame({ name: "Wordmark", layout: "VERTICAL", gap: 2 });
      tx.appendChild(text("Universal Visual Intelligence", "headingSM", { color: fg }));
      tx.appendChild(text("Local-First Camera Intelligence Studio", "caption", { color: subFg }));
      lock.appendChild(tx);
      lc.appendChild(lock);
      const bot = frame({ name: "Meta", layout: "HORIZONTAL", w: w - 48, align: "SPACE_BETWEEN" });
      bot.appendChild(text(title, "micro", { color: subFg }));
      bot.appendChild(text(desc, "micro", { color: subFg }));
      lc.appendChild(bot);
      return lc;
    };
    logoRow.appendChild(makeLogoCard("Primary Horizontal · Light", COLORS.white, COLORS.ink, COLORS.inkMuted, COLORS.teal, COLORS.lime, COLORS.white, "Default web header / docs"));
    logoRow.appendChild(makeLogoCard("Primary Horizontal · Dark Forest", COLORS.forest, COLORS.white, COLORS.forestMuted, COLORS.teal, COLORS.lime, COLORS.white, "Sidebar & splash panels"));
    logoRow.appendChild(makeLogoCard("Monochrome · Dark", COLORS.canvas, COLORS.ink, COLORS.inkMuted, COLORS.ink, COLORS.ink, COLORS.white, "Print & legal notices"));
    logoRow.appendChild(makeLogoCard("Monochrome · White", COLORS.tealDeep, COLORS.white, "#CBE5E1", COLORS.white, "#CBE5E1", COLORS.tealDeep, "Dark overlays / watermarks"));
    const marks = card({ name: "Logo / Compact Marks & App Tiles", w: 546, h: 170, pad: 24, align: "SPACE_BETWEEN" });
    marks.appendChild(text("Compact Mark & App Tile Sizes (48 · 36 · 24px)", "captionMedium", { color: COLORS.ink }));
    const mRow = frame({ name: "Marks Row", layout: "HORIZONTAL", gap: 20, crossAlign: "CENTER" });
    const tile = frame({ name: "App Tile Light", layout: "HORIZONTAL", w: 56, h: 56, fill: COLORS.tealSoft, stroke: COLORS.tealTint, radius: 14, align: "CENTER", crossAlign: "CENTER" });
    tile.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 34), "Tile Icon", 34, 34));
    mRow.appendChild(tile);
    const tileD = frame({ name: "App Tile Dark", layout: "HORIZONTAL", w: 56, h: 56, fill: COLORS.forest, radius: 14, align: "CENTER", crossAlign: "CENTER" });
    tileD.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 34), "Tile Dark Icon", 34, 34));
    mRow.appendChild(tileD);
    mRow.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 48), "Mark 48", 48, 48));
    mRow.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 36), "Mark 36", 36, 36));
    mRow.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 24), "Mark 24", 24, 24));
    marks.appendChild(mRow);
    marks.appendChild(text("Clear space: minimum 0.5× mark width around perimeter. Do not distort or rotate.", "micro", { color: COLORS.inkMuted }));
    logoRow.appendChild(marks);
    brandSec.appendChild(logoRow);
    page.appendChild(brandSec);
    y += Math.max(brandSec.height, 490) + 56;
    await ctx.yieldStep("Page 00: Colour palette & semantic tokens");
    const colSec = frame({ name: `${UVI_PREFIX} 02 — Colour Palette & Semantic Tokens`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    colSec.appendChild(makeSectionBanner("Colour Palette & Semantic Tokens", "33 local Figma Variables (1 Light mode) + matching Paint Styles. Contrast-checked light surfaces.", W, "02 · COLOUR"));
    const groups = ["Brand", "Accent", "Sidebar", "Surface", "Border", "Text", "Status"];
    const grpWrap = frame({ name: "Color Groups", layout: "VERTICAL", w: W, gap: 16 });
    for (const g of groups) {
      const tokens = COLOR_TOKENS.filter((t) => t.group === g);
      const row = frame({ name: `Group / ${g}`, layout: "VERTICAL", w: W, gap: 8 });
      row.appendChild(text(g.toUpperCase(), "micro", { color: COLORS.inkMuted }));
      const swatches = frame({ name: "Swatches", layout: "HORIZONTAL", w: W, gap: 12, wrap: true });
      for (const tok of tokens) {
        const sc = frame({ name: `Swatch / ${tok.varName}`, layout: "VERTICAL", w: 266, fill: COLORS.surface, stroke: COLORS.border, radius: RADIUS.lg, clip: true });
        sc.appendChild(rect("Chip", 266, 54, tok.hex, 0));
        const meta = frame({ name: "Meta", layout: "VERTICAL", w: 266, pad: 10, gap: 3 });
        const top = frame({ name: "Top", layout: "HORIZONTAL", w: 246, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        top.appendChild(text(tok.varName, "captionMedium", { color: COLORS.ink }));
        top.appendChild(text(tok.hex, "mono", { color: COLORS.tealDeep }));
        meta.appendChild(top);
        meta.appendChild(text(tok.desc, "micro", { color: COLORS.inkMuted, width: 246 }));
        sc.appendChild(meta);
        swatches.appendChild(sc);
      }
      row.appendChild(swatches);
      grpWrap.appendChild(row);
    }
    colSec.appendChild(grpWrap);
    page.appendChild(colSec);
    y += Math.max(colSec.height, 1460) + 56;
    await ctx.yieldStep("Page 00: Typography system");
    const typeSec = frame({ name: `${UVI_PREFIX} 03 — Typography System`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    typeSec.appendChild(makeSectionBanner("Typography System", "Manrope (Display, Headings, Metrics) paired with Inter (Body, UI, Labels, Technical Data).", W, "03 · TYPOGRAPHY"));
    const typeCard = card({ name: "Type Specimens", w: W, pad: 24, gap: 0 });
    const roles = Object.keys(TYPE_SCALE);
    roles.forEach((r, idx) => {
      const spec = TYPE_SCALE[r];
      const row = frame({ name: `Type / ${r}`, layout: "HORIZONTAL", w: W - 48, pad: [12, 0], gap: 24, crossAlign: "CENTER" });
      const meta = frame({ name: "Meta", layout: "VERTICAL", w: 270, gap: 2 });
      meta.appendChild(text(spec.name, "captionMedium", { color: COLORS.tealDeep }));
      meta.appendChild(text(`${spec.family} · ${spec.weight} · ${spec.size}px / ${spec.lineHeight}px lh`, "micro", { color: COLORS.inkMuted }));
      row.appendChild(meta);
      row.appendChild(text(r === "mono" ? "sha256:8f4d9c...21a7 · 127.0.0.1:4310 · f#1842 · 28.4 ms" : r === "metricXL" || r === "metricMD" ? "24.8 FPS · 14 ms · 3.2 GB" : "Observe continuously. Measure first. Explain only what evidence supports.", r, { color: COLORS.ink, width: W - 360 }));
      typeCard.appendChild(row);
      if (idx < roles.length - 1)
        typeCard.appendChild(divider(W - 48));
    });
    typeSec.appendChild(typeCard);
    page.appendChild(typeSec);
    y += Math.max(typeSec.height, 980) + 56;
    await ctx.yieldStep("Page 00: Spacing, radius & elevation");
    const spSec = frame({ name: `${UVI_PREFIX} 04 — Spacing, Radius & Elevation`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    spSec.appendChild(makeSectionBanner("Spacing, Radius & Elevation", "4px base grid, rounded studio cards, subtle resting shadows and standard desktop/responsive frames.", W, "04 · LAYOUT"));
    const spGrid = frame({ name: "Layout Cards", layout: "HORIZONTAL", w: W, gap: 20 });
    const sCard = card({ name: "Spacing Scale", w: 546, pad: 22, gap: 10 });
    sCard.appendChild(text("Spacing Scale (4px / 8px Rhythm)", "title", { color: COLORS.ink }));
    for (const [k, v] of Object.entries(SPACING)) {
      if (v === 0)
        continue;
      const row = frame({ name: k, layout: "HORIZONTAL", gap: 12, crossAlign: "CENTER" });
      const lbl = frame({ name: "Lbl", layout: "HORIZONTAL", w: 72 });
      lbl.appendChild(text(`${v}px`, "captionMedium", { color: COLORS.inkSecondary }));
      row.appendChild(lbl);
      row.appendChild(rect("Bar", Math.max(4, v * 4), 12, COLORS.teal, 3));
      row.appendChild(text(k, "micro", { color: COLORS.inkMuted }));
      sCard.appendChild(row);
    }
    spGrid.appendChild(sCard);
    const rCard = card({ name: "Border Radius", w: 546, pad: 22, gap: 14 });
    rCard.appendChild(text("Corner Radius Tokens", "title", { color: COLORS.ink }));
    const rWrap = frame({ name: "Radius Grid", layout: "HORIZONTAL", w: 502, gap: 14, wrap: true });
    for (const [lbl, val] of [
      ["xs · 4px", RADIUS.xs],
      ["sm · 6px", RADIUS.sm],
      ["md · 8px", RADIUS.md],
      ["lg · 10px", RADIUS.lg],
      ["xl · 12px", RADIUS.xl],
      ["2xl · 16px", RADIUS.x2],
      ["3xl · 20px", RADIUS.x3],
      ["full · pill", 40]
    ]) {
      const box = frame({ name: lbl, layout: "VERTICAL", w: 112, gap: 6, crossAlign: "CENTER" });
      box.appendChild(rect("Sample", 72, 48, COLORS.tealSoft, val, COLORS.teal, 1.5));
      box.appendChild(text(lbl, "micro", { color: COLORS.inkSecondary }));
      rWrap.appendChild(box);
    }
    rCard.appendChild(rWrap);
    spGrid.appendChild(rCard);
    const eCard = card({ name: "Elevation & Viewports", w: 546, pad: 22, gap: 14 });
    eCard.appendChild(text("Elevation Shadows & Shell Geometry", "title", { color: COLORS.ink }));
    const shRow = frame({ name: "Shadow Row", layout: "HORIZONTAL", gap: 14 });
    for (const [lbl, sh] of [
      ["Card (resting)", "card"],
      ["Float (popover)", "float"],
      ["Drawer (modal)", "drawer"]
    ]) {
      const shBox = frame({ name: lbl, layout: "HORIZONTAL", w: 156, h: 68, fill: COLORS.surface, stroke: COLORS.border, radius: RADIUS.xl, shadow: sh, align: "CENTER", crossAlign: "CENTER" });
      shBox.appendChild(text(lbl, "micro", { color: COLORS.inkSecondary }));
      shRow.appendChild(shBox);
    }
    eCard.appendChild(shRow);
    eCard.appendChild(divider(502));
    eCard.appendChild(text("• Desktop Standard: 1440×1000 (240px sidebar + 64px header + 1200px stage)", "caption", { color: COLORS.inkSecondary, width: 502 }));
    eCard.appendChild(text("• Narrow Web Desktop: 1024×1000 (compact 68px icon rail + stacked inspector)", "caption", { color: COLORS.inkSecondary, width: 502 }));
    eCard.appendChild(text("• Tablet Web: 768×1024 (collapsible drawer nav — web only, no native mobile app)", "caption", { color: COLORS.inkSecondary, width: 502 }));
    spGrid.appendChild(eCard);
    spSec.appendChild(spGrid);
    page.appendChild(spSec);
    y += Math.max(spSec.height, 560) + 160;
    await ctx.yieldStep("Page 00: 44 editable SVG icons");
    const iconSec = frame({ name: `${UVI_PREFIX} 05 — Iconography Library (${ICON_NAMES.length} SVG Icons)`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    iconSec.appendChild(makeSectionBanner(`Iconography Library (${ICON_NAMES.length} Editable SVG Icons)`, "Unified 24×24 stroke icons (1.8px rounded caps). Every icon is imported as editable Figma vectors.", W, "05 · ICONS"));
    const iconGrid = card({ name: "Icon Grid", layout: "HORIZONTAL", w: W, pad: 24, gap: 12, wrap: true });
    for (const name of ICON_NAMES) {
      const tile = frame({ name: `Icon Tile / ${name}`, layout: "VERTICAL", w: 126, h: 78, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, align: "CENTER", crossAlign: "CENTER", gap: 8 });
      tile.appendChild(icon(name, COLORS.ink, 22));
      tile.appendChild(text(name, "micro", { color: COLORS.inkMuted, align: "CENTER" }));
      iconGrid.appendChild(tile);
      ctx.stats.iconCount++;
    }
    iconSec.appendChild(iconGrid);
    page.appendChild(iconSec);
    y += Math.max(iconSec.height, 520) + 56;
    await ctx.yieldStep("Page 00: Camera & environment vector scenes");
    const scSec = frame({ name: `${UVI_PREFIX} 06 — Camera & Environment Vector Scenes`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    scSec.appendChild(makeSectionBanner("Camera & Environment Vector Scenes", "Editorial vector scenes (no stock photos or base64 blobs) + camera source hardware illustrations.", W, "06 · SCENES"));
    const scenesRow = frame({ name: "Scene Cards", layout: "HORIZONTAL", w: W, gap: 20 });
    for (const [k, label, desc] of [
      ["studio", "Studio Desk (Daylight)", "Primary Live Studio reference"],
      ["living", "Living Room (Daylight)", "Wide room & zone entry testing"],
      ["workshop", "Workshop Bench", "Object interaction & clutter tests"],
      ["lowlight", "Low-Light Visibility", "Quality indicator caution state"]
    ]) {
      const sc = card({ name: `Scene / ${label}`, w: 405, pad: 12, gap: 8 });
      const imgWrap = frame({ name: "Vector Frame", layout: "NONE", w: 381, h: 214, radius: RADIUS.lg, clip: true });
      imgWrap.appendChild(importSvg(cameraSceneSvg(k, 381, 214), label, 381, 214));
      sc.appendChild(imgWrap);
      sc.appendChild(text(label, "captionMedium", { color: COLORS.ink }));
      sc.appendChild(text(desc, "micro", { color: COLORS.inkMuted }));
      scenesRow.appendChild(sc);
    }
    scSec.appendChild(scenesRow);
    const hwRow = frame({ name: "Camera Hardware", layout: "HORIZONTAL", w: W, gap: 20 });
    for (const [kind, label, note, tone] of [
      ["builtin", "Built-in Camera", "Browser MediaDevices · Active", "teal"],
      ["usb", "USB Webcam", "UVC device · Plug & play", "lime"],
      ["replay", "Replay Video Clip", "Deterministic test source", "info"],
      ["rtsp", "IP / RTSP Stream", "Phase-gated · P16", "purple"]
    ]) {
      const hc = card({ name: `Hardware / ${label}`, layout: "HORIZONTAL", w: 405, pad: 16, gap: 14, crossAlign: "CENTER" });
      hc.appendChild(importSvg(cameraHardwareSvg(kind, 88), label, 88, 66));
      const hInfo = frame({ name: "Info", layout: "VERTICAL", gap: 6 });
      hInfo.appendChild(text(label, "title", { color: COLORS.ink }));
      hInfo.appendChild(text(note, "caption", { color: COLORS.inkMuted }));
      hInfo.appendChild(badge(kind === "rtsp" ? "Phase-gated (P16)" : "Supported baseline", tone, false, true));
      hc.appendChild(hInfo);
      hwRow.appendChild(hc);
    }
    scSec.appendChild(hwRow);
    page.appendChild(scSec);
    y += Math.max(scSec.height, 560) + 56;
    await ctx.yieldStep("Page 00: Editable CV overlays & legend");
    const cvSec = frame({ name: `${UVI_PREFIX} 07 — Editable CV Overlays & Legend`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    cvSec.appendChild(makeSectionBanner("Editable CV Overlays & Legend", "Person bbox, anonymous Person 01 track, 21-pt hand landmarks, finger count, pose skeleton, object boxes, zones, trajectory & event marker.", W, "07 · OVERLAYS"));
    const cvTop = frame({ name: "CV Row", layout: "HORIZONTAL", w: W, gap: 20 });
    cvTop.appendChild(buildCameraStage({
      w: 1020,
      h: 574,
      scene: "studio",
      showPersonBox: true,
      showHand: true,
      showPose: true,
      showObjects: true,
      showZone: true,
      showTrajectory: true,
      showEventMarker: true,
      statusText: "LIVE · Sample Overlay Composite",
      statusTone: "live",
      metaText: "1920×1080 · 30 FPS preview"
    }));
    const cvRight = frame({ name: "CV Primitives", layout: "VERTICAL", w: 640, gap: 16 });
    cvRight.appendChild(buildOverlayLegend(640));
    const primRow = frame({ name: "Isolated Overlays", layout: "HORIZONTAL", w: 640, gap: 16 });
    const hBox = card({ name: "Hand 21-pt Landmark Specimen", w: 202, pad: 14, gap: 8, crossAlign: "CENTER" });
    hBox.appendChild(importSvg(handLandmarksSvg(112), "Hand Skeleton", 112, 112));
    hBox.appendChild(text("21-pt Hand Landmarks", "captionMedium", { color: COLORS.ink }));
    hBox.appendChild(badge("5 fingers (R)", "lime", false, true));
    primRow.appendChild(hBox);
    const pBox = card({ name: "Pose Skeleton Specimen", w: 202, pad: 14, gap: 8, crossAlign: "CENTER" });
    pBox.appendChild(importSvg(poseSkeletonSvg(96), "Pose Skeleton", 96, 113));
    pBox.appendChild(text("Pose Skeleton", "captionMedium", { color: COLORS.ink }));
    pBox.appendChild(badge("Joint angles · approx.", "info", false, true));
    primRow.appendChild(pBox);
    const tBox = card({ name: "Trajectory Specimen", w: 204, pad: 14, gap: 8, crossAlign: "CENTER" });
    tBox.appendChild(importSvg(trajectorySvg(170, 85), "Trajectory Path", 170, 85));
    tBox.appendChild(text("Trajectory Trail", "captionMedium", { color: COLORS.ink }));
    tBox.appendChild(badge("Session-scoped", "teal", false, true));
    primRow.appendChild(tBox);
    cvRight.appendChild(primRow);
    const noteCard = card({ name: "Policy Callout", w: 640, fill: COLORS.tealSoft, stroke: COLORS.tealTint, pad: 14, gap: 4 });
    noteCard.appendChild(text("Strict Grounding & Privacy Rule", "captionMedium", { color: COLORS.tealDeep }));
    noteCard.appendChild(text("Track IDs are temporary, random, and session-scoped (no cross-camera re-ID or facial matching). Detector confidence scores are uncalibrated per-task values.", "caption", { color: COLORS.tealDeep, width: 612 }));
    cvRight.appendChild(noteCard);
    cvTop.appendChild(cvRight);
    cvSec.appendChild(cvTop);
    page.appendChild(cvSec);
    y += Math.max(cvSec.height, 710) + 56;
    await ctx.yieldStep("Page 00: Experience & empty-state illustrations");
    const illSec = frame({ name: `${UVI_PREFIX} 08 — Experience & Empty-State Illustrations`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    illSec.appendChild(makeSectionBanner("Experience & Empty-State Illustrations", "Consistent light-first vector illustrations for honest empty, denied, paused, offline, game and privacy states.", W, "08 · ILLUSTRATIONS"));
    const illGrid = frame({ name: "Illustration Grid", layout: "HORIZONTAL", w: W, gap: 18, wrap: true });
    for (const [k, label, sub] of [
      ["no-camera", "No Camera Connected", "Select a USB, built-in or replay source"],
      ["permission", "Permission Needed", "Explicit browser prompt required"],
      ["paused", "Processing Paused", "User stopped or paused stream"],
      ["no-events", "No Confirmed Events", "Waiting for temporal validation"],
      ["no-model", "Model Not Installed", "Review size, hash & licence first"],
      ["game", "Gesture Game Target", "Opt-in finger-count challenge"],
      ["offline", "Offline Local-Only", "All local inference continues"],
      ["privacy", "Privacy Shield", "Raw video not saved by default"]
    ]) {
      const ic = card({ name: `Illustration / ${label}`, w: 405, pad: 20, gap: 10, crossAlign: "CENTER" });
      ic.appendChild(importSvg(emptyStateIllustrationSvg(k, 88), label, 88, 88));
      ic.appendChild(text(label, "title", { color: COLORS.ink, align: "CENTER" }));
      ic.appendChild(text(sub, "caption", { color: COLORS.inkMuted, align: "CENTER", width: 340 }));
      illGrid.appendChild(ic);
    }
    illSec.appendChild(illGrid);
    page.appendChild(illSec);
    y += Math.max(illSec.height, 540) + 160;
    await ctx.yieldStep("Page 00: Reusable components & variants");
    setBuildingComponents(true);
    const cmpBanner = makeSectionBanner("Reusable Components & Variants", "Native Figma ComponentSets (combineAsVariants) & ComponentNodes ready for reuse across all screens.", W, "09 · COMPONENTS");
    cmpBanner.x = 0;
    cmpBanner.y = y;
    page.appendChild(cmpBanner);
    y += Math.max(cmpBanner.height, 120) + 24;
    const btnLbl = text("Button (ComponentSet · 12 variants)", "title", {
      color: COLORS.ink,
      name: `${UVI_PREFIX} Label — Button (ComponentSet · 12 variants)`
    });
    btnLbl.x = 0;
    btnLbl.y = y;
    page.appendChild(btnLbl);
    y += 28;
    const btnVariants = [];
    for (const variant of ["primary", "secondary", "danger", "ghost"]) {
      for (const state of ["default", "hover", "disabled"]) {
        const b = button(variant === "danger" ? "Stop All" : variant === "primary" ? "Start Studio" : variant === "secondary" ? "Configure" : "Dismiss", variant, {
          disabled: state === "disabled"
        });
        if (state === "hover" && variant === "primary")
          b.fills = [{ type: "SOLID", color: { r: 0.059, g: 0.396, b: 0.365 } }];
        if (state === "hover" && variant === "secondary")
          b.fills = [{ type: "SOLID", color: { r: 0.961, g: 0.969, b: 0.957 } }];
        const comp = makeComponentFromFrame(b, `Variant=${variant}, State=${state}`);
        if (state === "default") {
          registerComponentVariant("button", variant, comp);
        }
        page.appendChild(comp);
        btnVariants.push(comp);
        ctx.stats.componentCount++;
      }
    }
    const btnSet = makeVariantSet(page, btnVariants, `${UVI_PREFIX} Component / Button`, 0, y, W);
    ctx.stats.componentSetCount++;
    y += Math.max(btnSet.height, 140) + 28;
    const badgeVariants = [];
    for (const tone of ["teal", "lime", "live", "warning", "error", "info", "purple", "neutral"]) {
      const labelMap = {
        teal: "Ready",
        lime: "Sample data",
        live: "LIVE",
        warning: "Overloaded",
        error: "Unavailable",
        info: "Evidence ref",
        purple: "Phase-gated",
        neutral: "Idle",
        dark: "Local"
      };
      const bd = badge(labelMap[tone], tone, tone === "live" || tone === "warning" || tone === "error");
      const c = makeComponentFromFrame(bd, `Tone=${tone}`);
      registerComponentVariant("badge", tone, c);
      page.appendChild(c);
      badgeVariants.push(c);
      ctx.stats.componentCount++;
    }
    const badgeSet = makeVariantSet(page, badgeVariants, `${UVI_PREFIX} Component / Status Badge`, 0, y, 920);
    ctx.stats.componentSetCount++;
    const toggleOnComp = makeComponentFromFrame(toggle(true), "State=On");
    const toggleOffComp = makeComponentFromFrame(toggle(false), "State=Off");
    const toggleDisComp = makeComponentFromFrame(toggle(true, true), "State=Disabled");
    registerComponentVariant("toggle", "On", toggleOnComp);
    registerComponentVariant("toggle", "Off", toggleOffComp);
    registerComponentVariant("toggle", "Disabled", toggleDisComp);
    const toggleVariants = [toggleOnComp, toggleOffComp, toggleDisComp];
    toggleVariants.forEach((c) => {
      page.appendChild(c);
      ctx.stats.componentCount++;
    });
    const toggleSet = makeVariantSet(page, toggleVariants, `${UVI_PREFIX} Component / Toggle`, 960, y, 240);
    ctx.stats.componentSetCount++;
    const tabVariants = [];
    for (const active of [true, false]) {
      const tb = frame({
        name: active ? "Active Tab" : "Default Tab",
        layout: "HORIZONTAL",
        pad: [8, 14],
        fill: active ? COLORS.tealSoft : null,
        stroke: active ? COLORS.tealTint : COLORS.border,
        radius: RADIUS.md
      });
      tb.appendChild(text(active ? "Active Tab" : "Inactive Tab", active ? "captionMedium" : "caption", { color: active ? COLORS.tealDeep : COLORS.inkMuted }));
      const c = makeComponentFromFrame(tb, `Active=${active}`);
      page.appendChild(c);
      tabVariants.push(c);
      ctx.stats.componentCount++;
    }
    const tabSet = makeVariantSet(page, tabVariants, `${UVI_PREFIX} Component / Tab Item`, 1240, y, 320);
    ctx.stats.componentSetCount++;
    y += Math.max(badgeSet.height, toggleSet.height, tabSet.height, 100) + 28;
    const inputVariants = [
      makeComponentFromFrame(inputField("Search cameras or events…", 240, { label: "Default", state: "default" }), "State=Default"),
      makeComponentFromFrame(inputField("zone_desk_entry", 240, { label: "Focused", state: "focused" }), "State=Focused"),
      makeComponentFromFrame(inputField("Invalid rule cooldown", 240, { label: "Error", state: "error" }), "State=Error")
    ];
    inputVariants.forEach((c) => {
      page.appendChild(c);
      ctx.stats.componentCount++;
    });
    const inputSet = makeVariantSet(page, inputVariants, `${UVI_PREFIX} Component / Input`, 0, y, 800);
    ctx.stats.componentSetCount++;
    const navVariants = [];
    for (const st of ["Default", "Active", "Hover"]) {
      const nf = frame({
        name: st,
        layout: "HORIZONTAL",
        w: 204,
        h: 36,
        pad: [0, 10],
        gap: 10,
        fill: st === "Active" ? COLORS.teal : st === "Hover" ? COLORS.forestHover : COLORS.forest,
        radius: RADIUS.md,
        crossAlign: "CENTER"
      });
      nf.appendChild(icon("live", st === "Active" ? COLORS.white : COLORS.forestMuted, 16));
      nf.appendChild(text(`Live Studio (${st})`, st === "Active" ? "captionMedium" : "caption", { color: st === "Active" ? COLORS.white : COLORS.forestText }));
      const c = makeComponentFromFrame(nf, `State=${st}`);
      page.appendChild(c);
      navVariants.push(c);
      ctx.stats.componentCount++;
    }
    const navSet = makeVariantSet(page, navVariants, `${UVI_PREFIX} Component / Nav Item`, 840, y, 700);
    ctx.stats.componentSetCount++;
    y += Math.max(inputSet.height, navSet.height, 110) + 28;
    const toastVariants = [];
    for (const [kind, bg, fg, border, icName, msg] of [
      ["Info", COLORS.infoSoft, "#1B529E", COLORS.infoBorder, "info", "Replay clip loaded (deterministic mode)"],
      ["Success", COLORS.liveSoft, "#136B44", COLORS.liveBorder, "check", "Model SHA-256 verified · Ready"],
      ["Warning", COLORS.warningSoft, "#8B520A", COLORS.warningBorder, "warning", "Queue high · Throttled to 12 FPS"],
      ["Error", COLORS.errorSoft, "#962824", COLORS.errorBorder, "error", "Camera disconnected · Retrying…"]
    ]) {
      const tf = frame({ name: kind, layout: "HORIZONTAL", w: 360, pad: [12, 14], gap: 10, fill: bg, stroke: border, radius: RADIUS.lg, crossAlign: "CENTER", shadow: "float" });
      tf.appendChild(icon(icName, fg, 16));
      tf.appendChild(text(msg, "captionMedium", { color: fg }));
      const c = makeComponentFromFrame(tf, `Tone=${kind}`);
      page.appendChild(c);
      toastVariants.push(c);
      ctx.stats.componentCount++;
    }
    const toastSet = makeVariantSet(page, toastVariants, `${UVI_PREFIX} Component / Toast`, 0, y, W);
    ctx.stats.componentSetCount++;
    y += Math.max(toastSet.height, 100) + 28;
    const compRowA = frame({ name: `${UVI_PREFIX} Component Showcase A`, layout: "HORIZONTAL", x: 0, y, w: W, gap: 20, wrap: true });
    const metricComp = makeComponentFromFrame(kpiCard("Analysis FPS", "14.2", "Preview 30 FPS · Sample data", 280, { badgeLabel: "Sample", tone: "lime", spark: [11, 13, 12, 15, 14, 14.5, 14.2] }), `${UVI_PREFIX} Component / Metric Card`);
    compRowA.appendChild(metricComp);
    ctx.stats.componentCount++;
    const mcFrame = card({ name: "Module Card", w: 320, pad: 16, gap: 10 });
    const mcTop = frame({ name: "Top", layout: "HORIZONTAL", w: 288, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    const mcLead = frame({ name: "Lead", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
    const mcIc = frame({ name: "Icon Box", layout: "HORIZONTAL", w: 34, h: 34, fill: COLORS.tealSoft, radius: RADIUS.md, align: "CENTER", crossAlign: "CENTER" });
    mcIc.appendChild(icon("hand", COLORS.teal, 18));
    mcLead.appendChild(mcIc);
    const mcTitle = frame({ name: "Title", layout: "VERTICAL", gap: 1 });
    mcTitle.appendChild(text("Hands & Gestures", "title", { color: COLORS.ink }));
    mcTitle.appendChild(text("21-pt landmarks · MediaPipe", "micro", { color: COLORS.inkMuted }));
    mcLead.appendChild(mcTitle);
    mcTop.appendChild(mcLead);
    mcTop.appendChild(toggle(true));
    mcFrame.appendChild(mcTop);
    mcFrame.appendChild(text("Tracks hand geometry, finger count and debounced temporal gestures.", "caption", { color: COLORS.inkSecondary, width: 288 }));
    const mcFoot = frame({ name: "Foot", layout: "HORIZONTAL", w: 288, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    mcFoot.appendChild(badge("Ready · ~18 ms", "teal", true, true));
    mcFoot.appendChild(text("Details →", "micro", { color: COLORS.tealDeep }));
    mcFrame.appendChild(mcFoot);
    const modComp = makeComponentFromFrame(mcFrame, `${UVI_PREFIX} Component / Module Card`);
    compRowA.appendChild(modComp);
    ctx.stats.componentCount++;
    const evFrame = card({ name: "Event Card", w: 320, pad: 14, gap: 8 });
    const evTop = frame({ name: "Top", layout: "HORIZONTAL", w: 292, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    evTop.appendChild(badge("CONFIRMED", "teal", true, true));
    evTop.appendChild(text("14:02:18 · f#1842", "micro", { color: COLORS.inkMuted }));
    evFrame.appendChild(evTop);
    evFrame.appendChild(text("Open palm held (1.4s · Right hand)", "bodySemi", { color: COLORS.ink }));
    evFrame.appendChild(text("Camera 1 · Track Person 01 (temp) · 5 fingers observed.", "caption", { color: COLORS.inkSecondary, width: 292 }));
    const evComp = makeComponentFromFrame(evFrame, `${UVI_PREFIX} Component / Event Card`);
    compRowA.appendChild(evComp);
    ctx.stats.componentCount++;
    const camFrame = card({ name: "Camera Source Card", w: 320, pad: 14, gap: 10 });
    const camTop = frame({ name: "Top", layout: "HORIZONTAL", w: 292, gap: 12, crossAlign: "CENTER" });
    camTop.appendChild(importSvg(cameraHardwareSvg("usb", 64), "USB Webcam", 64, 48));
    const cMeta = frame({ name: "Meta", layout: "VERTICAL", gap: 3 });
    cMeta.appendChild(text("USB Webcam · Desk", "title", { color: COLORS.ink }));
    cMeta.appendChild(text("1920×1080 · 30 FPS max", "micro", { color: COLORS.inkMuted }));
    cMeta.appendChild(badge("Available", "teal", true, true));
    camTop.appendChild(cMeta);
    camFrame.appendChild(camTop);
    const camComp = makeComponentFromFrame(camFrame, `${UVI_PREFIX} Component / Camera Source Card`);
    compRowA.appendChild(camComp);
    ctx.stats.componentCount++;
    const ddFrame = frame({ name: "Dropdown", layout: "VERTICAL", w: 260, gap: 6 });
    ddFrame.appendChild(text("Processing Profile", "captionMedium", { color: COLORS.inkSecondary }));
    const ddBox = frame({ name: "Select Box", layout: "HORIZONTAL", w: 260, h: 38, pad: [0, 12], fill: COLORS.surface, stroke: COLORS.borderStrong, radius: RADIUS.md, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    ddBox.appendChild(text("Balanced (recommended)", "body", { color: COLORS.ink }));
    ddBox.appendChild(icon("chevron-right", COLORS.inkMuted, 14));
    ddFrame.appendChild(ddBox);
    const ddComp = makeComponentFromFrame(ddFrame, `${UVI_PREFIX} Component / Dropdown`);
    compRowA.appendChild(ddComp);
    ctx.stats.componentCount++;
    const chFrame = card({ name: "Chart Card", w: 380, pad: 16, gap: 10 });
    const chTop = frame({ name: "Top", layout: "HORIZONTAL", w: 348, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    chTop.appendChild(text("Events by Category", "title", { color: COLORS.ink }));
    chTop.appendChild(badge("Sample data", "warning", false, true));
    chFrame.appendChild(chTop);
    chFrame.appendChild(barChart([
      { label: "Human", value: 48, color: COLORS.teal },
      { label: "Hands", value: 82, color: COLORS.lime },
      { label: "Pose", value: 34, color: COLORS.info },
      { label: "Motion", value: 60, color: COLORS.cvTrajectory },
      { label: "Object", value: 41, color: COLORS.warning }
    ], 348, 116));
    const chComp = makeComponentFromFrame(chFrame, `${UVI_PREFIX} Component / Chart Card`);
    compRowA.appendChild(chComp);
    ctx.stats.componentCount++;
    const tblComp = makeComponentFromFrame(simpleTable(["Event", "Category", "State", "Evidence"], [190, 100, 110, 100], [
      ["Open palm held", "Gesture", badge("Confirmed", "teal", true, true), "f#1842"],
      ["Entered Zone A", "Human", badge("Observing", "warning", true, true), "f#1839"],
      ["Cup moved left", "Object", badge("Expired", "neutral", false, true), "f#1810"]
    ], "Data Table"), `${UVI_PREFIX} Component / Data Table`);
    compRowA.appendChild(tblComp);
    ctx.stats.componentCount++;
    const dlgFrame = card({ name: "Dialog", w: 340, pad: 20, gap: 12, shadow: "drawer" });
    dlgFrame.appendChild(text("Delete Selected Events?", "title", { color: COLORS.ink }));
    dlgFrame.appendChild(text("Removes 14 metadata records from local storage. Raw video is not saved by default.", "caption", { color: COLORS.inkSecondary, width: 300 }));
    const dlgAct = frame({ name: "Actions", layout: "HORIZONTAL", w: 300, gap: 8, align: "MAX" });
    dlgAct.appendChild(button("Cancel", "secondary", { h: 32 }));
    dlgAct.appendChild(button("Delete Records", "danger", { h: 32 }));
    dlgFrame.appendChild(dlgAct);
    const dlgComp = makeComponentFromFrame(dlgFrame, `${UVI_PREFIX} Component / Dialog`);
    compRowA.appendChild(dlgComp);
    ctx.stats.componentCount++;
    const emptyC = card({ name: "Empty State", w: 280, pad: 18, gap: 8, crossAlign: "CENTER" });
    emptyC.appendChild(importSvg(emptyStateIllustrationSvg("no-events", 56), "Empty", 56, 56));
    emptyC.appendChild(text("No confirmed events yet", "captionMedium", { color: COLORS.ink }));
    emptyC.appendChild(text("Start Live Studio to observe events.", "micro", { color: COLORS.inkMuted, align: "CENTER" }));
    compRowA.appendChild(makeComponentFromFrame(emptyC, `${UVI_PREFIX} Component / Empty State`));
    ctx.stats.componentCount++;
    const errC = card({ name: "Error State", w: 280, pad: 18, gap: 8, fill: COLORS.errorSoft, stroke: COLORS.errorBorder, crossAlign: "CENTER" });
    errC.appendChild(icon("error", COLORS.error, 26));
    errC.appendChild(text("Camera Stream Lost", "captionMedium", { color: "#962824" }));
    errC.appendChild(text("Check cable/permission & retry.", "micro", { color: "#962824", align: "CENTER" }));
    compRowA.appendChild(makeComponentFromFrame(errC, `${UVI_PREFIX} Component / Error State`));
    ctx.stats.componentCount++;
    const skelC = card({ name: "Loading Skeleton", w: 280, pad: 18, gap: 10 });
    skelC.appendChild(rect("Skel 1", 120, 12, COLORS.surfaceMuted, 4));
    skelC.appendChild(rect("Skel 2", 240, 22, COLORS.surfaceMuted, 6));
    skelC.appendChild(rect("Skel 3", 190, 10, COLORS.surfaceMuted, 4));
    skelC.appendChild(progressBar(55, 240, COLORS.borderStrong, 6));
    compRowA.appendChild(makeComponentFromFrame(skelC, `${UVI_PREFIX} Component / Loading Skeleton`));
    ctx.stats.componentCount++;
    const miniHeader = frame({ name: "Header Bar Spec", layout: "HORIZONTAL", w: 680, h: 56, pad: [0, 16], fill: COLORS.surface, stroke: COLORS.border, radius: RADIUS.lg, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    miniHeader.appendChild(text("Top Header Bar · 64px height", "captionMedium", { color: COLORS.ink }));
    const mhR = frame({ name: "Right", layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER" });
    mhR.appendChild(badge("Raw Video Not Saved by Default", "teal", true, true));
    mhR.appendChild(button("Stop All", "danger", { h: 30 }));
    miniHeader.appendChild(mhR);
    compRowA.appendChild(makeComponentFromFrame(miniHeader, `${UVI_PREFIX} Component / Top Header Bar`));
    ctx.stats.componentCount++;
    const miniSb = frame({ name: "Sidebar Shell Spec", layout: "VERTICAL", w: 220, pad: 12, gap: 8, fill: COLORS.forest, radius: RADIUS.lg });
    miniSb.appendChild(text("Sidebar Shell · 240px", "captionMedium", { color: COLORS.white }));
    miniSb.appendChild(text("Dark Forest #15231F · Active Teal #147D73", "micro", { color: COLORS.forestMuted }));
    miniSb.appendChild(importSvg(sparklineSvg([3, 5, 4, 7, 6, 8], COLORS.lime, COLORS.forestElevated, 196, 20), "Runtime Spark", 196, 20));
    compRowA.appendChild(makeComponentFromFrame(miniSb, `${UVI_PREFIX} Component / Sidebar Shell`));
    ctx.stats.componentCount++;
    page.appendChild(compRowA);
    setBuildingComponents(false);
    y += Math.max(compRowA.height, 740) + 160;
    await ctx.yieldStep("Page 00: Lifecycle state matrices");
    const matSec = frame({ name: `${UVI_PREFIX} 10 — Micro-Interaction & Lifecycle State Matrices`, layout: "VERTICAL", x: 0, y, w: W, gap: 20 });
    matSec.appendChild(makeSectionBanner("Micro-Interaction & Lifecycle State Matrices", "Canonical event states, all 9 model lifecycle states, camera session transitions & keyboard/focus rules.", W, "10 · STATES"));
    const matCard = card({ name: "Event Lifecycle", w: W, pad: 22, gap: 14 });
    matCard.appendChild(text("Event Validation Lifecycle (Never show transient predictions as confirmed)", "title", { color: COLORS.ink }));
    const evFlow = frame({ name: "Flow", layout: "HORIZONTAL", w: W - 44, gap: 12, crossAlign: "CENTER", wrap: true });
    for (const [label, tone] of [
      ["DETECTED (raw frame)", "neutral"],
      ["OBSERVING (temporal window)", "warning"],
      ["CONFIRMED (evidence linked)", "teal"],
      ["EXPIRED (timeout)", "neutral"],
      ["RESOLVED (condition ended)", "lime"],
      ["DISMISSED (user action)", "purple"]
    ]) {
      evFlow.appendChild(badge(label, tone, true));
      if (label !== "DISMISSED (user action)")
        evFlow.appendChild(icon("chevron-right", COLORS.inkSubtle, 14));
    }
    matCard.appendChild(evFlow);
    matSec.appendChild(matCard);
    const mdlMat = card({ name: "Model Lifecycle 9 States", w: W, pad: 22, gap: 14 });
    mdlMat.appendChild(text("Model Registry Lifecycle (All 9 Mandatory States)", "title", { color: COLORS.ink }));
    const mdlTable = simpleTable(["State", "Badge", "User Meaning", "Allowed Next Action"], [180, 160, 760, 520], [
      ["AVAILABLE", badge("AVAILABLE", "info", true, true), "Manifest verified in registry; weights not yet downloaded.", "Review licence/size → Download"],
      ["DOWNLOADING", badge("DOWNLOADING", "info", true, true), "Streaming asset over HTTPS with progress & cancel control.", "Cancel download"],
      ["VERIFYING", badge("VERIFYING", "warning", true, true), "Computing SHA-256 hash before allowing any runtime load.", "Wait (auto-transitions)"],
      ["INSTALLED", badge("INSTALLED", "teal", true, true), "Hash verified on local disk; ready to load on demand.", "Load into worker / Remove"],
      ["LOADING", badge("LOADING", "warning", true, true), "Warming up backend (CPU / Metal / WebGPU / ONNX).", "Cancel / wait"],
      ["READY", badge("READY", "live", true, true), "Warm and serving scheduled inference tasks locally.", "Unload / Disable"],
      ["FAILED", badge("FAILED", "error", true, true), "Download, hash check, or runtime load failed with error code.", "View diagnostics / Retry / Remove"],
      ["DISABLED", badge("DISABLED", "neutral", false, true), "Installed and valid, explicitly disabled by user or policy.", "Enable"],
      ["REMOVED", badge("REMOVED", "neutral", false, true), "Weights deleted from local disk; manifest retained for audit.", "Re-download"]
    ], "Model Lifecycle Table");
    mdlMat.appendChild(mdlTable);
    matSec.appendChild(mdlMat);
    page.appendChild(matSec);
    wrapInSection(page, "01 — Brand & Foundations", [hero, brandSec, colSec, typeSec, spSec], 48);
    wrapInSection(page, "02 — Icons & Visual Assets", [iconSec, scSec, cvSec, illSec], 48);
    wrapInSection(page, "03 — Core UI Components", [cmpBanner, btnLbl, btnSet, badgeSet, toggleSet, tabSet, inputSet, navSet, toastSet, compRowA], 48);
    wrapInSection(page, "04 — Micro-Interactions & Lifecycle States", [matSec], 48);
  }

  // src/plugin/chrome.ts
  var NAV_GROUPS = [
    {
      title: "CORE STUDIO",
      items: [
        { id: "overview", label: "Overview", icon: "overview", pageGroup: "p01", target: "overview" },
        { id: "live", label: "Live Studio", icon: "live", pageGroup: "p01", target: "live-default" },
        { id: "cameras", label: "Cameras", icon: "camera", pageGroup: "p01", target: "cam-setup" },
        { id: "modules", label: "Modules", icon: "layers", pageGroup: "p01", target: "mod-catalogue" },
        { id: "events", label: "Events & Timeline", icon: "timeline", pageGroup: "p01", target: "events-timeline" },
        { id: "ai", label: "AI Companion", icon: "sparkles", pageGroup: "p01", target: "ai-workspace" }
      ]
    },
    {
      title: "EXPERIENCES & OPS",
      items: [
        { id: "experiences", label: "Experiences", icon: "experience", pageGroup: "p02", target: "exp-gallery" },
        { id: "automations", label: "Automations", icon: "automation", pageGroup: "p02", target: "auto-overview" },
        { id: "analytics", label: "Analytics", icon: "analytics", pageGroup: "p02", target: "ana-overview" },
        { id: "models", label: "Models", icon: "model", pageGroup: "p02", target: "mdl-catalogue" },
        { id: "runtime", label: "Runtime", icon: "cpu", pageGroup: "p02", target: "run-overview" },
        { id: "privacy", label: "Privacy & Security", icon: "shield", pageGroup: "p02", target: "priv-centre" },
        { id: "settings", label: "Settings", icon: "settings", pageGroup: "p02", target: "set-general" }
      ]
    }
  ];
  function buildDesktopShell(ctx, opts) {
    const artboard = frame({
      name: opts.name,
      layout: "HORIZONTAL",
      x: opts.x,
      y: opts.y,
      w: LAYOUT.desktopW,
      h: LAYOUT.desktopH,
      fill: COLORS.canvas,
      clip: true,
      shadow: "float"
    });
    const sidebar = frame({
      name: "Sidebar (240px)",
      layout: "VERTICAL",
      w: LAYOUT.sidebarW,
      h: LAYOUT.desktopH,
      fill: COLORS.forest,
      pad: [18, 14, 16, 14],
      align: "SPACE_BETWEEN"
    });
    const sbTop = frame({ name: "Sidebar Top", layout: "VERTICAL", w: 212, gap: 18 });
    const brand = frame({
      name: "Brand Lockup",
      layout: "HORIZONTAL",
      w: 212,
      gap: 10,
      pad: [4, 6],
      crossAlign: "CENTER"
    });
    brand.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 30), "UVI Mark", 30, 30));
    const brandText = frame({ name: "Brand Text", layout: "VERTICAL", gap: 1 });
    brandText.appendChild(text("UVI Studio", "title", { color: COLORS.white }));
    brandText.appendChild(text("Local Visual Intelligence", "micro", { color: COLORS.forestMuted }));
    brand.appendChild(brandText);
    sbTop.appendChild(brand);
    sbTop.appendChild(divider(212, COLORS.forestBorder));
    for (const grp of NAV_GROUPS) {
      const gFrame = frame({ name: `Nav Group / ${grp.title}`, layout: "VERTICAL", w: 212, gap: 3 });
      const gLbl = frame({ name: "Group Label", layout: "HORIZONTAL", pad: [2, 8, 4, 8] });
      gLbl.appendChild(text(grp.title, "micro", { color: COLORS.forestMuted }));
      gFrame.appendChild(gLbl);
      for (const item of grp.items) {
        const isActive = item.id === opts.activeNav;
        const row = frame({
          name: `Nav / ${item.label}`,
          layout: "HORIZONTAL",
          w: 212,
          h: 36,
          pad: [0, 10],
          gap: 10,
          fill: isActive ? COLORS.teal : null,
          radius: RADIUS.md,
          crossAlign: "CENTER"
        });
        row.appendChild(icon(item.icon, isActive ? COLORS.white : COLORS.forestMuted, 16));
        row.appendChild(text(item.label, isActive ? "captionMedium" : "caption", { color: isActive ? COLORS.white : COLORS.forestText }));
        gFrame.appendChild(row);
        if (item.pageGroup === opts.pageGroup && item.target !== opts.screenKey) {
          ctx.pendingLinks.push({
            sourceNode: row,
            targetKey: item.target,
            navigation: "NAVIGATE",
            label: `Sidebar → ${item.label}`
          });
        }
      }
      sbTop.appendChild(gFrame);
    }
    sidebar.appendChild(sbTop);
    const sbFoot = frame({
      name: "Sidebar Footer",
      layout: "VERTICAL",
      w: 212,
      gap: 8,
      pad: 12,
      fill: COLORS.forestElevated,
      stroke: COLORS.forestBorder,
      radius: RADIUS.xl
    });
    const rtRow = frame({ name: "Runtime Row", layout: "HORIZONTAL", gap: 6, crossAlign: "CENTER" });
    rtRow.appendChild(circle("Status Dot", 7, opts.runtimeStatusColor ?? COLORS.lime));
    rtRow.appendChild(text(opts.runtimeStatusLabel ?? "Local Runtime · Ready", "micro", { color: COLORS.white }));
    sbFoot.appendChild(rtRow);
    sbFoot.appendChild(text("127.0.0.1 loopback · Zero cloud", "micro", { color: COLORS.forestMuted }));
    sbFoot.appendChild(divider(188, COLORS.forestBorder));
    const verRow = frame({ name: "Version Row", layout: "HORIZONTAL", w: 188, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    verRow.appendChild(text("UVI v1.0.0 (Local)", "micro", { color: COLORS.forestMuted }));
    verRow.appendChild(text("Docs", "micro", { color: COLORS.lime }));
    sbFoot.appendChild(verRow);
    sidebar.appendChild(sbFoot);
    artboard.appendChild(sidebar);
    const mainColW = LAYOUT.desktopW - LAYOUT.sidebarW;
    const mainCol = frame({
      name: "Main Column",
      layout: "VERTICAL",
      w: mainColW,
      h: LAYOUT.desktopH,
      fill: COLORS.canvas
    });
    const header = frame({
      name: "Top Header (64px)",
      layout: "HORIZONTAL",
      w: mainColW,
      h: LAYOUT.headerH,
      pad: [0, 24],
      fill: COLORS.surface,
      align: "SPACE_BETWEEN",
      crossAlign: "CENTER"
    });
    const hLeft = frame({ name: "Header Left", layout: "HORIZONTAL", gap: 12, crossAlign: "CENTER" });
    const titleWrap = frame({ name: "Title Wrap", layout: "VERTICAL", gap: 1 });
    titleWrap.appendChild(text(opts.headerTitle, "headingSM", { color: COLORS.ink }));
    if (opts.headerSubtitle) {
      titleWrap.appendChild(text(opts.headerSubtitle, "micro", { color: COLORS.inkMuted }));
    }
    hLeft.appendChild(titleWrap);
    if (opts.headerStatusText) {
      hLeft.appendChild(badge(opts.headerStatusText, opts.headerStatusTone ?? "neutral", true, false));
    }
    if (opts.showSampleBadge) {
      hLeft.appendChild(badge(SAMPLE_DISCLAIMER, "warning", false, true));
    }
    header.appendChild(hLeft);
    const hRight = frame({ name: "Header Right", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
    const privPill = frame({
      name: "Privacy Status Pill",
      layout: "HORIZONTAL",
      gap: 6,
      pad: [5, 10],
      fill: COLORS.tealSoft,
      stroke: COLORS.tealTint,
      radius: RADIUS.full,
      crossAlign: "CENTER"
    });
    privPill.appendChild(icon("shield", COLORS.teal, 14));
    privPill.appendChild(text(PRIVACY_PILL_TEXT, "micro", { color: COLORS.tealDeep }));
    hRight.appendChild(privPill);
    const stopButton = button("Stop All", "danger", {
      h: 34,
      iconNode: icon("stop", COLORS.white, 13)
    });
    hRight.appendChild(stopButton);
    if (opts.pageGroup === "p01" && opts.screenKey !== "live-paused") {
      ctx.pendingLinks.push({
        sourceNode: stopButton,
        targetKey: "live-paused",
        navigation: "NAVIGATE",
        label: "Stop All → Paused State"
      });
    } else if (opts.pageGroup === "p02" && opts.screenKey !== "priv-centre") {
      ctx.pendingLinks.push({
        sourceNode: privPill,
        targetKey: "priv-centre",
        navigation: "NAVIGATE",
        label: "Privacy Pill → Privacy Centre"
      });
    }
    header.appendChild(hRight);
    mainCol.appendChild(header);
    mainCol.appendChild(divider(mainColW, COLORS.border));
    const contentH = LAYOUT.desktopH - LAYOUT.headerH - 1;
    const content = frame({
      name: "Content Area",
      layout: "VERTICAL",
      w: mainColW,
      h: contentH,
      pad: [20, 24, 20, 24],
      gap: 16,
      fill: COLORS.canvas,
      clip: true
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
      stopButton
    };
  }
  function buildOnboardingShell(ctx, opts) {
    const artboard = frame({
      name: opts.name,
      layout: "VERTICAL",
      x: opts.x,
      y: opts.y,
      w: LAYOUT.desktopW,
      h: LAYOUT.desktopH,
      fill: COLORS.canvas,
      clip: true,
      shadow: "float"
    });
    const top = frame({
      name: "Onboarding Header",
      layout: "HORIZONTAL",
      w: LAYOUT.desktopW,
      h: 64,
      pad: [0, 32],
      fill: COLORS.surface,
      align: "SPACE_BETWEEN",
      crossAlign: "CENTER"
    });
    const brand = frame({ name: "Brand", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
    brand.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 28), "UVI Mark", 28, 28));
    brand.appendChild(text("Universal Visual Intelligence", "title", { color: COLORS.ink }));
    brand.appendChild(badge("Local-First Setup", "teal", true, true));
    top.appendChild(brand);
    const steps = frame({ name: "Step Dots", layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER" });
    for (let i = 1;i <= opts.totalSteps; i++) {
      const active = i === opts.stepIndex;
      const done = i < opts.stepIndex;
      const pill = rect(`Step ${i}`, active ? 28 : 10, 8, active ? COLORS.teal : done ? COLORS.lime : COLORS.borderStrong, RADIUS.full);
      steps.appendChild(pill);
    }
    steps.appendChild(text(`Step ${opts.stepIndex} of ${opts.totalSteps}`, "captionMedium", { color: COLORS.inkMuted }));
    top.appendChild(steps);
    artboard.appendChild(top);
    artboard.appendChild(divider(LAYOUT.desktopW));
    const centerWrap = frame({
      name: "Center Wrap",
      layout: "VERTICAL",
      w: LAYOUT.desktopW,
      h: LAYOUT.desktopH - 65,
      pad: [36, 48],
      align: "CENTER",
      crossAlign: "CENTER"
    });
    const panel = frame({
      name: "Onboarding Card",
      layout: "VERTICAL",
      w: 960,
      fill: COLORS.surface,
      stroke: COLORS.border,
      radius: RADIUS.x3,
      pad: 32,
      gap: 24,
      shadow: "float"
    });
    const head = frame({ name: "Step Heading", layout: "VERTICAL", gap: 8, w: 896 });
    head.appendChild(badge(`First-Run Onboarding · 0${opts.stepIndex}`, "teal", false, true));
    head.appendChild(text(opts.title, "headingLG", { color: COLORS.ink }));
    head.appendChild(text(opts.subtitle, "body", { color: COLORS.inkSecondary, width: 820 }));
    panel.appendChild(head);
    const body = frame({ name: "Step Body", layout: "VERTICAL", w: 896, gap: 16 });
    panel.appendChild(body);
    panel.appendChild(divider(896));
    const footer = frame({
      name: "Step Footer",
      layout: "HORIZONTAL",
      w: 896,
      align: "SPACE_BETWEEN",
      crossAlign: "CENTER"
    });
    panel.appendChild(footer);
    centerWrap.appendChild(panel);
    artboard.appendChild(centerWrap);
    ctx.screens.set(opts.screenKey, artboard);
    ctx.stats.screenCount++;
    return { artboard, body, footer };
  }

  // src/plugin/page01.ts
  var COL_GAP = LAYOUT.artboardGapX;
  var ROW_GAP = LAYOUT.artboardGapY;
  var DESK_STEP_X = LAYOUT.desktopW + COL_GAP;
  var DESK_STEP_Y = LAYOUT.desktopH + ROW_GAP;
  function placeRowBanner(ctx, title, subtitle, tag, y, cols = 4) {
    const b = makeSectionBanner(title, subtitle, cols * LAYOUT.desktopW + (cols - 1) * COL_GAP, tag);
    b.x = 0;
    b.y = y;
    ctx.page.appendChild(b);
    return y + Math.max(b.height, 120) + 40;
  }
  function liveStateStrip(ctx, activeKey, w) {
    const strip = frame({
      name: "Live Studio State Switcher",
      layout: "HORIZONTAL",
      w,
      gap: 8,
      pad: [8, 12],
      fill: COLORS.surface,
      stroke: COLORS.border,
      radius: RADIUS.xl,
      crossAlign: "CENTER",
      wrap: true
    });
    strip.appendChild(text("Studio State:", "micro", { color: COLORS.inkMuted }));
    const states = [
      ["live-default", "Default"],
      ["live-expanded", "Expanded Stage"],
      ["live-panel", "Intelligence Panel"],
      ["live-event-selected", "Event Selected"],
      ["live-paused", "Paused / Disconnected"],
      ["live-overloaded", "Overloaded"],
      ["live-unavailable", "Camera Unavailable"]
    ];
    for (const [k, lbl] of states) {
      const active = k === activeKey;
      const chip = frame({
        name: `State / ${lbl}`,
        layout: "HORIZONTAL",
        pad: [5, 10],
        fill: active ? COLORS.teal : COLORS.surfaceSub,
        stroke: active ? COLORS.teal : COLORS.border,
        radius: RADIUS.md
      });
      chip.appendChild(text(lbl, "micro", { color: active ? COLORS.white : COLORS.inkSecondary }));
      strip.appendChild(chip);
      if (!active) {
        ctx.pendingLinks.push({ sourceNode: chip, targetKey: k, navigation: "NAVIGATE", label: `State → ${lbl}` });
      }
    }
    return strip;
  }
  function moduleQuickCard(ctx, title, subtitle, model, latency, ic, enabled, w, target) {
    const c = card({ name: `Module / ${title}`, w, pad: 16, gap: 10 });
    const top = frame({ name: "Top", layout: "HORIZONTAL", w: w - 32, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    const lead = frame({ name: "Lead", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
    const icBox = frame({ name: "Icon", layout: "HORIZONTAL", w: 36, h: 36, fill: enabled ? COLORS.tealSoft : COLORS.surfaceMuted, radius: RADIUS.md, align: "CENTER", crossAlign: "CENTER" });
    icBox.appendChild(icon(ic, enabled ? COLORS.teal : COLORS.inkMuted, 18));
    lead.appendChild(icBox);
    const tWrap = frame({ name: "Title", layout: "VERTICAL", gap: 2 });
    tWrap.appendChild(text(title, "title", { color: COLORS.ink }));
    tWrap.appendChild(text(model, "micro", { color: COLORS.inkMuted }));
    lead.appendChild(tWrap);
    top.appendChild(lead);
    top.appendChild(toggle(enabled));
    c.appendChild(top);
    c.appendChild(text(subtitle, "caption", { color: COLORS.inkSecondary, width: w - 32 }));
    const foot = frame({ name: "Foot", layout: "HORIZONTAL", w: w - 32, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
    foot.appendChild(badge(enabled ? `Ready · ${latency}` : "Disabled", enabled ? "teal" : "neutral", enabled, true));
    const link = frame({ name: "Open Details", layout: "HORIZONTAL", gap: 4, crossAlign: "CENTER" });
    link.appendChild(text("Inspect", "micro", { color: COLORS.tealDeep }));
    link.appendChild(icon("chevron-right", COLORS.tealDeep, 12));
    foot.appendChild(link);
    c.appendChild(foot);
    ctx.pendingLinks.push({ sourceNode: link, targetKey: target, navigation: "NAVIGATE", label: `Open ${title}` });
    return c;
  }
  async function buildPage01(ctx) {
    const page = ctx.page;
    let y = 0;
    let activeSectionTitle = null;
    let sectionStartIds = new Set;
    const startSection = (title) => {
      if (activeSectionTitle) {
        const added = page.children.filter((c) => !sectionStartIds.has(c.id) && c.type !== "SECTION");
        wrapInSection(page, activeSectionTitle, added, 48);
        y += 140;
      }
      activeSectionTitle = title;
      sectionStartIds = new Set(page.children.map((c) => c.id));
    };
    const endSections = () => {
      if (activeSectionTitle) {
        const added = page.children.filter((c) => !sectionStartIds.has(c.id) && c.type !== "SECTION");
        wrapInSection(page, activeSectionTitle, added, 48);
        activeSectionTitle = null;
      }
    };
    await ctx.yieldStep("Page 01: First-run onboarding (5 screens)");
    startSection("A — Onboarding");
    y = placeRowBanner(ctx, "A · First-Run Onboarding (5 Screens)", "Journey A: Local-first welcome → System check → Privacy consent → Camera permission → Starter modules & ready.", "JOURNEY A · 5 SCREENS", y, 5);
    {
      const { artboard, body, footer } = buildOnboardingShell(ctx, {
        name: `${UVI_PREFIX} 01 — Onboarding 01 — Welcome`,
        screenKey: "onb-01",
        stepIndex: 1,
        totalSteps: 5,
        title: "Welcome to Universal Visual Intelligence",
        subtitle: "Observe continuously, measure first, and explain only what visual evidence supports — running locally on your machine with no mandatory cloud account.",
        x: 0 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Pillars", layout: "HORIZONTAL", w: 896, gap: 16 });
      const pillars = [
        ["shield", "Local-First Processing", "Video stays in local memory on 127.0.0.1. Raw video is not saved by default."],
        ["user-track", "Anonymous Tracks Only", "Temporary session-scoped track IDs. No facial matching or cross-camera re-ID."],
        ["check", "Evidence-Backed Events", "Every confirmed event links to source frames, timestamps and model version."]
      ];
      for (const [ic, t, d] of pillars) {
        const p = card({ name: t, w: 288, pad: 20, gap: 10, fill: COLORS.surfaceSub });
        const ib = frame({ name: "IB", layout: "HORIZONTAL", w: 40, h: 40, fill: COLORS.tealSoft, radius: RADIUS.lg, align: "CENTER", crossAlign: "CENTER" });
        ib.appendChild(icon(ic, COLORS.teal, 20));
        p.appendChild(ib);
        p.appendChild(text(t, "title", { color: COLORS.ink }));
        p.appendChild(text(d, "caption", { color: COLORS.inkSecondary, width: 248 }));
        grid.appendChild(p);
      }
      body.appendChild(grid);
      const preview = card({ name: "Principle Callout", layout: "HORIZONTAL", w: 896, pad: 18, gap: 16, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: "CENTER" });
      preview.appendChild(importSvg(emptyStateIllustrationSvg("privacy", 64), "Privacy Shield", 64, 64));
      const pTxt = frame({ name: "Text", layout: "VERTICAL", gap: 4 });
      pTxt.appendChild(text("No cloud AI APIs, no paid subscriptions, no hidden recording", "title", { color: COLORS.tealDeep }));
      pTxt.appendChild(text("Models are downloaded only after you review their exact size, source, SHA-256 hash and licence. Offline operation works once assets are installed.", "caption", { color: COLORS.tealDeep, width: 760 }));
      preview.appendChild(pTxt);
      body.appendChild(preview);
      footer.appendChild(text("Web Studio · v1.0.0 Local Baseline", "caption", { color: COLORS.inkMuted }));
      const nextBtn = button("Continue to Runtime Check", "primary", { h: 40, iconNode: icon("chevron-right", COLORS.white, 15) });
      footer.appendChild(nextBtn);
      ctx.pendingLinks.push({ sourceNode: nextBtn, targetKey: "onb-02", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, body, footer } = buildOnboardingShell(ctx, {
        name: `${UVI_PREFIX} 02 — Onboarding 02 — System & Runtime Check`,
        screenKey: "onb-02",
        stepIndex: 2,
        totalSteps: 5,
        title: "System & Local Runtime Check",
        subtitle: "Observed host capabilities reported directly by the local gateway (127.0.0.1). No benchmark numbers are fabricated.",
        x: 1 * DESK_STEP_X,
        y
      });
      const tbl = simpleTable(["Check", "Observed Status", "Result", "Notes"], [230, 290, 130, 246], [
        ["Local Gateway (127.0.0.1)", "Loopback bound · Origin validated", badge("Pass", "live", true, true), "Session token active"],
        ["Browser Secure Context", "http://localhost · MediaDevices OK", badge("Pass", "live", true, true), "Camera API supported"],
        ["Hardware Baseline", "Apple Silicon · 16 GB Unified RAM", badge("Detected", "teal", true, true), "Sample target profile"],
        ["Local Vision Worker", "Python isolated subprocess ready", badge("Ready", "teal", true, true), "Bounded IPC queue"],
        ["Local VLM Runtime (Optional)", "Ollama not detected yet", badge("Optional", "neutral", false, true), "Configure later in Models"]
      ], "Runtime Preflight Table");
      body.appendChild(tbl);
      const note = card({ name: "Note", w: 896, fill: COLORS.warningSoft, stroke: COLORS.warningBorder, pad: 14, gap: 4 });
      note.appendChild(text("Hardware Note (Sample data)", "captionMedium", { color: "#8B520A" }));
      note.appendChild(text("Multi-camera & heavier temporal models remain gated behind benchmark verification on your actual device.", "caption", { color: "#8B520A", width: 868 }));
      body.appendChild(note);
      const back = button("Back", "secondary", { h: 40 });
      const next = button("Continue to Privacy Consent", "primary", { h: 40, iconNode: icon("chevron-right", COLORS.white, 15) });
      footer.appendChild(back);
      footer.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: back, targetKey: "onb-01", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "onb-03", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, body, footer } = buildOnboardingShell(ctx, {
        name: `${UVI_PREFIX} 03 — Onboarding 03 — Privacy Consent`,
        screenKey: "onb-03",
        stepIndex: 3,
        totalSteps: 5,
        title: "Privacy & Local Storage Defaults",
        subtitle: "Review what UVI processes, what stays ephemeral, and confirm your local-only defaults before enabling any camera.",
        x: 2 * DESK_STEP_X,
        y
      });
      const rows = [
        ["Raw video not saved by default", "Live frames are processed in memory and immediately discarded after inference.", true, true],
        ["Event metadata storage only", "Store validated event timestamps, category, and frame IDs locally (SQLite/Postgres).", true, false],
        ["Disable facial landmark regions", "Omit unnecessary face-region keypoints from pose overlays.", true, false],
        ["No external telemetry or analytics", "Zero outbound video, event, or usage telemetry.", true, true]
      ];
      for (const [title, desc, on, locked] of rows) {
        const r = card({ name: title, layout: "HORIZONTAL", w: 896, pad: 16, align: "SPACE_BETWEEN", crossAlign: "CENTER", fill: COLORS.surfaceSub });
        const left = frame({ name: "Info", layout: "VERTICAL", gap: 3, w: 740 });
        const tRow = frame({ name: "TRow", layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER" });
        tRow.appendChild(text(title, "title", { color: COLORS.ink }));
        if (locked)
          tRow.appendChild(badge("Enforced default", "teal", false, true));
        left.appendChild(tRow);
        left.appendChild(text(desc, "caption", { color: COLORS.inkSecondary, width: 720 }));
        r.appendChild(left);
        r.appendChild(toggle(on, locked));
        body.appendChild(r);
      }
      const back = button("Back", "secondary", { h: 40 });
      const next = button("Confirm Defaults & Pick Camera", "primary", { h: 40, iconNode: icon("chevron-right", COLORS.white, 15) });
      footer.appendChild(back);
      footer.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: back, targetKey: "onb-02", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "onb-04", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, body, footer } = buildOnboardingShell(ctx, {
        name: `${UVI_PREFIX} 04 — Onboarding 04 — Camera Selection`,
        screenKey: "onb-04",
        stepIndex: 4,
        totalSteps: 5,
        title: "Choose Your First Camera Source",
        subtitle: "UVI never activates a camera silently. Choose a device or load a deterministic replay clip to test safely first.",
        x: 3 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Sources", layout: "HORIZONTAL", w: 896, gap: 16 });
      const sources = [
        ["builtin", "Built-in Camera", "FaceTime HD · Browser MediaDevices", true],
        ["usb", "USB Webcam", "External UVC · up to 1080p / 30 FPS", false],
        ["replay", "Replay Video Clip", "Deterministic test source (labelled)", false]
      ];
      for (const [k, t, d, sel] of sources) {
        const sc = card({
          name: t,
          w: 288,
          pad: 20,
          gap: 10,
          fill: sel ? COLORS.tealSoft : COLORS.surface,
          stroke: sel ? COLORS.teal : COLORS.border,
          crossAlign: "CENTER"
        });
        sc.appendChild(importSvg(cameraHardwareSvg(k, 88), t, 88, 66));
        sc.appendChild(text(t, "title", { color: COLORS.ink }));
        sc.appendChild(text(d, "caption", { color: COLORS.inkSecondary, align: "CENTER", width: 240 }));
        sc.appendChild(badge(sel ? "Selected" : "Select source", sel ? "teal" : "neutral", sel, true));
        grid.appendChild(sc);
      }
      body.appendChild(grid);
      const perm = card({ name: "Permission Explanation", layout: "HORIZONTAL", w: 896, pad: 14, gap: 12, fill: COLORS.infoSoft, stroke: COLORS.infoBorder, crossAlign: "CENTER" });
      perm.appendChild(icon("info", COLORS.info, 18));
      perm.appendChild(text("Your browser will display an explicit permission prompt. Clicking Stop All immediately releases camera tracks so the indicator LED turns off.", "caption", { color: "#1B529E", width: 790 }));
      body.appendChild(perm);
      const back = button("Back", "secondary", { h: 40 });
      const next = button("Grant Permission & Continue", "primary", { h: 40, iconNode: icon("camera", COLORS.white, 15) });
      footer.appendChild(back);
      footer.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: back, targetKey: "onb-03", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "onb-05", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, body, footer } = buildOnboardingShell(ctx, {
        name: `${UVI_PREFIX} 05 — Onboarding 05 — Starter Modules & Ready`,
        screenKey: "onb-05",
        stepIndex: 5,
        totalSteps: 5,
        title: "Enable Starter Modules & Launch Studio",
        subtitle: "Start with a light balanced pack so your live preview remains responsive. Additional models can be added later.",
        x: 4 * DESK_STEP_X,
        y
      });
      const mGrid = frame({ name: "Starter Modules", layout: "HORIZONTAL", w: 896, gap: 14, wrap: true });
      for (const [t, desc, on, status] of [
        ["Human Detection & Tracking", "Anonymous temp tracks + count", true, "Recommended"],
        ["Hands & Finger Counting", "21-pt landmarks + gestures", true, "Recommended"],
        ["Pose & Posture", "Observable joint angles (approx.)", false, "Optional"],
        ["Common Objects", "Laptop, cup, chair + zones", false, "Optional"]
      ]) {
        const mc = card({ name: t, layout: "HORIZONTAL", w: 441, pad: 16, align: "SPACE_BETWEEN", crossAlign: "CENTER", fill: on ? COLORS.tealSoft : COLORS.surfaceSub, stroke: on ? COLORS.tealTint : COLORS.border });
        const info = frame({ name: "Info", layout: "VERTICAL", gap: 3, w: 340 });
        info.appendChild(text(t, "title", { color: COLORS.ink }));
        info.appendChild(text(desc, "caption", { color: COLORS.inkSecondary }));
        info.appendChild(badge(status, on ? "teal" : "neutral", false, true));
        mc.appendChild(info);
        mc.appendChild(toggle(on));
        mGrid.appendChild(mc);
      }
      body.appendChild(mGrid);
      const ready = card({ name: "Ready Summary", layout: "HORIZONTAL", w: 896, pad: 16, fill: COLORS.limeSoft, stroke: COLORS.limeBorder, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const rl = frame({ name: "RL", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
      rl.appendChild(icon("check", COLORS.limeDark, 20));
      rl.appendChild(text("Balanced profile selected · Local-only · Zero cloud calls", "bodySemi", { color: "#4B6B16" }));
      ready.appendChild(rl);
      ready.appendChild(badge("Ready to Open", "lime", false, true));
      body.appendChild(ready);
      const back = button("Back", "secondary", { h: 40 });
      const open = button("Open Overview Dashboard", "primary", { h: 40, iconNode: icon("overview", COLORS.white, 15) });
      footer.appendChild(back);
      footer.appendChild(open);
      ctx.pendingLinks.push({ sourceNode: back, targetKey: "onb-04", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: open, targetKey: "overview", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    y += DESK_STEP_Y;
    await ctx.yieldStep("Page 01: Overview & Live Studio (8 screens)");
    startSection("B — Overview & Live Studio");
    y = placeRowBanner(ctx, "B · Overview & Live Studio (8 Screens)", "Journey B: Overview Dashboard + Live Studio active states (Default, Expanded, Intelligence Panel, Event Selected) and honest non-live states (Paused, Overloaded, Unavailable).", "JOURNEY B · 8 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 06 — Overview Dashboard`,
        screenKey: "overview",
        pageGroup: "p01",
        activeNav: "overview",
        headerTitle: "Overview Dashboard",
        headerSubtitle: "Universal Visual Intelligence · Local Studio Summary",
        headerStatusText: "Local Runtime · Ready",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0 * DESK_STEP_X,
        y
      });
      const hero = frame({
        name: "Studio Hero",
        layout: "HORIZONTAL",
        w: contentW,
        pad: [22, 26],
        fill: COLORS.forest,
        radius: RADIUS.x2,
        align: "SPACE_BETWEEN",
        crossAlign: "CENTER"
      });
      const hl = frame({ name: "Hero Left", layout: "VERTICAL", gap: 6, w: 660 });
      hl.appendChild(badge("Local-First · 127.0.0.1:4310", "dark", true, true));
      hl.appendChild(text("Universal Visual Intelligence Studio", "headingLG", { color: COLORS.white }));
      hl.appendChild(text("1 camera configured, 2 perception modules ready. Raw video is not saved by default.", "body", { color: COLORS.forestMuted, width: 620 }));
      hero.appendChild(hl);
      const hr = frame({ name: "Hero Actions", layout: "HORIZONTAL", gap: 10 });
      const startBtn = button("Open Live Studio", "primary", { h: 42, iconNode: icon("live", COLORS.white, 16) });
      const camBtn = button("Camera Setup", "secondary", { h: 42, iconNode: icon("camera", COLORS.ink, 16) });
      hr.appendChild(camBtn);
      hr.appendChild(startBtn);
      hero.appendChild(hr);
      content.appendChild(hero);
      ctx.pendingLinks.push({ sourceNode: startBtn, targetKey: "live-default", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: camBtn, targetKey: "cam-setup", navigation: "NAVIGATE" });
      const kpiRow = frame({ name: "KPI Row", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const kw = Math.floor((contentW - 48) / 4);
      kpiRow.appendChild(kpiCard("Connected Cameras", "1 / 1", "Built-in HD ready", kw, { badgeLabel: "Local", tone: "teal" }));
      kpiRow.appendChild(kpiCard("Enabled Modules", "2", "Human + Hands active", kw, { badgeLabel: "Balanced", tone: "lime" }));
      kpiRow.appendChild(kpiCard("Confirmed Events (1h)", "18", "Temporal validated · Sample", kw, { badgeLabel: "Sample", tone: "warning", spark: [2, 5, 4, 7, 6, 8, 9] }));
      kpiRow.appendChild(kpiCard("Host Memory Used", "3.2 GB", "CPU 18% · Sample data", kw, { badgeLabel: "Healthy", tone: "teal", spark: [2.8, 3, 3.1, 3.2, 3.1, 3.2] }));
      content.appendChild(kpiRow);
      const mid = frame({ name: "Mid Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const leftCol = frame({ name: "Left", layout: "VERTICAL", w: 690, gap: 16 });
      const modCard = card({ name: "Enabled Modules", w: 690, pad: 18, gap: 12 });
      const mh = frame({ name: "MH", layout: "HORIZONTAL", w: 654, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      mh.appendChild(text("Intelligence Modules", "title", { color: COLORS.ink }));
      const viewAllMod = button("View All 6 Modules", "ghost", { h: 28 });
      mh.appendChild(viewAllMod);
      modCard.appendChild(mh);
      ctx.pendingLinks.push({ sourceNode: viewAllMod, targetKey: "mod-catalogue", navigation: "NAVIGATE" });
      const mWrap = frame({ name: "Mod Grid", layout: "HORIZONTAL", w: 654, gap: 10, wrap: true });
      for (const [label, st, ic, on, key] of [
        ["Human", "Ready", "user-track", true, "mod-human"],
        ["Hands", "Ready", "hand", true, "mod-hands"],
        ["Pose", "Off", "pose", false, "mod-pose"],
        ["Motion", "Off", "motion", false, "mod-motion"],
        ["Objects", "Off", "object-box", false, "mod-object"],
        ["Environment", "Off", "environment", false, "mod-environment"]
      ]) {
        const tile = frame({ name: label, layout: "VERTICAL", w: 100, pad: 10, gap: 6, fill: on ? COLORS.tealSoft : COLORS.surfaceSub, stroke: on ? COLORS.tealTint : COLORS.border, radius: RADIUS.lg, crossAlign: "CENTER" });
        tile.appendChild(icon(ic, on ? COLORS.teal : COLORS.inkMuted, 20));
        tile.appendChild(text(label, "micro", { color: COLORS.ink }));
        tile.appendChild(badge(st, on ? "teal" : "neutral", on, true));
        mWrap.appendChild(tile);
        ctx.pendingLinks.push({ sourceNode: tile, targetKey: key, navigation: "NAVIGATE" });
      }
      modCard.appendChild(mWrap);
      leftCol.appendChild(modCard);
      const evCard = card({ name: "Recent Confirmed Events", w: 690, pad: 18, gap: 10 });
      const eh = frame({ name: "EH", layout: "HORIZONTAL", w: 654, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      eh.appendChild(text("Recent Confirmed Events (Sample data)", "title", { color: COLORS.ink }));
      const evBtn = button("Open Timeline", "ghost", { h: 28 });
      eh.appendChild(evBtn);
      evCard.appendChild(eh);
      ctx.pendingLinks.push({ sourceNode: evBtn, targetKey: "events-timeline", navigation: "NAVIGATE" });
      evCard.appendChild(simpleTable(["Event", "Category", "Track", "Time"], [274, 120, 150, 110], [
        ["Open palm held (1.4s)", badge("Gesture", "lime", false, true), "Person 01 (temp)", "14:02:18"],
        ["Entered Zone A", badge("Human", "teal", false, true), "Person 01 (temp)", "14:01:44"],
        ["3 fingers shown (0.9s)", badge("Gesture", "lime", false, true), "Person 01 (temp)", "13:59:12"],
        ["Desk movement settled", badge("Motion", "info", false, true), "Person 01 (temp)", "13:56:04"]
      ], "Recent Events Table"));
      leftCol.appendChild(evCard);
      mid.appendChild(leftCol);
      const rightCol = frame({ name: "Right", layout: "VERTICAL", w: contentW - 706, gap: 16 });
      const sess = card({ name: "Last Camera Session", w: contentW - 706, pad: 16, gap: 10 });
      sess.appendChild(text("Last Camera Session", "title", { color: COLORS.ink }));
      sess.appendChild(buildCameraStage({ w: contentW - 738, h: 210, scene: "studio", showPersonBox: true, showHand: true, statusText: "Session Ended", statusTone: "neutral", metaText: "1920×1080 · 30 FPS" }));
      sess.appendChild(text("Camera 1 (Built-in HD) · Ephemeral preview · No frames saved", "caption", { color: COLORS.inkMuted, width: contentW - 738 }));
      rightCol.appendChild(sess);
      const res = card({ name: "Resource Summary", w: contentW - 706, pad: 16, gap: 10 });
      res.appendChild(text("Local Resource Summary (Sample data)", "title", { color: COLORS.ink }));
      for (const [lbl, val, pct, col] of [
        ["CPU Load", "18%", 18, COLORS.teal],
        ["GPU / Metal", "34%", 34, COLORS.limeDark],
        ["Unified RAM", "3.2 / 16 GB", 20, COLORS.info]
      ]) {
        const rr = frame({ name: lbl, layout: "VERTICAL", gap: 4, w: contentW - 738 });
        const rt = frame({ name: "Top", layout: "HORIZONTAL", w: contentW - 738, align: "SPACE_BETWEEN" });
        rt.appendChild(text(lbl, "caption", { color: COLORS.inkSecondary }));
        rt.appendChild(text(val, "captionMedium", { color: COLORS.ink }));
        rr.appendChild(rt);
        rr.appendChild(progressBar(pct, contentW - 738, col, 7));
        res.appendChild(rr);
      }
      rightCol.appendChild(res);
      mid.appendChild(rightCol);
      content.appendChild(mid);
      page.appendChild(artboard);
    }
    const buildLiveActive = (key, title, col, rowOffset, variant) => {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} ${title}`,
        screenKey: key,
        pageGroup: "p01",
        activeNav: "live",
        headerTitle: "Live Studio",
        headerSubtitle: "Built-in Camera · 1920×1080 · Ephemeral Local Stream",
        headerStatusText: "LIVE · Streaming",
        headerStatusTone: "live",
        showSampleBadge: true,
        x: col * DESK_STEP_X,
        y: y + rowOffset * DESK_STEP_Y
      });
      content.appendChild(liveStateStrip(ctx, key, contentW));
      const bodyRow = frame({ name: "Studio Body", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const stageW = variant === "expanded" ? contentW : 790;
      const stageH = variant === "expanded" ? 560 : 456;
      const stageCol = frame({ name: "Stage Column", layout: "VERTICAL", w: stageW, gap: 12 });
      stageCol.appendChild(buildCameraStage({
        w: stageW,
        h: stageH,
        scene: "studio",
        showPersonBox: true,
        showHand: true,
        showPose: variant === "panel",
        showObjects: variant === "panel" || variant === "event-selected",
        showZone: true,
        showTrajectory: variant === "panel",
        showEventMarker: variant === "event-selected" || variant === "default",
        statusText: "LIVE · Local Only",
        statusTone: "live",
        metaText: "30 FPS preview · 14 FPS infer"
      }));
      const bar = card({ name: "Stage Controls", layout: "HORIZONTAL", w: stageW, pad: [12, 16], align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const bLeft = frame({ name: "Metrics", layout: "HORIZONTAL", gap: 16, crossAlign: "CENTER" });
      bLeft.appendChild(text("Preview: 30 FPS", "captionMedium", { color: COLORS.ink }));
      bLeft.appendChild(text("Analysis: 14.2 FPS", "captionMedium", { color: COLORS.tealDeep }));
      bLeft.appendChild(text("Queue: 1/4", "caption", { color: COLORS.inkMuted }));
      bLeft.appendChild(text("Dropped: 0", "caption", { color: COLORS.inkMuted }));
      bar.appendChild(bLeft);
      const bRight = frame({ name: "Controls", layout: "HORIZONTAL", gap: 8 });
      const expBtn = button(variant === "expanded" ? "Show Feed" : "Expand", "secondary", { h: 32, iconNode: icon("expand", COLORS.ink, 13) });
      const aiBtn = button("Ask AI", "tealSoft", { h: 32, iconNode: icon("sparkles", COLORS.tealDeep, 13) });
      bRight.appendChild(expBtn);
      bRight.appendChild(aiBtn);
      bar.appendChild(bRight);
      ctx.pendingLinks.push({ sourceNode: expBtn, targetKey: variant === "expanded" ? "live-default" : "live-expanded", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: aiBtn, targetKey: "ai-companion", navigation: "NAVIGATE" });
      stageCol.appendChild(bar);
      if (variant !== "expanded") {
        const tl = card({ name: "Live Observation Bar", w: stageW, pad: 14, gap: 8 });
        const th = frame({ name: "TH", layout: "HORIZONTAL", w: stageW - 28, align: "SPACE_BETWEEN" });
        th.appendChild(text("Temporal Event Strip (last 60s · Sample data)", "captionMedium", { color: COLORS.ink }));
        th.appendChild(text(ANON_TRACK_NOTE, "micro", { color: COLORS.inkMuted }));
        tl.appendChild(th);
        const strip = frame({ name: "Bars", layout: "HORIZONTAL", w: stageW - 28, gap: 4 });
        const colors = [COLORS.surfaceMuted, COLORS.teal, COLORS.teal, COLORS.surfaceMuted, COLORS.lime, COLORS.lime, COLORS.surfaceMuted, COLORS.info, COLORS.surfaceMuted, COLORS.teal, COLORS.lime, COLORS.surfaceMuted];
        for (let i = 0;i < 36; i++) {
          strip.appendChild(rect(`Seg ${i}`, Math.floor((stageW - 28 - 35 * 4) / 36), 18, colors[i % colors.length], 3));
        }
        tl.appendChild(strip);
        const chips = frame({ name: "Chips", layout: "HORIZONTAL", gap: 10 });
        chips.appendChild(badge("1 Person (temp)", "teal", true, true));
        chips.appendChild(badge("5 Fingers (R)", "lime", true, true));
        chips.appendChild(badge("Sitting-like (approx.)", "info", false, true));
        chips.appendChild(badge("2 Objects", "warning", false, true));
        tl.appendChild(chips);
        stageCol.appendChild(tl);
      }
      bodyRow.appendChild(stageCol);
      if (variant !== "expanded") {
        const sideW = contentW - stageW - 16;
        const side = card({ name: "Live Intelligence Panel", w: sideW, h: 634, pad: 16, gap: 12 });
        const sHead = frame({ name: "SH", layout: "HORIZONTAL", w: sideW - 32, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        sHead.appendChild(text(variant === "event-selected" ? "Selected Event Evidence" : variant === "panel" ? "Intelligence Inspector" : "Live Intelligence Feed", "title", { color: COLORS.ink }));
        sHead.appendChild(badge("Sample", "warning", false, true));
        side.appendChild(sHead);
        if (variant === "event-selected") {
          side.appendChild(badge("CONFIRMED · Open Palm Held", "teal", true));
          side.appendChild(text("Observed for 1.4s across frames #1821–#1842 on Built-in Camera (temp track Person 01).", "caption", { color: COLORS.inkSecondary, width: sideW - 32 }));
          side.appendChild(divider(sideW - 32));
          for (const [k, v] of [
            ["Category", "Hands & Gestures"],
            ["Finger Count", "5 (Right hand · smoothed)"],
            ["Model / Ver.", "MediaPipe Hand Landmarker v1"],
            ["Rule Debounce", "Min 6 frames · Cooldown 2.0s"],
            ["Raw Image", "Not persisted (ephemeral)"],
            ["Track Scope", "Session-local · expires on stop"]
          ]) {
            const kv = frame({ name: k, layout: "HORIZONTAL", w: sideW - 32, align: "SPACE_BETWEEN" });
            kv.appendChild(text(k, "micro", { color: COLORS.inkMuted }));
            kv.appendChild(text(v, "captionMedium", { color: COLORS.ink }));
            side.appendChild(kv);
          }
          const evBtn = button("Open Evidence Details", "primary", { w: sideW - 32, h: 36 });
          side.appendChild(evBtn);
          ctx.pendingLinks.push({ sourceNode: evBtn, targetKey: "event-evidence", navigation: "NAVIGATE" });
        } else if (variant === "panel") {
          side.appendChild(text("Active Modules & Tracks", "captionMedium", { color: COLORS.inkSecondary }));
          for (const [lbl, val, on] of [
            ["Human Detection", "1 track (Person 01)", true],
            ["Hands & Gestures", "5 fingers (R)", true],
            ["Pose Estimation", "Sitting-like (approx.)", true],
            ["Object Detection", "laptop, cup", true]
          ]) {
            const row = frame({ name: lbl, layout: "HORIZONTAL", w: sideW - 32, pad: [8, 10], fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.md, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
            const rl = frame({ name: "RL", layout: "VERTICAL", gap: 1 });
            rl.appendChild(text(lbl, "captionMedium", { color: COLORS.ink }));
            rl.appendChild(text(val, "micro", { color: COLORS.inkMuted }));
            row.appendChild(rl);
            row.appendChild(toggle(on));
            side.appendChild(row);
          }
          side.appendChild(divider(sideW - 32));
          side.appendChild(text("Overlay Legend", "captionMedium", { color: COLORS.inkSecondary }));
          side.appendChild(text(`• Teal: Temp person track
• Lime: 21-pt hand landmarks
• Blue: Pose skeleton
• Amber: Object boxes`, "caption", { color: COLORS.inkMuted, width: sideW - 32 }));
        } else {
          const events = [
            ["Open palm held (1.4s)", "Person 01 · Right hand · f#1842", "CONFIRMED", "teal"],
            ["Entered Zone A", "Desk entry · 0.8s debounce", "CONFIRMED", "teal"],
            ["Hand near cup", "Spatial overlap · intent unknown", "OBSERVING", "warning"],
            ["3 fingers shown", "Smoothed gesture · f#1790", "RESOLVED", "neutral"]
          ];
          for (const [t, d, st, tone] of events) {
            const ec = frame({ name: t, layout: "VERTICAL", w: sideW - 32, pad: 12, gap: 4, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg });
            const et = frame({ name: "ET", layout: "HORIZONTAL", w: sideW - 56, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
            et.appendChild(badge(st, tone, true, true));
            et.appendChild(text("Inspect →", "micro", { color: COLORS.tealDeep }));
            ec.appendChild(et);
            ec.appendChild(text(t, "captionMedium", { color: COLORS.ink }));
            ec.appendChild(text(d, "micro", { color: COLORS.inkMuted }));
            side.appendChild(ec);
            ctx.pendingLinks.push({ sourceNode: ec, targetKey: "live-event-selected", navigation: "NAVIGATE" });
          }
          const tlBtn = button("View Full Timeline", "secondary", { w: sideW - 32, h: 34 });
          side.appendChild(tlBtn);
          ctx.pendingLinks.push({ sourceNode: tlBtn, targetKey: "events-timeline", navigation: "NAVIGATE" });
        }
        bodyRow.appendChild(side);
      }
      content.appendChild(bodyRow);
      page.appendChild(artboard);
    };
    buildLiveActive("live-default", "07 — Live Studio — Default", 1, 0, "default");
    buildLiveActive("live-expanded", "08 — Live Studio — Expanded Stage", 2, 0, "expanded");
    buildLiveActive("live-panel", "09 — Live Studio — Intelligence Side Panel", 3, 0, "panel");
    buildLiveActive("live-event-selected", "10 — Live Studio — Event Detail Selected", 0, 1, "event-selected");
    const buildLiveNonActive = (key, title, col, statusLabel, tone, ill, headline, detail, actionLabel, actionTarget, extraRows) => {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} ${title}`,
        screenKey: key,
        pageGroup: "p01",
        activeNav: "live",
        headerTitle: "Live Studio",
        headerSubtitle: "Honest non-active state · Preview & processing status verified",
        headerStatusText: statusLabel,
        headerStatusTone: tone,
        runtimeStatusLabel: tone === "error" ? "Camera Unavailable" : "Processing Throttled / Paused",
        runtimeStatusColor: tone === "error" ? COLORS.error : COLORS.warning,
        x: col * DESK_STEP_X,
        y: y + DESK_STEP_Y
      });
      content.appendChild(liveStateStrip(ctx, key, contentW));
      const stage = card({
        name: "Non-Live Stage",
        w: contentW,
        h: 460,
        fill: tone === "error" ? "#FDF7F7" : "#FDFBF6",
        stroke: tone === "error" ? COLORS.errorBorder : COLORS.warningBorder,
        align: "CENTER",
        crossAlign: "CENTER",
        gap: 14,
        pad: 32
      });
      stage.appendChild(importSvg(emptyStateIllustrationSvg(ill, 96), headline, 96, 96));
      stage.appendChild(badge(statusLabel, tone, true));
      stage.appendChild(text(headline, "headingMD", { color: COLORS.ink, align: "CENTER" }));
      stage.appendChild(text(detail, "body", { color: COLORS.inkSecondary, align: "CENTER", width: 580 }));
      const aRow = frame({ name: "Actions", layout: "HORIZONTAL", gap: 12 });
      const prim = button(actionLabel, "primary", { h: 40 });
      const sec = button("Open Troubleshooting", "secondary", { h: 40 });
      aRow.appendChild(sec);
      aRow.appendChild(prim);
      stage.appendChild(aRow);
      ctx.pendingLinks.push({ sourceNode: prim, targetKey: actionTarget, navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: sec, targetKey: "cam-setup", navigation: "NAVIGATE" });
      content.appendChild(stage);
      const diagRow = frame({ name: "Diagnostics Row", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const dW = Math.floor((contentW - (extraRows.length - 1) * 16) / extraRows.length);
      for (const [k, v] of extraRows) {
        const dc = card({ name: k, w: dW, pad: 16, gap: 4 });
        dc.appendChild(text(k, "micro", { color: COLORS.inkMuted }));
        dc.appendChild(text(v, "title", { color: COLORS.ink }));
        diagRow.appendChild(dc);
      }
      content.appendChild(diagRow);
      page.appendChild(artboard);
    };
    buildLiveNonActive("live-paused", "11 — Live Studio — Paused / Disconnected", 1, "PAUSED · DISCONNECTED", "warning", "paused", "Stream Paused — Tracks Released", "Camera tracks are stopped and stale overlays were cleared. No video frames are being acquired or analysed. Click Resume Stream to restart explicitly.", "Resume Stream", "live-default", [
      ["Camera Tracks", "Stopped (LED off)"],
      ["Inference Queue", "0 / 4 (flushed)"],
      ["Active Overlays", "Cleared"],
      ["Raw Video Saved", "None"]
    ]);
    buildLiveNonActive("live-overloaded", "12 — Live Studio — Processing Overloaded", 2, "OVERLOADED · THROTTLED", "warning", "offline", "Processing Overloaded — Backpressure Active", "Bounded queue reached 4/4 capacity. Lower-priority Pose & Object modules are temporarily throttled to protect preview responsiveness and host RAM.", "Switch to Low-Resource", "live-default", [
      ["Preview FPS", "28 FPS (protected)"],
      ["Inference FPS", "4.1 FPS (throttled)"],
      ["Dropped Frames", "42 stale dropped"],
      ["Backpressure Policy", "Drop oldest frame"]
    ]);
    buildLiveNonActive("live-unavailable", "13 — Live Studio — Camera Unavailable", 3, "CAMERA UNAVAILABLE", "error", "no-camera", "Selected Camera Is Unavailable", "Built-in Camera could not be opened (busy in another app or disconnected). UVI will not substitute fake footage or show stale detections.", "Switch Camera Source", "cam-setup", [
      ["Last Error", "NotReadableError"],
      ["Retry Status", "Paused (user action)"],
      ["Fallback Replay", "Available in Setup"],
      ["Active Events", "Suspended"]
    ]);
    y += 2 * DESK_STEP_Y;
    await ctx.yieldStep("Page 01: Camera screens (8 screens)");
    startSection("C — Cameras & Multi-Camera");
    y = placeRowBanner(ctx, "C · Cameras (8 Screens)", "Journey C: Camera Setup, Management, Source Details, Camera Test, Permission Dialog & Denied, plus Phase-gated Multi-Camera Grid & Focus (P16).", "JOURNEY C · 8 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 14 — Camera Setup`,
        screenKey: "cam-setup",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Camera Setup",
        headerSubtitle: "Discover local sources, inspect capabilities & grant permission explicitly",
        headerStatusText: "1 Camera Ready",
        headerStatusTone: "teal",
        x: 0 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Setup Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Available Devices", w: 660, pad: 20, gap: 14 });
      const lh = frame({ name: "LH", layout: "HORIZONTAL", w: 620, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      lh.appendChild(text("Discovered Sources", "title", { color: COLORS.ink }));
      lh.appendChild(button("Refresh List", "secondary", { h: 30, iconNode: icon("refresh", COLORS.ink, 13) }));
      left.appendChild(lh);
      for (const [k, t, sub, st, tone, act] of [
        ["builtin", "Built-in Camera (FaceTime HD)", "Browser MediaDevices · 1920×1080 max", "Available", "teal", "Open Test"],
        ["usb", "USB Webcam (UVC External)", "1280×720 · 30 FPS · Not started", "Available", "lime", "Connect"],
        ["replay", "Replay Video Clip (Test)", "Deterministic sample MP4 · Labelled", "Replay", "info", "Load Clip"],
        ["rtsp", "Network / RTSP Camera", "Disabled by default until P16 gate", "Phase-gated", "purple", "Locked (P16)"]
      ]) {
        const row = frame({ name: t, layout: "HORIZONTAL", w: 620, pad: 12, gap: 14, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        const rl = frame({ name: "RL", layout: "HORIZONTAL", gap: 12, crossAlign: "CENTER" });
        rl.appendChild(importSvg(cameraHardwareSvg(k, 58), t, 58, 44));
        const info = frame({ name: "Info", layout: "VERTICAL", gap: 2 });
        info.appendChild(text(t, "bodySemi", { color: COLORS.ink }));
        info.appendChild(text(sub, "micro", { color: COLORS.inkMuted }));
        rl.appendChild(info);
        row.appendChild(rl);
        const rr = frame({ name: "RR", layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER" });
        rr.appendChild(badge(st, tone, true, true));
        const btn = button(act, k === "rtsp" ? "ghost" : "primary", { h: 30, disabled: k === "rtsp" });
        rr.appendChild(btn);
        row.appendChild(rr);
        left.appendChild(row);
        if (k === "builtin")
          ctx.pendingLinks.push({ sourceNode: btn, targetKey: "cam-test", navigation: "NAVIGATE" });
        if (k === "usb")
          ctx.pendingLinks.push({ sourceNode: btn, targetKey: "cam-perm-dialog", navigation: "NAVIGATE" });
      }
      grid.appendChild(left);
      const right = card({ name: "Preview & Constraints", w: contentW - 676, pad: 20, gap: 12 });
      right.appendChild(text("Negotiated Preview", "title", { color: COLORS.ink }));
      right.appendChild(buildCameraStage({ w: contentW - 716, h: 250, scene: "studio", statusText: "Preview Standby", statusTone: "neutral", metaText: "Ideal 1080p @ 30 FPS" }));
      right.appendChild(inputField("1920 × 1080 (ideal)", contentW - 716, { label: "Requested Resolution" }));
      right.appendChild(inputField("30 FPS (ideal)", contentW - 716, { label: "Requested Frame Rate" }));
      const acts = frame({ name: "Acts", layout: "HORIZONTAL", w: contentW - 716, gap: 10 });
      const mgmt = button("Manage All", "secondary", { h: 38 });
      const test = button("Run Camera Test", "primary", { h: 38 });
      acts.appendChild(mgmt);
      acts.appendChild(test);
      right.appendChild(acts);
      ctx.pendingLinks.push({ sourceNode: mgmt, targetKey: "cam-management", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: test, targetKey: "cam-test", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      const note = card({ name: "Privacy Banner", layout: "HORIZONTAL", w: contentW, pad: 14, gap: 10, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: "CENTER" });
      note.appendChild(icon("shield", COLORS.teal, 16));
      note.appendChild(text("Device IDs are browser-scoped and may rotate across sessions. UVI never saves raw video or enables cameras without user action.", "caption", { color: COLORS.tealDeep, width: contentW - 60 }));
      content.appendChild(note);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 15 — Camera Management`,
        screenKey: "cam-management",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Camera Management",
        headerSubtitle: "Independent camera sessions, health metrics & teardown state",
        headerStatusText: "Single-Camera Active",
        headerStatusTone: "teal",
        x: 1 * DESK_STEP_X,
        y
      });
      const topAct = frame({ name: "Actions", layout: "HORIZONTAL", w: contentW, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      topAct.appendChild(text("Configured Sources (Sample data)", "title", { color: COLORS.ink }));
      const aBtns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 10 });
      const multiBtn = button("Multi-Camera Grid (P16)", "tealSoft", { h: 36 });
      const addBtn = button("Add Source", "primary", { h: 36 });
      aBtns.appendChild(multiBtn);
      aBtns.appendChild(addBtn);
      topAct.appendChild(aBtns);
      content.appendChild(topAct);
      ctx.pendingLinks.push({ sourceNode: multiBtn, targetKey: "cam-multi", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: addBtn, targetKey: "cam-setup", navigation: "NAVIGATE" });
      const tbl = simpleTable(["Source", "Type", "Negotiated", "Session State", "Health", "Action"], [250, 140, 180, 160, 210, 212], [
        ["Built-in Camera", "MediaDevices", "1920×1080 · 30 FPS", badge("Standby", "teal", true, true), "0 drops · Last OK 2m ago", button("Inspect", "secondary", { h: 28 })],
        ["USB Webcam (Desk)", "MediaDevices", "1280×720 · 30 FPS", badge("Disconnected", "neutral", false, true), "Awaiting permission", button("Grant", "secondary", { h: 28 })],
        ["Replay — Hand Test", "Replay File", "1280×720 · 25 FPS", badge("Replay Ready", "info", true, true), "Deterministic SHA verified", button("Open", "secondary", { h: 28 })],
        ["RTSP Lobby Feed", "Network (P16)", "Disabled", badge("Phase-gated", "purple", false, true), "Licence check pending", button("Locked", "ghost", { h: 28, disabled: true })]
      ], "Camera Inventory");
      content.appendChild(tbl);
      const detBtn = button("Open Camera Source Details →", "primary", { h: 38 });
      content.appendChild(detBtn);
      ctx.pendingLinks.push({ sourceNode: detBtn, targetKey: "cam-details", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 16 — Camera Source Details`,
        screenKey: "cam-details",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Camera Source Details",
        headerSubtitle: "Built-in Camera (FaceTime HD) · Session-isolated adapter",
        headerStatusText: "Available",
        headerStatusTone: "teal",
        x: 2 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Specs", w: 560, pad: 20, gap: 10 });
      left.appendChild(text("Observed MediaTrackSettings", "title", { color: COLORS.ink }));
      for (const [k, v] of [
        ["Adapter", "BrowserCameraAdapter (getUserMedia)"],
        ["Width × Height", "1920 × 1080 px (negotiated)"],
        ["Frame Rate", "30.0 FPS (hardware ceiling)"],
        ["Mirror Preview", "Enabled (display only; coords unmirrored)"],
        ["Audio Track", "Disabled (video-only capture)"],
        ["Reconnect Policy", "Exponential backoff (max 3 attempts)"],
        ["Recording", "Off · Raw Video Not Saved by Default"]
      ]) {
        const r = frame({ name: k, layout: "HORIZONTAL", w: 520, align: "SPACE_BETWEEN" });
        r.appendChild(text(k, "caption", { color: COLORS.inkMuted }));
        r.appendChild(text(v, "captionMedium", { color: COLORS.ink }));
        left.appendChild(r);
        left.appendChild(divider(520));
      }
      grid.appendChild(left);
      const right = card({ name: "Preview & Controls", w: contentW - 576, pad: 20, gap: 12 });
      right.appendChild(buildCameraStage({ w: contentW - 616, h: 290, scene: "studio", statusText: "Standby", statusTone: "neutral", metaText: "No active tracks" }));
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 10 });
      const testBtn = button("Run Diagnostics Test", "primary", { h: 36 });
      const studioBtn = button("Open in Live Studio", "secondary", { h: 36 });
      btns.appendChild(testBtn);
      btns.appendChild(studioBtn);
      right.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: testBtn, targetKey: "cam-test", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: studioBtn, targetKey: "live-default", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 17 — Camera Test`,
        screenKey: "cam-test",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Camera Test",
        headerSubtitle: "Verify stream stability, negotiated FPS & lighting visibility before starting analysis",
        headerStatusText: "Test Passed",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 3 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Test Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Test Preview", w: 690, pad: 18, gap: 12 });
      left.appendChild(buildCameraStage({ w: 654, h: 368, scene: "studio", statusText: "TEST STREAM · Local", statusTone: "teal", metaText: "29.8 FPS · 1920×1080" }));
      const act = frame({ name: "Acts", layout: "HORIZONTAL", w: 654, align: "SPACE_BETWEEN" });
      act.appendChild(button("Stop Test & Release LED", "danger", { h: 36 }));
      const launch = button("Launch Live Studio", "primary", { h: 36 });
      act.appendChild(launch);
      left.appendChild(act);
      ctx.pendingLinks.push({ sourceNode: launch, targetKey: "live-default", navigation: "NAVIGATE" });
      grid.appendChild(left);
      const right = card({ name: "Checklist", w: contentW - 706, pad: 18, gap: 12 });
      right.appendChild(text("Diagnostic Checks (Sample data)", "title", { color: COLORS.ink }));
      for (const [k, v, tone] of [
        ["Permission granted", "OK", "live"],
        ["Resolution negotiated", "1920×1080", "teal"],
        ["Frame cadence", "29.8 FPS", "teal"],
        ["Lighting / visibility", "Good daylight", "lime"],
        ["Dropped frames (10s)", "0 drops", "teal"],
        ["Track teardown test", "Verified", "teal"]
      ]) {
        const r = frame({ name: k, layout: "HORIZONTAL", w: contentW - 742, pad: [10, 12], fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.md, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        r.appendChild(text(k, "captionMedium", { color: COLORS.ink }));
        r.appendChild(badge(v, tone, true, true));
        right.appendChild(r);
      }
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 18 — Camera Permission Dialog`,
        screenKey: "cam-perm-dialog",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Camera Permission Request",
        headerSubtitle: "Explicit browser permission required before opening any video stream",
        headerStatusText: "Awaiting Permission",
        headerStatusTone: "info",
        x: 0 * DESK_STEP_X,
        y: y + DESK_STEP_Y
      });
      const wrap = frame({ name: "Modal Center", layout: "VERTICAL", w: contentW, h: 720, align: "CENTER", crossAlign: "CENTER" });
      const modal = card({ name: "Permission Modal", w: 560, pad: 28, gap: 16, shadow: "drawer", crossAlign: "CENTER" });
      modal.appendChild(importSvg(emptyStateIllustrationSvg("permission", 80), "Permission", 80, 80));
      modal.appendChild(text("Allow Camera Access for Local Studio?", "headingMD", { color: COLORS.ink, align: "CENTER" }));
      modal.appendChild(text("UVI requests video-only access from your selected camera. Frames stay on this device (127.0.0.1) and are never saved unless you explicitly export a snapshot.", "body", { color: COLORS.inkSecondary, align: "CENTER", width: 480 }));
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 12 });
      const deny = button("Simulate Denied", "secondary", { h: 40 });
      const allow = button("Allow Camera", "primary", { h: 40 });
      btns.appendChild(deny);
      btns.appendChild(allow);
      modal.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: deny, targetKey: "cam-perm-denied", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: allow, targetKey: "cam-test", navigation: "NAVIGATE" });
      wrap.appendChild(modal);
      content.appendChild(wrap);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 19 — Camera Permission Denied`,
        screenKey: "cam-perm-denied",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Camera Permission Denied",
        headerSubtitle: "No camera tracks opened · Recovery steps available below",
        headerStatusText: "PERMISSION DENIED",
        headerStatusTone: "error",
        runtimeStatusLabel: "Camera Access Blocked",
        runtimeStatusColor: COLORS.error,
        x: 1 * DESK_STEP_X,
        y: y + DESK_STEP_Y
      });
      const st = card({ name: "Denied Card", w: contentW, pad: 28, gap: 16, fill: COLORS.errorSoft, stroke: COLORS.errorBorder, align: "CENTER", crossAlign: "CENTER" });
      st.appendChild(importSvg(emptyStateIllustrationSvg("no-camera", 88), "Denied", 88, 88));
      st.appendChild(badge("PERMISSION DENIED · NotAllowedError", "error", true));
      st.appendChild(text("Browser Blocked Camera Access", "headingMD", { color: "#962824", align: "CENTER" }));
      st.appendChild(text('To enable live capture, open your browser site settings for localhost and change Camera to "Allow". You can also explore UVI right now using a deterministic Replay clip.', "body", { color: "#7D2320", align: "CENTER", width: 620 }));
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 12 });
      const retry = button("Retry Permission Prompt", "primary", { h: 40 });
      const replay = button("Use Replay Clip Instead", "secondary", { h: 40 });
      btns.appendChild(replay);
      btns.appendChild(retry);
      st.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: retry, targetKey: "cam-perm-dialog", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: replay, targetKey: "cam-setup", navigation: "NAVIGATE" });
      content.appendChild(st);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 20 — Multi-Camera Grid & Focus (Phase-gated P16)`,
        screenKey: "cam-multi",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Multi-Camera Grid & Focus",
        headerSubtitle: "Independent sessions · Zero cross-camera person re-identification",
        headerStatusText: "Phase-gated · P16",
        headerStatusTone: "purple",
        showSampleBadge: true,
        x: 2 * DESK_STEP_X,
        y: y + DESK_STEP_Y
      });
      const gate = card({ name: "Phase Gate Banner", layout: "HORIZONTAL", w: contentW, pad: 12, gap: 10, fill: COLORS.purpleSoft, stroke: COLORS.purpleBorder, crossAlign: "CENTER" });
      gate.appendChild(badge("PHASE-GATED · P16", "purple", true, true));
      gate.appendChild(text("Preview concept only. Multi-camera RTSP & concurrent session limits require P16 hardware benchmarks and codec licence review.", "caption", { color: "#4F3E94", width: contentW - 340 }));
      const toFocusBtn = button("Switch to Focus View →", "secondary", { h: 30 });
      gate.appendChild(toFocusBtn);
      ctx.pendingLinks.push({ sourceNode: toFocusBtn, targetKey: "cam-multi-focus", navigation: "NAVIGATE" });
      content.appendChild(gate);
      const grid = frame({ name: "2x2 Grid", layout: "HORIZONTAL", w: contentW, gap: 16, wrap: true });
      const cw = Math.floor((contentW - 16) / 2);
      const cams = [
        ["studio", "Cam 1 · Desk Studio (Session A)", "1080p · 30 FPS · Independent track space", "teal"],
        ["living", "Cam 2 · Living Room (Session B)", "720p · 25 FPS · Independent track space", "teal"],
        ["workshop", "Cam 3 · Workshop Bench (P16 RTSP)", "Standby · Licence review required", "neutral"],
        ["lowlight", "Cam 4 · Low-Light Test (Replay)", "Visibility caution · 20 FPS", "warning"]
      ];
      for (const [sc, label, meta, tone] of cams) {
        const cc = card({ name: label, w: cw, pad: 10, gap: 8 });
        cc.appendChild(buildCameraStage({ w: cw - 20, h: 256, scene: sc, showPersonBox: sc === "studio" || sc === "living", statusText: tone === "neutral" ? "Standby (P16)" : tone === "warning" ? "Low Light" : "Session Sample", statusTone: tone === "teal" ? "neutral" : tone, metaText: sc === "studio" ? "Track A-01" : sc === "living" ? "Track B-01" : undefined }));
        const row = frame({ name: "R", layout: "HORIZONTAL", w: cw - 20, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        row.appendChild(text(label, "captionMedium", { color: COLORS.ink }));
        row.appendChild(text(meta, "micro", { color: COLORS.inkMuted }));
        cc.appendChild(row);
        grid.appendChild(cc);
      }
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 21 — Multi-Camera Focus View (Phase-gated P16)`,
        screenKey: "cam-multi-focus",
        pageGroup: "p01",
        activeNav: "cameras",
        headerTitle: "Multi-Camera Focus View",
        headerSubtitle: "Single focused session stage + isolated filmstrip tiles (no cross-camera re-ID)",
        headerStatusText: "Phase-gated · P16",
        headerStatusTone: "purple",
        showSampleBadge: true,
        x: 3 * DESK_STEP_X,
        y: y + DESK_STEP_Y
      });
      const gate = card({ name: "Focus Gate Banner", layout: "HORIZONTAL", w: contentW, pad: 12, gap: 10, fill: COLORS.purpleSoft, stroke: COLORS.purpleBorder, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const gL = frame({ name: "GL", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
      gL.appendChild(badge("PHASE-GATED · P16", "purple", true, true));
      gL.appendChild(text("Focus concept only. Each camera keeps its own temporary session track space.", "caption", { color: "#4F3E94" }));
      gate.appendChild(gL);
      const backGridBtn = button("← Back to 2×2 Grid", "secondary", { h: 30 });
      gate.appendChild(backGridBtn);
      ctx.pendingLinks.push({ sourceNode: backGridBtn, targetKey: "cam-multi", navigation: "NAVIGATE" });
      content.appendChild(gate);
      const layoutRow = frame({ name: "Focus Layout", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const primaryW = 790;
      const focusCard = card({ name: "Focused Camera Stage", w: primaryW, pad: 14, gap: 10 });
      focusCard.appendChild(buildCameraStage({ w: primaryW - 28, h: 468, scene: "studio", showPersonBox: true, showHand: true, showZone: true, statusText: "Session A · Sample", statusTone: "neutral", metaText: "1080p · 30 FPS · Track A-01 (isolated)" }));
      const fMeta = frame({ name: "Focus Meta", layout: "HORIZONTAL", w: primaryW - 28, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      fMeta.appendChild(text("Cam 1 · Desk Studio (Independent Session A)", "title", { color: COLORS.ink }));
      fMeta.appendChild(badge("Isolated Track Space", "teal", true, true));
      focusCard.appendChild(fMeta);
      layoutRow.appendChild(focusCard);
      const stripW = contentW - primaryW - 16;
      const strip = frame({ name: "Other Camera Filmstrip", layout: "VERTICAL", w: stripW, gap: 12 });
      const others = [
        ["living", "Cam 2 · Living Room", "Session B · Standby"],
        ["workshop", "Cam 3 · Workshop Bench", "RTSP · P16 Review"],
        ["lowlight", "Cam 4 · Low-Light Replay", "Visibility Caution"]
      ];
      for (const [sc, lbl, sub] of others) {
        const tc = card({ name: lbl, w: stripW, pad: 10, gap: 6 });
        tc.appendChild(buildCameraStage({ w: stripW - 20, h: 122, scene: sc, statusText: sub, statusTone: sc === "lowlight" ? "warning" : "neutral" }));
        tc.appendChild(text(lbl, "captionMedium", { color: COLORS.ink }));
        strip.appendChild(tc);
      }
      layoutRow.appendChild(strip);
      content.appendChild(layoutRow);
      page.appendChild(artboard);
    }
    y += 2 * DESK_STEP_Y;
    await ctx.yieldStep("Page 01: Intelligence Modules + 6 detail screens");
    startSection("D — Intelligence Modules");
    y = placeRowBanner(ctx, "D · Intelligence Modules (Catalogue + 6 Dedicated Detail Screens)", "Human, Hands & Gestures, Pose & Posture, Motion, Object, and Environment intelligence packs with honest resource cost & limitations.", "MODULES · 7 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 21 — Intelligence Modules Catalogue`,
        screenKey: "mod-catalogue",
        pageGroup: "p01",
        activeNav: "modules",
        headerTitle: "Intelligence Modules",
        headerSubtitle: "Enable only the capabilities you need — balanced resource budgets protect preview FPS",
        headerStatusText: "2 of 6 Active",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0,
        y
      });
      const grid = frame({ name: "Module Grid", layout: "HORIZONTAL", w: contentW, gap: 16, wrap: true });
      const mw = Math.floor((contentW - 16) / 2);
      grid.appendChild(moduleQuickCard(ctx, "Human Intelligence", "Person detection, temporary anonymous tracking, count & zone entry/exit.", "Person Detector (ONNX) · temp track", "~16 ms", "user-track", true, mw, "mod-human"));
      grid.appendChild(moduleQuickCard(ctx, "Hands & Gestures", "21-pt hand landmarks, handedness, finger counting & temporal gestures.", "MediaPipe Hand Landmarker", "~18 ms", "hand", true, mw, "mod-hands"));
      grid.appendChild(moduleQuickCard(ctx, "Pose & Posture", "Body keypoints & approximate observable posture (non-diagnostic).", "MediaPipe Pose Landmarker", "~24 ms", "pose", false, mw, "mod-pose"));
      grid.appendChild(moduleQuickCard(ctx, "Motion Analysis", "Position delta, direction & bounded trajectory trails (camera-rel).", "Temporal Track Buffer (CPU)", "~3 ms", "motion", false, mw, "mod-motion"));
      grid.appendChild(moduleQuickCard(ctx, "Object Intelligence", "Common objects (laptop, cup, chair) & spatial zone relationships.", "Common-Object Detector", "~22 ms", "object-box", false, mw, "mod-object"));
      grid.appendChild(moduleQuickCard(ctx, "Environment Intelligence", "Scene change & lighting/visibility quality indicators only.", "Histogram & Quality Check", "~2 ms", "environment", false, mw, "mod-environment"));
      content.appendChild(grid);
      const budget = card({ name: "Budget Summary", layout: "HORIZONTAL", w: contentW, pad: 16, align: "SPACE_BETWEEN", crossAlign: "CENTER", fill: COLORS.tealSoft, stroke: COLORS.tealTint });
      budget.appendChild(text("Estimated pipeline load: ~34 ms / frame (Balanced profile · 14 FPS analysis target · Sample data)", "captionMedium", { color: COLORS.tealDeep }));
      budget.appendChild(badge("No facial identity / emotion modules", "teal", false, true));
      content.appendChild(budget);
      page.appendChild(artboard);
    }
    const moduleSpecs = [
      {
        key: "mod-human",
        idx: 22,
        title: "Human Intelligence",
        model: "Approved Person Detector + IoU/Kalman Temp Tracker",
        ic: "user-track",
        enabled: true,
        latency: "~16 ms warm (Sample)",
        summary: "Detects visible people and assigns short-lived, random session-scoped track IDs (e.g., Person 01) for counts and zone entry/exit.",
        capabilities: ["Visible person bounding boxes", "Temporary anonymous session IDs", "Zone entry / exit with debounce", "Per-camera count summaries"],
        limits: ["NO facial recognition or face matching", "NO cross-camera person re-identification", "Occlusion can cause temporary ID reset"],
        col: 1,
        rowOff: 0
      },
      {
        key: "mod-hands",
        idx: 23,
        title: "Hands & Gestures",
        model: "MediaPipe Hand Landmarker (21 keypoints)",
        ic: "hand",
        enabled: true,
        latency: "~18 ms warm (Sample)",
        summary: "Extracts 21-point hand skeletons, computes geometric finger counts (left/right & mirror aware), and applies temporal smoothing before emitting gesture events.",
        capabilities: ["21-point hand landmark overlay", "Geometric finger count (0–5)", "Open palm, fist, thumbs-up presets", "6-frame debounce & cooldown"],
        limits: ["Partial occlusion reduces accuracy", "Fast motion blur may drop hand lock", "Check weight licence separately from SDK"],
        col: 2,
        rowOff: 0,
        showSvg: "hand"
      },
      {
        key: "mod-pose",
        idx: 24,
        title: "Pose & Posture",
        model: "MediaPipe Pose Landmarker (conservative labels)",
        ic: "pose",
        enabled: false,
        latency: "~24 ms warm (Sample)",
        summary: "Renders body keypoints and computes joint angles to emit conservative observable posture states with hysteresis.",
        capabilities: ["Joint angle geometry utilities", "Standing-like / sitting-like / arms-raised", "Privacy toggle to omit face landmarks", "Temporal hysteresis windows"],
        limits: ["Non-medical, non-diagnostic only", "No emotion, intent or health inference", "Camera angle impacts angle thresholds"],
        col: 3,
        rowOff: 0,
        showSvg: "pose"
      },
      {
        key: "mod-motion",
        idx: 25,
        title: "Motion Analysis",
        model: "Bounded Per-Track Temporal Buffer (CPU)",
        ic: "motion",
        enabled: false,
        latency: "~3 ms / frame (Sample)",
        summary: "Tracks centroid displacement, direction, and bounded motion trajectories inside a single camera view.",
        capabilities: ["Trajectory trails (max 120 samples)", "Direction & dwell time measurement", "Movement transition events", "Camera-relative pixel velocity"],
        limits: ["Never displays m/s without calibration", "Interrupted tracks reset buffer", "Fall-like patterns are non-diagnostic"],
        col: 0,
        rowOff: 1
      },
      {
        key: "mod-object",
        idx: 26,
        title: "Object Intelligence",
        model: "Common-Object Detector (selected classes)",
        ic: "object-box",
        enabled: false,
        latency: "~22 ms warm (Sample)",
        summary: "Detects selected everyday objects (laptop, cup, chair, backpack) and measures spatial relationships such as hand-near-object.",
        capabilities: ["Bounding boxes with uncalibrated score", "Temporary object tracking", "Inside / near zone predicates", "Hand-approaching-object geometry"],
        limits: ["Limited class list (no broad scene claims)", "Clutter & small scale reduce recall", "Does not infer user intent"],
        col: 1,
        rowOff: 1
      },
      {
        key: "mod-environment",
        idx: 27,
        title: "Environment Intelligence",
        model: "Histogram Lighting & Scene-Change Check",
        ic: "environment",
        enabled: false,
        latency: "~2 ms / frame (Sample)",
        summary: "Monitors observable scene changes, frame blur, and lighting/visibility quality so users know when detector quality may degrade.",
        capabilities: ["Low-light & glare warning flags", "Scene change / camera bump alerts", "Frame sharpness indicator", "Feeds quality badge in Live Studio"],
        limits: ["Observable image metrics only", "Not an atmospheric/hazard sensor", "Threshold tuning may vary per webcam"],
        col: 2,
        rowOff: 1
      }
    ];
    for (const ms of moduleSpecs) {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} ${ms.idx} — Module Detail — ${ms.title}`,
        screenKey: ms.key,
        pageGroup: "p01",
        activeNav: "modules",
        headerTitle: ms.title,
        headerSubtitle: ms.model,
        headerStatusText: ms.enabled ? "Enabled · Ready" : "Disabled",
        headerStatusTone: ms.enabled ? "teal" : "neutral",
        showSampleBadge: true,
        x: ms.col * DESK_STEP_X,
        y: y + ms.rowOff * DESK_STEP_Y
      });
      const top = frame({ name: "Top Row", layout: "HORIZONTAL", w: contentW, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const backBtn = button("← Back to Modules", "secondary", { h: 34 });
      top.appendChild(backBtn);
      const rBtns = frame({ name: "RB", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
      rBtns.appendChild(text(ms.enabled ? "Module Enabled" : "Module Disabled", "captionMedium", { color: COLORS.inkSecondary }));
      rBtns.appendChild(toggle(ms.enabled));
      top.appendChild(rBtns);
      content.appendChild(top);
      ctx.pendingLinks.push({ sourceNode: backBtn, targetKey: "mod-catalogue", navigation: "NAVIGATE" });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Overview", w: 690, pad: 20, gap: 14 });
      left.appendChild(text("Overview & Live Parameters", "title", { color: COLORS.ink }));
      left.appendChild(text(ms.summary, "body", { color: COLORS.inkSecondary, width: 650 }));
      if (ms.showSvg === "hand") {
        const box = frame({ name: "Spec", layout: "HORIZONTAL", w: 650, pad: 16, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, gap: 20, crossAlign: "CENTER" });
        box.appendChild(importSvg(handLandmarksSvg(116), "Hand Spec", 116, 116));
        box.appendChild(text("21 landmark nodes rendered as editable vector overlay. Finger count uses vector-angle geometry with left/right mirror awareness.", "caption", { color: COLORS.inkSecondary, width: 470 }));
        left.appendChild(box);
      } else if (ms.showSvg === "pose") {
        const box = frame({ name: "Spec", layout: "HORIZONTAL", w: 650, pad: 16, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, gap: 20, crossAlign: "CENTER" });
        box.appendChild(importSvg(poseSkeletonSvg(96), "Pose Spec", 96, 113));
        box.appendChild(text("Conservative posture classification using joint angles + temporal hysteresis. Face landmarks can be toggled off independently.", "caption", { color: COLORS.inkSecondary, width: 490 }));
        left.appendChild(box);
      } else {
        left.appendChild(buildCameraStage({ w: 650, h: 260, scene: "studio", showPersonBox: ms.key === "mod-human", showTrajectory: ms.key === "mod-motion", showObjects: ms.key === "mod-object", showZone: true, statusText: "Module Preview", statusTone: "teal" }));
      }
      left.appendChild(text("Observed Capabilities", "captionMedium", { color: COLORS.ink }));
      for (const c of ms.capabilities) {
        left.appendChild(text(`✓  ${c}`, "caption", { color: COLORS.inkSecondary }));
      }
      grid.appendChild(left);
      const right = frame({ name: "Right", layout: "VERTICAL", w: contentW - 706, gap: 16 });
      const cfg = card({ name: "Config", w: contentW - 706, pad: 18, gap: 10 });
      cfg.appendChild(text("Task Configuration", "title", { color: COLORS.ink }));
      cfg.appendChild(text(`Estimated latency: ${ms.latency}`, "caption", { color: COLORS.tealDeep }));
      cfg.appendChild(inputField("0.55 (uncalibrated score)", contentW - 742, { label: "Confidence Threshold" }));
      cfg.appendChild(inputField("10 FPS (sampled)", contentW - 742, { label: "Sampling Rate" }));
      cfg.appendChild(inputField("2.0 seconds", contentW - 742, { label: "Event Cooldown" }));
      right.appendChild(cfg);
      const lim = card({ name: "Limitations", w: contentW - 706, pad: 18, gap: 8, fill: COLORS.warningSoft, stroke: COLORS.warningBorder });
      lim.appendChild(text("Known Limitations & Boundaries", "captionMedium", { color: "#8B520A" }));
      for (const l of ms.limits) {
        lim.appendChild(text(`• ${l}`, "caption", { color: "#8B520A", width: contentW - 742 }));
      }
      right.appendChild(lim);
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    y += 2 * DESK_STEP_Y;
    await ctx.yieldStep("Page 01: Events, Evidence & AI Companion (5 screens)");
    startSection("E — Events & AI Companion");
    y = placeRowBanner(ctx, "E · Events, Evidence & AI Companion (5 Screens)", "Journey D: Events & Timeline, Event Details Drawer, Event Evidence Details, AI Companion Workspace & Evidence-Grounded Conversation.", "JOURNEY D · 5 SCREENS", y, 5);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 28 — Events & Timeline`,
        screenKey: "events-timeline",
        pageGroup: "p01",
        activeNav: "events",
        headerTitle: "Events & Timeline",
        headerSubtitle: "Validated events separated from transient frame detections",
        headerStatusText: "Metadata Only",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0,
        y
      });
      const filterBar = frame({ name: "Filters", layout: "HORIZONTAL", w: contentW, gap: 10, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const tabs = frame({ name: "Tabs", layout: "HORIZONTAL", gap: 6 });
      for (const [lbl, on] of [["All", true], ["Human", false], ["Gesture", false], ["Pose", false], ["Motion", false], ["Object", false]]) {
        const tb = frame({ name: lbl, layout: "HORIZONTAL", pad: [6, 12], fill: on ? COLORS.teal : COLORS.surface, stroke: on ? COLORS.teal : COLORS.border, radius: RADIUS.md });
        tb.appendChild(text(lbl, "micro", { color: on ? COLORS.white : COLORS.inkSecondary }));
        tabs.appendChild(tb);
      }
      filterBar.appendChild(tabs);
      filterBar.appendChild(inputField("Search events…", 260));
      content.appendChild(filterBar);
      const tbl = simpleTable(["Event", "Lifecycle", "Category", "Track", "Frames", "Timestamp"], [270, 150, 130, 180, 170, 252], [
        ["Open palm held (1.4s)", badge("CONFIRMED", "teal", true, true), "Gesture", "Person 01 (temp)", "f#1821–#1842", "14:02:18.400 UTC"],
        ["Entered Zone A", badge("CONFIRMED", "teal", true, true), "Human", "Person 01 (temp)", "f#1740–#1760", "14:01:44.120 UTC"],
        ["Hand near cup", badge("OBSERVING", "warning", true, true), "Interaction", "Person 01 (temp)", "f#1840–…", "14:02:19.050 UTC"],
        ["3 fingers shown (0.9s)", badge("RESOLVED", "lime", false, true), "Gesture", "Person 01 (temp)", "f#1612–#1634", "13:59:12.880 UTC"],
        ["Posture transition", badge("EXPIRED", "neutral", false, true), "Pose", "Person 01 (temp)", "f#1410–#1448", "13:54:03.210 UTC"]
      ], "Event Timeline Table");
      content.appendChild(tbl);
      const acts = frame({ name: "Acts", layout: "HORIZONTAL", gap: 10 });
      const drw = button("Open Details Drawer", "primary", { h: 36 });
      const ev = button("Open Evidence Details", "secondary", { h: 36 });
      const ai = button("Ask AI About Selected Event", "tealSoft", { h: 36, iconNode: icon("sparkles", COLORS.tealDeep, 14) });
      acts.appendChild(drw);
      acts.appendChild(ev);
      acts.appendChild(ai);
      content.appendChild(acts);
      ctx.pendingLinks.push({ sourceNode: drw, targetKey: "event-drawer", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: ev, targetKey: "event-evidence", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: ai, targetKey: "ai-companion", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 29 — Event Details Drawer`,
        screenKey: "event-drawer",
        pageGroup: "p01",
        activeNav: "events",
        headerTitle: "Events & Timeline",
        headerSubtitle: "Slide-over detail drawer inspecting a confirmed event",
        headerStatusText: "1 Selected",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 1 * DESK_STEP_X,
        y
      });
      const row = frame({ name: "Split", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const list = card({ name: "List", w: 690, pad: 16, gap: 10 });
      list.appendChild(text("Confirmed Events (dimmed behind drawer)", "captionMedium", { color: COLORS.inkMuted }));
      for (const [t, tm, sel] of [
        ["Open palm held (1.4s · Right hand)", "14:02:18", true],
        ["Entered Zone A (Desk Entry)", "14:01:44", false],
        ["3 fingers shown (0.9s · Right hand)", "13:59:12", false]
      ]) {
        const it = frame({ name: t, layout: "HORIZONTAL", w: 658, pad: 14, fill: sel ? COLORS.tealSoft : COLORS.surfaceSub, stroke: sel ? COLORS.teal : COLORS.border, radius: RADIUS.lg, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        it.appendChild(text(t, sel ? "bodySemi" : "body", { color: COLORS.ink }));
        it.appendChild(text(tm, "micro", { color: COLORS.inkMuted }));
        list.appendChild(it);
      }
      row.appendChild(list);
      const drawer = card({ name: "Event Details Drawer", w: contentW - 706, pad: 20, gap: 12, shadow: "drawer" });
      const dh = frame({ name: "DH", layout: "HORIZONTAL", w: contentW - 746, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      dh.appendChild(badge("CONFIRMED", "teal", true));
      const close = button("Close", "ghost", { h: 28 });
      dh.appendChild(close);
      drawer.appendChild(dh);
      ctx.pendingLinks.push({ sourceNode: close, targetKey: "events-timeline", navigation: "NAVIGATE" });
      drawer.appendChild(text("Open palm held (1.4s)", "headingSM", { color: COLORS.ink }));
      drawer.appendChild(buildCameraStage({ w: contentW - 746, h: 210, scene: "studio", showHand: true, showPersonBox: true, statusText: "Snapshot Optional · Not Saved", statusTone: "neutral" }));
      for (const [k, v] of [
        ["Event ID", "evt_01J9G4K8..."],
        ["Session Track", "Person 01 (expires on stop)"],
        ["Source Frames", "f#1821 → f#1842 (21 frames)"],
        ["Model / Rule", "HandLandmarker v1 / rule-palm-v2"],
        ["Uncalibrated Score", "0.88 median (task-specific)"]
      ]) {
        const kv = frame({ name: k, layout: "HORIZONTAL", w: contentW - 746, align: "SPACE_BETWEEN" });
        kv.appendChild(text(k, "micro", { color: COLORS.inkMuted }));
        kv.appendChild(text(v, "captionMedium", { color: COLORS.ink }));
        drawer.appendChild(kv);
      }
      const evBtn = button("Inspect Full Evidence →", "primary", { w: contentW - 746, h: 36 });
      drawer.appendChild(evBtn);
      ctx.pendingLinks.push({ sourceNode: evBtn, targetKey: "event-evidence", navigation: "NAVIGATE" });
      row.appendChild(drawer);
      content.appendChild(row);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 30 — Event Evidence Details`,
        screenKey: "event-evidence",
        pageGroup: "p01",
        activeNav: "events",
        headerTitle: "Event Evidence Details",
        headerSubtitle: "Provenance chain from raw frame IDs → observations → confirmed event",
        headerStatusText: "Traceable",
        headerStatusTone: "info",
        showSampleBadge: true,
        x: 2 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Provenance", w: 690, pad: 20, gap: 12 });
      left.appendChild(text("Temporal Validation Trace (evt_01J9G4K8)", "title", { color: COLORS.ink }));
      left.appendChild(simpleTable(["Stage", "Frame / Time", "Value", "Rule Check"], [150, 160, 190, 150], [
        ["DETECTED", "f#1821 · 14:02:17.0", "5 fingers (R) · 0.84", "Above 0.55"],
        ["OBSERVING", "f#1826 · 14:02:17.3", "6 consecutive frames", "Window met"],
        ["CONFIRMED", "f#1842 · 14:02:18.4", "Held 1.4s · stable", "Cooldown OK"],
        ["MEDIA POLICY", "Ephemeral RAM", "No JPEG persisted", "Default policy"]
      ], "Evidence Trace"));
      left.appendChild(buildOverlayLegend(650));
      grid.appendChild(left);
      const right = card({ name: "Evidence JSON Packet", w: contentW - 706, pad: 20, gap: 10 });
      right.appendChild(text("Structured Event Packet (no raw frames)", "title", { color: COLORS.ink }));
      const code = frame({ name: "Code Box", layout: "VERTICAL", w: contentW - 746, pad: 14, fill: COLORS.forest, radius: RADIUS.lg });
      code.appendChild(text(`{
  "schema": "uvi.event.v1",
  "id": "evt_01J9G4K8",
  "type": "gesture.open_palm",
  "state": "CONFIRMED",
  "camera": "builtin-01",
  "track": "temp_person_01",
  "frames": [1821, 1842],
  "duration_ms": 1400,
  "raw_media_saved": false,
  "model": "mediapipe.hand.v1"
}`, "mono", { color: COLORS.lime, width: contentW - 774 }));
      right.appendChild(code);
      const aiBtn = button("Send Evidence Packet to AI Companion", "primary", { w: contentW - 746, h: 38 });
      right.appendChild(aiBtn);
      ctx.pendingLinks.push({ sourceNode: aiBtn, targetKey: "ai-companion", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 32 — AI Companion — Workspace & Suggested Prompts`,
        screenKey: "ai-workspace",
        pageGroup: "p01",
        activeNav: "ai",
        headerTitle: "AI Companion — Workspace",
        headerSubtitle: "Local VLM explainer over selected evidence — ask grounded questions without cloud inference",
        headerStatusText: "Local Model · Ready",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 3 * DESK_STEP_X,
        y
      });
      const heroCard = card({ name: "Workspace Hero", w: contentW, pad: 24, gap: 14, fill: COLORS.surface });
      const hh = frame({ name: "Hero Head", layout: "HORIZONTAL", w: contentW - 48, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const hhL = frame({ name: "HL", layout: "HORIZONTAL", gap: 12, crossAlign: "CENTER" });
      const icBox = frame({ name: "AI Icon", layout: "HORIZONTAL", w: 42, h: 42, fill: COLORS.tealSoft, radius: RADIUS.lg, align: "CENTER", crossAlign: "CENTER" });
      icBox.appendChild(icon("sparkles", COLORS.teal, 20));
      hhL.appendChild(icBox);
      const ht = frame({ name: "HT", layout: "VERTICAL", gap: 2 });
      ht.appendChild(text("Ask About Observable Visual Evidence", "headingMD", { color: COLORS.ink }));
      ht.appendChild(text("Answers strictly separate Observed facts, Evidence references, and Uncertainty & limits.", "caption", { color: COLORS.inkMuted }));
      hhL.appendChild(ht);
      hh.appendChild(hhL);
      hh.appendChild(badge("Local Loopback · Zero Cloud", "teal", true));
      heroCard.appendChild(hh);
      const promptsGrid = frame({ name: "Suggested Prompts", layout: "HORIZONTAL", w: contentW - 48, gap: 12, wrap: true });
      const pw = Math.floor((contentW - 60) / 2);
      const prompts = [
        ["What is visible in the current camera?", "Summarize active anonymous person tracks and visible objects."],
        ["How many temporary tracks are active?", "Return current session count and zone occupancy snapshot."],
        ["Describe the last confirmed event", "Cite event ID, timestamp, module provenance & frame numbers."],
        ["What changed recently in Zone A?", "Compare recent confirmed entries/exits in the configured ROI."]
      ];
      for (const [q, sub] of prompts) {
        const pc = card({ name: q, w: pw, pad: 14, gap: 6, fill: COLORS.surfaceSub, stroke: COLORS.border });
        pc.appendChild(text(q, "bodySemi", { color: COLORS.ink }));
        pc.appendChild(text(sub, "caption", { color: COLORS.inkMuted, width: pw - 28 }));
        const askP = button("Ask This Question →", "secondary", { h: 30 });
        pc.appendChild(askP);
        ctx.pendingLinks.push({ sourceNode: askP, targetKey: "ai-companion", navigation: "NAVIGATE" });
        promptsGrid.appendChild(pc);
      }
      heroCard.appendChild(promptsGrid);
      const compRow = frame({ name: "Composer Row", layout: "HORIZONTAL", w: contentW - 48, gap: 10, crossAlign: "CENTER" });
      compRow.appendChild(inputField("Ask about observed facts, counts, gestures, or recent confirmed events…", contentW - 210));
      const askNow = button("Open Conversation", "primary", { w: 150, h: 38 });
      compRow.appendChild(askNow);
      ctx.pendingLinks.push({ sourceNode: askNow, targetKey: "ai-companion", navigation: "NAVIGATE" });
      heroCard.appendChild(compRow);
      content.appendChild(heroCard);
      const policy = card({ name: "Grounded Guardrail", layout: "HORIZONTAL", w: contentW, pad: 14, gap: 10, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: "CENTER" });
      policy.appendChild(icon("shield", COLORS.teal, 16));
      policy.appendChild(text("Policy: Local AI cannot infer emotion, mood, intent, identity, demographics, or medical states. Frames leave memory only if you explicitly attach evidence.", "caption", { color: COLORS.tealDeep, width: contentW - 60 }));
      content.appendChild(policy);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 33 — AI Companion — Evidence References`,
        screenKey: "ai-companion",
        pageGroup: "p01",
        activeNav: "ai",
        headerTitle: "AI Companion",
        headerSubtitle: "Local VLM explainer over selected evidence — never invents detections or infers emotion/intent",
        headerStatusText: "Grounded · Local Only",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 4 * DESK_STEP_X,
        y
      });
      const grid = frame({ name: "Chat Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const chat = card({ name: "Conversation", w: 760, h: 820, pad: 20, gap: 14, align: "SPACE_BETWEEN" });
      const msgs = frame({ name: "Messages", layout: "VERTICAL", w: 720, gap: 14 });
      const uq = frame({ name: "User Q", layout: "HORIZONTAL", w: 720, align: "MAX" });
      const ub = frame({ name: "Bubble", layout: "HORIZONTAL", pad: [12, 16], fill: COLORS.teal, radius: RADIUS.xl });
      ub.appendChild(text("How many people are visible and what happened in the last confirmed event?", "body", { color: COLORS.white, width: 460 }));
      uq.appendChild(ub);
      msgs.appendChild(uq);
      const ab = card({ name: "AI Response Card", w: 640, pad: 16, gap: 10, fill: COLORS.surfaceSub, stroke: COLORS.border });
      const aHead = frame({ name: "AH", layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER" });
      aHead.appendChild(icon("sparkles", COLORS.teal, 16));
      aHead.appendChild(text("AI Interpretation · Local Explainer (not detector source of truth)", "captionMedium", { color: COLORS.tealDeep }));
      ab.appendChild(aHead);
      const sections = [
        ["Observed facts", "One anonymous person track (Person 01) is visible inside Zone A with a right hand open palm held for 1.4 seconds (5 fingers detected).", COLORS.tealSoft],
        ["Evidence references", "evt_01J9G4K8 · frames #1821–#1842 · Built-in Camera · MediaPipe Hand Landmarker v1 · 14:02:18 UTC.", COLORS.infoSoft],
        ["Uncertainty & limits", "Not enough visual evidence to determine intent, mood, or identity. Only observable hand geometry and track count are reported.", COLORS.warningSoft]
      ];
      for (const [hdr, bodyTxt, bg] of sections) {
        const box = frame({ name: hdr, layout: "VERTICAL", w: 608, pad: 10, gap: 3, fill: bg, radius: RADIUS.md });
        box.appendChild(text(hdr.toUpperCase(), "micro", { color: COLORS.ink }));
        box.appendChild(text(bodyTxt, "caption", { color: COLORS.inkSecondary, width: 588 }));
        ab.appendChild(box);
      }
      msgs.appendChild(ab);
      const uq2 = frame({ name: "User Q2", layout: "HORIZONTAL", w: 720, align: "MAX" });
      const ub2 = frame({ name: "Bubble 2", layout: "HORIZONTAL", pad: [10, 14], fill: COLORS.teal, radius: RADIUS.xl });
      ub2.appendChild(text("What is behind the closed door off-camera?", "body", { color: COLORS.white }));
      uq2.appendChild(ub2);
      msgs.appendChild(uq2);
      const abst = card({ name: "Abstention", w: 540, pad: 12, gap: 4, fill: COLORS.warningSoft, stroke: COLORS.warningBorder });
      abst.appendChild(text("ABSTENTION · Insufficient Evidence", "micro", { color: "#8B520A" }));
      abst.appendChild(text("Not enough visual evidence. That region is outside the current camera field of view.", "caption", { color: "#8B520A", width: 516 }));
      msgs.appendChild(abst);
      chat.appendChild(msgs);
      const composer = frame({ name: "Composer", layout: "HORIZONTAL", w: 720, gap: 10, crossAlign: "CENTER" });
      composer.appendChild(inputField("Ask about observed facts, counts, or recent events…", 610));
      composer.appendChild(button("Send", "primary", { w: 98, h: 38 }));
      chat.appendChild(composer);
      grid.appendChild(chat);
      const evPanel = card({ name: "Attached Evidence", w: contentW - 776, pad: 18, gap: 12 });
      evPanel.appendChild(text("Attached Evidence Packet", "title", { color: COLORS.ink }));
      evPanel.appendChild(buildCameraStage({ w: contentW - 812, h: 196, scene: "studio", showHand: true, showPersonBox: true, statusText: "Selected Still Snapshot", statusTone: "neutral" }));
      evPanel.appendChild(text("Images are NOT stored in chat history unless you explicitly opt in.", "micro", { color: COLORS.inkMuted, width: contentW - 812 }));
      evPanel.appendChild(divider(contentW - 812));
      const backEv = button("Inspect Event Evidence →", "secondary", { w: contentW - 812, h: 34 });
      evPanel.appendChild(backEv);
      ctx.pendingLinks.push({ sourceNode: backEv, targetKey: "event-evidence", navigation: "NAVIGATE" });
      grid.appendChild(evPanel);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    y += DESK_STEP_Y;
    await ctx.yieldStep("Page 01: Responsive web viewports (4 screens)");
    startSection("F — Responsive Web Viewports");
    y = placeRowBanner(ctx, "F · Responsive Web Viewports (1024px & 768px)", "Web application responsive breakpoints — narrow desktop icon rail (1024px) & tablet web layout (768px). No native mobile app.", "WEB RESPONSIVE · 4 SCREENS", y, 3);
    {
      const ab = frame({ name: `${UVI_PREFIX} 34 — Responsive — Live Studio (1024px Web)`, layout: "HORIZONTAL", x: 0, y, w: LAYOUT.narrowW, h: LAYOUT.desktopH, fill: COLORS.canvas, clip: true, shadow: "float" });
      const rail = frame({ name: "Icon Rail (68px)", layout: "VERTICAL", w: 68, h: LAYOUT.desktopH, fill: COLORS.forest, pad: [18, 12], gap: 14, crossAlign: "CENTER" });
      rail.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 30), "Mark", 30, 30));
      rail.appendChild(divider(40, COLORS.forestBorder));
      for (const ic of ["overview", "live", "camera", "layers", "timeline", "sparkles", "shield", "settings"]) {
        const btn = frame({ name: ic, layout: "HORIZONTAL", w: 42, h: 42, fill: ic === "live" ? COLORS.teal : null, radius: RADIUS.md, align: "CENTER", crossAlign: "CENTER" });
        btn.appendChild(icon(ic, ic === "live" ? COLORS.white : COLORS.forestMuted, 18));
        rail.appendChild(btn);
      }
      ab.appendChild(rail);
      const col = frame({ name: "Main", layout: "VERTICAL", w: LAYOUT.narrowW - 68, h: LAYOUT.desktopH });
      const hdr = frame({ name: "Header", layout: "HORIZONTAL", w: LAYOUT.narrowW - 68, h: 64, pad: [0, 20], fill: COLORS.surface, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const hl = frame({ name: "HL", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
      hl.appendChild(text("Live Studio · 1024px Web", "title", { color: COLORS.ink }));
      hl.appendChild(badge("LIVE", "live", true, true));
      hdr.appendChild(hl);
      hdr.appendChild(button("Stop All", "danger", { h: 32 }));
      col.appendChild(hdr);
      col.appendChild(divider(LAYOUT.narrowW - 68));
      const body = frame({ name: "Body", layout: "VERTICAL", w: LAYOUT.narrowW - 68, pad: 20, gap: 16 });
      body.appendChild(buildCameraStage({ w: LAYOUT.narrowW - 108, h: 510, scene: "studio", showPersonBox: true, showHand: true, showEventMarker: true, statusText: "LIVE · Narrow Web", statusTone: "live", metaText: "30 FPS preview · 14 FPS infer" }));
      const feed = card({ name: "Stacked Feed", w: LAYOUT.narrowW - 108, pad: 16, gap: 10 });
      feed.appendChild(text("Recent Confirmed Events (Sample data)", "title", { color: COLORS.ink }));
      feed.appendChild(text(`• 14:02:18 — Open palm held (1.4s · Person 01 temp track)
• 14:01:44 — Entered Zone A (Desk Entry · f#1740)`, "caption", { color: COLORS.inkSecondary, width: LAYOUT.narrowW - 140 }));
      body.appendChild(feed);
      col.appendChild(body);
      ab.appendChild(col);
      ctx.screens.set("resp-1024", ab);
      ctx.stats.screenCount++;
      page.appendChild(ab);
    }
    {
      const ab = frame({ name: `${UVI_PREFIX} 35 — Responsive — Overview (1024px Web)`, layout: "HORIZONTAL", x: LAYOUT.narrowW + COL_GAP, y, w: LAYOUT.narrowW, h: LAYOUT.desktopH, fill: COLORS.canvas, clip: true, shadow: "float" });
      const rail = frame({ name: "Icon Rail (68px)", layout: "VERTICAL", w: 68, h: LAYOUT.desktopH, fill: COLORS.forest, pad: [18, 12], gap: 14, crossAlign: "CENTER" });
      rail.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 30), "Mark", 30, 30));
      rail.appendChild(divider(40, COLORS.forestBorder));
      for (const ic of ["overview", "live", "camera", "layers", "timeline", "sparkles", "shield", "settings"]) {
        const btn = frame({ name: ic, layout: "HORIZONTAL", w: 42, h: 42, fill: ic === "overview" ? COLORS.teal : null, radius: RADIUS.md, align: "CENTER", crossAlign: "CENTER" });
        btn.appendChild(icon(ic, ic === "overview" ? COLORS.white : COLORS.forestMuted, 18));
        rail.appendChild(btn);
      }
      ab.appendChild(rail);
      const col = frame({ name: "Main", layout: "VERTICAL", w: LAYOUT.narrowW - 68, h: LAYOUT.desktopH });
      const hdr = frame({ name: "Header", layout: "HORIZONTAL", w: LAYOUT.narrowW - 68, h: 64, pad: [0, 20], fill: COLORS.surface, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      hdr.appendChild(text("Overview · 1024px Web", "title", { color: COLORS.ink }));
      hdr.appendChild(badge("Local Runtime Ready", "teal", true, true));
      col.appendChild(hdr);
      col.appendChild(divider(LAYOUT.narrowW - 68));
      const body = frame({ name: "Body", layout: "VERTICAL", w: LAYOUT.narrowW - 68, pad: 20, gap: 16 });
      const kpiR = frame({ name: "KPIs", layout: "HORIZONTAL", w: LAYOUT.narrowW - 108, gap: 12 });
      kpiR.appendChild(kpiCard("Cameras", "1 / 1", "Local HD ready", 296, { badgeLabel: "Local", tone: "teal" }));
      kpiR.appendChild(kpiCard("Modules", "2 on", "Human + Hands", 296, { badgeLabel: "Balanced", tone: "lime" }));
      kpiR.appendChild(kpiCard("Events (1h)", "18", "Sample data", 296, { badgeLabel: "Sample", tone: "warning" }));
      body.appendChild(kpiR);
      body.appendChild(buildCameraStage({ w: LAYOUT.narrowW - 108, h: 400, scene: "studio", showPersonBox: true, showHand: true, statusText: "Last Session Preview", statusTone: "neutral", metaText: "1024px web viewport" }));
      col.appendChild(body);
      ab.appendChild(col);
      ctx.screens.set("resp-overview-1024", ab);
      ctx.stats.screenCount++;
      page.appendChild(ab);
    }
    {
      const ab = frame({ name: `${UVI_PREFIX} 36 — Responsive — Live Studio (768px Tablet Web)`, layout: "VERTICAL", x: 2 * (LAYOUT.narrowW + COL_GAP), y, w: LAYOUT.tabletW, h: LAYOUT.tabletH, fill: COLORS.canvas, clip: true, shadow: "float" });
      const hdr = frame({ name: "Top Bar", layout: "HORIZONTAL", w: LAYOUT.tabletW, h: 64, pad: [0, 18], fill: COLORS.forest, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const hl = frame({ name: "HL", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
      hl.appendChild(icon("menu", COLORS.white, 20));
      hl.appendChild(importSvg(uviMarkSvg(COLORS.teal, COLORS.lime, COLORS.white, 26), "Mark", 26, 26));
      hl.appendChild(text("UVI · Live Studio", "title", { color: COLORS.white }));
      hdr.appendChild(hl);
      const hr = frame({ name: "HR", layout: "HORIZONTAL", gap: 8, crossAlign: "CENTER" });
      hr.appendChild(badge("LIVE", "live", true, true));
      hr.appendChild(button("Stop", "danger", { h: 30 }));
      hdr.appendChild(hr);
      ab.appendChild(hdr);
      const body = frame({ name: "Body", layout: "VERTICAL", w: LAYOUT.tabletW, pad: 20, gap: 16 });
      body.appendChild(buildCameraStage({ w: 728, h: 410, scene: "studio", showPersonBox: true, showHand: true, statusText: "LIVE · Web Tablet", statusTone: "live", metaText: "768px web viewport" }));
      const metrics = frame({ name: "Metrics", layout: "HORIZONTAL", w: 728, gap: 12 });
      metrics.appendChild(kpiCard("Preview", "30 FPS", "Local stream", 234, { badgeLabel: "Sample", tone: "lime" }));
      metrics.appendChild(kpiCard("Analysis", "14 FPS", "2 modules on", 234, { badgeLabel: "Balanced", tone: "teal" }));
      metrics.appendChild(kpiCard("Tracks", "1 temp", "Anonymous", 236, { badgeLabel: "Local", tone: "info" }));
      body.appendChild(metrics);
      const ev = card({ name: "Events", w: 728, pad: 16, gap: 8 });
      ev.appendChild(text("Confirmed Events (Drawer nav collapses above)", "title", { color: COLORS.ink }));
      ev.appendChild(text(`• 14:02:18 — Open palm held (1.4s · f#1842)
• 14:01:44 — Entered Zone A (f#1740)
• Raw video not saved by default (web app only, no native mobile app).`, "caption", { color: COLORS.inkSecondary, width: 696 }));
      body.appendChild(ev);
      body.appendChild(barChart([
        { label: "Human", value: 18, color: COLORS.teal },
        { label: "Hands", value: 32, color: COLORS.lime },
        { label: "Objects", value: 12, color: COLORS.warning }
      ], 728, 110));
      ab.appendChild(body);
      ctx.screens.set("resp-768", ab);
      ctx.stats.screenCount++;
      page.appendChild(ab);
    }
    {
      const ab = frame({ name: `${UVI_PREFIX} 37 — Responsive — Events & AI Companion (768px Tablet Web)`, layout: "VERTICAL", x: 2 * (LAYOUT.narrowW + COL_GAP) + LAYOUT.tabletW + COL_GAP, y, w: LAYOUT.tabletW, h: LAYOUT.tabletH, fill: COLORS.canvas, clip: true, shadow: "float" });
      const hdr = frame({ name: "Top Bar", layout: "HORIZONTAL", w: LAYOUT.tabletW, h: 64, pad: [0, 18], fill: COLORS.forest, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const hl = frame({ name: "HL", layout: "HORIZONTAL", gap: 10, crossAlign: "CENTER" });
      hl.appendChild(icon("menu", COLORS.white, 20));
      hl.appendChild(text("UVI · Events & AI Companion", "title", { color: COLORS.white }));
      hdr.appendChild(hl);
      hdr.appendChild(badge("Local Only", "teal", true, true));
      ab.appendChild(hdr);
      const body = frame({ name: "Body", layout: "VERTICAL", w: LAYOUT.tabletW, pad: 20, gap: 16 });
      const evCard = card({ name: "Events Stack", w: 728, pad: 16, gap: 10 });
      evCard.appendChild(text("Confirmed Events (768px Web · Sample data)", "title", { color: COLORS.ink }));
      evCard.appendChild(text(`• 14:02:18 — Open palm held (1.4s · Person 01 temp track · f#1842)
• 14:01:44 — Entered Zone A (Desk Entry · f#1740)
• 13:58:02 — Sitting-like posture observed (keypoint geometry)`, "caption", { color: COLORS.inkSecondary, width: 696 }));
      body.appendChild(evCard);
      const aiCard = card({ name: "Grounded AI Reply", w: 728, pad: 16, gap: 10 });
      aiCard.appendChild(badge("AI Interpretation · Local Explainer", "teal", true, true));
      const facts = frame({ name: "Facts", layout: "VERTICAL", w: 696, pad: 10, gap: 3, fill: COLORS.tealSoft, radius: RADIUS.md });
      facts.appendChild(text("OBSERVED FACTS", "micro", { color: COLORS.ink }));
      facts.appendChild(text("One temporary person track (Person 01) held an open palm for 1.4s inside Zone A.", "caption", { color: COLORS.inkSecondary, width: 676 }));
      aiCard.appendChild(facts);
      const unc = frame({ name: "Uncertainty", layout: "VERTICAL", w: 696, pad: 10, gap: 3, fill: COLORS.warningSoft, radius: RADIUS.md });
      unc.appendChild(text("UNCERTAINTY & LIMITS", "micro", { color: "#8B520A" }));
      unc.appendChild(text("Does not infer identity, mood, or intent. Web application only (no native mobile app).", "caption", { color: "#8B520A", width: 676 }));
      aiCard.appendChild(unc);
      body.appendChild(aiCard);
      ab.appendChild(body);
      ctx.screens.set("resp-events-768", ab);
      ctx.stats.screenCount++;
      page.appendChild(ab);
    }
    endSections();
  }

  // src/plugin/page02.ts
  var COL_GAP2 = LAYOUT.artboardGapX;
  var ROW_GAP2 = LAYOUT.artboardGapY;
  var DESK_STEP_X2 = LAYOUT.desktopW + COL_GAP2;
  var DESK_STEP_Y2 = LAYOUT.desktopH + ROW_GAP2;
  function placeRowBanner2(ctx, title, subtitle, tag, y, cols = 4) {
    const b = makeSectionBanner(title, subtitle, cols * LAYOUT.desktopW + (cols - 1) * COL_GAP2, tag);
    b.x = 0;
    b.y = y;
    ctx.page.appendChild(b);
    return y + Math.max(b.height, 120) + 40;
  }
  async function buildPage02(ctx) {
    const page = ctx.page;
    let y = 0;
    let activeSectionTitle = null;
    let sectionStartIds = new Set;
    const startSection = (title) => {
      if (activeSectionTitle) {
        const added = page.children.filter((c) => !sectionStartIds.has(c.id) && c.type !== "SECTION");
        wrapInSection(page, activeSectionTitle, added, 48);
        y += 140;
      }
      activeSectionTitle = title;
      sectionStartIds = new Set(page.children.map((c) => c.id));
    };
    const endSections = () => {
      if (activeSectionTitle) {
        const added = page.children.filter((c) => !sectionStartIds.has(c.id) && c.type !== "SECTION");
        wrapInSection(page, activeSectionTitle, added, 48);
        activeSectionTitle = null;
      }
    };
    await ctx.yieldStep("Page 02: Experiences (4 screens)");
    startSection("G — Experiences");
    y = placeRowBanner2(ctx, "G · Experiences (4 Screens)", "Journey E (part 1): Opt-in, rate-limited interactive experiences triggered strictly by confirmed events. Instant stop supported.", "JOURNEY E · 4 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 01 — Experiences Gallery`,
        screenKey: "exp-gallery",
        pageGroup: "p02",
        activeNav: "experiences",
        headerTitle: "Experiences Gallery",
        headerSubtitle: "Opt-in interactive studio experiences — visible, reversible & rate-limited",
        headerStatusText: "Opt-In Only",
        headerStatusTone: "lime",
        showSampleBadge: true,
        x: 0,
        y
      });
      const grid = frame({ name: "Exp Grid", layout: "HORIZONTAL", w: contentW, gap: 16, wrap: true });
      const cw = Math.floor((contentW - 16) / 2);
      const exps = [
        ["Gesture Target Game", "Match displayed finger counts (1–5) using validated hand gestures. Rate-limited with instant Stop.", "Hands & Gestures", "lime", "exp-game"],
        ["Overlay Reaction Effects", "Trigger clean geometric rings or subtle lime highlights on confirmed open-palm events.", "Hands / Motion", "teal", "exp-details"],
        ["Local Sound Cue Responder", "Play a gentle local Web Audio chime when Zone A entry is confirmed (muted by default).", "Human / Zones", "info", "exp-details"],
        ["Motion Rhythm Counter", "Count repeated arm-raise or hand-wave intervals from replay or live streams (non-medical).", "Pose / Motion", "warning", "exp-preview"]
      ];
      for (const [title, desc, dep, tone, tgt] of exps) {
        const c = card({ name: title, w: cw, pad: 20, gap: 12 });
        const top = frame({ name: "Top", layout: "HORIZONTAL", w: cw - 40, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        top.appendChild(badge(dep, tone, true, true));
        top.appendChild(toggle(title === "Gesture Target Game"));
        c.appendChild(top);
        c.appendChild(text(title, "headingSM", { color: COLORS.ink }));
        c.appendChild(text(desc, "caption", { color: COLORS.inkSecondary, width: cw - 40 }));
        const foot = frame({ name: "Foot", layout: "HORIZONTAL", w: cw - 40, gap: 10 });
        const openBtn = button("Open Workspace", "primary", { h: 34 });
        const prevBtn = button("Preview Test", "secondary", { h: 34 });
        foot.appendChild(openBtn);
        foot.appendChild(prevBtn);
        c.appendChild(foot);
        ctx.pendingLinks.push({ sourceNode: openBtn, targetKey: tgt, navigation: "NAVIGATE" });
        ctx.pendingLinks.push({ sourceNode: prevBtn, targetKey: "exp-preview", navigation: "NAVIGATE" });
        grid.appendChild(c);
      }
      content.appendChild(grid);
      const policy = card({ name: "Safety Policy", layout: "HORIZONTAL", w: contentW, pad: 14, gap: 10, fill: COLORS.tealSoft, stroke: COLORS.tealTint, crossAlign: "CENTER" });
      policy.appendChild(icon("shield", COLORS.teal, 16));
      policy.appendChild(text("Experiences subscribe ONLY to confirmed events (never raw noisy frames). Humiliating, deceptive, or emotion-inferring modes are excluded by product policy.", "caption", { color: COLORS.tealDeep, width: contentW - 60 }));
      content.appendChild(policy);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 02 — Experience Details`,
        screenKey: "exp-details",
        pageGroup: "p02",
        activeNav: "experiences",
        headerTitle: "Experience Details — Overlay Reaction Effects",
        headerSubtitle: "Subscribes to confirmed gesture.open_palm events with 2.0s cooldown",
        headerStatusText: "Configured",
        headerStatusTone: "teal",
        x: 1 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Details", w: 690, pad: 20, gap: 14 });
      left.appendChild(buildCameraStage({ w: 650, h: 340, scene: "studio", showHand: true, showEventMarker: true, statusText: "Experience Sandbox", statusTone: "teal" }));
      left.appendChild(text(`Trigger: Confirmed gesture.open_palm (min 6 frames, right or left hand).
Reaction: Render a 600ms lime confirmation ring in the camera stage.
Safety: Max 15 triggers / minute circuit breaker.`, "caption", { color: COLORS.inkSecondary, width: 650 }));
      grid.appendChild(left);
      const right = card({ name: "Controls", w: contentW - 706, pad: 20, gap: 12 });
      right.appendChild(text("Experience Controls", "title", { color: COLORS.ink }));
      right.appendChild(inputField("2.0 seconds", contentW - 746, { label: "Cooldown Interval" }));
      right.appendChild(inputField("15 triggers / min", contentW - 746, { label: "Rate Limit" }));
      const sRow = frame({ name: "Sound", layout: "HORIZONTAL", w: contentW - 746, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      sRow.appendChild(text("Optional Local Sound Cue", "captionMedium", { color: COLORS.ink }));
      sRow.appendChild(toggle(false));
      right.appendChild(sRow);
      const launch = button("Launch Preview Test Mode", "primary", { w: contentW - 746, h: 38 });
      right.appendChild(launch);
      ctx.pendingLinks.push({ sourceNode: launch, targetKey: "exp-preview", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 03 — Gesture Game Workspace`,
        screenKey: "exp-game",
        pageGroup: "p02",
        activeNav: "experiences",
        headerTitle: "Gesture Target Game",
        headerSubtitle: "Match target finger counts using validated hand landmarks · Opt-in & reversible",
        headerStatusText: "Game Standby",
        headerStatusTone: "lime",
        showSampleBadge: true,
        x: 2 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Game Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const stageCol = card({ name: "Stage", w: 720, pad: 16, gap: 12 });
      stageCol.appendChild(buildCameraStage({ w: 688, h: 388, scene: "studio", showHand: true, statusText: "Opt-In Challenge · Sample", statusTone: "lime", metaText: "5 fingers matched" }));
      const ctrl = frame({ name: "Ctrl", layout: "HORIZONTAL", w: 688, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      ctrl.appendChild(button("Pause & Stop Game", "danger", { h: 36 }));
      ctrl.appendChild(button("Switch to Replay Test", "secondary", { h: 36 }));
      stageCol.appendChild(ctrl);
      grid.appendChild(stageCol);
      const hud = card({ name: "Challenge HUD", w: contentW - 736, pad: 20, gap: 14, align: "CENTER", crossAlign: "CENTER" });
      hud.appendChild(badge("TARGET GESTURE", "lime", true));
      hud.appendChild(importSvg(emptyStateIllustrationSvg("game", 84), "Target", 84, 84));
      hud.appendChild(text("Show 5 Fingers", "headingLG", { color: COLORS.ink }));
      hud.appendChild(text("Hold steady for 0.8s (debounced)", "caption", { color: COLORS.inkMuted }));
      hud.appendChild(progressBar(75, 280, COLORS.limeDark, 10));
      hud.appendChild(divider(contentW - 776));
      hud.appendChild(text("Session Score: 4 / 5 (Sample data)", "title", { color: COLORS.tealDeep }));
      hud.appendChild(text("No images or scores are uploaded anywhere.", "micro", { color: COLORS.inkMuted }));
      grid.appendChild(hud);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 04 — Experience Preview`,
        screenKey: "exp-preview",
        pageGroup: "p02",
        activeNav: "experiences",
        headerTitle: "Experience Preview & Test Mode",
        headerSubtitle: "Simulate confirmed events against deterministic replay before enabling live",
        headerStatusText: "Test Sandbox",
        headerStatusTone: "info",
        x: 3 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Prev", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Replay Stage", w: 690, pad: 18, gap: 12 });
      left.appendChild(buildCameraStage({ w: 654, h: 368, scene: "studio", showHand: true, showEventMarker: true, statusText: "REPLAY TEST · Synthetic Event", statusTone: "info" }));
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 10 });
      btns.appendChild(button("Fire Test Open Palm", "primary", { h: 34 }));
      btns.appendChild(button("Fire Test Zone Entry", "secondary", { h: 34 }));
      const autoBtn = button("View Automations →", "tealSoft", { h: 34 });
      btns.appendChild(autoBtn);
      left.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: autoBtn, targetKey: "auto-overview", navigation: "NAVIGATE" });
      grid.appendChild(left);
      const log = card({ name: "Dry-Run Log", w: contentW - 706, pad: 18, gap: 10 });
      log.appendChild(text("Simulated Reaction Trace", "title", { color: COLORS.ink }));
      log.appendChild(importSvg(handLandmarksSvg(92), "Hand", 92, 92));
      log.appendChild(text(`• 14:05:01 — Injected gesture.open_palm
• 14:05:01 — Cooldown check: PASS
• 14:05:01 — Triggered local overlay ring
• 14:05:02 — Duplicate within 2.0s: SUPPRESSED`, "caption", { color: COLORS.inkSecondary, width: contentW - 742 }));
      grid.appendChild(log);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    y += DESK_STEP_Y2;
    await ctx.yieldStep("Page 02: Automations (7 screens)");
    startSection("H — Automations");
    y = placeRowBanner2(ctx, "H · Automations (7 Screens)", "Journey E (part 2): Safe local-only rule builder with explicit allowlist, cooldowns, circuit breaker, test mode & execution audit.", "AUTOMATIONS · 7 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 05 — Automation Overview / List`,
        screenKey: "auto-overview",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Automations",
        headerSubtitle: "Event-driven rules restricted to harmless local allowlisted actions",
        headerStatusText: "2 Rules Active",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0,
        y
      });
      const top = frame({ name: "Top", layout: "HORIZONTAL", w: contentW, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      top.appendChild(text("Configured Rules (Sample data)", "title", { color: COLORS.ink }));
      const create = button("+ Create Automation", "primary", { h: 36 });
      top.appendChild(create);
      content.appendChild(top);
      ctx.pendingLinks.push({ sourceNode: create, targetKey: "auto-create", navigation: "NAVIGATE" });
      content.appendChild(simpleTable(["Rule Name", "Trigger Event", "Local Action", "Cooldown", "Status"], [280, 260, 240, 140, 232], [
        ["Desk Focus Chime", "gesture.open_palm (confirmed)", "Local toast + subtle chime", "10 s", badge("Active", "teal", true, true)],
        ["Zone A Counter Log", "zone.entered (Zone A)", "Append local audit record", "5 s", badge("Active", "teal", true, true)],
        ["Low-Light Alert", "env.low_light (sustained)", "Banner caution indicator", "60 s", badge("Paused", "neutral", false, true)],
        ["Loop Test Guard", "action.overlay_ring", "Blocked by recursion check", "—", badge("Rule Error", "error", true, true)]
      ], "Automation Rules Table"));
      const bar = frame({ name: "Bar", layout: "HORIZONTAL", gap: 10 });
      const hBtn = button("Execution History", "secondary", { h: 34 });
      const eBtn = button("Inspect Rule Error", "secondary", { h: 34 });
      bar.appendChild(hBtn);
      bar.appendChild(eBtn);
      content.appendChild(bar);
      ctx.pendingLinks.push({ sourceNode: hBtn, targetKey: "auto-history", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: eBtn, targetKey: "auto-error", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 06 — Create Automation & Trigger Selection`,
        screenKey: "auto-create",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Create Automation · Step 1: Trigger",
        headerSubtitle: "Select a validated event type (raw per-frame detections cannot trigger rules)",
        headerStatusText: "Step 1 of 4",
        headerStatusTone: "info",
        x: 1 * DESK_STEP_X2,
        y
      });
      content.appendChild(inputField("Desk Focus Notification", contentW, { label: "Rule Name" }));
      const grid = frame({ name: "Triggers", layout: "HORIZONTAL", w: contentW, gap: 16, wrap: true });
      const tw = Math.floor((contentW - 16) / 2);
      for (const [title, desc, sel] of [
        ["Confirmed Hand Gesture", "e.g., open palm held, 3 fingers, thumbs up (smoothed)", true],
        ["Zone Entry / Exit", "Anonymous person track enters or leaves configured Zone A", false],
        ["Object Proximity Change", "Hand near selected object (spatial only, no intent)", false],
        ["Lighting / Visibility Quality", "Sustained low-light or glare warning flag", false]
      ]) {
        const c = card({ name: title, w: tw, pad: 18, gap: 6, fill: sel ? COLORS.tealSoft : COLORS.surface, stroke: sel ? COLORS.teal : COLORS.border });
        c.appendChild(text(title, "title", { color: COLORS.ink }));
        c.appendChild(text(desc, "caption", { color: COLORS.inkSecondary, width: tw - 36 }));
        c.appendChild(badge(sel ? "Selected Trigger" : "Choose", sel ? "teal" : "neutral", sel, true));
        grid.appendChild(c);
      }
      content.appendChild(grid);
      const next = button("Next: Condition Builder →", "primary", { h: 38 });
      content.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "auto-condition", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 07 — Condition Builder`,
        screenKey: "auto-condition",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Create Automation · Step 2: Conditions",
        headerSubtitle: "Constrain triggers with camera source, duration, handedness & confidence thresholds",
        headerStatusText: "Step 2 of 4",
        headerStatusTone: "info",
        x: 2 * DESK_STEP_X2,
        y
      });
      const builder = card({ name: "Builder", w: contentW, pad: 22, gap: 14 });
      builder.appendChild(text("ALL of the following conditions must match:", "title", { color: COLORS.ink }));
      for (const [field, op, val] of [
        ["Camera Source", "equals", "Built-in Camera (local)"],
        ["Event Lifecycle", "equals", "CONFIRMED"],
        ["Minimum Duration", "greater than or equal", "1000 ms"],
        ["Handedness", "equals", "Any (Left or Right)"]
      ]) {
        const r = frame({ name: field, layout: "HORIZONTAL", w: contentW - 44, gap: 12, pad: 12, fill: COLORS.surfaceSub, stroke: COLORS.border, radius: RADIUS.lg, crossAlign: "CENTER" });
        r.appendChild(badge(field, "teal", false, true));
        r.appendChild(text(op, "caption", { color: COLORS.inkMuted }));
        r.appendChild(badge(val, "neutral", false, true));
        builder.appendChild(r);
      }
      builder.appendChild(button("+ Add Condition", "secondary", { h: 34 }));
      content.appendChild(builder);
      const next = button("Next: Action Selection & Cooldowns →", "primary", { h: 38 });
      content.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "auto-action", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 08 — Action Selection & Cooldowns`,
        screenKey: "auto-action",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Create Automation · Step 3: Safe Local Actions",
        headerSubtitle: "Strict allowlist: no shell execution, no external webhooks, no file writes or physical device control",
        headerStatusText: "Step 3 of 4",
        headerStatusTone: "teal",
        x: 3 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Allowlist", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Actions", w: 660, pad: 20, gap: 12 });
      left.appendChild(text("Allowlisted Local Actions", "title", { color: COLORS.ink }));
      for (const [t, d, on] of [
        ["Show Local Studio Toast", "Compact banner notification inside browser tab", true],
        ["Highlight Camera Overlay", "Brief 600ms lime border ring around stage", true],
        ["Play Local Sound Cue", "Gentle synthesized chime (Web Audio API)", false],
        ["Append Audit Log Entry", "Structured event metadata only (no images)", true]
      ]) {
        const r = frame({ name: t, layout: "HORIZONTAL", w: 620, pad: 12, fill: on ? COLORS.tealSoft : COLORS.surfaceSub, stroke: on ? COLORS.tealTint : COLORS.border, radius: RADIUS.lg, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        const info = frame({ name: "Info", layout: "VERTICAL", gap: 2 });
        info.appendChild(text(t, "bodySemi", { color: COLORS.ink }));
        info.appendChild(text(d, "micro", { color: COLORS.inkSecondary }));
        r.appendChild(info);
        r.appendChild(toggle(on));
        left.appendChild(r);
      }
      grid.appendChild(left);
      const right = card({ name: "Cooldowns", w: contentW - 676, pad: 20, gap: 12 });
      right.appendChild(text("Rate Limits & Circuit Breaker", "title", { color: COLORS.ink }));
      right.appendChild(inputField("10 seconds", contentW - 716, { label: "Cooldown After Match" }));
      right.appendChild(inputField("20 executions / hour", contentW - 716, { label: "Max Executions Cap" }));
      right.appendChild(text(`Blocked by policy:
• Arbitrary shell / CLI commands
• External HTTP / webhook calls
• Unrestricted filesystem writes`, "caption", { color: COLORS.error, width: contentW - 716 }));
      const next = button("Next: Preview & Test Mode →", "primary", { w: contentW - 716, h: 38 });
      right.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "auto-preview", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 09 — Automation Preview & Test Mode`,
        screenKey: "auto-preview",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Automation Preview & Test Mode",
        headerSubtitle: "Dry-run rule evaluation showing exactly why a rule matched or was skipped",
        headerStatusText: "Dry-Run Mode",
        headerStatusTone: "info",
        x: 0,
        y: y + DESK_STEP_Y2
      });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Rule Summary", w: 560, pad: 20, gap: 10 });
      left.appendChild(text("Rule: Desk Focus Notification", "title", { color: COLORS.ink }));
      left.appendChild(text(`IF gesture.open_palm CONFIRMED ≥ 1000ms
THEN Show Local Toast + Overlay Ring
LIMIT 10s cooldown · 20/hr max`, "mono", { color: COLORS.tealDeep, width: 520 }));
      left.appendChild(button("Run Synthetic Test Match", "primary", { h: 38 }));
      grid.appendChild(left);
      const right = card({ name: "Evaluation Trace", w: contentW - 576, pad: 20, gap: 10 });
      right.appendChild(text("Diagnostic Trace", "title", { color: COLORS.ink }));
      right.appendChild(simpleTable(["Check", "Result"], [360, 176], [
        ["Lifecycle == CONFIRMED", badge("PASS", "live", true, true)],
        ["Duration >= 1000 ms (1400 ms)", badge("PASS", "live", true, true)],
        ["Action allowlist verified", badge("PASS", "live", true, true)],
        ["Recursion / loop guard", badge("PASS", "live", true, true)]
      ], "Eval Trace"));
      const save = button("Save Rule & Open History", "primary", { h: 36 });
      right.appendChild(save);
      ctx.pendingLinks.push({ sourceNode: save, targetKey: "auto-history", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 10 — Execution History & Detail`,
        screenKey: "auto-history",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Execution History & Detail",
        headerSubtitle: "Local audit trail of matched, throttled & skipped automation runs",
        headerStatusText: "Audit Trail",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 1 * DESK_STEP_X2,
        y: y + DESK_STEP_Y2
      });
      content.appendChild(simpleTable(["Time", "Rule", "Evidence Event", "Outcome", "Notes"], [180, 240, 230, 160, 342], [
        ["14:02:18", "Desk Focus Chime", "evt_01J9G4K8", badge("Executed", "live", true, true), "Local toast + overlay ring"],
        ["14:02:21", "Desk Focus Chime", "evt_01J9G4M1", badge("Cooldown", "warning", true, true), "Suppressed (3s < 10s)"],
        ["14:01:44", "Zone A Counter Log", "evt_01J9G4F0", badge("Executed", "live", true, true), "Metadata appended locally"],
        ["13:52:09", "Loop Test Guard", "internal.ring", badge("Blocked", "error", true, true), "Self-trigger prevented"]
      ], "Execution Log"));
      const errBtn = button("Inspect Blocked Rule Error →", "secondary", { h: 36 });
      content.appendChild(errBtn);
      ctx.pendingLinks.push({ sourceNode: errBtn, targetKey: "auto-error", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 11 — Rule Error State`,
        screenKey: "auto-error",
        pageGroup: "p02",
        activeNav: "automations",
        headerTitle: "Rule Error — Circuit Breaker Tripped",
        headerSubtitle: "Loop Test Guard was disabled automatically to prevent recursive execution",
        headerStatusText: "RULE ERROR",
        headerStatusTone: "error",
        runtimeStatusLabel: "1 Rule Disabled",
        runtimeStatusColor: COLORS.error,
        x: 2 * DESK_STEP_X2,
        y: y + DESK_STEP_Y2
      });
      const err = card({ name: "Error Card", w: contentW, pad: 26, gap: 12, fill: COLORS.errorSoft, stroke: COLORS.errorBorder });
      err.appendChild(badge("CIRCUIT BREAKER · RECURSION BLOCKED", "error", true));
      err.appendChild(text("Self-Trigger Loop Prevented", "headingMD", { color: "#962824" }));
      err.appendChild(text('Rule "Loop Test Guard" subscribed to its own output action (action.overlay_ring). UVI automatically disabled the rule after 1 guard check.', "body", { color: "#7D2320", width: contentW - 80 }));
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 10 });
      const edit = button("Edit Trigger Condition", "primary", { h: 36 });
      const back = button("Back to Rules List", "secondary", { h: 36 });
      btns.appendChild(edit);
      btns.appendChild(back);
      err.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: edit, targetKey: "auto-condition", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: back, targetKey: "auto-overview", navigation: "NAVIGATE" });
      content.appendChild(err);
      page.appendChild(artboard);
    }
    y += 2 * DESK_STEP_Y2;
    await ctx.yieldStep("Page 02: Analytics & Reports (7 screens)");
    startSection("I — Analytics & Reports");
    y = placeRowBanner2(ctx, "I · Analytics & Reports (7 Screens)", "Journey F: Sample-labelled validated metrics, timelines, camera-relative zone heatmaps, trajectories, reports & export dialog.", "JOURNEY F · 7 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 12 — Analytics Overview`,
        screenKey: "ana-overview",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Analytics Overview",
        headerSubtitle: "Reproducible counts from confirmed local events · Camera-relative semantics",
        headerStatusText: "Sample data",
        headerStatusTone: "warning",
        showSampleBadge: true,
        x: 0,
        y
      });
      const kw = Math.floor((contentW - 48) / 4);
      const kpis = frame({ name: "KPIs", layout: "HORIZONTAL", w: contentW, gap: 16 });
      kpis.appendChild(kpiCard("Confirmed Events", "142", "Last 24h · n=142", kw, { badgeLabel: "Sample", tone: "warning", spark: [12, 18, 22, 16, 26, 28, 20] }));
      kpis.appendChild(kpiCard("Zone Entries", "38", "Zone A · temp tracks", kw, { badgeLabel: "Sample", tone: "teal" }));
      kpis.appendChild(kpiCard("Gestures Validated", "64", "Smoothed ≥6 frames", kw, { badgeLabel: "Sample", tone: "lime" }));
      kpis.appendChild(kpiCard("Median Event Dur.", "1.3 s", "p50 duration", kw, { badgeLabel: "Sample", tone: "info" }));
      content.appendChild(kpis);
      const mid = frame({ name: "Charts", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Bar", w: 690, pad: 18, gap: 12 });
      left.appendChild(text("Events by Category (Sample data · 24h)", "title", { color: COLORS.ink }));
      left.appendChild(barChart([
        { label: "Human", value: 38, color: COLORS.teal },
        { label: "Hands", value: 64, color: COLORS.lime },
        { label: "Pose", value: 14, color: COLORS.info },
        { label: "Motion", value: 18, color: COLORS.cvTrajectory },
        { label: "Object", value: 8, color: COLORS.warning }
      ], 654, 220));
      mid.appendChild(left);
      const right = card({ name: "Zone Mini", w: contentW - 706, pad: 18, gap: 10 });
      right.appendChild(text("Zone Heatmap Preview (camera-rel)", "title", { color: COLORS.ink }));
      right.appendChild(importSvg(zoneHeatmapSvg(contentW - 742, 200), "Heatmap", contentW - 742, 200));
      const navRow = frame({ name: "Nav", layout: "HORIZONTAL", w: contentW - 742, gap: 8, wrap: true });
      const b1 = button("Heatmap", "secondary", { h: 30 });
      const b2 = button("Trajectories", "secondary", { h: 30 });
      const b3 = button("Export", "primary", { h: 30 });
      navRow.appendChild(b1);
      navRow.appendChild(b2);
      navRow.appendChild(b3);
      right.appendChild(navRow);
      ctx.pendingLinks.push({ sourceNode: b1, targetKey: "ana-heatmap", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: b2, targetKey: "ana-trajectory", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: b3, targetKey: "ana-export", navigation: "NAVIGATE" });
      mid.appendChild(right);
      content.appendChild(mid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 13 — Event Analytics`,
        screenKey: "ana-events",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Event Analytics",
        headerSubtitle: "Category breakdown, debounce suppression ratio & sample coverage",
        headerStatusText: "Sample data",
        headerStatusTone: "warning",
        showSampleBadge: true,
        x: 1 * DESK_STEP_X2,
        y
      });
      content.appendChild(simpleTable(["Category", "Confirmed", "Suppressed (Debounce)", "Median Dur.", "Coverage Note"], [200, 140, 210, 150, 452], [
        ["Hands & Gestures", "64", "19 transient filtered", "1.2 s", "Daylight desk replay + live sample"],
        ["Human / Zones", "38", "6 brief dips filtered", "4.8 s", "Single camera Zone A"],
        ["Motion", "18", "4 short bursts filtered", "2.1 s", "Camera-relative centroid delta"],
        ["Pose (approx.)", "14", "8 hysteresis filtered", "3.5 s", "Non-diagnostic posture labels"],
        ["Objects", "8", "3 flicker filtered", "6.2 s", "laptop & cup classes"]
      ], "Category Analytics"));
      const btn = button("View Activity Timeline →", "primary", { h: 36 });
      content.appendChild(btn);
      ctx.pendingLinks.push({ sourceNode: btn, targetKey: "ana-timeline", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 14 — Activity Timeline`,
        screenKey: "ana-timeline",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Activity Timeline",
        headerSubtitle: "Event start/end separated from processing latency timestamps",
        headerStatusText: "Sample data",
        headerStatusTone: "warning",
        showSampleBadge: true,
        x: 2 * DESK_STEP_X2,
        y
      });
      const tlCard = card({ name: "Timeline", w: contentW, pad: 20, gap: 14 });
      tlCard.appendChild(text("Session Timeline · 13:00 – 14:15 UTC (Sample data)", "title", { color: COLORS.ink }));
      for (const [label, col, w] of [
        ["Person 01 (Zone A)", COLORS.teal, 620],
        ["Hands & Gestures", COLORS.lime, 340],
        ["Pose (sitting-like)", COLORS.info, 480],
        ["Motion transitions", COLORS.cvTrajectory, 260]
      ]) {
        const r = frame({ name: label, layout: "HORIZONTAL", w: contentW - 40, gap: 16, crossAlign: "CENTER" });
        const lbl = frame({ name: "L", layout: "HORIZONTAL", w: 180 });
        lbl.appendChild(text(label, "captionMedium", { color: COLORS.inkSecondary }));
        r.appendChild(lbl);
        const track = frame({ name: "Track", layout: "NONE", w: contentW - 240, h: 24, fill: COLORS.surfaceMuted, radius: 6 });
        const seg = rect("Segment", w, 18, col, 4);
        seg.x = 60;
        seg.y = 3;
        track.appendChild(seg);
        r.appendChild(track);
        tlCard.appendChild(r);
      }
      content.appendChild(tlCard);
      const btn = button("Open Zone Heatmap →", "primary", { h: 36 });
      content.appendChild(btn);
      ctx.pendingLinks.push({ sourceNode: btn, targetKey: "ana-heatmap", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 15 — Zone Heatmap`,
        screenKey: "ana-heatmap",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Zone Heatmap",
        headerSubtitle: "Opt-in spatial dwell density in camera-relative pixel coordinates (uncalibrated)",
        headerStatusText: "Camera-Relative · Sample",
        headerStatusTone: "warning",
        showSampleBadge: true,
        x: 3 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Map", w: 790, pad: 18, gap: 10 });
      left.appendChild(importSvg(zoneHeatmapSvg(754, 376), "Zone Heatmap", 754, 376));
      left.appendChild(text("Coordinates are normalized [0..1] camera frame positions. No physical floor-plan meters implied.", "micro", { color: COLORS.inkMuted }));
      grid.appendChild(left);
      const right = card({ name: "Legend", w: contentW - 806, pad: 18, gap: 12 });
      right.appendChild(text("Zone Summary (Sample)", "title", { color: COLORS.ink }));
      right.appendChild(text(`Zone A (Desk Entry): 38 entries · 72% dwell share
Opt-in collection: Enabled for this session`, "caption", { color: COLORS.inkSecondary, width: contentW - 842 }));
      const next = button("Trajectory Visualisation →", "primary", { w: contentW - 842, h: 36 });
      right.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "ana-trajectory", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 16 — Trajectory Visualisation`,
        screenKey: "ana-trajectory",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Trajectory Visualisation",
        headerSubtitle: "Bounded anonymous centroid paths within a single camera session",
        headerStatusText: "Single Camera Only",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0,
        y: y + DESK_STEP_Y2
      });
      const c = card({ name: "Traj Card", w: contentW, pad: 20, gap: 14 });
      c.appendChild(buildCameraStage({ w: contentW - 40, h: 420, scene: "studio", showZone: true, showTrajectory: true, showPersonBox: true, statusText: "Trajectory Overlay · Sample", statusTone: "teal" }));
      const row = frame({ name: "Row", layout: "HORIZONTAL", w: contentW - 40, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      row.appendChild(importSvg(trajectorySvg(128, 64), "Traj Sample", 128, 64));
      row.appendChild(text("Tracks never cross between cameras and reset immediately when a session ends.", "caption", { color: COLORS.inkSecondary, width: 520 }));
      const rep = button("Open Reports →", "primary", { h: 36 });
      row.appendChild(rep);
      ctx.pendingLinks.push({ sourceNode: rep, targetKey: "ana-reports", navigation: "NAVIGATE" });
      c.appendChild(row);
      content.appendChild(c);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 17 — Reports`,
        screenKey: "ana-reports",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Reports",
        headerSubtitle: "Structured local summaries ready for reproducible JSON / CSV export",
        headerStatusText: "Local Only",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 1 * DESK_STEP_X2,
        y: y + DESK_STEP_Y2
      });
      content.appendChild(simpleTable(["Report", "Period", "Format", "Records", "Action"], [300, 200, 140, 140, 372], [
        ["Daily Confirmed Events Summary", "Last 24h", "CSV / JSON", "142", button("Export…", "primary", { h: 28 })],
        ["Hand Gesture Calibration Audit", "Replay Set #1", "JSON", "48", button("Export…", "secondary", { h: 28 })],
        ["Session Runtime Telemetry", "Last Session", "JSON", "610", button("Export…", "secondary", { h: 28 })]
      ], "Reports Table"));
      const exp = button("Open Export Dialog →", "primary", { h: 38 });
      content.appendChild(exp);
      ctx.pendingLinks.push({ sourceNode: exp, targetKey: "ana-export", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 18 — Export Dialog`,
        screenKey: "ana-export",
        pageGroup: "p02",
        activeNav: "analytics",
        headerTitle: "Export Local Data",
        headerSubtitle: "User-initiated export · Explicit warning before including any saved snapshots",
        headerStatusText: "Metadata Default",
        headerStatusTone: "teal",
        x: 2 * DESK_STEP_X2,
        y: y + DESK_STEP_Y2
      });
      const wrap = frame({ name: "Center", layout: "VERTICAL", w: contentW, h: 720, align: "CENTER", crossAlign: "CENTER" });
      const dlg = card({ name: "Export Modal", w: 580, pad: 28, gap: 14, shadow: "drawer" });
      dlg.appendChild(text("Export Confirmed Event Records", "headingSM", { color: COLORS.ink }));
      dlg.appendChild(inputField("JSON (schema uvi.event.v1)", 524, { label: "Export Format" }));
      dlg.appendChild(inputField("Last 24 hours (142 records · ~84 KB)", 524, { label: "Date Range" }));
      const sRow = frame({ name: "Stills Toggle", layout: "HORIZONTAL", w: 524, pad: 12, fill: COLORS.warningSoft, stroke: COLORS.warningBorder, radius: RADIUS.md, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      sRow.appendChild(text("Include explicitly saved stills (0 saved)", "captionMedium", { color: "#8B520A" }));
      sRow.appendChild(toggle(false));
      dlg.appendChild(sRow);
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", w: 524, gap: 10, align: "MAX" });
      const cancel = button("Cancel", "secondary", { h: 36 });
      const go = button("Download Local File", "primary", { h: 36, iconNode: icon("export", COLORS.white, 14) });
      btns.appendChild(cancel);
      btns.appendChild(go);
      dlg.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: cancel, targetKey: "ana-reports", navigation: "NAVIGATE" });
      wrap.appendChild(dlg);
      content.appendChild(wrap);
      page.appendChild(artboard);
    }
    y += 2 * DESK_STEP_Y2;
    await ctx.yieldStep("Page 02: Models & Processing (5 screens)");
    startSection("J — Models & Processing");
    y = placeRowBanner2(ctx, "J · Models & Processing (5 Screens)", "Journey G (part 1): Model Catalogue showing ALL 9 lifecycle states & licence verification, Model Details, SHA-256 Verification, Installed Models & Processing Profiles.", "JOURNEY G · 5 SCREENS", y, 5);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 19 — Model Catalogue (9 Lifecycle States)`,
        screenKey: "mdl-catalogue",
        pageGroup: "p02",
        activeNav: "models",
        headerTitle: "Model Catalogue",
        headerSubtitle: "All 9 lifecycle states · Separate code vs weight licence verification · SHA-256 required",
        headerStatusText: "No Auto-Download",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0,
        y
      });
      const tbl = simpleTable(["Model", "Task", "Lifecycle State", "Code / Weight Licence", "Size"], [280, 170, 180, 382, 140], [
        ["MediaPipe Hand Landmarker", "Hands / 21-pt", badge("READY", "live", true, true), "Apache-2.0 / Check model card", "12.4 MB"],
        ["Person Detector (ONNX)", "Human", badge("INSTALLED", "teal", true, true), "Apache-2.0 / Verified weights", "26.8 MB"],
        ["MediaPipe Pose Landmarker", "Pose", badge("LOADING", "warning", true, true), "Apache-2.0 / Check model card", "28.1 MB"],
        ["Common-Object Detector", "Objects", badge("VERIFYING", "warning", true, true), "Apache-2.0 / Pending review", "42.0 MB"],
        ["Local VLM (Qwen-VL cand.)", "Companion", badge("DOWNLOADING", "info", true, true), "Check exact checkpoint licence", "2.8 GB"],
        ["Temporal Action (cand.)", "Motion", badge("AVAILABLE", "info", true, true), "UNDER_EVALUATION", "84.0 MB"],
        ["Legacy Prototype Pack", "Archived", badge("FAILED", "error", true, true), "Hash mismatch detected", "18.2 MB"],
        ["Low-Light Enhancer (opt.)", "Environment", badge("DISABLED", "neutral", false, true), "MIT / User disabled", "9.6 MB"],
        ["Deprecated Test Weights", "Removed", badge("REMOVED", "neutral", false, true), "Manifest kept for audit", "0 MB"]
      ], "Model Registry (All 9 States)");
      content.appendChild(tbl);
      const acts = frame({ name: "Acts", layout: "HORIZONTAL", gap: 10 });
      const dBtn = button("Inspect Model Details →", "primary", { h: 36 });
      const iBtn = button("Install & Hash Check →", "secondary", { h: 36 });
      const insBtn = button("Installed Models", "secondary", { h: 36 });
      const profBtn = button("Processing Profiles", "tealSoft", { h: 36 });
      acts.appendChild(dBtn);
      acts.appendChild(iBtn);
      acts.appendChild(insBtn);
      acts.appendChild(profBtn);
      content.appendChild(acts);
      ctx.pendingLinks.push({ sourceNode: dBtn, targetKey: "mdl-details", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: iBtn, targetKey: "mdl-install", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: insBtn, targetKey: "mdl-installed", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: profBtn, targetKey: "mdl-profiles", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 20 — Model Details`,
        screenKey: "mdl-details",
        pageGroup: "p02",
        activeNav: "models",
        headerTitle: "Model Details — MediaPipe Hand Landmarker",
        headerSubtitle: "Exact manifest provenance, licences, SHA-256 & hardware contract",
        headerStatusText: "READY",
        headerStatusTone: "live",
        x: 1 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Grid", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const left = card({ name: "Manifest", w: 690, pad: 20, gap: 10 });
      left.appendChild(text("Manifest & Licence Record", "title", { color: COLORS.ink }));
      for (const [k, v] of [
        ["Model ID", "mediapipe.hand_landmarker.v1"],
        ["Code / Runtime Licence", "Apache-2.0 (Google MediaPipe SDK)"],
        ["Weight Asset Licence", "Verified in MODEL_ASSET_REGISTER.md"],
        ["Expected SHA-256", "8f4d9c2b…77a1e21c (verified)"],
        ["Size on Disk", "12.4 MB (weights not committed to Git)"],
        ["Backend Observed", "CPU / WebAssembly SIMD (local)"],
        ["Warm Latency (Sample)", "~18 ms median on baseline"]
      ]) {
        const r = frame({ name: k, layout: "HORIZONTAL", w: 650, align: "SPACE_BETWEEN" });
        r.appendChild(text(k, "caption", { color: COLORS.inkMuted }));
        r.appendChild(text(v, "captionMedium", { color: COLORS.ink }));
        left.appendChild(r);
        left.appendChild(divider(650));
      }
      grid.appendChild(left);
      const right = card({ name: "Actions", w: contentW - 706, pad: 20, gap: 12 });
      right.appendChild(text("Lifecycle Actions", "title", { color: COLORS.ink }));
      right.appendChild(badge("READY · Warm in Worker", "live", true));
      right.appendChild(button("Unload from Memory", "secondary", { w: contentW - 746, h: 36 }));
      right.appendChild(button("Disable Module", "secondary", { w: contentW - 746, h: 36 }));
      const verify = button("Re-run SHA-256 Verification →", "primary", { w: contentW - 746, h: 36 });
      right.appendChild(verify);
      ctx.pendingLinks.push({ sourceNode: verify, targetKey: "mdl-install", navigation: "NAVIGATE" });
      grid.appendChild(right);
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 21 — Model Installation & Verification`,
        screenKey: "mdl-install",
        pageGroup: "p02",
        activeNav: "models",
        headerTitle: "Model Installation & Verification",
        headerSubtitle: "Explicit size, source & licence disclosure followed by mandatory SHA-256 check",
        headerStatusText: "VERIFYING",
        headerStatusTone: "warning",
        x: 2 * DESK_STEP_X2,
        y
      });
      const st = card({ name: "Install Card", w: contentW, pad: 24, gap: 14 });
      st.appendChild(text("Installing: Common-Object Detector (42.0 MB)", "headingSM", { color: COLORS.ink }));
      st.appendChild(text("Step 1: Licence & size accepted  →  Step 2: Download complete (100%)  →  Step 3: Verifying SHA-256 hash before enabling load…", "caption", { color: COLORS.inkSecondary }));
      st.appendChild(progressBar(78, contentW - 48, COLORS.teal, 10));
      const code = frame({ name: "Hash Box", layout: "VERTICAL", w: contentW - 48, pad: 14, fill: COLORS.forest, radius: RADIUS.lg, gap: 4 });
      code.appendChild(text("EXPECTED  sha256: 4a10f9d8e2b7...6120c3a8", "mono", { color: COLORS.forestMuted }));
      code.appendChild(text("OBSERVED  sha256: 4a10f9d8e2b7...6120c3a8  [MATCH OK]", "mono", { color: COLORS.lime }));
      st.appendChild(code);
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 10 });
      btns.appendChild(button("Cancel & Remove Partial", "danger", { h: 36 }));
      const done = button("Open Installed Models →", "primary", { h: 36 });
      btns.appendChild(done);
      st.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: done, targetKey: "mdl-installed", navigation: "NAVIGATE" });
      content.appendChild(st);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 22 — Installed Models`,
        screenKey: "mdl-installed",
        pageGroup: "p02",
        activeNav: "models",
        headerTitle: "Installed Models",
        headerSubtitle: "Local model storage footprint & explicit load/unload controls",
        headerStatusText: "39.2 MB Local",
        headerStatusTone: "teal",
        x: 3 * DESK_STEP_X2,
        y
      });
      content.appendChild(simpleTable(["Model", "State", "Hash", "Disk", "Action"], [320, 170, 220, 130, 312], [
        ["MediaPipe Hand Landmarker", badge("READY", "live", true, true), "SHA-256 Verified", "12.4 MB", button("Unload", "secondary", { h: 28 })],
        ["Person Detector (ONNX)", badge("INSTALLED", "teal", true, true), "SHA-256 Verified", "26.8 MB", button("Load", "primary", { h: 28 })],
        ["Low-Light Enhancer", badge("DISABLED", "neutral", false, true), "SHA-256 Verified", "9.6 MB", button("Enable", "secondary", { h: 28 })]
      ], "Installed Models"));
      const prof = button("Configure Processing Profiles →", "primary", { h: 36 });
      content.appendChild(prof);
      ctx.pendingLinks.push({ sourceNode: prof, targetKey: "mdl-profiles", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 23 — Processing Profiles`,
        screenKey: "mdl-profiles",
        pageGroup: "p02",
        activeNav: "models",
        headerTitle: "Processing Profiles",
        headerSubtitle: "Bounded queue sizes & per-task sampling budgets protect preview responsiveness",
        headerStatusText: "Balanced Active",
        headerStatusTone: "teal",
        x: 4 * DESK_STEP_X2,
        y
      });
      const grid = frame({ name: "Profiles", layout: "HORIZONTAL", w: contentW, gap: 16, wrap: true });
      const pw = Math.floor((contentW - 16) / 2);
      for (const [title, fps, q, desc, active] of [
        ["Low-Resource", "8 FPS infer", "Queue max: 2", "Prioritizes battery & thermal headroom. Person + Hands only.", false],
        ["Balanced (Recommended)", "14 FPS infer", "Queue max: 4", "Best preview/analysis balance on 16 GB Apple Silicon.", true],
        ["High-Detail", "20 FPS infer", "Queue max: 4", "Enables Pose & Objects at higher CPU/RAM usage.", false],
        ["Custom Profile", "Per-module", "Bounded", "Fine-tune individual task sampling & ROI crop.", false]
      ]) {
        const c = card({ name: title, w: pw, pad: 20, gap: 10, fill: active ? COLORS.tealSoft : COLORS.surface, stroke: active ? COLORS.teal : COLORS.border });
        const top = frame({ name: "Top", layout: "HORIZONTAL", w: pw - 40, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        top.appendChild(text(title, "title", { color: COLORS.ink }));
        top.appendChild(badge(active ? "Active" : fps, active ? "teal" : "neutral", active, true));
        c.appendChild(top);
        c.appendChild(text(desc, "caption", { color: COLORS.inkSecondary, width: pw - 40 }));
        c.appendChild(text(`${fps} · ${q} · Drop oldest on overload`, "micro", { color: COLORS.inkMuted }));
        grid.appendChild(c);
      }
      content.appendChild(grid);
      const rt = button("Open Runtime Overview →", "primary", { h: 36 });
      content.appendChild(rt);
      ctx.pendingLinks.push({ sourceNode: rt, targetKey: "run-overview", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    y += DESK_STEP_Y2;
    await ctx.yieldStep("Page 02: Runtime & Diagnostics (3 screens)");
    startSection("K — Runtime & Diagnostics");
    y = placeRowBanner2(ctx, "K · Runtime & Diagnostics (3 Screens)", "Journey G (part 2): Local Runtime Overview, separate Preview vs Inference Performance Monitoring, and isolated Worker Diagnostics.", "RUNTIME · 3 SCREENS", y, 3);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 24 — Runtime Overview`,
        screenKey: "run-overview",
        pageGroup: "p02",
        activeNav: "runtime",
        headerTitle: "Runtime Overview",
        headerSubtitle: "Local gateway (127.0.0.1:4310) + isolated Python vision worker supervisor",
        headerStatusText: "All Local Services Ready",
        headerStatusTone: "teal",
        showSampleBadge: true,
        x: 0,
        y
      });
      const kw = Math.floor((contentW - 48) / 4);
      const row = frame({ name: "KPIs", layout: "HORIZONTAL", w: contentW, gap: 16 });
      row.appendChild(kpiCard("Gateway Bind", "127.0.0.1", "Loopback only", kw, { badgeLabel: "Secure", tone: "teal" }));
      row.appendChild(kpiCard("Python Workers", "1 / 1", "Healthy · 0 restarts", kw, { badgeLabel: "Isolated", tone: "lime" }));
      row.appendChild(kpiCard("WebSocket Events", "0 frames", "Metadata only", kw, { badgeLabel: "Clean", tone: "info" }));
      row.appendChild(kpiCard("Session Uptime", "42m 10s", "Sample session", kw, { badgeLabel: "Sample", tone: "warning" }));
      content.appendChild(row);
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", gap: 10 });
      const pBtn = button("Performance Monitoring →", "primary", { h: 36 });
      const wBtn = button("Worker Diagnostics →", "secondary", { h: 36 });
      btns.appendChild(pBtn);
      btns.appendChild(wBtn);
      content.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: pBtn, targetKey: "run-perf", navigation: "NAVIGATE" });
      ctx.pendingLinks.push({ sourceNode: wBtn, targetKey: "run-worker", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 25 — Performance Monitoring`,
        screenKey: "run-perf",
        pageGroup: "p02",
        activeNav: "runtime",
        headerTitle: "Performance Monitoring",
        headerSubtitle: "Preview FPS and inference FPS reported independently with queue depth & p50/p95",
        headerStatusText: "Sample Telemetry",
        headerStatusTone: "warning",
        showSampleBadge: true,
        x: 1 * DESK_STEP_X2,
        y
      });
      const kw = Math.floor((contentW - 48) / 4);
      const kpis = frame({ name: "KPIs", layout: "HORIZONTAL", w: contentW, gap: 16 });
      kpis.appendChild(kpiCard("Preview FPS", "30.0", "Non-blocking video", kw, { spark: [29, 30, 30, 29.8, 30], sparkColor: COLORS.live }));
      kpis.appendChild(kpiCard("Inference FPS", "14.2", "Scheduled tasks", kw, { spark: [12, 14, 15, 13.8, 14.2], sparkColor: COLORS.teal }));
      kpis.appendChild(kpiCard("Latency p50 / p95", "28 / 44 ms", "Capture → event", kw, { badgeLabel: "Sample", tone: "warning" }));
      kpis.appendChild(kpiCard("Queue / Drops", "1 / 4 · 0", "Bounded buffer", kw, { badgeLabel: "Healthy", tone: "teal" }));
      content.appendChild(kpis);
      content.appendChild(barChart([
        { label: "Human", value: 16, color: COLORS.teal },
        { label: "Hands", value: 18, color: COLORS.lime },
        { label: "Pose", value: 24, color: COLORS.info },
        { label: "Object", value: 22, color: COLORS.warning },
        { label: "Motion", value: 3, color: COLORS.cvTrajectory }
      ], contentW, 180));
      const next = button("Open Worker Diagnostics →", "secondary", { h: 36 });
      content.appendChild(next);
      ctx.pendingLinks.push({ sourceNode: next, targetKey: "run-worker", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 26 — Worker Diagnostics`,
        screenKey: "run-worker",
        pageGroup: "p02",
        activeNav: "runtime",
        headerTitle: "Worker Diagnostics",
        headerSubtitle: "Isolated worker process health, restart limits & redacted structured logs",
        headerStatusText: "IPC Healthy",
        headerStatusTone: "teal",
        x: 2 * DESK_STEP_X2,
        y
      });
      const logs = frame({ name: "Redacted Logs", layout: "VERTICAL", w: contentW, pad: 18, fill: COLORS.forest, radius: RADIUS.xl, gap: 6 });
      logs.appendChild(text("STRUCTURED LOGS · REDACTED (no frames, tokens or personal data)", "micro", { color: COLORS.lime }));
      logs.appendChild(text(`14:02:18.402 INFO  [worker-vision] event confirmed id=evt_01J9G4K8 type=gesture.open_palm frames=1821..1842
14:02:18.405 INFO  [gateway] ws broadcast type=event.confirmed bytes=284
14:02:19.010 INFO  [scheduler] queue_depth=1/4 dropped=0 preview_fps=30.0 infer_fps=14.2
14:02:19.200 INFO  [privacy] raw_video_saved=false loopback_only=true`, "mono", { color: COLORS.forestText, width: contentW - 36 }));
      content.appendChild(logs);
      const priv = button("Open Privacy Centre →", "primary", { h: 36 });
      content.appendChild(priv);
      ctx.pendingLinks.push({ sourceNode: priv, targetKey: "priv-centre", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    y += DESK_STEP_Y2;
    await ctx.yieldStep("Page 02: Privacy & Security (4 screens)");
    startSection("L — Privacy & Security");
    y = placeRowBanner2(ctx, "L · Privacy & Security (4 Screens)", "Journey G (part 3): Privacy Centre (Raw Video Not Saved by Default + Stop All), Data Retention, Data Deletion Confirmation & Security / Local Access.", "PRIVACY · 4 SCREENS", y, 4);
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 27 — Privacy Centre`,
        screenKey: "priv-centre",
        pageGroup: "p02",
        activeNav: "privacy",
        headerTitle: "Privacy Centre",
        headerSubtitle: "User-controlled processing, zero cloud transmission & instant teardown",
        headerStatusText: PRIVACY_PILL_TEXT,
        headerStatusTone: "teal",
        x: 0,
        y
      });
      const hero = card({ name: "Privacy Hero", layout: "HORIZONTAL", w: contentW, pad: 22, gap: 20, fill: COLORS.tealSoft, stroke: COLORS.tealTint, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      const hl = frame({ name: "HL", layout: "HORIZONTAL", gap: 16, crossAlign: "CENTER" });
      hl.appendChild(importSvg(emptyStateIllustrationSvg("privacy", 72), "Shield", 72, 72));
      const tx = frame({ name: "TX", layout: "VERTICAL", gap: 4 });
      tx.appendChild(text(PRIVACY_PILL_TEXT, "headingMD", { color: COLORS.tealDeep }));
      tx.appendChild(text("Frames stay in ephemeral local RAM. No facial matching, emotion inference, or external telemetry.", "caption", { color: COLORS.tealDeep, width: 580 }));
      hl.appendChild(tx);
      hero.appendChild(hl);
      hero.appendChild(button("Stop All Processing", "danger", { h: 42, iconNode: icon("stop", COLORS.white, 15) }));
      content.appendChild(hero);
      const grid = frame({ name: "Nav Cards", layout: "HORIZONTAL", w: contentW, gap: 16 });
      const cw = Math.floor((contentW - 32) / 3);
      for (const [title, desc, tgt] of [
        ["Data Retention Policy", "Configure metadata expiry (default 14 days) and storage caps.", "priv-retention"],
        ["Delete Local Data", "Delete single event, date range, or full local database.", "priv-delete"],
        ["Security & Local Access", "127.0.0.1 binding, origin checks & session token rotation.", "priv-security"]
      ]) {
        const c = card({ name: title, w: cw, pad: 20, gap: 10 });
        c.appendChild(text(title, "title", { color: COLORS.ink }));
        c.appendChild(text(desc, "caption", { color: COLORS.inkSecondary, width: cw - 40 }));
        const b = button("Open →", "secondary", { h: 32 });
        c.appendChild(b);
        grid.appendChild(c);
        ctx.pendingLinks.push({ sourceNode: b, targetKey: tgt, navigation: "NAVIGATE" });
      }
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 28 — Data Retention`,
        screenKey: "priv-retention",
        pageGroup: "p02",
        activeNav: "privacy",
        headerTitle: "Data Retention",
        headerSubtitle: "Per-class expiry rules keeping local storage minimal & bounded",
        headerStatusText: "Metadata Only",
        headerStatusTone: "teal",
        x: 1 * DESK_STEP_X2,
        y
      });
      content.appendChild(simpleTable(["Data Class", "Default Policy", "Current Storage", "Auto-Expiry"], [290, 290, 220, 352], [
        ["Raw Video / Live Frames", "Never stored (RAM only)", "0 B", "Immediate drop after infer"],
        ["Temporary Person Tracks", "Session-scoped only", "0 B on stop", "Expire on stop / 30s lost"],
        ["Confirmed Event Metadata", "Keep 14 days locally", "1.4 MB (Sample)", "Pruned daily"],
        ["AI Companion Chat Text", "Keep 7 days (no images)", "24 KB (Sample)", "User deletable anytime"]
      ], "Retention Policy"));
      const del = button("Manage Data Deletion →", "danger", { h: 36 });
      content.appendChild(del);
      ctx.pendingLinks.push({ sourceNode: del, targetKey: "priv-delete", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 29 — Data Deletion Confirmation`,
        screenKey: "priv-delete",
        pageGroup: "p02",
        activeNav: "privacy",
        headerTitle: "Data Deletion Confirmation",
        headerSubtitle: "Irreversible local deletion covering metadata, references & derived analytics",
        headerStatusText: "Confirmation Required",
        headerStatusTone: "error",
        x: 2 * DESK_STEP_X2,
        y
      });
      const wrap = frame({ name: "Center", layout: "VERTICAL", w: contentW, h: 720, align: "CENTER", crossAlign: "CENTER" });
      const dlg = card({ name: "Delete Modal", w: 580, pad: 28, gap: 14, shadow: "drawer", stroke: COLORS.errorBorder });
      dlg.appendChild(badge("DESTRUCTIVE LOCAL ACTION", "error", true));
      dlg.appendChild(text("Delete All Local Event Records?", "headingSM", { color: COLORS.ink }));
      dlg.appendChild(text("This permanently deletes 142 event records, 38 zone summaries and AI chat history from your local database. Model weights and settings are preserved.", "caption", { color: COLORS.inkSecondary, width: 524 }));
      dlg.appendChild(inputField("Type DELETE to confirm", 524, { label: "Confirmation", state: "error" }));
      const btns = frame({ name: "Btns", layout: "HORIZONTAL", w: 524, gap: 10, align: "MAX" });
      const cancel = button("Cancel", "secondary", { h: 36 });
      const delBtn = button("Delete Permanently", "danger", { h: 36 });
      btns.appendChild(cancel);
      btns.appendChild(delBtn);
      dlg.appendChild(btns);
      ctx.pendingLinks.push({ sourceNode: cancel, targetKey: "priv-centre", navigation: "NAVIGATE" });
      wrap.appendChild(dlg);
      content.appendChild(wrap);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 30 — Security & Local Access`,
        screenKey: "priv-security",
        pageGroup: "p02",
        activeNav: "privacy",
        headerTitle: "Security & Local Access",
        headerSubtitle: "Loopback isolation, origin/Host validation & per-session pairing token",
        headerStatusText: "Loopback Only",
        headerStatusTone: "teal",
        x: 3 * DESK_STEP_X2,
        y
      });
      content.appendChild(simpleTable(["Control", "Status", "Detail"], [290, 180, 682], [
        ["Bind Address", badge("Enforced", "live", true, true), "127.0.0.1:4310 (no LAN exposure by default)"],
        ["Origin & Host Validation", badge("Enforced", "live", true, true), "Strict allowlist prevents DNS rebinding & cross-origin drive-by"],
        ["Session Capability Token", badge("Active", "teal", true, true), "Per-session random token (never placed in URL query strings)"],
        ["Wildcard CORS", badge("Disabled", "teal", false, true), "No Access-Control-Allow-Origin: * on privileged routes"],
        ["Outbound Telemetry", badge("Zero", "live", true, true), "Normal operation performs zero external requests"]
      ], "Security Controls"));
      const set = button("Open Settings →", "primary", { h: 36 });
      content.appendChild(set);
      ctx.pendingLinks.push({ sourceNode: set, targetKey: "set-general", navigation: "NAVIGATE" });
      page.appendChild(artboard);
    }
    y += DESK_STEP_Y2;
    await ctx.yieldStep("Page 02: Settings & Support (6 screens)");
    startSection("M — Settings & Support");
    y = placeRowBanner2(ctx, "M · Settings & Support (6 Screens)", "General, Camera, Processing, Appearance & Accessibility (light-first ONLY — no dark-mode default toggle), Offline & Error States, and Troubleshooting.", "SETTINGS · 6 SCREENS", y, 4);
    const settingsTabs = (active, w) => {
      const bar = frame({ name: "Settings Tabs", layout: "HORIZONTAL", w, gap: 8 });
      for (const [k, lbl] of [
        ["set-general", "General"],
        ["set-camera", "Camera"],
        ["set-processing", "Processing"],
        ["set-appearance", "Appearance & Accessibility"],
        ["sup-offline", "Offline & Errors"],
        ["sup-troubleshoot", "Troubleshooting"]
      ]) {
        const on = k === active;
        const tb = frame({ name: lbl, layout: "HORIZONTAL", pad: [7, 14], fill: on ? COLORS.teal : COLORS.surface, stroke: on ? COLORS.teal : COLORS.border, radius: RADIUS.md });
        tb.appendChild(text(lbl, "micro", { color: on ? COLORS.white : COLORS.inkSecondary }));
        bar.appendChild(tb);
        if (!on)
          ctx.pendingLinks.push({ sourceNode: tb, targetKey: k, navigation: "NAVIGATE" });
      }
      return bar;
    };
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 31 — Settings — General`,
        screenKey: "set-general",
        pageGroup: "p02",
        activeNav: "settings",
        headerTitle: "Settings · General",
        headerSubtitle: "Local-first application preferences & language",
        headerStatusText: "Saved Locally",
        headerStatusTone: "teal",
        x: 0,
        y
      });
      content.appendChild(settingsTabs("set-general", contentW));
      const c = card({ name: "General", w: contentW, pad: 22, gap: 14 });
      c.appendChild(inputField("English (UTC timestamps)", 460, { label: "Language & Timezone" }));
      c.appendChild(inputField("Overview Dashboard", 460, { label: "Default Landing Screen" }));
      const r1 = frame({ name: "R1", layout: "HORIZONTAL", w: contentW - 44, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
      r1.appendChild(text("Auto-open last camera session on launch", "body", { color: COLORS.ink }));
      r1.appendChild(toggle(false));
      c.appendChild(r1);
      content.appendChild(c);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 32 — Settings — Camera`,
        screenKey: "set-camera",
        pageGroup: "p02",
        activeNav: "settings",
        headerTitle: "Settings · Camera",
        headerSubtitle: "Default capture constraints, mirroring & reconnect policy",
        headerStatusText: "Video Only",
        headerStatusTone: "teal",
        x: 1 * DESK_STEP_X2,
        y
      });
      content.appendChild(settingsTabs("set-camera", contentW));
      const c = card({ name: "Cam Settings", w: contentW, pad: 22, gap: 14 });
      c.appendChild(inputField("1920 × 1080 (ideal)", 460, { label: "Default Resolution" }));
      c.appendChild(inputField("30 FPS (ideal)", 460, { label: "Default Frame Rate" }));
      for (const [lbl, on] of [
        ["Mirror preview display (coords remain unmirrored)", true],
        ["Disable audio capture permanently", true],
        ["Show camera active indicator pill", true]
      ]) {
        const r = frame({ name: lbl, layout: "HORIZONTAL", w: contentW - 44, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        r.appendChild(text(lbl, "body", { color: COLORS.ink }));
        r.appendChild(toggle(on));
        c.appendChild(r);
      }
      content.appendChild(c);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 33 — Settings — Processing`,
        screenKey: "set-processing",
        pageGroup: "p02",
        activeNav: "settings",
        headerTitle: "Settings · Processing",
        headerSubtitle: "Backpressure policy, hardware acceleration & worker caps",
        headerStatusText: "Balanced Profile",
        headerStatusTone: "teal",
        x: 2 * DESK_STEP_X2,
        y
      });
      content.appendChild(settingsTabs("set-processing", contentW));
      const c = card({ name: "Proc Settings", w: contentW, pad: 22, gap: 14 });
      c.appendChild(inputField("Balanced (14 FPS infer · queue 4)", 460, { label: "Active Profile" }));
      c.appendChild(inputField("Drop oldest stale frame", 460, { label: "Overload Drop Policy" }));
      c.appendChild(inputField("CPU + Auto Fallback (observed)", 460, { label: "Execution Backend" }));
      content.appendChild(c);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 34 — Settings — Appearance & Accessibility`,
        screenKey: "set-appearance",
        pageGroup: "p02",
        activeNav: "settings",
        headerTitle: "Settings · Appearance & Accessibility",
        headerSubtitle: "Light-first studio surface system, reduced motion, contrast & keyboard navigation",
        headerStatusText: "Light-First",
        headerStatusTone: "lime",
        x: 3 * DESK_STEP_X2,
        y
      });
      content.appendChild(settingsTabs("set-appearance", contentW));
      const c = card({ name: "A11y Settings", w: contentW, pad: 22, gap: 14 });
      c.appendChild(badge("Light-First Studio Surface (Reference Board 2)", "teal", true));
      for (const [lbl, on] of [
        ["Respect prefers-reduced-motion", true],
        ["Always show high-contrast keyboard focus rings", true],
        ["Use text + icon labels alongside status colour", true],
        ["Show uncalibrated detector scores on overlays", false]
      ]) {
        const r = frame({ name: lbl, layout: "HORIZONTAL", w: contentW - 44, align: "SPACE_BETWEEN", crossAlign: "CENTER" });
        r.appendChild(text(lbl, "body", { color: COLORS.ink }));
        r.appendChild(toggle(on));
        c.appendChild(r);
      }
      content.appendChild(c);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 35 — Offline & Error States`,
        screenKey: "sup-offline",
        pageGroup: "p02",
        activeNav: "settings",
        headerTitle: "Offline & Error States",
        headerSubtitle: "Local camera & installed models continue working with internet disconnected",
        headerStatusText: "OFFLINE · LOCAL READY",
        headerStatusTone: "warning",
        runtimeStatusLabel: "Offline (Local Only)",
        runtimeStatusColor: COLORS.warning,
        x: 0,
        y: y + DESK_STEP_Y2
      });
      content.appendChild(settingsTabs("sup-offline", contentW));
      const grid = frame({ name: "Err Grid", layout: "HORIZONTAL", w: contentW, gap: 16, wrap: true });
      const cw = Math.floor((contentW - 16) / 2);
      for (const [ill, title, desc, tone] of [
        ["offline", "Internet Disconnected", "Local inference keeps running. Only new model downloads pause until reconnected.", "warning"],
        ["no-model", "Model Hash Mismatch", "Quarantined download; SHA-256 did not match manifest. Safe retry available.", "error"],
        ["paused", "Local Database Unavailable", "Live preview continues safely while event persistence retries.", "warning"],
        ["no-camera", "Worker Process Crashed", "Supervisor isolated crash, cleared queue & offers one-click restart.", "error"]
      ]) {
        const c = card({ name: title, layout: "HORIZONTAL", w: cw, pad: 18, gap: 14, crossAlign: "CENTER" });
        c.appendChild(importSvg(emptyStateIllustrationSvg(ill, 64), title, 64, 64));
        const tx = frame({ name: "TX", layout: "VERTICAL", gap: 4 });
        tx.appendChild(badge(tone === "error" ? "Recoverable Error" : "Degraded Mode", tone, true, true));
        tx.appendChild(text(title, "title", { color: COLORS.ink }));
        tx.appendChild(text(desc, "caption", { color: COLORS.inkSecondary, width: cw - 130 }));
        c.appendChild(tx);
        grid.appendChild(c);
      }
      content.appendChild(grid);
      page.appendChild(artboard);
    }
    {
      const { artboard, content, contentW } = buildDesktopShell(ctx, {
        name: `${UVI_PREFIX} 36 — Troubleshooting`,
        screenKey: "sup-troubleshoot",
        pageGroup: "p02",
        activeNav: "settings",
        headerTitle: "Troubleshooting & Self-Checks",
        headerSubtitle: "Actionable local recovery guides without leaking video or tokens",
        headerStatusText: "Diagnostics Ready",
        headerStatusTone: "teal",
        x: 1 * DESK_STEP_X2,
        y: y + DESK_STEP_Y2
      });
      content.appendChild(settingsTabs("sup-troubleshoot", contentW));
      content.appendChild(simpleTable(["Issue", "Likely Cause", "Recommended Action"], [260, 340, 552], [
        ["Camera permission denied", "Browser localhost blocked", "Open site settings → Camera → Allow → Retry prompt"],
        ["Camera busy / unavailable", "Another app holds stream", "Close video-call app or switch to Replay clip"],
        ["High latency / drops", "Too many heavy modules", "Switch profile to Low-Resource or lower sampling FPS"],
        ["Model failed verification", "Interrupted or corrupt file", "Delete partial asset & re-run download with hash check"],
        ["Local API 403 error", "Origin / token mismatch", "Reload studio from official localhost launcher"]
      ], "Troubleshooting Matrix"));
      const bar = frame({ name: "Bar", layout: "HORIZONTAL", gap: 10 });
      bar.appendChild(button("Export Redacted Diagnostics Bundle", "primary", { h: 36, iconNode: icon("export", COLORS.white, 14) }));
      bar.appendChild(button("Re-run Runtime Preflight", "secondary", { h: 36, iconNode: icon("refresh", COLORS.ink, 14) }));
      content.appendChild(bar);
      page.appendChild(artboard);
    }
    endSections();
  }

  // src/plugin/prototype.ts
  function makeNavigateReaction(destinationId, navigation = "NAVIGATE") {
    return {
      trigger: { type: "ON_CLICK" },
      actions: [
        {
          type: "NODE",
          destinationId,
          navigation,
          transition: {
            type: "DISSOLVE",
            easing: { type: "EASE_OUT" },
            duration: 0.18
          },
          resetScrollPosition: false
        }
      ]
    };
  }
  function collectSamePageFrameIds(page) {
    const ids = new Set;
    const walk = (container) => {
      for (const child of container.children) {
        if (child.type === "SECTION") {
          walk(child);
        } else if (child.type === "FRAME") {
          ids.add(child.id);
        }
      }
    };
    walk(page);
    return ids;
  }
  async function wireSamePagePrototypes(ctx, pageGroup) {
    const pageFrameIds = collectSamePageFrameIds(ctx.page);
    let linkCount = 0;
    const bySource = new Map;
    for (const link of ctx.pendingLinks) {
      const dest = ctx.screens.get(link.targetKey);
      if (!dest) {
        ctx.stats.warnings.push(`Skipped prototype link to missing screen "${link.targetKey}"`);
        continue;
      }
      if (!pageFrameIds.has(dest.id)) {
        ctx.stats.warnings.push(`Skipped cross-page link to "${link.targetKey}"`);
        continue;
      }
      const existing = bySource.get(link.sourceNode.id);
      const rx = makeNavigateReaction(dest.id, link.navigation ?? "NAVIGATE");
      if (existing) {
        existing.reactions.push(rx);
      } else {
        bySource.set(link.sourceNode.id, { node: link.sourceNode, reactions: [rx] });
      }
    }
    for (const entry of bySource.values()) {
      try {
        await entry.node.setReactionsAsync(entry.reactions);
        linkCount += entry.reactions.length;
      } catch (err) {
        ctx.stats.warnings.push(`Failed to bind reaction on "${entry.node.name}": ${String(err)}`);
      }
    }
    const flowDefs = pageGroup === "p01" ? [
      ["onb-01", "Journey A — First-Run Onboarding"],
      ["overview", "Journey B — Overview & Live Studio"],
      ["cam-setup", "Journey C — Camera Setup & Modules"],
      ["ai-workspace", "Journey D — Events & AI Companion"]
    ] : [
      ["exp-gallery", "Journey E — Experiences & Automations"],
      ["ana-overview", "Journey F — Analytics & Reports"],
      ["mdl-catalogue", "Journey G — Models, Runtime & Privacy"]
    ];
    const startingPoints = [];
    for (const [key, name] of flowDefs) {
      const screen = ctx.screens.get(key);
      if (screen && pageFrameIds.has(screen.id)) {
        startingPoints.push({ nodeId: screen.id, name });
      }
    }
    ctx.page.flowStartingPoints = startingPoints;
    return { linkCount, flowCount: startingPoints.length };
  }

  // src/plugin/main.ts
  var cancelled = false;
  function post(msg) {
    figma.ui.postMessage(msg);
  }
  async function resolveThreeStarterPages(targets, preserveExisting) {
    const result = new Map;
    const remaining = new Set(figma.root.children);
    for (const name of targets) {
      const match = figma.root.children.find((p) => p.name === name && remaining.has(p));
      if (match) {
        remaining.delete(match);
        result.set(name, { page: match, preservedCount: 0, replacedCount: 0 });
      }
    }
    for (const name of targets) {
      if (result.has(name))
        continue;
      let emptyMatch;
      for (const candidate of remaining) {
        await candidate.loadAsync();
        if (candidate.children.length === 0) {
          emptyMatch = candidate;
          break;
        }
      }
      if (emptyMatch) {
        emptyMatch.name = name;
        remaining.delete(emptyMatch);
        result.set(name, { page: emptyMatch, preservedCount: 0, replacedCount: 0 });
      }
    }
    for (const name of targets) {
      if (result.has(name))
        continue;
      if (figma.root.children.length >= 3) {
        throw new Error(`Figma Starter plan allows a maximum of 3 pages per file. Found 3 existing non-empty pages without "${name}". Rename or clear an unused page, or uncheck "${name}" in the plugin UI.`);
      }
      const created = figma.createPage();
      created.name = name;
      result.set(name, { page: created, preservedCount: 0, replacedCount: 0 });
    }
    for (const [, entry] of result) {
      await entry.page.loadAsync();
      await figma.setCurrentPageAsync(entry.page);
      if (preserveExisting) {
        const toRemove = [];
        for (const child of entry.page.children) {
          if (child.name.startsWith(UVI_PREFIX)) {
            toRemove.push(child);
          } else {
            entry.preservedCount++;
          }
        }
        for (const n of toRemove) {
          n.remove();
          entry.replacedCount++;
        }
      } else {
        const toRemove = [...entry.page.children];
        for (const n of toRemove) {
          n.remove();
          entry.replacedCount++;
        }
      }
      if (entry.page.flowStartingPoints && entry.page.flowStartingPoints.length > 0) {
        const aliveIds = collectAliveFrameIds(entry.page);
        entry.page.flowStartingPoints = entry.page.flowStartingPoints.filter((fp) => aliveIds.has(fp.nodeId));
      }
      entry.page.backgrounds = [solid("#E9EDE7")];
    }
    return result;
  }
  function makeCtx(page, stepRef) {
    return {
      page,
      screens: new Map,
      pendingLinks: [],
      stats: {
        screenCount: 0,
        componentCount: 0,
        componentSetCount: 0,
        iconCount: 0,
        warnings: []
      },
      yieldStep: async (label) => {
        if (cancelled)
          throw new Error("Generation cancelled by user.");
        stepRef.current++;
        post({ type: "progress", step: stepRef.current, total: stepRef.total, label });
        await yieldFrame();
      }
    };
  }
  async function runGeneration(options) {
    cancelled = false;
    const startedAt = Date.now();
    const targets = [];
    if (options.generatePage00)
      targets.push(PAGE_NAMES.p00);
    if (options.generatePage01)
      targets.push(PAGE_NAMES.p01);
    if (options.generatePage02)
      targets.push(PAGE_NAMES.p02);
    if (targets.length === 0) {
      throw new Error("Select at least one page to generate.");
    }
    const wireSteps = options.wirePrototypes ? (options.generatePage01 ? 1 : 0) + (options.generatePage02 ? 1 : 0) : 0;
    const totalSteps = 2 + (options.generatePage00 ? 11 : 0) + (options.generatePage01 ? 6 : 0) + (options.generatePage02 ? 7 : 0) + wireSteps;
    const stepRef = { current: 0, total: totalSteps };
    stepRef.current++;
    post({ type: "progress", step: stepRef.current, total: totalSteps, label: "Loading fonts & checking Starter plan pages…" });
    await fonts.init();
    await yieldFrame();
    stepRef.current++;
    post({ type: "progress", step: stepRef.current, total: totalSteps, label: "Creating/updating variables & styles (1 mode: Light)…" });
    const tokens = await ensureDesignTokens();
    await yieldFrame();
    const pagesMap = await resolveThreeStarterPages(targets, options.preserveExisting);
    resetPendingStyleOps();
    resetComponentRegistry();
    if (!options.generatePage00 && (options.generatePage01 || options.generatePage02)) {
      await discoverPage00Components(PAGE_NAMES.p00);
    }
    let preservedNonUviNodeCount = 0;
    let replacedUviNodeCount = 0;
    let screenCount = 0;
    let componentCount = 0;
    let componentSetCount = 0;
    let iconCount = 0;
    let prototypeLinkCount = 0;
    let flowStartingPointCount = 0;
    const warnings = [...fonts.warnings];
    if (options.generatePage00) {
      const entry = pagesMap.get(PAGE_NAMES.p00);
      preservedNonUviNodeCount += entry.preservedCount;
      replacedUviNodeCount += entry.replacedCount;
      await figma.setCurrentPageAsync(entry.page);
      const ctx = makeCtx(entry.page, stepRef);
      await buildPage00(ctx);
      await flushStyleBindings();
      iconCount += ctx.stats.iconCount;
      componentCount += ctx.stats.componentCount;
      componentSetCount += ctx.stats.componentSetCount;
      warnings.push(...ctx.stats.warnings);
    }
    if (options.generatePage01) {
      const entry = pagesMap.get(PAGE_NAMES.p01);
      preservedNonUviNodeCount += entry.preservedCount;
      replacedUviNodeCount += entry.replacedCount;
      await figma.setCurrentPageAsync(entry.page);
      const ctx = makeCtx(entry.page, stepRef);
      await buildPage01(ctx);
      await flushStyleBindings();
      if (options.wirePrototypes) {
        stepRef.current++;
        post({ type: "progress", step: stepRef.current, total: totalSteps, label: "Wiring Page 01 same-page prototype flows (Journeys A–D)…" });
        const res = await wireSamePagePrototypes(ctx, "p01");
        prototypeLinkCount += res.linkCount;
        flowStartingPointCount += res.flowCount;
      }
      screenCount += ctx.stats.screenCount;
      warnings.push(...ctx.stats.warnings);
    }
    if (options.generatePage02) {
      const entry = pagesMap.get(PAGE_NAMES.p02);
      preservedNonUviNodeCount += entry.preservedCount;
      replacedUviNodeCount += entry.replacedCount;
      await figma.setCurrentPageAsync(entry.page);
      const ctx = makeCtx(entry.page, stepRef);
      await buildPage02(ctx);
      await flushStyleBindings();
      if (options.wirePrototypes) {
        stepRef.current++;
        post({ type: "progress", step: stepRef.current, total: totalSteps, label: "Wiring Page 02 same-page prototype flows (Journeys E–G)…" });
        const res = await wireSamePagePrototypes(ctx, "p02");
        prototypeLinkCount += res.linkCount;
        flowStartingPointCount += res.flowCount;
      }
      screenCount += ctx.stats.screenCount;
      warnings.push(...ctx.stats.warnings);
    }
    const focusEntry = pagesMap.get(targets[0]);
    if (focusEntry && options.zoomToContent) {
      await figma.setCurrentPageAsync(focusEntry.page);
      const uviNodes = focusEntry.page.children.filter((n) => n.name.startsWith(UVI_PREFIX));
      if (uviNodes.length > 0) {
        figma.viewport.scrollAndZoomIntoView(uviNodes.slice(0, 6));
      }
    }
    const report = {
      type: "complete",
      durationMs: Date.now() - startedAt,
      pagesCreatedOrUpdated: targets,
      variableCount: tokens.variableCount,
      paintStyleCount: tokens.paintStyleCount,
      textStyleCount: tokens.textStyleCount,
      effectStyleCount: tokens.effectStyleCount,
      iconCount,
      componentCount,
      componentSetCount,
      screenCount,
      prototypeLinkCount,
      flowStartingPointCount,
      preservedNonUviNodeCount,
      replacedUviNodeCount,
      fontsUsed: Array.from(fonts.usedFonts),
      warnings
    };
    post(report);
    figma.notify(`UVI generated ${screenCount} screens, ${componentCount} components & ${prototypeLinkCount} prototype links.`);
  }
  figma.showUI(__html__, {
    width: 440,
    height: 610,
    title: "UVI Product UI Generator (Local)"
  });
  figma.ui.onmessage = async (msg) => {
    if (msg.type === "cancel") {
      cancelled = true;
      return;
    }
    if (msg.type === "close") {
      figma.closePlugin();
      return;
    }
    if (msg.type === "generate") {
      try {
        await runGeneration(msg.options);
      } catch (err) {
        post({
          type: "error",
          message: err instanceof Error ? err.message : String(err)
        });
      }
    }
  };
})();
