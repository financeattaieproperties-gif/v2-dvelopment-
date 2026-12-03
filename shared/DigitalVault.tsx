import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import {
  Folder,
  FolderPlus,
  UploadCloud,
  File,
  FileText,
  FileSpreadsheet,
  FileImage,
  FileCode,
  FileArchive,
  Download,
  Eye,
  Trash2,
  ChevronRight,
  Search,
  RefreshCw,
  Home,
  User,
  Clock,
  HardDrive,
  X,
  AlertCircle,
} from 'lucide-react';

export interface VaultFolder {
  id: number;
  name: string;
  parent_id: number | null;
  created_by_name: string;
  created_at: string;
}

export interface VaultFile {
  id: number;
  folder_id: number | null;
  original_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  uploader_name: string;
  uploader_role?: string;
  created_at: string;
}

export interface Breadcrumb {
  id: number;
  name: string;
  parent_id: number | null;
}

interface DigitalVaultProps {
  apiBaseUrl?: string;
  sessionKey?: string;
  requestHeaders?: (method: string) => Record<string, string> | Promise<Record<string, string>>;
  transport?: (url: string, options: RequestInit) => Promise<Response>;
  canDelete?: boolean;
}

export function canDeleteVaultItems(role?: string | null): boolean {
  return role === 'ceo';
}

export const MAX_VAULT_FILE_BYTES = 500 * 1024 * 1024;

const previewTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf', 'video/mp4', 'video/webm']);

