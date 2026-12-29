const INTERACTIVE_TAGS = new Set(['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'LABEL']);

export function isPinchTouchCount(touchCount: number): boolean {
  return touchCount > 1;
}

export function shouldPreventDoubleTapZoom(
  tagName: string | null | undefined,
  isInsideInteractive: boolean
): boolean {
  if (isInsideInteractive) return false;
  if (!tagName) return true;
  return !INTERACTIVE_TAGS.has(tagName.toUpperCase());
}

/**
 * Installs defensive listeners to prevent accidental browser zoom caused by:
 * - iOS Safari ignoring user-scalable=no on two-finger pinch gestures
 * - Rapid double-tap zooming during touch combat
 * - Simultaneous multi-touch on virtual joystick + skill buttons
 * - Desktop trackpad pinch / Ctrl+wheel zooming
 */
export function installBrowserZoomGuards(target: Document = document): () => void {
  let lastTouchEndAt = 0;

  const preventDefault = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (isPinchTouchCount(e.touches.length) && e.cancelable) {
      e.preventDefault();
    }
  };

  const handleTouchStart = (e: TouchEvent) => {
    if (isPinchTouchCount(e.touches.length) && e.cancelable) {
      const targetEl = e.target instanceof Element ? e.target : null;
      const isInteractive = Boolean(
        targetEl?.closest('button, a, input, select, textarea, label, [role="button"], .wuxia-scroll')
      );
      if (!isInteractive) {
        e.preventDefault();
      }
    }
  };

  const handleTouchEnd = (e: TouchEvent) => {
    const now = Date.now();
    const dt = now - lastTouchEndAt;
    lastTouchEndAt = now;
    if (dt <= 0 || dt > 320 || e.touches.length > 0) return;

    const el = e.target instanceof Element ? e.target : null;
    const isInteractive = Boolean(
      el?.closest('button, a, input, select, textarea, label, [role="button"], .wuxia-scroll')
    );
    if (shouldPreventDoubleTapZoom(el?.tagName, isInteractive) && e.cancelable) {
      e.preventDefault();
    }
  };

  const handleWheel = (e: WheelEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.cancelable) {
      e.preventDefault();
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_') {
      if (e.cancelable) e.preventDefault();
    }
  };

  // Safari-specific gesture events (not in standard lib.dom.d.ts)
  target.addEventListener('gesturestart', preventDefault, { passive: false });
  target.addEventListener('gesturechange', preventDefault, { passive: false });
  target.addEventListener('gestureend', preventDefault, { passive: false });
  target.addEventListener('touchstart', handleTouchStart, { passive: false });
  target.addEventListener('touchmove', handleTouchMove, { passive: false });
  target.addEventListener('touchend', handleTouchEnd, { passive: false });
  window.addEventListener('wheel', handleWheel, { passive: false });
  window.addEventListener('keydown', handleKeyDown);

  return () => {
    target.removeEventListener('gesturestart', preventDefault);
    target.removeEventListener('gesturechange', preventDefault);
    target.removeEventListener('gestureend', preventDefault);
    target.removeEventListener('touchstart', handleTouchStart);
    target.removeEventListener('touchmove', handleTouchMove);
    target.removeEventListener('touchend', handleTouchEnd);
    window.removeEventListener('wheel', handleWheel);
    window.removeEventListener('keydown', handleKeyDown);
  };
}
