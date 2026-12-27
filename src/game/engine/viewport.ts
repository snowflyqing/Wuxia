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
