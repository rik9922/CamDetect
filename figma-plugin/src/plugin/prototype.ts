import type { PageBuildContext, ScreenKey } from './types';

function makeNavigateReaction(destinationId: string, navigation: 'NAVIGATE' | 'SWAP' | 'OVERLAY' = 'NAVIGATE'): Reaction {
  return {
    trigger: { type: 'ON_CLICK' },
    actions: [
      {
        type: 'NODE',
        destinationId,
        navigation,
        transition: {
          type: 'DISSOLVE',
          easing: { type: 'EASE_OUT' },
          duration: 0.18,
        },
        resetScrollPosition: false,
      },
    ],
  };
}

function collectSamePageFrameIds(page: PageNode): Set<string> {
  const ids = new Set<string>();
  const walk = (container: ChildrenMixin) => {
    for (const child of container.children) {
      if (child.type === 'SECTION') {
        walk(child as SectionNode);
      } else if (child.type === 'FRAME') {
        ids.add(child.id);
      }
    }
  };
  walk(page);
  return ids;
}

export async function wireSamePagePrototypes(
  ctx: PageBuildContext,
  pageGroup: 'p01' | 'p02'
): Promise<{ linkCount: number; flowCount: number }> {
  const pageFrameIds = collectSamePageFrameIds(ctx.page);
  let linkCount = 0;

  // Group reactions per source node so we never overwrite an earlier link
  const bySource = new Map<string, { node: PageBuildContext['pendingLinks'][number]['sourceNode']; reactions: Reaction[] }>();

  for (const link of ctx.pendingLinks) {
    const dest = ctx.screens.get(link.targetKey);
    if (!dest) {
      ctx.stats.warnings.push(`Skipped prototype link to missing screen "${link.targetKey}"`);
      continue;
    }
    // Enforce same-page target strictly (allowing frames nested inside SectionNodes on ctx.page)
    if (!pageFrameIds.has(dest.id)) {
      ctx.stats.warnings.push(`Skipped cross-page link to "${link.targetKey}"`);
      continue;
    }
    const existing = bySource.get(link.sourceNode.id);
    const rx = makeNavigateReaction(dest.id, link.navigation ?? 'NAVIGATE');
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

  // Flow starting points (frames on ctx.page, including inside SectionNodes)
  const flowDefs: Array<[ScreenKey, string]> =
    pageGroup === 'p01'
      ? [
          ['onb-01', 'Journey A — First-Run Onboarding'],
          ['overview', 'Journey B — Overview & Live Studio'],
          ['cam-setup', 'Journey C — Camera Setup & Modules'],
          ['ai-workspace', 'Journey D — Events & AI Companion'],
        ]
      : [
          ['exp-gallery', 'Journey E — Experiences & Automations'],
          ['ana-overview', 'Journey F — Analytics & Reports'],
          ['mdl-catalogue', 'Journey G — Models, Runtime & Privacy'],
        ];

  const startingPoints: Array<{ nodeId: string; name: string }> = [];
  for (const [key, name] of flowDefs) {
    const screen = ctx.screens.get(key);
    if (screen && pageFrameIds.has(screen.id)) {
      startingPoints.push({ nodeId: screen.id, name });
    }
  }

  ctx.page.flowStartingPoints = startingPoints;

  return { linkCount, flowCount: startingPoints.length };
}
