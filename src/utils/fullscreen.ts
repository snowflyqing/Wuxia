type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as WebkitElement;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export async function toggleFullscreen(): Promise<'entered' | 'exited' | 'unsupported'> {
  if (typeof document === 'undefined') return 'unsupported';
  const doc = document as WebkitDocument;
  const el = document.documentElement as WebkitElement;

  if (isFullscreenActive()) {
    if (doc.exitFullscreen) {
      await doc.exitFullscreen().catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
    return 'exited';
  }

  if (el.requestFullscreen) {
    try {
      await el.requestFullscreen();
      return 'entered';
    } catch {
      return 'unsupported';
    }
  }
  if (el.webkitRequestFullscreen) {
    try {
      await el.webkitRequestFullscreen();
      return 'entered';
    } catch {
      return 'unsupported';
    }
  }
  return 'unsupported';
}

export function subscribeFullscreenChange(callback: (active: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => callback(isFullscreenActive());
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}