export const DigitalVault: React.FC<DigitalVaultProps> = ({
  apiBaseUrl = '/api',
  sessionKey,
  requestHeaders,
  transport = fetch,
  canDelete = false,
}) => {
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([]);
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [files, setFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgressText, setUploadProgressText] = useState<string>('');
  
  // Modals & previews
  const [showNewFolderModal, setShowNewFolderModal] = useState<boolean>(false);
  const [newFolderName, setNewFolderName] = useState<string>('');
  const [previewFile, setPreviewFile] = useState<VaultFile | null>(null);
  const [preview, setPreview] = useState<{ id: number; url?: string; error?: string } | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const downloadScope = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    const scope = new AbortController();
    downloadScope.current = scope;
    const expire = () => scope.abort();
    window.addEventListener('attaie-vault-session-ending', expire);
    return () => {
      window.removeEventListener('attaie-vault-session-ending', expire);
      scope.abort();
      downloadScope.current = null;
    };
  }, [apiBaseUrl, requestHeaders, sessionKey, transport]);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  const vaultRequest = useCallback(async (query = '', options: RequestInit = {}) => {
    const method = options.method ?? 'GET';
    const headers = new Headers(await requestHeaders?.(method));
    new Headers(options.headers).forEach((value, name) => headers.set(name, value));
    if (options.signal?.aborted) throw new DOMException('Vault request ended', 'AbortError');
    const response = await transport(`${apiBaseUrl}/vault.php${query}`, {
      credentials: 'include',
      cache: 'no-store',
      ...options,
      headers,
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Server returned ${response.status}`);
    }
    return response;
  }, [apiBaseUrl, requestHeaders, transport]);

  useEffect(() => {
    const scope = downloadScope.current;
    if (!previewFile || !scope || scope.signal.aborted) return;
    const controller = new AbortController();
    let url: string | undefined;
    const expire = () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
      setPreview(null);
    };
    scope.signal.addEventListener('abort', expire, { once: true });
    vaultRequest(`?download_id=${previewFile.id}&preview=1`, { signal: controller.signal })
      .then(response => response.blob())
      .then(blob => {
        if (controller.signal.aborted) return;
        if (!previewTypes.has(blob.type)) throw new Error('This file cannot be previewed');
        url = URL.createObjectURL(blob);
        setPreview({ id: previewFile.id, url });
      })
      .catch(error => {
        if (!controller.signal.aborted) setPreview({ id: previewFile.id, error: error.message });
      });
    return () => {
      scope.signal.removeEventListener('abort', expire);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [previewFile, sessionKey, vaultRequest]);

  const downloadFile = async (file: VaultFile) => {
    const scope = downloadScope.current;
    const isCurrent = () => scope !== null && downloadScope.current === scope && !scope.signal.aborted;
    if (!scope || !isCurrent()) return;
    try {
      const response = await vaultRequest(`?download_id=${file.id}`, { signal: scope.signal });
      if (!isCurrent()) return;
      const blob = await response.blob();
      if (!isCurrent()) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.original_name;
      document.body.appendChild(link);
      if (isCurrent()) link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (isCurrent()) notify(error instanceof Error ? error.message : 'Download failed', 'error');
    }
  };

  const fetchVault = useCallback(
    async (folderId: number | null, query = '') => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (folderId !== null) params.set('folder_id', String(folderId));
        if (query.trim() !== '') params.set('q', query.trim());

        const res = await vaultRequest(`?${params.toString()}`, { headers: { Accept: 'application/json' } });
        const data = await res.json();
        setFolders(data.folders || []);
        setFiles(data.files || []);
        setBreadcrumbs(data.breadcrumbs || []);
      } catch (err: any) {
        notify(err.message || 'Failed to load vault items', 'error');
      } finally {
        setLoading(false);
      }
    },
    [notify, vaultRequest]
  );

  useEffect(() => {
    fetchVault(currentFolderId, searchQuery);
  }, [currentFolderId, searchQuery, fetchVault]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      await vaultRequest('', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          action: 'create_folder',
          name: newFolderName.trim(),
          parent_id: currentFolderId,
        }),
      });

      notify(`Folder "${newFolderName.trim()}" created successfully`);
      setNewFolderName('');
      setShowNewFolderModal(false);
      fetchVault(currentFolderId, searchQuery);
    } catch (err: any) {
      notify(err.message || 'Error creating folder', 'error');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setIsUploading(true);
    setUploadProgressText(`Uploading ${selectedFiles.length} file(s)...`);

    let uploadedCount = 0;
    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        if (file.size > MAX_VAULT_FILE_BYTES) {
          throw new Error(`"${file.name}" exceeds the 500 MB upload limit.`);
        }
        setUploadProgressText(`Uploading (${i + 1}/${selectedFiles.length}): ${file.name}`);

        const formData = new FormData();
        formData.append('file', file);
        if (currentFolderId !== null) formData.append('folder_id', String(currentFolderId));
        await vaultRequest('', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: formData,
        });

        uploadedCount++;
      }
      notify(`Successfully uploaded ${uploadedCount} file(s)`);
      fetchVault(currentFolderId, searchQuery);
    } catch (err: any) {
      notify(err.message || 'Upload failed', 'error');
      if (uploadedCount > 0) fetchVault(currentFolderId, searchQuery);
    } finally {
      setIsUploading(false);
      setUploadProgressText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (type: 'folder' | 'file', id: number, name: string) => {
    if (!canDelete) {
      notify('Only CEO can delete vault folders and files.', 'error');
      return;
    }
    const target = type === 'folder' ? `folder "${name}" and everything inside it` : `file "${name}"`;
    if (!window.confirm(`Are you sure you want to delete ${target}?`)) return;

    try {
      await vaultRequest('', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ type, id }),
      });

      notify(`Deleted ${name} successfully`);
      fetchVault(currentFolderId, searchQuery);
    } catch (err: any) {
      notify(err.message || 'Delete operation failed', 'error');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getFileIcon = (mime: string, filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext)) {
      return <FileImage className="w-5 h-5 text-emerald-600" />;
    }
    if (mime.includes('pdf') || ['pdf'].includes(ext)) {
      return <FileText className="w-5 h-5 text-rose-600" />;
    }
    if (mime.includes('spreadsheet') || mime.includes('excel') || ['xls', 'xlsx', 'csv'].includes(ext)) {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-700" />;
    }
    if (mime.includes('word') || ['doc', 'docx'].includes(ext)) {
      return <FileText className="w-5 h-5 text-blue-600" />;
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return <FileArchive className="w-5 h-5 text-amber-600" />;
    }
    if (['js', 'ts', 'tsx', 'php', 'json', 'html', 'css', 'py'].includes(ext)) {
      return <FileCode className="w-5 h-5 text-purple-600" />;
    }
    return <File className="w-5 h-5 text-slate-500" />;
  };

  const canPreviewInBrowser = (file: VaultFile) => previewTypes.has(file.mime_type);
  const openPreview = (file: VaultFile) => {
    setPreview(null);
    setPreviewFile(file);
  };
  const previewState = preview?.id === previewFile?.id ? preview : null;

  const vaultTheme = {
    '--vault-link': '#165E88',
    '--vault-control-border': 'rgba(23, 26, 31, 0.28)',
    '--vault-info-border': 'rgba(41, 143, 206, 0.24)',
  } as React.CSSProperties;

  return (
    <div className="digital-vault-container alabaster-card" style={{ ...vaultTheme, padding: 'clamp(12px, 4vw, 24px)', borderRadius: '12px', background: 'var(--ap-surface, #FFFFFF)', border: '1px solid var(--ap-border, #E2E8F0)' }}>
      {/* Toast Notification */}
      {notification && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 18px',
            borderRadius: '10px',
            fontSize: '13.5px',
            fontWeight: 500,
            background: notification.type === 'error' ? '#FEF2F2' : '#F0FDF4',
            color: notification.type === 'error' ? '#991B1B' : '#166534',
            border: `1px solid ${notification.type === 'error' ? '#FCA5A5' : '#86EFAC'}`,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <AlertCircle size={18} />
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header & Primary Actions */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '20px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HardDrive className="w-6 h-6" style={{ color: 'var(--vault-link, #165E88)' }} />
            <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--ap-ink, #0A192F)', margin: 0, letterSpacing: '-0.02em' }}>
              Digital Vault
            </h2>
            <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '12px', background: 'var(--ap-primary-soft, #E6F2FA)', color: 'var(--vault-link, #165E88)' }}>
              Full Access Storage
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--ap-muted, #64748B)', margin: '4px 0 0 0' }}>
            Shared organization drive for documents, images, and videos. Files can be up to 500 MB.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setShowNewFolderModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              background: 'var(--ap-canvas, #F1F5F9)',
              color: 'var(--ap-ink, #334155)',
              border: '1px solid var(--ap-border, #E2E8F0)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = 'var(--ap-border, #E2E8F0)')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'var(--ap-canvas, #F1F5F9)')}
          >
            <FolderPlus size={16} style={{ color: 'var(--vault-link, #165E88)' }} />
            <span>New Folder</span>
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            style={{ display: 'none' }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 600,
              background: 'var(--ap-primary, #0072BC)',
              color: 'var(--ap-ink, #171A1F)',
              border: 'none',
              cursor: isUploading ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 8px rgba(0, 114, 188, 0.25)',
              opacity: isUploading ? 0.8 : 1,
              transition: 'background 0.15s ease',
            }}
            onMouseOver={(e) => !isUploading && (e.currentTarget.style.background = '#53A5D7')}
            onMouseOut={(e) => !isUploading && (e.currentTarget.style.background = 'var(--ap-primary, #0072BC)')}
          >
            <UploadCloud size={16} />
            <span>{isUploading ? 'Uploading...' : 'Upload Files'}</span>
          </button>
        </div>
      </div>

      {/* Uploading Status Banner */}
      {isUploading && (
        <div style={{ padding: '10px 16px', background: 'var(--ap-primary-soft, #F0F9FF)', border: '1px solid var(--vault-info-border)', borderRadius: '8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', color: 'var(--vault-link, #165E88)' }}>
          <RefreshCw size={16} className="animate-spin" />
          <span>{uploadProgressText}</span>
        </div>
      )}

      {/* Navigation Toolbar: Breadcrumbs & Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '10px 14px', background: 'var(--ap-canvas, #F8FAFC)', borderRadius: '10px', border: '1px solid var(--ap-border, #E2E8F0)', marginBottom: '20px' }}>
        {/* Breadcrumb path */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', flex: 1, minWidth: '220px', overflowX: 'auto' }}>
          <button
            type="button"
            onClick={() => setCurrentFolderId(null)}
            style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', color: currentFolderId === null ? 'var(--ap-ink, #0A192F)' : 'var(--ap-muted, #64748B)', fontWeight: currentFolderId === null ? 700 : 500, cursor: 'pointer', padding: '4px 6px', borderRadius: '4px' }}
          >
            <Home size={15} style={{ color: 'var(--vault-link, #165E88)' }} />
            <span>Vault Root</span>
          </button>

          {breadcrumbs.map((b, idx) => (
            <React.Fragment key={b.id}>
              <ChevronRight size={14} style={{ color: 'var(--ap-muted, #94A3B8)' }} />
              <button
                type="button"
                onClick={() => setCurrentFolderId(b.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: idx === breadcrumbs.length - 1 ? 'var(--ap-ink, #0A192F)' : 'var(--ap-muted, #64748B)',
                  fontWeight: idx === breadcrumbs.length - 1 ? 700 : 500,
                  cursor: 'pointer',
                  padding: '4px 6px',
                  borderRadius: '4px',
                  whiteSpace: 'nowrap',
                }}
              >
                {b.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Search Input & Refresh */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ position: 'relative', width: '220px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ap-muted, #94A3B8)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files or folders..."
              style={{
                width: '100%',
                padding: '6px 10px 6px 30px',
                fontSize: '12.5px',
                borderRadius: '6px',
                border: '1px solid var(--vault-control-border)',
                background: '#FFFFFF',
                color: 'var(--ap-ink, #1E293B)',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--ap-muted, #94A3B8)', cursor: 'pointer' }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => fetchVault(currentFolderId, searchQuery)}
            title="Refresh vault"
            style={{ padding: '6px 8px', background: '#FFFFFF', border: '1px solid var(--vault-control-border)', borderRadius: '6px', cursor: 'pointer', color: 'var(--ap-muted, #475569)' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--ap-muted, #64748B)' }}>
          <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px auto', color: 'var(--vault-link, #165E88)' }} />
          <p style={{ fontSize: '14px' }}>Loading digital vault items...</p>
        </div>
      ) : folders.length === 0 && files.length === 0 ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--ap-canvas, #F8FAFC)', borderRadius: '12px', border: '1px dashed var(--vault-control-border)' }}>
          <Folder size={40} style={{ color: 'var(--ap-muted, #94A3B8)', margin: '0 auto 12px auto' }} />
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--ap-ink, #334155)', margin: '0 0 6px 0' }}>
            {searchQuery ? 'No matching files or folders found' : 'This folder is empty'}
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--ap-muted, #64748B)', maxWidth: '380px', margin: '0 auto 16px auto' }}>
            {searchQuery
              ? 'Try modifying your search term or navigate back to root.'
              : 'Upload project documents, legal agreements, floor plans, blueprints, or spreadsheets for your team.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={() => setShowNewFolderModal(true)}
              style={{ padding: '8px 14px', borderRadius: '6px', fontSize: '12.5px', fontWeight: 600, background: 'var(--ap-canvas, #F1F5F9)', border: '1px solid var(--ap-border, #E2E8F0)', cursor: 'pointer' }}
            >
              + Create Folder
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{ padding: '8px 16px', borderRadius: '6px', fontSize: '12.5px', fontWeight: 600, background: 'var(--ap-primary, #0072BC)', color: 'var(--ap-ink, #171A1F)', border: 'none', cursor: 'pointer' }}
            >
              Upload First File
            </button>
          </div>
        </div>
      ) : (
        <div>
          {/* Folders Grid */}
          {folders.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ap-muted, #475569)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
                Folders ({folders.length})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                {folders.map((f) => (
                  <div
                    key={f.id}
                    onClick={() => setCurrentFolderId(f.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      background: 'var(--ap-canvas, #F8FAFC)',
                      border: '1px solid var(--ap-border, #E2E8F0)',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.background = 'var(--ap-canvas, #F1F5F9)';
                      e.currentTarget.style.borderColor = 'var(--vault-control-border)';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.background = 'var(--ap-canvas, #F8FAFC)';
                      e.currentTarget.style.borderColor = 'var(--ap-border, #E2E8F0)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <Folder size={20} style={{ color: 'var(--vault-link, #165E88)', flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--ap-ink, #0A192F)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {f.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--ap-muted, #64748B)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <User size={10} />
                          <span>{f.created_by_name}</span>
                        </div>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        title="Delete folder"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete('folder', f.id, f.name);
                        }}
                        style={{ background: 'none', border: 'none', color: 'var(--ap-muted, #94A3B8)', cursor: 'pointer', padding: '4px', borderRadius: '4px' }}
                        onMouseOver={(e) => (e.currentTarget.style.color = '#DC2626')}
                        onMouseOut={(e) => (e.currentTarget.style.color = 'var(--ap-muted, #94A3B8)')}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Files List Table */}
          {files.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ap-muted, #475569)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
                Files ({files.length})
              </div>
              <div style={{ border: '1px solid var(--ap-border, #E2E8F0)', borderRadius: '10px', overflowX: 'auto', background: '#FFFFFF' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: 'var(--ap-canvas, #F8FAFC)', borderBottom: '1px solid var(--ap-border, #E2E8F0)', color: 'var(--ap-muted, #475569)', fontSize: '12px', fontWeight: 600 }}>
                      <th style={{ padding: '10px 14px' }}>File Name</th>
                      <th style={{ padding: '10px 14px' }}>Size</th>
                      <th style={{ padding: '10px 14px' }}>Uploaded By</th>
                      <th style={{ padding: '10px 14px' }}>Date</th>
                      <th style={{ padding: '10px 14px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {files.map((file, idx) => (
                      <tr
                        key={file.id}
                        style={{
                          borderBottom: idx === files.length - 1 ? 'none' : '1px solid var(--ap-canvas, #F1F5F9)',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.background = 'var(--ap-canvas, #FBFBFD)')}
                        onMouseOut={(e) => (e.currentTarget.style.background = '#FFFFFF')}
                      >
                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            {getFileIcon(file.mime_type, file.original_name)}
                            <div>
                              <div
                                onClick={() => canPreviewInBrowser(file) ? openPreview(file) : downloadFile(file)}
                                style={{
                                  fontWeight: 600,
                                  color: 'var(--vault-link, #165E88)',
                                  cursor: 'pointer',
                                  maxWidth: '360px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={file.original_name}
                              >
                                {file.original_name}
                              </div>
                              <span style={{ fontSize: '11px', color: 'var(--ap-muted, #94A3B8)' }}>{file.mime_type}</span>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', color: 'var(--ap-muted, #475569)', fontVariantNumeric: 'tabular-nums' }}>
                          {formatFileSize(file.file_size)}
                        </td>

                        <td style={{ padding: '12px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 600, color: 'var(--ap-ink, #1E293B)' }}>{file.uploader_name}</span>
                            {file.uploader_role && (
                              <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '4px', background: 'var(--ap-canvas, #F1F5F9)', color: 'var(--ap-muted, #475569)', textTransform: 'capitalize' }}>
                                {file.uploader_role}
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', color: 'var(--ap-muted, #64748B)', fontSize: '12px', fontVariantNumeric: 'tabular-nums' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={12} />
                            <span>{file.created_at ? new Date(file.created_at).toLocaleDateString() : 'N/A'}</span>
                          </div>
                        </td>

                        <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            {canPreviewInBrowser(file) ? (
                              <button
                                type="button"
                                onClick={() => openPreview(file)}
                                title="Preview in browser"
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '6px',
                                  background: 'var(--ap-primary-soft, #E6F2FA)',
                                  color: 'var(--vault-link, #165E88)',
                                  border: 'none',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                }}
                              >
                                <Eye size={13} />
                                <span>Preview</span>
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => downloadFile(file)}
                              aria-label={`Download ${file.original_name}`}
                              title="Download to computer"
                              style={{
                                padding: '5px 8px',
                                borderRadius: '6px',
                                background: 'var(--ap-canvas, #F1F5F9)',
                                color: 'var(--ap-ink, #1E293B)',
                                border: '1px solid var(--vault-control-border)',
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <Download size={13} />
                            </button>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDelete('file', file.id, file.original_name)}
                                title="Delete file"
                                style={{
                                  padding: '5px 8px',
                                  borderRadius: '6px',
                                  background: '#FEE2E2',
                                  color: '#DC2626',
                                  border: 'none',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(10, 25, 47, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
          }}
          onClick={() => setShowNewFolderModal(false)}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '14px',
              padding: '24px',
              width: '100%',
              maxWidth: '420px',
              boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FolderPlus size={20} style={{ color: 'var(--vault-link, #165E88)' }} />
                <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0, color: 'var(--ap-ink, #0A192F)' }}>
                  Create New Folder
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewFolderModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--ap-muted, #94A3B8)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateFolder}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--ap-muted, #475569)', marginBottom: '6px' }}>
                  Folder Name
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Kabul Tower Floor Plans, Legal Contracts"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--vault-control-border)',
                    fontSize: '13.5px',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(false)}
                  style={{ padding: '8px 14px', borderRadius: '8px', background: 'var(--ap-canvas, #F1F5F9)', border: '1px solid var(--ap-border, #E2E8F0)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: '8px 18px', borderRadius: '8px', background: 'var(--ap-primary, #0072BC)', color: 'var(--ap-ink, #171A1F)', border: 'none', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-Browser Preview Modal */}
      {previewFile && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(23, 26, 31, 0.46)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1000,
            padding: 'clamp(10px, 4vw, 24px)',
          }}
          onClick={() => setPreviewFile(null)}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              padding: '12px clamp(12px, 4vw, 20px)',
              background: 'var(--ap-surface, #FFFFFF)',
              borderRadius: '12px 12px 0 0',
              color: 'var(--ap-ink, #171A1F)',
              maxWidth: '1100px',
              width: '100%',
              margin: '0 auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              {getFileIcon(previewFile.mime_type, previewFile.original_name)}
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '500px' }}>
                  {previewFile.original_name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--ap-muted, #94A3B8)' }}>
                  Uploaded by {previewFile.uploader_name} · {formatFileSize(previewFile.file_size)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                type="button"
                onClick={() => downloadFile(previewFile)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: 'var(--ap-primary, #0072BC)',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                  textDecoration: 'none',
                  fontSize: '12.5px',
                  fontWeight: 600,
                }}
              >
                <Download size={14} />
                <span>Download</span>
              </button>
              <button
                type="button"
                aria-label="Close file preview"
                onClick={() => setPreviewFile(null)}
                style={{ background: 'none', border: 'none', color: 'var(--ap-muted, #545454)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              background: 'var(--ap-canvas, #F6F8FA)',
              borderRadius: '0 0 12px 12px',
              maxWidth: '1100px',
              width: '100%',
              margin: '0 auto',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {previewState?.error ? (
              <p role="alert">{previewState.error}</p>
            ) : !previewState?.url ? (
              <p role="status">Loading preview…</p>
            ) : previewFile.mime_type.startsWith('image/') ? (
              <img
                src={previewState.url}
                alt={previewFile.original_name}
                style={{ maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain', borderRadius: '8px' }}
              />
            ) : previewFile.mime_type.includes('pdf') ? (
              <iframe
                src={previewState.url}
                title={previewFile.original_name}
                style={{ width: '100%', height: '75vh', border: 'none', borderRadius: '8px', background: '#FFFFFF' }}
              />
            ) : previewFile.mime_type.startsWith('video/') ? (
              <video
                src={previewState.url}
                controls
                style={{ maxWidth: '100%', maxHeight: '75vh', borderRadius: '8px' }}
              />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
