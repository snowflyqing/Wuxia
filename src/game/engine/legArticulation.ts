export interface LegSplitInfo {
  splitX: number;
  leftPivotXFrac: number;
  rightPivotXFrac: number;
  yStartFrac: number;
}

export const LEG_SLICE_START_FRAC = 0.73;

/**
 * Inspects a trimmed character sprite's alpha channel near the lower legs/boots
 * to decide whether it has two clearly separated boots (safe to articulate
 * individually) or a continuous flowing skirt/robe (keep cohesive hem slice).
 */
export function detectLegSplitFromAlpha(
  width: number,
  height: number,
  alphaAt: (x: number, y: number) => number,
  yStartFrac = LEG_SLICE_START_FRAC
): LegSplitInfo | null {
  if (width < 16 || height < 24) return null;

  const yMin = Math.max(0, Math.floor(height * Math.max(yStartFrac + 0.04, 0.78)));
  const yMax = Math.min(height - 1, Math.floor(height * 0.96));
  const bandH = yMax - yMin + 1;
  if (bandH < 6) return null;

  const xSearchMin = Math.max(3, Math.floor(width * 0.36));
  const xSearchMax = Math.min(width - 4, Math.ceil(width * 0.64));
  const centerX = width * 0.5;
  const opaqueThreshold = 60;

  let bestX = -1;
  let bestCount = Number.POSITIVE_INFINITY;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let x = xSearchMin; x <= xSearchMax; x++) {
    let count = 0;
    for (let y = yMin; y <= yMax; y++) {
      if (alphaAt(x, y) > opaqueThreshold) count++;
    }
    const dist = Math.abs(x - centerX);
    if (count < bestCount || (count === bestCount && dist < bestDist)) {
      bestCount = count;
      bestX = x;
      bestDist = dist;
    }
  }

  // Reject continuous floor-length robes/skirts that have no clear gap between legs
  if (bestX < 0 || bestCount > bandH * 0.16) {
    return null;
  }

  // Confirm both sides actually contain solid painted boot/leg pixels
  const upperEndY = Math.min(yMax, yMin + Math.max(3, Math.floor(bandH * 0.55)));
  let leftOpaque = 0;
  let rightOpaque = 0;
  let leftWeightX = 0;
  let leftWeightSum = 0;
  let rightWeightX = 0;
  let rightWeightSum = 0;

  for (let y = yMin; y <= yMax; y++) {
    for (let x = 0; x < bestX; x++) {
      if (alphaAt(x, y) > opaqueThreshold) {
        leftOpaque++;
        if (y <= upperEndY) {
          leftWeightX += x;
          leftWeightSum++;
        }
      }
    }
    for (let x = bestX + 1; x < width; x++) {
      if (alphaAt(x, y) > opaqueThreshold) {
        rightOpaque++;
        if (y <= upperEndY) {
          rightWeightX += x;
          rightWeightSum++;
        }
      }
    }
  }

  const minSidePixels = bandH * 2.2;
  if (leftOpaque < minSidePixels || rightOpaque < minSidePixels) {
    return null;
  }

  const leftPivotX = leftWeightSum > 0 ? leftWeightX / leftWeightSum : bestX * 0.55;
  const rightPivotX =
    rightWeightSum > 0 ? rightWeightX / rightWeightSum : bestX + (width - bestX) * 0.45;

  return {
    splitX: bestX,
    leftPivotXFrac: Math.max(0.18, Math.min(0.46, leftPivotX / width)),
    rightPivotXFrac: Math.max(0.54, Math.min(0.82, rightPivotX / width)),
    yStartFrac,
  };
}
