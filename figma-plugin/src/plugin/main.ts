import { PAGE_NAMES, UVI_PREFIX } from './tokens';
import {
  collectAliveFrameIds,
  discoverPage00Components,
  ensureDesignTokens,
  flushStyleBindings,
  fonts,
  resetComponentRegistry,
  resetPendingStyleOps,
  solid,
  yieldFrame,
} from './figma-kit';
import { buildPage00 } from './page00';
import { buildPage01 } from './page01';
import { buildPage02 } from './page02';
import { wireSamePagePrototypes } from './prototype';
import type { CompleteReport, GenerateOptions, PageBuildContext, PluginToUIMessage, UIToPluginMessage } from './types';

let cancelled = false;

function post(msg: PluginToUIMessage): void {
  figma.ui.postMessage(msg);
}

async function resolveThreeStarterPages(
  targets: string[],
  preserveExisting: boolean
): Promise<Map<string, { page: PageNode; preservedCount: number; replacedCount: number }>> {
  const result = new Map<string, { page: PageNode; preservedCount: number; replacedCount: number }>();
  const remaining = new Set(figma.root.children);

  // Pass 1: exact name match
  for (const name of targets) {
    const match = figma.root.children.find((p) => p.name === name && remaining.has(p));
    if (match) {
      remaining.delete(match);
      result.set(name, { page: match, preservedCount: 0, replacedCount: 0 });
    }
  }

  // Pass 2: reuse empty untouched pages (e.g. default "Page 1") so Starter files stay <= 3 pages
  for (const name of targets) {
    if (result.has(name)) continue;
    let emptyMatch: PageNode | undefined;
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

  // Pass 3: create missing pages only while total pages <= 3 (Starter plan limit)
  for (const name of targets) {
    if (result.has(name)) continue;
    if (figma.root.children.length >= 3) {
      throw new Error(
        `Figma Starter plan allows a maximum of 3 pages per file. Found 3 existing non-empty pages without "${name}". Rename or clear an unused page, or uncheck "${name}" in the plugin UI.`
      );
    }
    const created = figma.createPage();
    created.name = name;
    result.set(name, { page: created, preservedCount: 0, replacedCount: 0 });
  }

  // Load and idempotently clear [UVI]-prefixed nodes (preserving non-UVI nodes when requested)
  for (const [, entry] of result) {
    await entry.page.loadAsync();
    await figma.setCurrentPageAsync(entry.page);
    if (preserveExisting) {
      const toRemove: SceneNode[] = [];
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
    // Prune stale flowStartingPoints referencing deleted nodes (including inside SectionNodes)
    if (entry.page.flowStartingPoints && entry.page.flowStartingPoints.length > 0) {
      const aliveIds = collectAliveFrameIds(entry.page);
      entry.page.flowStartingPoints = entry.page.flowStartingPoints.filter((fp) => aliveIds.has(fp.nodeId));
    }
    entry.page.backgrounds = [solid('#E9EDE7')];
  }

  return result;
}

function makeCtx(page: PageNode, stepRef: { current: number; total: number }): PageBuildContext {
  return {
    page,
    screens: new Map(),
    pendingLinks: [],
    stats: {
      screenCount: 0,
      componentCount: 0,
      componentSetCount: 0,
      iconCount: 0,
      warnings: [],
    },
    yieldStep: async (label: string) => {
      if (cancelled) throw new Error('Generation cancelled by user.');
      stepRef.current++;
      post({ type: 'progress', step: stepRef.current, total: stepRef.total, label });
      await yieldFrame();
    },
  };
}

async function runGeneration(options: GenerateOptions): Promise<void> {
  cancelled = false;
  const startedAt = Date.now();

  const targets: string[] = [];
  if (options.generatePage00) targets.push(PAGE_NAMES.p00);
  if (options.generatePage01) targets.push(PAGE_NAMES.p01);
  if (options.generatePage02) targets.push(PAGE_NAMES.p02);

  if (targets.length === 0) {
    throw new Error('Select at least one page to generate.');
  }

  const wireSteps =
    options.wirePrototypes
      ? (options.generatePage01 ? 1 : 0) + (options.generatePage02 ? 1 : 0)
      : 0;
  const totalSteps =
    2 +
    (options.generatePage00 ? 11 : 0) +
    (options.generatePage01 ? 6 : 0) +
    (options.generatePage02 ? 7 : 0) +
    wireSteps;

  const stepRef = { current: 0, total: totalSteps };

  stepRef.current++;
  post({ type: 'progress', step: stepRef.current, total: totalSteps, label: 'Loading fonts & checking Starter plan pages…' });
  await fonts.init();
  await yieldFrame();

  stepRef.current++;
  post({ type: 'progress', step: stepRef.current, total: totalSteps, label: 'Creating/updating variables & styles (1 mode: Light)…' });
  const tokens = await ensureDesignTokens();
  await yieldFrame();

  const pagesMap = await resolveThreeStarterPages(targets, options.preserveExisting);
  resetPendingStyleOps();
  resetComponentRegistry();

  // If running Page 01 / Page 02 without regenerating Page 00, discover existing Page 00 components for reuse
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
  const warnings: string[] = [...fonts.warnings];

  // Page 00
  if (options.generatePage00) {
    const entry = pagesMap.get(PAGE_NAMES.p00)!;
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

  // Page 01
  if (options.generatePage01) {
    const entry = pagesMap.get(PAGE_NAMES.p01)!;
    preservedNonUviNodeCount += entry.preservedCount;
    replacedUviNodeCount += entry.replacedCount;
    await figma.setCurrentPageAsync(entry.page);
    const ctx = makeCtx(entry.page, stepRef);
    await buildPage01(ctx);
    await flushStyleBindings();
    if (options.wirePrototypes) {
      stepRef.current++;
      post({ type: 'progress', step: stepRef.current, total: totalSteps, label: 'Wiring Page 01 same-page prototype flows (Journeys A–D)…' });
      const res = await wireSamePagePrototypes(ctx, 'p01');
      prototypeLinkCount += res.linkCount;
      flowStartingPointCount += res.flowCount;
    }
    screenCount += ctx.stats.screenCount;
    warnings.push(...ctx.stats.warnings);
  }

  // Page 02
  if (options.generatePage02) {
    const entry = pagesMap.get(PAGE_NAMES.p02)!;
    preservedNonUviNodeCount += entry.preservedCount;
    replacedUviNodeCount += entry.replacedCount;
    await figma.setCurrentPageAsync(entry.page);
    const ctx = makeCtx(entry.page, stepRef);
    await buildPage02(ctx);
    await flushStyleBindings();
    if (options.wirePrototypes) {
      stepRef.current++;
      post({ type: 'progress', step: stepRef.current, total: totalSteps, label: 'Wiring Page 02 same-page prototype flows (Journeys E–G)…' });
      const res = await wireSamePagePrototypes(ctx, 'p02');
      prototypeLinkCount += res.linkCount;
      flowStartingPointCount += res.flowCount;
    }
    screenCount += ctx.stats.screenCount;
    warnings.push(...ctx.stats.warnings);
  }

  // Focus user on first generated page
  const focusEntry = pagesMap.get(targets[0]);
  if (focusEntry && options.zoomToContent) {
    await figma.setCurrentPageAsync(focusEntry.page);
    const uviNodes = focusEntry.page.children.filter((n) => n.name.startsWith(UVI_PREFIX));
    if (uviNodes.length > 0) {
      figma.viewport.scrollAndZoomIntoView(uviNodes.slice(0, 6));
    }
  }

  const report: CompleteReport = {
    type: 'complete',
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
    warnings,
  };

  post(report);
  figma.notify(`UVI generated ${screenCount} screens, ${componentCount} components & ${prototypeLinkCount} prototype links.`);
}

figma.showUI(__html__, {
  width: 440,
  height: 610,
  title: 'UVI Product UI Generator (Local)',
});

figma.ui.onmessage = async (msg: UIToPluginMessage) => {
  if (msg.type === 'cancel') {
    cancelled = true;
    return;
  }
  if (msg.type === 'close') {
    figma.closePlugin();
    return;
  }
  if (msg.type === 'generate') {
    try {
      await runGeneration(msg.options);
    } catch (err) {
      post({
        type: 'error',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
