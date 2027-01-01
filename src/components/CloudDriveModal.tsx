import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CloudUpload,
  Download,
  ExternalLink,
  FileArchive,
  FileJson,
  FolderOpen,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteDriveFile,
  DRIVE_FOLDER_NAME,
  DriveAuthError,
  DriveFileEntry,
  findOrCreateAppFolder,
  formatDriveDate,
  formatFileSize,
  googleSignIn,
  initAuth,
  listDriveBackupFiles,
  logout,
  sanitizeDriveWebUrl,
  uploadFileToDrive,
} from '../services/googleDrive';
import { ENABLE_CLOUD_DRIVE } from '../config/runtimeFeatures';
import { HudSnapshot } from '../game/types';
import { MAX_SAVE_FILE_BYTES, serializeSaveExport } from '../game/engine/saveCodec';

interface CloudDriveModalProps {
  hud: HudSnapshot;
  onImportSave: (rawJson: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

function makeTimestampStamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

export function CloudDriveModal({ hud, onImportSave, onClose }: CloudDriveModalProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [folder, setFolder] = useState<DriveFileEntry | null>(null);
  const [files, setFiles] = useState<DriveFileEntry[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [busyAction, setBusyAction] = useState<'zip' | 'save' | 'localZip' | 'delete' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DriveFileEntry | null>(null);
  const [localInputKey, setLocalInputKey] = useState(0);

  const loadFolderAndFiles = useCallback(async (accessToken: string) => {
    setIsLoadingFiles(true);
    setErrorMessage(null);
    try {
      const targetFolder = await findOrCreateAppFolder(accessToken);
      setFolder(targetFolder);
      const list = await listDriveBackupFiles(accessToken, targetFolder.id);
      setFiles(list);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setNeedsAuth(true);
        setErrorMessage(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : '读取网盘文件失败，请重试。');
      }
    } finally {
      setIsLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    if (!ENABLE_CLOUD_DRIVE) {
      setIsCheckingAuth(false);
      return;
    }
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void loadFolderAndFiles(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [loadFolderAndFiles]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await loadFolderAndFiles(result.accessToken);
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? '登录未完成或弹窗被拦截，请允许弹窗后重试。'
          : 'Google 登录失败，请稍后再试。'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setFolder(null);
    setFiles([]);
    setNeedsAuth(true);
    setStatusMessage('已断开 Google Drive 连接。');
    setErrorMessage(null);
  };

  const handleUploadSave = async () => {
    if (!token || !folder) return;
    setBusyAction('save');
    setErrorMessage(null);
    setStatusMessage('正在上传当前江湖存档...');
    try {
      const payload = JSON.stringify(
        {
          game: '剑影江湖录 · Blade Shadow',
          exportedAt: new Date().toISOString(),
          saveProgress: hud.saveProgress,
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: 'application/json' });
      const fileName = `剑影江湖录_存档_${makeTimestampStamp()}.json`;
      await uploadFileToDrive(token, {
        name: fileName,
        blob,
        mimeType: 'application/json',
        folderId: folder.id,
      });
      setStatusMessage(`存档「${fileName}」已上传至 Google Drive。`);
      await loadFolderAndFiles(token);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setNeedsAuth(true);
      }
      setErrorMessage(err instanceof Error ? err.message : '存档上传失败。');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadProjectZip = async () => {
    if (!token || !folder) return;
    setBusyAction('zip');
    setErrorMessage(null);
    setStatusMessage('正在打包游戏文件（不含私密配置与依赖）...');
    try {
      const zipRes = await fetch('/api/export/project-zip', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (zipRes.status === 401) {
        throw new DriveAuthError('登录状态已过期，请重新连接 Google Drive。');
      }
      if (!zipRes.ok) {
        const errData = (await zipRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || '打包游戏文件失败。');
      }
      const blob = await zipRes.blob();
      const fileName = `剑影江湖录_游戏包_${makeTimestampStamp()}.zip`;
      setStatusMessage('打包完成，正在上传至 Google Drive...');
      await uploadFileToDrive(token, {
        name: fileName,
        blob,
        mimeType: 'application/zip',
        folderId: folder.id,
      });
      setStatusMessage(`游戏包「${fileName}」已上传，可在电脑浏览器下载。`);
      await loadFolderAndFiles(token);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setNeedsAuth(true);
      }
      setErrorMessage(err instanceof Error ? err.message : '游戏包上传失败。');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadLocalSave = () => {
    const payload = serializeSaveExport(hud.saveProgress);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `剑影江湖录_存档_${makeTimestampStamp()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setErrorMessage(null);
    setStatusMessage('已导出当前存档到本地设备。');
  };

  const handleImportLocalFile = (file: File | null | undefined) => {
    if (!file) return;
    setLocalInputKey((k) => k + 1);
    setErrorMessage(null);
    setStatusMessage(null);
    if (file.size > MAX_SAVE_FILE_BYTES) {
      setErrorMessage('存档文件过大（上限 512KB），请选择本游戏导出的 .json 文件。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportSave(text);
      if (res.ok) {
        setStatusMessage(`已成功恢复存档「${file.name}」。`);
        setErrorMessage(null);
      } else {
        setErrorMessage(res.error || '存档导入失败，请检查文件格式。');
      }
    };
    reader.onerror = () => {
      setErrorMessage('读取存档文件失败，请重试。');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDownloadLocalZip = async () => {
    if (!token) return;
    setBusyAction('localZip');
    setErrorMessage(null);
    try {
      const zipRes = await fetch('/api/export/project-zip', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (zipRes.status === 401) {
        throw new DriveAuthError();
      }
      if (!zipRes.ok) {
        const errData = (await zipRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || '下载游戏包失败。');
      }
      const blob = await zipRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `剑影江湖录_游戏包_${makeTimestampStamp()}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage('已开始下载游戏源码包到本地设备。');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setNeedsAuth(true);
      }
      setErrorMessage(err instanceof Error ? err.message : '下载失败，请重试。');
    } finally {
      setBusyAction(null);
    }
  };

  const confirmDeleteFile = async () => {
    if (!token || !pendingDelete) return;
    setBusyAction('delete');
    setErrorMessage(null);
    try {
      await deleteDriveFile(token, pendingDelete.id);
      setStatusMessage(`已从 Google Drive 删除「${pendingDelete.name}」。`);
      setPendingDelete(null);
      await loadFolderAndFiles(token);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setToken(null);
        setNeedsAuth(true);
      }
      setErrorMessage(err instanceof Error ? err.message : '删除文件失败。');
    } finally {
      setBusyAction(null);
    }
  };

  const folderUrl = sanitizeDriveWebUrl(folder?.webViewLink);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#08121f]/80 p-3 sm:p-6 landscape-phone:p-2"
      role="dialog"
      aria-modal="true"
      aria-label={ENABLE_CLOUD_DRIVE ? 'Google 云端硬盘备份' : '本地存档备份'}
    >
      <div className="wuxia-scroll flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden border-2 border-[#c9a227]/65 bg-[#102238] text-[#f2e8d5] shadow-2xl landscape-phone:max-h-[95dvh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#c9a227]/30 px-4 py-3.5 sm:px-6 sm:py-4 landscape-phone:px-4 landscape-phone:py-2">
          <div className="min-w-0">
            <h2 className="font-serif-wuxia flex items-center gap-2 text-lg font-bold tracking-wider text-[#e2be4c] sm:text-xl landscape-phone:text-base">
              <CloudUpload className="h-5 w-5 shrink-0 landscape-phone:h-4 landscape-phone:w-4" />
              <span>
                {ENABLE_CLOUD_DRIVE ? '云端网盘 · Google Drive 备份' : '本地存档导出与恢复'}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#b8c7d9] landscape-phone:hidden">
              {ENABLE_CLOUD_DRIVE
                ? `仅访问本应用创建的「${DRIVE_FOLDER_NAME}」文件夹，安全上传游戏包与江湖存档`
                : '纯净单机模式：游戏进度自动保存在本机，也可随时导出或导入 .json 存档备份'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ENABLE_CLOUD_DRIVE ? '关闭网盘备份' : '关闭本地存档备份'}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border border-[#c9a227]/45 text-[#e2be4c] transition-colors hover:border-[#e2be4c] hover:bg-[#1b3a5c] landscape-phone:h-8 landscape-phone:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="wuxia-scroll flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 landscape-phone:px-4 landscape-phone:py-2.5">
          {!ENABLE_CLOUD_DRIVE ? (
            <div className="mx-auto flex max-w-md flex-col items-center py-6 text-center sm:py-10 landscape-phone:py-3">
              <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[#cfa041]/45 bg-[#1d2a27] text-[#e8bd63]">
                <FileJson className="h-7 w-7" />
              </div>
              <h3 className="font-serif-wuxia text-lg font-bold tracking-wide text-[#f2ebdc]">
                本地江湖存档备份
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#c7c0b0]">
                当前角色修为 {hud.xp}、碎银 {hud.silver}、行囊 {hud.bagCount} 件装备。导出的 .json 文件可用于换设备或重装后恢复进度。
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleDownloadLocalSave}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#cfa041]/55 bg-[#20302b] px-4 py-2 text-[#e8bd63] transition-colors hover:border-[#e8bd63] hover:bg-[#293d37]"
                >
                  <Download className="h-4 w-4" />
                  <span>导出本地存档 (.json)</span>
                </button>
                <label className="flex cursor-pointer items-center gap-1.5 border border-[#53b597]/55 bg-[#193029] px-4 py-2 text-[#a8f0dc] transition-colors hover:border-[#53b597] hover:bg-[#214036]">
                  <Upload className="h-4 w-4" />
                  <span>导入本地存档 (.json)</span>
                  <input
                    key={`standalone-${localInputKey}`}
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={(e) => handleImportLocalFile(e.target.files?.[0])}
                  />
                </label>
              </div>

              {statusMessage && (
                <div className="mt-4 w-full border border-[#53b597]/45 bg-[#193029] px-3 py-2 text-xs text-[#b5f0de]">
                  {statusMessage}
                </div>
              )}
              {errorMessage && (
                <div className="mt-4 w-full border border-[#df4d3f]/60 bg-[#361b18] px-3 py-2 text-xs text-[#ffb4ab]">
                  {errorMessage}
                </div>
              )}
            </div>
          ) : isCheckingAuth ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-[#c7c0b0] landscape-phone:py-6">
              <RefreshCw className="h-5 w-5 animate-spin text-[#e8bd63]" />
              <span>正在检查 Google Drive 连接状态...</span>
            </div>
          ) : needsAuth ? (
            <div className="mx-auto flex max-w-md flex-col items-center py-6 text-center sm:py-10 landscape-phone:py-2">
              <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[#cfa041]/45 bg-[#1d2a27] text-[#e8bd63]">
                <FolderOpen className="h-7 w-7" />
              </div>
              <h3 className="font-serif-wuxia text-lg font-bold tracking-wide text-[#f2ebdc]">
                连接 Google 云端硬盘（Google Drive）
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#c7c0b0]">
                登录后可将《剑影江湖录》完整源码压缩包与当前角色存档上传到你的 Google Drive，方便在电脑端下载、解压与跨设备备份。
              </p>

              {errorMessage && (
                <div className="mt-4 w-full border border-[#df4d3f]/60 bg-[#361b18] px-3 py-2 text-xs text-[#ffb4ab]">
                  {errorMessage}
                </div>
              )}

              {/* Official-style Sign in with Google button */}
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isLoggingIn}
                className="mt-6 flex cursor-pointer items-center gap-3 rounded-[4px] border border-[#747775] bg-white px-4 py-2.5 text-sm font-medium text-[#1f1f1f] shadow-sm transition-shadow hover:shadow-md disabled:cursor-not-allowed disabled:opacity-65"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{isLoggingIn ? '正在连接 Google...' : 'Sign in with Google'}</span>
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleDownloadLocalSave}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#cfa041]/40 px-3 py-1.5 text-[#e8bd63] transition-colors hover:border-[#e8bd63] hover:bg-[#1f2c29]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>导出本地存档</span>
                </button>
                <label className="flex cursor-pointer items-center gap-1.5 border border-[#53b597]/45 px-3 py-1.5 text-[#a8f0dc] transition-colors hover:border-[#53b597] hover:bg-[#193029]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>导入本地存档</span>
                  <input
                    key={`out-${localInputKey}`}
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={(e) => handleImportLocalFile(e.target.files?.[0])}
                  />
                </label>
              </div>
              {statusMessage && (
                <div className="mt-3 w-full border border-[#53b597]/45 bg-[#193029] px-3 py-2 text-xs text-[#b5f0de]">
                  {statusMessage}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#cfa041]/25 bg-[#1b2724] px-3 py-2.5 text-xs">
                <div className="min-w-0 truncate text-[#f2ebdc]/90">
                  已连接：<span className="font-semibold text-[#e8bd63]">{user?.displayName || user?.email || 'Google 账号'}</span>
                  {user?.email && user?.displayName && (
                    <span className="ml-2 hidden text-[#b8b1a1] sm:inline">({user.email})</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {folderUrl && (
                    <a
                      href={folderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 border border-[#cfa041]/35 px-2.5 py-1 text-[#e8bd63] transition-colors hover:border-[#e8bd63] hover:bg-[#253531]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>打开网盘目录</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex cursor-pointer items-center gap-1 border border-[#f2ebdc]/20 px-2.5 py-1 text-[#d4cdbe] transition-colors hover:border-[#df4d3f] hover:text-[#ffb4ab]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>退出</span>
                  </button>
                </div>
              </div>

              {/* Action Grid */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busyAction !== null || !folder}
                  onClick={handleUploadProjectZip}
                  className="flex cursor-pointer items-center gap-3 border border-[#b9382c] bg-[#8f2920] px-4 py-3 text-left text-[#f2ebdc] transition-colors hover:bg-[#a63126] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FileArchive className="h-6 w-6 shrink-0 text-[#f6d992]" />
                  <div className="min-w-0">
                    <div className="font-serif-wuxia text-sm font-bold">
                      {busyAction === 'zip' ? '正在打包并上传...' : '上传游戏完整包 (.zip)'}
                    </div>
                    <div className="text-[11px] text-[#f2ebdc]/80">
                      包含源码与运行说明，适合明天用电脑试玩
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null || !folder}
                  onClick={handleUploadSave}
                  className="flex cursor-pointer items-center gap-3 border border-[#cfa041]/55 bg-[#20302b] px-4 py-3 text-left text-[#f2ebdc] transition-colors hover:border-[#e8bd63] hover:bg-[#293d37] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FileJson className="h-6 w-6 shrink-0 text-[#53b597]" />
                  <div className="min-w-0">
                    <div className="font-serif-wuxia text-sm font-bold">
                      {busyAction === 'save' ? '正在上传存档...' : '上传当前江湖存档 (.json)'}
                    </div>
                    <div className="text-[11px] text-[#c7c0b0]">
                      备份修为 {hud.xp}、碎银 {hud.silver}、行囊 {hud.bagCount} 件
                    </div>
                  </div>
                </button>
              </div>

              {/* Local download convenience row */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleDownloadLocalZip}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#cfa041]/30 px-3 py-1.5 text-[#f2ebdc]/90 transition-colors hover:border-[#e8bd63] disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5 text-[#e8bd63]" />
                  <span>{busyAction === 'localZip' ? '正在打包...' : '直接下载游戏包'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadLocalSave}
                  className="flex cursor-pointer items-center gap-1.5 border border-[#cfa041]/30 px-3 py-1.5 text-[#f2ebdc]/90 transition-colors hover:border-[#e8bd63]"
                >
                  <Download className="h-3.5 w-3.5 text-[#53b597]" />
                  <span>直接导出存档</span>
                </button>
                <label className="flex cursor-pointer items-center gap-1.5 border border-[#53b597]/40 px-3 py-1.5 text-[#a8f0dc] transition-colors hover:border-[#53b597]">
                  <Upload className="h-3.5 w-3.5" />
                  <span>导入本地存档</span>
                  <input
                    key={`in-${localInputKey}`}
                    type="file"
                    accept=".json,application/json"
                    className="sr-only"
                    onChange={(e) => handleImportLocalFile(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  disabled={isLoadingFiles || !token}
                  onClick={() => token && void loadFolderAndFiles(token)}
                  className="ml-auto flex cursor-pointer items-center gap-1.5 border border-[#f2ebdc]/20 px-3 py-1.5 text-[#d4cdbe] transition-colors hover:border-[#e8bd63] hover:text-[#f2ebdc] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                  <span>刷新列表</span>
                </button>
              </div>

              {statusMessage && (
                <div className="border border-[#53b597]/45 bg-[#193029] px-3 py-2 text-xs text-[#b5f0de]">
                  {statusMessage}
                </div>
              )}

              {errorMessage && (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-[#df4d3f]/60 bg-[#361b18] px-3 py-2 text-xs text-[#ffb4ab]">
                  <span>{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => token ? void loadFolderAndFiles(token) : void handleSignIn()}
                    className="cursor-pointer border border-[#ffb4ab]/40 px-2 py-0.5 text-[#ffb4ab] hover:bg-[#4a2420]"
                  >
                    重试
                  </button>
                </div>
              )}

              {/* Explicit Confirmation Box for Deleting a Drive File */}
              {pendingDelete && (
                <div className="border border-[#df4d3f]/75 bg-[#2d1715] px-4 py-3 text-xs">
                  <div className="font-semibold text-[#ffb4ab]">
                    确认删除「{pendingDelete.name}」？
                  </div>
                  <p className="mt-1 text-[#f2ebdc]/80">
                    此操作会将其从你的 Google 云端硬盘（Google Drive）中移除，且不可撤销。
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyAction === 'delete'}
                      onClick={() => void confirmDeleteFile()}
                      className="cursor-pointer border border-[#df4d3f] bg-[#b9382c] px-3 py-1 text-[#f2ebdc] hover:bg-[#d14134] disabled:opacity-60"
                    >
                      {busyAction === 'delete' ? '删除中...' : '确认删除'}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction === 'delete'}
                      onClick={() => setPendingDelete(null)}
                      className="cursor-pointer border border-[#f2ebdc]/25 px-3 py-1 text-[#f2ebdc]/85 hover:bg-[#3a201d]"
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}

              {/* Live Drive File List */}
              <div className="border border-[#cfa041]/25 bg-[#121a18]">
                <div className="flex items-center justify-between border-b border-[#cfa041]/20 px-3 py-2 text-xs text-[#e8bd63]">
                  <span className="font-serif-wuxia font-semibold">
                    网盘备份列表（{DRIVE_FOLDER_NAME}）
                  </span>
                  <span className="tabular-nums text-[#b8b1a1]">{files.length} 个文件</span>
                </div>

                {isLoadingFiles ? (
                  <div className="space-y-2 p-3">
                    {[1, 2].map((i) => (
                      <div key={i} className="h-11 animate-pulse bg-[#1e2a27]" />
                    ))}
                  </div>
                ) : files.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-[#a5a092]">
                    云端目录暂时为空。点击上方「上传游戏完整包」或「上传当前江湖存档」即可同步。
                  </div>
                ) : (
                  <ul className="divide-y divide-[#cfa041]/15">
                    {files.map((file) => {
                      const safeLink = sanitizeDriveWebUrl(file.webViewLink);
                      const isZip =
                        file.mimeType === 'application/zip' || file.name.endsWith('.zip');
                      return (
                        <li
                          key={file.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs hover:bg-[#1b2623]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {isZip ? (
                              <FileArchive className="h-4 w-4 shrink-0 text-[#e8bd63]" />
                            ) : (
                              <FileJson className="h-4 w-4 shrink-0 text-[#53b597]" />
                            )}
                            <div className="min-w-0">
                              <div className="truncate font-medium text-[#f2ebdc]">
                                {file.name}
                              </div>
                              <div className="tabular-nums text-[11px] text-[#a9a293]">
                                {formatFileSize(file.size)} · {formatDriveDate(file.modifiedTime)}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {safeLink && (
                              <a
                                href={safeLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 border border-[#cfa041]/30 px-2 py-1 text-[#e8bd63] hover:border-[#e8bd63]"
                                title="在 Google Drive 中查看"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">查看</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setPendingDelete(file)}
                              aria-label={`删除 ${file.name}`}
                              className="flex cursor-pointer items-center border border-[#f2ebdc]/20 p-1 text-[#c7c0b0] hover:border-[#df4d3f] hover:text-[#ffb4ab]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
