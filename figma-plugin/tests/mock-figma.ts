const VALID_TRIGGER_TYPES = new Set([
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

const VALID_NAVIGATION_TYPES = new Set(['NAVIGATE', 'SWAP', 'OVERLAY', 'SCROLL_TO', 'CHANGE_TO']);

const VALID_NODE_ACTION_KEYS = new Set([
  'type',
  'destinationId',
  'navigation',
  'transition',
  'overlayRelativePosition',
  'resetVideoPosition',
  'resetScrollPosition',
  'resetInteractiveComponents',
]);

const VALID_SIMPLE_TRANSITION_TYPES = new Set(['DISSOLVE', 'SMART_ANIMATE', 'SCROLL_ANIMATE']);
const VALID_DIRECTIONAL_TRANSITION_TYPES = new Set(['MOVE_IN', 'MOVE_OUT', 'PUSH', 'SLIDE_IN', 'SLIDE_OUT']);
const VALID_TRANSITION_DIRECTIONS = new Set(['LEFT', 'RIGHT', 'TOP', 'BOTTOM']);

const VALID_EASING_TYPES = new Set([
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

const VALID_ACTION_TYPES = new Set([
  'BACK',
  'CLOSE',
  'URL',
  'UPDATE_MEDIA_RUNTIME',
  'SET_VARIABLE',
  'SET_VARIABLE_MODE',
  'CONDITIONAL',
  'NODE',
]);

const VALID_VARIABLE_SCOPES = new Set([
  'ALL_SCOPES',
  'TEXT_CONTENT',
  'CORNER_RADIUS',
  'WIDTH_HEIGHT',
  'GAP',
  'ALL_FILLS',
  'FRAME_FILL',
  'SHAPE_FILL',
  'TEXT_FILL',
  'STROKE_COLOR',
  'STROKE_FLOAT',
  'EFFECT_FLOAT',
  'EFFECT_COLOR',
  'OPACITY',
  'FONT_FAMILY',
  'FONT_STYLE',
  'FONT_WEIGHT',
  'FONT_SIZE',
  'LINE_HEIGHT',
  'LETTER_SPACING',
  'PARAGRAPH_SPACING',
  'PARAGRAPH_INDENT',
]);

const VALID_SCOPES_BY_TYPE: Record<string, Set<string>> = {
  COLOR: new Set(['ALL_SCOPES', 'ALL_FILLS', 'FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR', 'EFFECT_COLOR']),
  FLOAT: new Set([
    'ALL_SCOPES',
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
  ]),
  STRING: new Set(['ALL_SCOPES', 'TEXT_CONTENT', 'FONT_FAMILY', 'FONT_STYLE']),
  BOOLEAN: new Set(['ALL_SCOPES']),
};

const VALID_CODE_SYNTAX_PLATFORMS = new Set(['WEB', 'ANDROID', 'iOS']);

function assertValidReactions(reactions: any[], nodeName: string): void {
  if (!Array.isArray(reactions)) {
    throw new Error(`setReactionsAsync on "${nodeName}": expected an array`);
  }
  for (const rx of reactions) {
    if (!rx || typeof rx !== 'object') {
      throw new Error(`Invalid reaction object on "${nodeName}"`);
    }
    if (rx.trigger !== null) {
      if (!rx.trigger || typeof rx.trigger !== 'object' || !VALID_TRIGGER_TYPES.has(rx.trigger.type)) {
        throw new Error(`Invalid trigger.type "${rx.trigger?.type}" on "${nodeName}"`);
      }
    }
    if (rx.actions !== undefined) {
      if (!Array.isArray(rx.actions)) {
        throw new Error(`Invalid reaction.actions on "${nodeName}": expected array`);
      }
      for (const act of rx.actions) {
        if (!act || typeof act !== 'object') {
          throw new Error(`Invalid action object on "${nodeName}"`);
        }
        if (!VALID_ACTION_TYPES.has(act.type)) {
          throw new Error(`Invalid action.type "${act.type}" on "${nodeName}" (not in Figma Plugin API v1.0.0 Action)`);
        }
        if (act.type === 'NODE') {
          for (const key of Object.keys(act)) {
            if (!VALID_NODE_ACTION_KEYS.has(key)) {
              throw new Error(`Invalid NODE action property "${key}" on "${nodeName}" (not in Figma Plugin API v1.0.0 Action)`);
            }
          }
          if (act.destinationId !== null && typeof act.destinationId !== 'string') {
            throw new Error(`Invalid NODE action destinationId on "${nodeName}"`);
          }
          if (!VALID_NAVIGATION_TYPES.has(act.navigation)) {
            throw new Error(`Invalid NODE action navigation "${act.navigation}" on "${nodeName}"`);
          }
          for (const boolKey of ['resetVideoPosition', 'resetScrollPosition', 'resetInteractiveComponents']) {
            if (act[boolKey] !== undefined && typeof act[boolKey] !== 'boolean') {
              throw new Error(`Invalid NODE action ${boolKey} type on "${nodeName}": expected boolean`);
            }
          }
          if (act.overlayRelativePosition !== undefined) {
            const p = act.overlayRelativePosition;
            if (!p || typeof p !== 'object' || typeof p.x !== 'number' || typeof p.y !== 'number') {
              throw new Error(`Invalid NODE action overlayRelativePosition on "${nodeName}"`);
            }
          }
          if (act.transition !== null) {
            const tr = act.transition;
            if (!tr || typeof tr !== 'object') {
              throw new Error(`Invalid NODE action transition on "${nodeName}"`);
            }
            const isSimple = VALID_SIMPLE_TRANSITION_TYPES.has(tr.type);
            const isDir = VALID_DIRECTIONAL_TRANSITION_TYPES.has(tr.type);
            if (!isSimple && !isDir) {
              throw new Error(`Invalid transition.type "${tr.type}" on "${nodeName}"`);
            }
            if (isDir) {
              if (!VALID_TRANSITION_DIRECTIONS.has(tr.direction)) {
                throw new Error(`Invalid directional transition.direction "${tr.direction}" on "${nodeName}"`);
              }
              if (typeof tr.matchLayers !== 'boolean') {
                throw new Error(`Invalid directional transition.matchLayers on "${nodeName}"`);
              }
            }
            if (typeof tr.duration !== 'number' || !Number.isFinite(tr.duration) || tr.duration < 0) {
              throw new Error(`Invalid transition.duration "${tr.duration}" on "${nodeName}"`);
            }
            if (!tr.easing || typeof tr.easing !== 'object' || !VALID_EASING_TYPES.has(tr.easing.type)) {
              throw new Error(`Invalid transition.easing.type "${tr.easing?.type}" on "${nodeName}"`);
            }
            if (tr.easing.type === 'CUSTOM_CUBIC_BEZIER' && !tr.easing.easingFunctionCubicBezier) {
              throw new Error(`CUSTOM_CUBIC_BEZIER easing missing easingFunctionCubicBezier on "${nodeName}"`);
            }
            if (tr.easing.type === 'CUSTOM_SPRING' && !tr.easing.easingFunctionSpring) {
              throw new Error(`CUSTOM_SPRING easing missing easingFunctionSpring on "${nodeName}"`);
            }
          }
        }
      }
    }
  }
}

export interface MockNode {
  id: string;
  type: string;
  name: string;
  parent: MockNode | null;
  children: MockNode[];
  x: number;
  y: number;
  width: number;
  height: number;
  fills: any[];
  strokes: any[];
  strokeWeight: number;
  strokeAlign: string;
  cornerRadius: number;
  opacity: number;
  clipsContent: boolean;
  effects: any[];
  layoutMode: string;
  layoutWrap: string;
  itemSpacing: number;
  counterAxisSpacing: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  primaryAxisAlignItems: string;
  counterAxisAlignItems: string;
  primaryAxisSizingMode: string;
  counterAxisSizingMode: string;
  layoutSizingHorizontal: string;
  layoutGrow: number;
  characters: string;
  fontName: { family: string; style: string };
  fontSize: number;
  lineHeight: any;
  letterSpacing: any;
  textAlignHorizontal: string;
  textAutoResize: string;
  description: string;
  backgrounds: any[];
  flowStartingPoints: Array<{ nodeId: string; name: string }>;
  _reactions: any[];
  _svg?: string;
  _loaded?: boolean;
  boundVariables: Record<string, any>;
  textStyleId: string;
  effectStyleId: string;
  mainComponent?: MockNode;
  visible: boolean;
  appendChild: (child: MockNode) => void;
  remove: () => void;
  resize: (w: number, h: number) => void;
  resizeWithoutConstraints: (w: number, h: number) => void;
  setBoundVariable: (field: string, variable: any) => void;
  setTextStyleIdAsync: (id: string) => Promise<void>;
  setEffectStyleIdAsync: (id: string) => Promise<void>;
  findOne: (pred: (n: MockNode) => boolean) => MockNode | null;
  findAllWithCriteria: (criteria: { types: string[] }) => MockNode[];
  createInstance: () => MockNode;
  loadAsync: () => Promise<void>;
  setReactionsAsync: (rx: any[]) => Promise<void>;
  getReactionsAsync: () => Promise<any[]>;
}

export interface MockRuntimeOptions {
  includeManrope?: boolean;
  initialPages?: string[];
  maxPages?: number;
}

export function createMockFigma(opts: MockRuntimeOptions = {}) {
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}:${seq++}`;
  const maxPages = opts.maxPages ?? 3;
  const includeManrope = opts.includeManrope ?? true;

  const collections: any[] = [];
  const variables: any[] = [];
  const paintStyles: any[] = [];
  const textStyles: any[] = [];
  const effectStyles: any[] = [];
  const loadedFonts = new Set<string>();
  const postedMessages: any[] = [];
  const notifications: string[] = [];
  let svgCount = 0;
  const svgsImported: Array<{ name: string; svg: string }> = [];
  let closed = false;

  const makeNode = (type: string, name = type): MockNode => {
    const node: any = {
      id: nextId(type.toLowerCase()),
      type,
      name,
      parent: null,
      children: [],
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      fills: [],
      strokes: [],
      strokeWeight: 0,
      strokeAlign: 'INSIDE',
      cornerRadius: 0,
      opacity: 1,
      clipsContent: false,
      effects: [],
      layoutMode: 'NONE',
      layoutWrap: 'NO_WRAP',
      itemSpacing: 0,
      counterAxisSpacing: 0,
      paddingTop: 0,
      paddingRight: 0,
      paddingBottom: 0,
      paddingLeft: 0,
      primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: 'MIN',
      primaryAxisSizingMode: 'AUTO',
      counterAxisSizingMode: 'AUTO',
      layoutSizingHorizontal: 'FIXED',
      layoutGrow: 0,
      characters: '',
      fontName: { family: 'Inter', style: 'Regular' },
      fontSize: 13,
      lineHeight: { unit: 'AUTO' },
      letterSpacing: { value: 0, unit: 'PIXELS' },
      textAlignHorizontal: 'LEFT',
      textAutoResize: 'WIDTH_AND_HEIGHT',
      description: '',
      backgrounds: [],
      flowStartingPoints: [],
      _reactions: [],
      _loaded: true,
      boundVariables: {},
      textStyleId: '',
      effectStyleId: '',
      visible: true,
      appendChild(child: MockNode) {
        if (child.parent && child.parent !== node) {
          const idx = child.parent.children.indexOf(child);
          if (idx !== -1) child.parent.children.splice(idx, 1);
        }
        if (!node.children.includes(child)) {
          node.children.push(child);
        }
        child.parent = node;
      },
      remove() {
        if (node.parent) {
          const idx = node.parent.children.indexOf(node);
          if (idx !== -1) node.parent.children.splice(idx, 1);
          node.parent = null;
        }
      },
      resize(w: number, h: number) {
        if (!Number.isFinite(w) || !Number.isFinite(h) || w < 0 || h < 0) {
          throw new Error(`Invalid resize(${w}, ${h}) on ${node.name}`);
        }
        node.width = w;
        node.height = h;
      },
      resizeWithoutConstraints(w: number, h: number) {
        if (!Number.isFinite(w) || !Number.isFinite(h) || w < 0 || h < 0) {
          throw new Error(`Invalid resizeWithoutConstraints(${w}, ${h}) on ${node.name}`);
        }
        node.width = w;
        node.height = h;
      },
      setBoundVariable(field: string, variable: any) {
        if (!variable || !variable.id) {
          throw new Error(`Invalid variable passed to setBoundVariable("${field}") on "${node.name}"`);
        }
        node.boundVariables[field] = { type: 'VARIABLE_ALIAS', id: variable.id };
      },
      async setTextStyleIdAsync(id: string) {
        node.textStyleId = id;
      },
      async setEffectStyleIdAsync(id: string) {
        node.effectStyleId = id;
      },
      findOne(pred: (n: MockNode) => boolean): MockNode | null {
        for (const ch of node.children) {
          if (pred(ch)) return ch;
          const deep = ch.findOne(pred);
          if (deep) return deep;
        }
        return null;
      },
      findAllWithCriteria(criteria: { types: string[] }): MockNode[] {
        const set = new Set(criteria.types);
        const out: MockNode[] = [];
        const walk = (n: MockNode) => {
          for (const ch of n.children) {
            if (set.has(ch.type)) out.push(ch);
            walk(ch);
          }
        };
        walk(node);
        return out;
      },
      createInstance(): MockNode {
        if (node.type !== 'COMPONENT') {
          throw new Error(`createInstance() called on non-COMPONENT node "${node.name}" (${node.type})`);
        }
        const cloneTree = (src: MockNode): MockNode => {
          const c = makeNode(src.type === 'COMPONENT' ? 'INSTANCE' : src.type, src.name);
          Object.assign(c, {
            x: src.x,
            y: src.y,
            width: src.width,
            height: src.height,
            fills: JSON.parse(JSON.stringify(src.fills)),
            strokes: JSON.parse(JSON.stringify(src.strokes)),
            strokeWeight: src.strokeWeight,
            strokeAlign: src.strokeAlign,
            cornerRadius: src.cornerRadius,
            opacity: src.opacity,
            clipsContent: src.clipsContent,
            effects: JSON.parse(JSON.stringify(src.effects)),
            layoutMode: src.layoutMode,
            layoutWrap: src.layoutWrap,
            itemSpacing: src.itemSpacing,
            counterAxisSpacing: src.counterAxisSpacing,
            paddingTop: src.paddingTop,
            paddingRight: src.paddingRight,
            paddingBottom: src.paddingBottom,
            paddingLeft: src.paddingLeft,
            primaryAxisAlignItems: src.primaryAxisAlignItems,
            counterAxisAlignItems: src.counterAxisAlignItems,
            primaryAxisSizingMode: src.primaryAxisSizingMode,
            counterAxisSizingMode: src.counterAxisSizingMode,
            characters: src.characters,
            fontName: { ...src.fontName },
            fontSize: src.fontSize,
            lineHeight: src.lineHeight ? { ...src.lineHeight } : { unit: 'AUTO' },
            letterSpacing: src.letterSpacing ? { ...src.letterSpacing } : { value: 0, unit: 'PIXELS' },
            textAlignHorizontal: src.textAlignHorizontal,
            textAutoResize: src.textAutoResize,
            boundVariables: JSON.parse(JSON.stringify(src.boundVariables)),
            textStyleId: src.textStyleId,
            effectStyleId: src.effectStyleId,
            visible: src.visible,
          });
          for (const ch of src.children) {
            c.appendChild(cloneTree(ch));
          }
          return c;
        };
        const inst = cloneTree(node);
        inst.mainComponent = node;
        _currentPage.appendChild(inst);
        return inst;
      },
      async loadAsync() {
        node._loaded = true;
      },
      async setReactionsAsync(rx: any[]) {
        assertValidReactions(rx, node.name);
        node._reactions = rx;
      },
      async getReactionsAsync() {
        return node._reactions;
      },
    };

    // Under dynamic-page manifest, writing `node.reactions = ...` directly must throw
    Object.defineProperty(node, 'reactions', {
      get() {
        return node._reactions;
      },
      set() {
        throw new Error('dynamic-page violation: use await node.setReactionsAsync(...) instead of setting node.reactions');
      },
    });

    return node as MockNode;
  };

  const root = makeNode('DOCUMENT', 'Universal Visual Intelligence — Product UI');
  const initNames = opts.initialPages ?? ['Page 1'];
  for (const pn of initNames) {
    const p = makeNode('PAGE', pn);
    p._loaded = false;
    root.appendChild(p);
  }
  let _currentPage: MockNode = root.children[0];

  const availableFonts = [
    { fontName: { family: 'Inter', style: 'Regular' } },
    { fontName: { family: 'Inter', style: 'Medium' } },
    { fontName: { family: 'Inter', style: 'Semi Bold' } },
    { fontName: { family: 'Inter', style: 'Bold' } },
    ...(includeManrope
      ? [
          { fontName: { family: 'Manrope', style: 'Regular' } },
          { fontName: { family: 'Manrope', style: 'Medium' } },
          { fontName: { family: 'Manrope', style: 'SemiBold' } },
          { fontName: { family: 'Manrope', style: 'Bold' } },
        ]
      : []),
  ];

  const availableFontKeys = new Set(availableFonts.map((f) => `${f.fontName.family}::${f.fontName.style}`));

  const mockFigma: any = {
    root,
    ui: {
      onmessage: null as any,
      postMessage(msg: any) {
        postedMessages.push(msg);
      },
    },
    viewport: {
      scrollAndZoomIntoView(_nodes: any[]) {},
    },
    showUI(_html: string, _opts: any) {},
    closePlugin() {
      closed = true;
    },
    notify(msg: string) {
      notifications.push(msg);
    },
    async listAvailableFontsAsync() {
      return availableFonts;
    },
    async loadFontAsync(fn: { family: string; style: string }) {
      const k = `${fn.family}::${fn.style}`;
      if (!availableFontKeys.has(k)) {
        throw new Error(`Font not available in mock Figma: ${k}`);
      }
      loadedFonts.add(k);
    },
    async setCurrentPageAsync(page: MockNode) {
      _currentPage = page;
      page._loaded = true;
    },
    createPage() {
      if (root.children.length >= maxPages) {
        throw new Error(`Starter plan limit exceeded: cannot create page #${root.children.length + 1} (max ${maxPages})`);
      }
      const p = makeNode('PAGE', `Page ${root.children.length + 1}`);
      root.appendChild(p);
      return p;
    },
    createFrame() {
      const f = makeNode('FRAME', 'Frame');
      _currentPage.appendChild(f);
      return f;
    },
    createSection() {
      const s = makeNode('SECTION', 'Section');
      _currentPage.appendChild(s);
      return s;
    },
    createRectangle() {
      const r = makeNode('RECTANGLE', 'Rectangle');
      _currentPage.appendChild(r);
      return r;
    },
    createEllipse() {
      const e = makeNode('ELLIPSE', 'Ellipse');
      _currentPage.appendChild(e);
      return e;
    },
    createText() {
      const t = makeNode('TEXT', 'Text');
      _currentPage.appendChild(t);
      return t;
    },
    createNodeFromSvg(svg: string) {
      if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) {
        throw new Error('SVG missing xmlns attribute');
      }
      if (/base64|<image|<foreignObject/i.test(svg)) {
        throw new Error(`Disallowed SVG construct in: ${svg.slice(0, 80)}`);
      }
      svgCount++;
      const f = makeNode('FRAME', 'SVG');
      f._svg = svg;
      svgsImported.push({ name: f.name, svg });
      // Add an editable vector child just like Figma does
      const vec = makeNode('VECTOR', 'Vector');
      f.appendChild(vec);
      _currentPage.appendChild(f);
      return f;
    },
    createComponentFromNode(node: MockNode) {
      const comp = makeNode('COMPONENT', node.name);
      Object.assign(comp, {
        width: node.width,
        height: node.height,
        fills: node.fills,
        strokes: node.strokes,
        cornerRadius: node.cornerRadius,
        layoutMode: node.layoutMode,
        itemSpacing: node.itemSpacing,
        paddingTop: node.paddingTop,
        paddingRight: node.paddingRight,
        paddingBottom: node.paddingBottom,
        paddingLeft: node.paddingLeft,
      });
      for (const ch of [...node.children]) {
        comp.appendChild(ch);
      }
      const parent = node.parent;
      node.remove();
      if (parent) parent.appendChild(comp);
      else _currentPage.appendChild(comp);
      return comp;
    },
    combineAsVariants(nodes: MockNode[], parent: MockNode) {
      if (nodes.length === 0) throw new Error('combineAsVariants called with empty list');
      const set = makeNode('COMPONENT_SET', 'Component Set');
      for (const n of nodes) {
        if (n.type !== 'COMPONENT') throw new Error(`Expected COMPONENT, got ${n.type}`);
        set.appendChild(n);
      }
      parent.appendChild(set);
      return set;
    },
    createPaintStyle() {
      const s = { id: nextId('ps'), name: '', description: '', paints: [] as any[] };
      paintStyles.push(s);
      return s;
    },
    createTextStyle() {
      const s = { id: nextId('ts'), name: '', description: '', fontName: null as any, fontSize: 12, lineHeight: null as any, letterSpacing: null as any };
      textStyles.push(s);
      return s;
    },
    createEffectStyle() {
      const s = { id: nextId('es'), name: '', description: '', effects: [] as any[] };
      effectStyles.push(s);
      return s;
    },
    async getLocalPaintStylesAsync() {
      return [...paintStyles];
    },
    async getLocalTextStylesAsync() {
      return [...textStyles];
    },
    async getLocalEffectStylesAsync() {
      return [...effectStyles];
    },
    getLocalPaintStyles() {
      throw new Error('dynamic-page violation: use getLocalPaintStylesAsync()');
    },
    getLocalTextStyles() {
      throw new Error('dynamic-page violation: use getLocalTextStylesAsync()');
    },
    getLocalEffectStyles() {
      throw new Error('dynamic-page violation: use getLocalEffectStylesAsync()');
    },
    variables: {
      async getLocalVariableCollectionsAsync() {
        return [...collections];
      },
      async getLocalVariablesAsync() {
        return [...variables];
      },
      getLocalVariableCollections() {
        throw new Error('dynamic-page violation: use getLocalVariableCollectionsAsync()');
      },
      getLocalVariables() {
        throw new Error('dynamic-page violation: use getLocalVariablesAsync()');
      },
      setBoundVariableForPaint(paint: any, field: string, variable: any) {
        if (!paint || paint.type !== 'SOLID') {
          throw new Error('setBoundVariableForPaint requires a SOLID paint');
        }
        if (!variable || !variable.id) {
          throw new Error('setBoundVariableForPaint requires a valid Variable');
        }
        return {
          ...paint,
          boundVariables: {
            ...(paint.boundVariables || {}),
            [field]: { type: 'VARIABLE_ALIAS', id: variable.id },
          },
        };
      },
      createVariableCollection(name: string) {
        const modeId = nextId('mode');
        const col: any = {
          id: nextId('varcol'),
          name,
          modes: [{ modeId, name: 'Mode 1' }],
          renameMode(id: string, newName: string) {
            const m = col.modes.find((x: any) => x.modeId === id);
            if (m) m.name = newName;
          },
          addMode() {
            throw new Error('Starter plan limit violation: addMode() is forbidden (max 1 variable mode per collection)');
          },
        };
        collections.push(col);
        return col;
      },
      createVariable(name: string, colOrId: any, resolvedType: string) {
        const colId = typeof colOrId === 'string' ? colOrId : colOrId.id;
        let _scopes: string[] = ['ALL_SCOPES'];
        const _codeSyntax: Record<string, string> = {};
        const v: any = {
          id: nextId('var'),
          name,
          variableCollectionId: colId,
          resolvedType,
          description: '',
          valuesByMode: {} as Record<string, any>,
          get scopes() {
            return [..._scopes];
          },
          set scopes(next: string[]) {
            if (!Array.isArray(next)) {
              throw new Error(`Invalid scopes on variable "${name}": expected array`);
            }
            const allowedForType = VALID_SCOPES_BY_TYPE[resolvedType];
            for (const s of next) {
              if (!VALID_VARIABLE_SCOPES.has(s)) {
                throw new Error(`Invalid VariableScope "${s}" on variable "${name}"`);
              }
              if (allowedForType && !allowedForType.has(s)) {
                throw new Error(`Incompatible VariableScope "${s}" for ${resolvedType} variable "${name}"`);
              }
            }
            _scopes = [...next];
          },
          get codeSyntax() {
            return { ..._codeSyntax };
          },
          setValueForMode(modeId: string, val: any) {
            v.valuesByMode[modeId] = val;
          },
          setVariableCodeSyntax(platform: string, value: string) {
            if (!VALID_CODE_SYNTAX_PLATFORMS.has(platform)) {
              throw new Error(`Invalid CodeSyntaxPlatform "${platform}" on variable "${name}"`);
            }
            if (typeof value !== 'string') {
              throw new Error(`Invalid code syntax value on variable "${name}": expected string`);
            }
            _codeSyntax[platform] = value;
          },
          removeVariableCodeSyntax(platform: string) {
            if (!VALID_CODE_SYNTAX_PLATFORMS.has(platform)) {
              throw new Error(`Invalid CodeSyntaxPlatform "${platform}" on variable "${name}"`);
            }
            delete _codeSyntax[platform];
          },
        };
        variables.push(v);
        return v;
      },
    },
    // Enforce dynamic-page currentPage setter trap
    get currentPage() {
      return _currentPage;
    },
    set currentPage(_p: MockNode) {
      throw new Error('dynamic-page violation: use await figma.setCurrentPageAsync(page)');
    },
  };

  return {
    figma: mockFigma,
    state: {
      root,
      collections,
      variables,
      paintStyles,
      textStyles,
      effectStyles,
      postedMessages,
      notifications,
      loadedFonts,
      svgsImported,
      get svgCount() {
        return svgCount;
      },
      get closed() {
        return closed;
      },
    },
    addNonUviFrame(page: MockNode, name: string): MockNode {
      const f = makeNode('FRAME', name);
      page.appendChild(f);
      return f;
    },
  };
}

export function walkNodes(node: MockNode, fn: (n: MockNode) => void): void {
  fn(node);
  for (const ch of node.children) {
    walkNodes(ch, fn);
  }
}

export function findScreenFrame(page: MockNode, pattern: RegExp): MockNode | undefined {
  for (const c of page.children) {
    if (c.type === 'SECTION') {
      const hit = c.children.find((sc) => pattern.test(sc.name));
      if (hit) return hit;
    } else if (pattern.test(c.name)) {
      return c;
    }
  }
  return undefined;
}
