const EDITABLE_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);
const ACTION_PAD_SELECTOR = '[data-testid="mobile-joystick"], [data-testid^="mobile-btn-"]';
const DOUBLE_TAP_WINDOW_MS = 450;

interface WebKitTouchEvent extends TouchEvent {
  scale?: number;
}

export function isPinchTouchCount(touchCount: number): boolean {
  return touchCount > 1;
}

export function isPinchOrScaleGesture(touchCount: number, eventScale?: number): boolean {
  if (isPinchTouchCount(touchCount)) return true;
  if (typeof eventScale === 'number' && Number.isFinite(eventScale)) {
    return Math.abs(eventScale - 1) > 0.001;
  }
  return false;
}

export function shouldPreventDoubleTapZoom(
  tagName: string | null | undefined,
  isInsideEditableOrScroll: boolean
): boolean {
  if (isInsideEditableOrScroll) return false;
  if (!tagName) return true;
  return !EDITABLE_TAGS.has(tagName.toUpperCase());
}

export function shouldPreventTouchEndDefault(params: {
  tagName: string | null | undefined;
  isActionControl: boolean;
  isCanvas: boolean;
  isInsideEditableOrScroll: boolean;
  isRegularButton: boolean;
  dtMs: number;
}): boolean {
  // Canvas and virtual joystick / combat buttons fire on pointerdown, never synthetic click:
  // always prevent touchend default so iOS Safari never triggers double-tap zoom even while
  // another thumb is held on the joystick (touches.length > 0).
  if (params.isActionControl || params.isCanvas) {
    return true;
  }
  if (params.dtMs <= 0 || params.dtMs > DOUBLE_TAP_WINDOW_MS) {
    return false;
  }
  if (params.isRegularButton) {
    return false;
  }
  return shouldPreventDoubleTapZoom(params.tagName, params.isInsideEditableOrScroll);
}

/**
 * Installs capture-phase defensive listeners to prevent accidental browser zoom:
 * - iOS/iPadOS/macOS Safari proprietary gesturestart/gesturechange/gestureend pinch zoom
 * - WebKit TouchEvent.scale pinch gestures and multi-touch inside modals/canvas
 * - iOS Safari double-tap zoom on canvas and rapid combat button taps (even while holding joystick)
 * - Desktop trackpad pinch / Ctrl+wheel / Ctrl+plus/minus zooming
 */
export function installBrowserZoomGuards(target: Document = document): () => void {
  let lastTouchEndAt = 0;

  const preventDefault = (e: Event) => {
    if (e.cancelable) e.preventDefault();
  };

  const handleTouchMove = (e: WebKitTouchEvent) => {
    if (isPinchOrScaleGesture(e.touches.length, e.scale) && e.cancelable) {
      e.preventDefault();
    }
  };

  const handleTouchStart = (e: WebKitTouchEvent) => {
    if (isPinchOrScaleGesture(e.touches.length, e.scale) && e.cancelable) {
      const targetEl = e.target instanceof Element ? e.target : null;
      const inEditable = Boolean(targetEl?.closest('input, select, textarea'));
      if (!inEditable) {
        e.preventDefault();
      }
    }
  };

  const handleTouchEnd = (e: WebKitTouchEvent) => {
    const now = Date.now();
    const dt = now - lastTouchEndAt;
    lastTouchEndAt = now;

    if (!e.cancelable) return;

    const el = e.target instanceof Element ? e.target : null;
    const isCanvas = Boolean(el?.closest('canvas'));
    const isActionControl = Boolean(el?.closest(ACTION_PAD_SELECTOR));
    const isEditableOrScroll = Boolean(
      el?.closest('input, select, textarea, label, a, .wuxia-scroll')
    );
    const isRegularButton = Boolean(el?.closest('button, [role="button"]')) && !isActionControl;

    if (
      shouldPreventTouchEndDefault({
        tagName: el?.tagName,
        isActionControl,
        isCanvas,
        isInsideEditableOrScroll: isEditableOrScroll,
        isRegularButton,
        dtMs: dt,
      })
    ) {
      e.preventDefault();
    }
  };

  const handleDblClick = (e: MouseEvent) => {
    const el = e.target instanceof Element ? e.target : null;
    const isEditable = Boolean(el?.closest('input, select, textarea'));
    if (!isEditable && e.cancelable) {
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

  // Use capture: true so child stopPropagation() (e.g. mobile controls) cannot bypass zoom guards
  const opts = { passive: false, capture: true } as const;
  const keyOpts = { capture: true } as const;

  // Listen for Safari proprietary gesture events on both document and window
  target.addEventListener('gesturestart', preventDefault, opts);
  target.addEventListener('gesturechange', preventDefault, opts);
  target.addEventListener('gestureend', preventDefault, opts);
  window.addEventListener('gesturestart', preventDefault, opts);
  window.addEventListener('gesturechange', preventDefault, opts);
  window.addEventListener('gestureend', preventDefault, opts);

  target.addEventListener('touchstart', handleTouchStart, opts);
  target.addEventListener('touchmove', handleTouchMove, opts);
  target.addEventListener('touchend', handleTouchEnd, opts);
  target.addEventListener('dblclick', handleDblClick, opts);
  window.addEventListener('wheel', handleWheel, opts);
  window.addEventListener('keydown', handleKeyDown, keyOpts);

  return () => {
    target.removeEventListener('gesturestart', preventDefault, opts);
    target.removeEventListener('gesturechange', preventDefault, opts);
    target.removeEventListener('gestureend', preventDefault, opts);
    window.removeEventListener('gesturestart', preventDefault, opts);
    window.removeEventListener('gesturechange', preventDefault, opts);
    window.removeEventListener('gestureend', preventDefault, opts);

    target.removeEventListener('touchstart', handleTouchStart, opts);
    target.removeEventListener('touchmove', handleTouchMove, opts);
    target.removeEventListener('touchend', handleTouchEnd, opts);
    target.removeEventListener('dblclick', handleDblClick, opts);
    window.removeEventListener('wheel', handleWheel, opts);
    window.removeEventListener('keydown', handleKeyDown, keyOpts);
  };
}
