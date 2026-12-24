import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

export const DRIVE_FOLDER_NAME = '剑影江湖录_网盘备份';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

// Track active popup flow so onAuthStateChanged does not prematurely clear state.
let isSigningIn = false;
// Keep OAuth access token strictly in memory (never localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive 登录状态已失效，请重新登录。') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export function initAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function googleSignIn(): Promise<{ user: User; accessToken: string }> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('未能获取 Google Drive 访问凭证，请重试。');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export async function logout(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export function sanitizeDriveWebUrl(url?: string): string | null {
  if (!url || typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    if (
      parsed.hostname === 'drive.google.com' ||
      parsed.hostname === 'docs.google.com'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

async function driveFetch(url: string, token: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthError();
  }
  return res;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function findOrCreateAppFolder(token: string): Promise<DriveFileEntry> {
  const q = [
    `name = '${escapeDriveQueryValue(DRIVE_FOLDER_NAME)}'`,
    `mimeType = 'application/vnd.google-apps.folder'`,
    'trashed = false',
  ].join(' and ');

  const searchUrl =
    'https://www.googleapis.com/drive/v3/files?' +
    new URLSearchParams({
      q,
      fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
      pageSize: '5',
    }).toString();

  const searchRes = await driveFetch(searchUrl, token);
  if (!searchRes.ok) {
    throw new Error('查询 Google Drive 备份文件夹失败。');
  }
  const searchData = (await searchRes.json()) as { files?: DriveFileEntry[] };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0];
  }

  const createRes = await driveFetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink',
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  if (!createRes.ok) {
    throw new Error('创建 Google Drive 备份文件夹失败。');
  }
  return (await createRes.json()) as DriveFileEntry;
}

export async function listDriveBackupFiles(
  token: string,
  folderId: string
): Promise<DriveFileEntry[]> {
  const q = [
    `'${escapeDriveQueryValue(folderId)}' in parents`,
    'trashed = false',
  ].join(' and ');

  const url =
    'https://www.googleapis.com/drive/v3/files?' +
    new URLSearchParams({
      q,
      orderBy: 'modifiedTime desc',
      pageSize: '30',
      fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
    }).toString();

  const res = await driveFetch(url, token);
  if (!res.ok) {
    throw new Error('读取 Google Drive 文件列表失败。');
  }
  const data = (await res.json()) as { files?: DriveFileEntry[] };
  return data.files ?? [];
}

export async function uploadFileToDrive(
  token: string,
  options: {
    name: string;
    blob: Blob;
    mimeType: string;
    folderId: string;
  }
): Promise<DriveFileEntry> {
  const metadata = {
    name: options.name,
    mimeType: options.mimeType,
    parents: [options.folderId],
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', options.blob, options.name);

  const res = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink',
    token,
    {
      method: 'POST',
      body: form,
    }
  );
  if (!res.ok) {
    throw new Error('上传文件到 Google Drive 失败，请稍后重试。');
  }
  return (await res.json()) as DriveFileEntry;
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const safeId = encodeURIComponent(fileId);
  const res = await driveFetch(`https://www.googleapis.com/drive/v3/files/${safeId}`, token, {
    method: 'DELETE',
  });
  if (!res.ok && res.status !== 204) {
    throw new Error('从 Google Drive 删除文件失败。');
  }
}

export function formatFileSize(sizeStr?: string): string {
  const bytes = Number(sizeStr ?? 0);
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDriveDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
