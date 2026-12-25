export interface GenerateOptions {
  preserveExisting: boolean;
  generatePage00: boolean;
  generatePage01: boolean;
  generatePage02: boolean;
  wirePrototypes: boolean;
  zoomToContent: boolean;
}

export interface ProgressMessage {
  type: 'progress';
  step: number;
  total: number;
  label: string;
}

export interface CompleteReport {
  type: 'complete';
  durationMs: number;
  pagesCreatedOrUpdated: string[];
  variableCount: number;
  paintStyleCount: number;
  textStyleCount: number;
  effectStyleCount: number;
  iconCount: number;
  componentCount: number;
  componentSetCount: number;
  screenCount: number;
  prototypeLinkCount: number;
  flowStartingPointCount: number;
  preservedNonUviNodeCount: number;
  replacedUviNodeCount: number;
  fontsUsed: string[];
  warnings: string[];
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export type PluginToUIMessage = ProgressMessage | CompleteReport | ErrorMessage;

export type UIToPluginMessage =
  | { type: 'generate'; options: GenerateOptions }
  | { type: 'cancel' }
  | { type: 'close' };

export type ScreenKey =
  // Page 01 — Onboarding
  | 'onb-01'
  | 'onb-02'
  | 'onb-03'
  | 'onb-04'
  | 'onb-05'
  // Page 01 — Overview & Live Studio
  | 'overview'
  | 'live-default'
  | 'live-expanded'
  | 'live-panel'
  | 'live-event-selected'
  | 'live-paused'
  | 'live-overloaded'
  | 'live-unavailable'
  // Page 01 — Cameras
  | 'cam-setup'
  | 'cam-management'
  | 'cam-details'
  | 'cam-test'
  | 'cam-perm-dialog'
  | 'cam-perm-denied'
  | 'cam-multi'
  | 'cam-multi-focus'
  // Page 01 — Modules
  | 'mod-catalogue'
  | 'mod-human'
  | 'mod-hands'
  | 'mod-pose'
  | 'mod-motion'
  | 'mod-object'
  | 'mod-environment'
  // Page 01 — Events & AI
  | 'events-timeline'
  | 'event-drawer'
  | 'event-evidence'
  | 'ai-workspace'
  | 'ai-companion'
  // Page 01 — Responsive
  | 'resp-1024'
  | 'resp-overview-1024'
  | 'resp-768'
  | 'resp-events-768'
  // Page 02 — Experiences
  | 'exp-gallery'
  | 'exp-details'
  | 'exp-game'
  | 'exp-preview'
  // Page 02 — Automations
  | 'auto-overview'
  | 'auto-create'
  | 'auto-condition'
  | 'auto-action'
  | 'auto-preview'
  | 'auto-history'
  | 'auto-error'
  // Page 02 — Analytics
  | 'ana-overview'
  | 'ana-events'
  | 'ana-timeline'
  | 'ana-heatmap'
  | 'ana-trajectory'
  | 'ana-reports'
  | 'ana-export'
  // Page 02 — Models & Processing
  | 'mdl-catalogue'
  | 'mdl-details'
  | 'mdl-install'
  | 'mdl-installed'
  | 'mdl-profiles'
  // Page 02 — Runtime & Diagnostics
  | 'run-overview'
  | 'run-perf'
  | 'run-worker'
  // Page 02 — Privacy & Security
  | 'priv-centre'
  | 'priv-retention'
  | 'priv-delete'
  | 'priv-security'
  // Page 02 — Settings & Support
  | 'set-general'
  | 'set-camera'
  | 'set-processing'
  | 'set-appearance'
  | 'sup-offline'
  | 'sup-troubleshoot';

export interface PrototypeLink {
  sourceNode: SceneNode & { setReactionsAsync(reactions: Reaction[]): Promise<void> };
  targetKey: ScreenKey;
  navigation?: 'NAVIGATE' | 'SWAP' | 'OVERLAY';
  label?: string;
}

export interface PageBuildContext {
  page: PageNode;
  screens: Map<ScreenKey, FrameNode>;
  pendingLinks: PrototypeLink[];
  stats: {
    screenCount: number;
    componentCount: number;
    componentSetCount: number;
    iconCount: number;
    warnings: string[];
  };
  yieldStep: (label: string) => Promise<void>;
}

export type BadgeTone =
  | 'teal'
  | 'lime'
  | 'live'
  | 'warning'
  | 'error'
  | 'info'
  | 'purple'
  | 'neutral'
  | 'dark';

export type NavSectionId =
  | 'overview'
  | 'live'
  | 'cameras'
  | 'modules'
  | 'events'
  | 'ai'
  | 'experiences'
  | 'automations'
  | 'analytics'
  | 'models'
  | 'runtime'
  | 'privacy'
  | 'settings';
