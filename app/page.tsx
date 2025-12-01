'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface FileItem {
  fileName: string;
  type: string;
  size: number;
  path?: string;
}

export default function Home() {
  const [drives, setDrives] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; file: FileItem } | null>(null);

  const API_BASE = 'http://localhost:80';

  useEffect(() => {
    fetchDrives();
  }, []);

  const fetchDrives = async () => {
    try {
      const res = await fetch(`${API_BASE}/drives`);
      const data = await res.json();
      setDrives(data);
    } catch (error) {
      console.error('Error fetching drives:', error);
    }
  };

  const fetchFiles = async (path: string) => {
    setLoading(true);
    try {
      const cleanPath = path.startsWith('/') ? path.substring(1) : path;
      const res = await fetch(`${API_BASE}/getFiles/path/${cleanPath}`);
      const data = await res.json();
      const filesWithPath = data
        .filter((file: any) => file.fileName) // Remove empty objects
        .map((file: any) => ({
          ...file,
          path: `${path}/${file.fileName}`
        }));
      setFiles(filesWithPath);
      setCurrentPath(path);
    } catch (error) {
      console.error('Error fetching files:', error);
    } finally {
      setLoading(false);
    }
  };

  const openFolder = (folderPath: string) => {
    fetchFiles(folderPath);
  };

  const goBack = () => {
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const newPath = parts.length > 0 ? '/' + parts.join('/') : '';
    if (newPath) {
      fetchFiles(newPath);
    } else {
      setCurrentPath('');
      setFiles([]);
    }
  };

  const handleFileClick = (file: FileItem) => {
    const MAX_SIZE = 100 * 1024 * 1024; // 100MB in bytes

    if (file.size > MAX_SIZE) {
      // Download the file if larger than 100MB
      downloadFile(file);
    } else {
      // Open in new tab
      const cleanPath = file.path?.startsWith('/') ? file.path.substring(1) : file.path;
      window.open(`/viewFile?path=${encodeURIComponent(cleanPath || '')}&name=${encodeURIComponent(file.fileName)}`, '_blank');
    }
  };

  const downloadFile = (file: FileItem) => {
    if (!file.path) return;
    
    const cleanPath = file.path.startsWith('/') ? file.path.substring(1) : file.path;
    const pathParts = cleanPath.split('/');
    const fileName = pathParts.pop();
    const folderPath = pathParts.join('/');
    
    const downloadUrl = `${API_BASE}/getContents/path/${folderPath}?fileName=${fileName}`;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = file.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleContextMenu = (e: React.MouseEvent, file: FileItem) => {
    if (file.type !== 'file') return;
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const handleRename = async () => {
    if (!contextMenu) return;
    
    const newName = prompt('Enter new name:', contextMenu.file.fileName);
    if (!newName || newName === contextMenu.file.fileName) {
      closeContextMenu();
      return;
    }

    try {
      const cleanPath = contextMenu.file.path?.startsWith('/') 
        ? contextMenu.file.path.substring(1) 
        : contextMenu.file.path || '';
      const pathParts = cleanPath.split('/');
      pathParts.pop();
      const folderPath = pathParts.join('/');

      const res = await fetch(
        `${API_BASE}/renameFile/path/${folderPath}?fileName=${encodeURIComponent(contextMenu.file.fileName)}&newName=${encodeURIComponent(newName)}`,
        { method: 'POST' }
      );

      if (res.ok) {
        alert('File renamed successfully!');
        fetchFiles(currentPath); // Refresh the file list
      } else {
        alert('Failed to rename file');
      }
    } catch (error) {
      console.error('Error renaming file:', error);
      alert('Error renaming file');
    } finally {
      closeContextMenu();
    }
  };

  const handleDelete = async () => {
    if (!contextMenu) return;
    
    if (!confirm(`Are you sure you want to delete "${contextMenu.file.fileName}"?`)) {
      closeContextMenu();
      return;
    }

    try {
      const cleanPath = contextMenu.file.path?.startsWith('/') 
        ? contextMenu.file.path.substring(1) 
        : contextMenu.file.path || '';
      const pathParts = cleanPath.split('/');
      pathParts.pop();
      const folderPath = pathParts.join('/');

      const res = await fetch(
        `${API_BASE}/deleteFile/path/${folderPath}?fileName=${encodeURIComponent(contextMenu.file.fileName)}`,
        { method: 'POST' }
      );

      if (res.ok) {
        alert('File deleted successfully!');
        fetchFiles(currentPath); // Refresh the file list
      } else {
        alert('Failed to delete file');
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Error deleting file');
    } finally {
      closeContextMenu();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8" onClick={closeContextMenu}>
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6">

        {!currentPath && (
          <div>
            <h2 className="text-xl font-semibold mb-4 text-gray-900">Available Drives</h2>
            <div className="grid gap-2">
              {drives.map((drive, idx) => (
                <button
                  key={idx}
                  onClick={() => fetchFiles(drive)}
                  className="p-4 border border-gray-300 rounded hover:bg-blue-50 text-left text-gray-900"
                >
                  📁 {drive}
                </button>
              ))}
            </div>
          </div>
        )}

        {currentPath && (
          <div>
            <div className="mb-4 flex items-center gap-2">
              <button
                onClick={goBack}
                className="px-4 py-2 bg-gray-200 text-gray-900 rounded hover:bg-gray-300"
              >
                ←
              </button>
              <span className="text-gray-600">{currentPath}</span>
            </div>

            {loading ? (
              <p className="text-gray-900">Loading...</p>
            ) : (
              <div className="space-y-2">
                {files.map((file, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      if (file.type === 'folder' || file.type === 'directory') {
                        file.path && openFolder(file.path);
                      } else if (file.type === 'file') {
                        handleFileClick(file);
                      }
                    }}
                    onContextMenu={(e) => handleContextMenu(e, file)}
                    className="p-3 border border-gray-300 rounded flex items-center justify-between cursor-pointer hover:bg-blue-50"
                  >
                    <div className="flex items-center gap-2">
                      <span>{(file.type === 'folder' || file.type === 'directory') ? '📁' : '📄'}</span>
                      <span className="text-gray-900">{file.fileName}</span>
                    </div>
                    {file.type === 'file' && (
                      <span className="text-sm text-gray-500">
                        {file.size > 1024 * 1024 
                          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                          : `${(file.size / 1024).toFixed(2)} KB`
                        }
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {contextMenu && (
        <div
          className="fixed bg-white border border-gray-300 rounded shadow-lg py-1 z-50"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleRename}
            className="w-full px-4 py-2 text-left text-gray-900 hover:bg-gray-100"
          >
            Rename
          </button>
          <button
            onClick={handleDelete}
            className="w-full px-4 py-2 text-left text-red-600 hover:bg-gray-100"
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
