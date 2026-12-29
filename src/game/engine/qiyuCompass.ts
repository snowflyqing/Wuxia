export interface CompassPoint {
  x: number;
  y: number;
  radius: number;
  angle: number;
  compactLandscape: boolean;
}

export interface CompassInput {
  targetX: number;
  targetY: number;
  cameraX: number;
  cameraY: number;
  zoom: number;
  width: number;
  height: number;
}

/**
 * Computes the screen-space position of the off-screen Qiyu shrine compass
 * pointer while keeping it clear of both the top-left status/quest cluster and
 * the top-right utility/wave/boss/notice cluster across desktop and mobile sizes.
 */
export function computeQiyuCompassPosition(input: CompassInput): CompassPoint | null {
  const { targetX, targetY, cameraX, cameraY, zoom, width, height } = input;
  const sx = (targetX - cameraX) * zoom + width * 0.5;
  const sy = (targetY - cameraY) * zoom + height * 0.5;
  if (sx > 60 && sx < width - 60 && sy > 60 && sy < height - 60) {
    return null;
  }

  const angle = Math.atan2(targetY - cameraY, targetX - cameraX);
  const compactLandscape = width > height && height <= 540;
  const isPortraitNarrow = width < 760 && !compactLandscape;
  const radius = compactLandscape ? 14 : 18;
  const margin = 10;

  const padX = compactLandscape ? 54 : isPortraitNarrow ? 44 : 74;
  const minY = compactLandscape ? 104 : 96;
  const maxY = compactLandscape ? height - 118 : isPortraitNarrow ? height - 156 : height - 112;

  const px = Math.max(padX, Math.min(width - padX, width * 0.5 + Math.cos(angle) * (width * 0.42)));
  let py = Math.max(minY, Math.min(maxY, height * 0.5 + Math.sin(angle) * (height * 0.36)));

  const leftSafeX = compactLandscape ? 226 : isPortraitNarrow ? 216 : 316;
  const leftSafeBottom = compactLandscape ? 144 : isPortraitNarrow ? 212 : 206;

  const rightSafeWidth = compactLandscape ? 256 : isPortraitNarrow ? 220 : width >= 1024 ? 460 : 320;
  const rightSafeBottom = compactLandscape ? 156 : isPortraitNarrow ? 212 : 228;

  if (px - radius < leftSafeX && py - radius < leftSafeBottom) {
    py = leftSafeBottom + radius + margin;
  } else if (px + radius > width - rightSafeWidth && py - radius < rightSafeBottom) {
    py = rightSafeBottom + radius + margin;
  }

  py = Math.max(minY, Math.min(maxY, py));

  return { x: px, y: py, radius, angle, compactLandscape };
}
