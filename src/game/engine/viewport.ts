export interface ViewportProbe {
  width: number;
  height: number;
  coarsePointer: boolean;
  maxTouchPoints: number;
}

export function isLandscapePhoneViewport(width: number, height: number): boolean {
  return width > height && height > 0 && height <= 540 && width >= 500;
}

export function shouldAutoEnableTouchControls(probe: ViewportProbe): boolean {
  const minDim = Math.min(probe.width, probe.height);
  if (probe.coarsePointer) return true;
  if (probe.width < 768) return true;
  if (minDim > 0 && minDim < 540) return true;
  if (probe.maxTouchPoints > 0 && minDim < 768) return true;
  return false;
}

export function computeResponsiveCameraZoom(width: number, height: number): number {
  const minDim = Math.min(width, height);
  if (width < 520) {
    return Math.max(0.68, Math.min(0.82, width / 500));
  }
  if (isLandscapePhoneViewport(width, height)) {
    return Math.max(0.68, Math.min(0.8, height / 520));
  }
  if (minDim < 500) {
    return 0.78;
  }
  return 1;
}

export interface ActionButtonGeom {
  id: 'attack' | 'skill' | 'skill2' | 'skill3' | 'parry' | 'dash' | 'ultimate';
  right: number;
  bottom: number;
  size: number;
}

/**
 * Two-ring radial thumb arc anchored at bottom-right inside a 192x162 cluster.
 * Every button satisfies >= 44px touch target with >= 11px edge-to-edge clearance.
 */
export const LANDSCAPE_ACTION_BUTTONS: readonly ActionButtonGeom[] = [
  { id: 'attack', right: 0, bottom: 0, size: 62 },
  { id: 'skill', right: 2, bottom: 74, size: 44 },
  { id: 'skill2', right: 55, bottom: 57, size: 44 },
  { id: 'dash', right: 75, bottom: 1, size: 44 },
  { id: 'skill3', right: 108, bottom: 82, size: 44 },
  { id: 'parry', right: 126, bottom: 26, size: 44 },
  { id: 'ultimate', right: 54, bottom: 112, size: 44 },
] as const;

export function computeMinActionGap(buttons: readonly ActionButtonGeom[]): {
  minGap: number;
  pair: [string, string] | null;
} {
  let minGap = Number.POSITIVE_INFINITY;
  let pair: [string, string] | null = null;
  for (let i = 0; i < buttons.length; i += 1) {
    const a = buttons[i];
    const ax = a.right + a.size * 0.5;
    const ay = a.bottom + a.size * 0.5;
    for (let j = i + 1; j < buttons.length; j += 1) {
      const b = buttons[j];
      const bx = b.right + b.size * 0.5;
      const by = b.bottom + b.size * 0.5;
      const gap = Math.hypot(ax - bx, ay - by) - (a.size + b.size) * 0.5;
      if (gap < minGap) {
        minGap = gap;
        pair = [a.id, b.id];
      }
    }
  }
  return { minGap: Math.round(minGap * 10) / 10, pair };
}

