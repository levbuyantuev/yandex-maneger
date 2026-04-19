const API_BASE = 'https://cloud-api.yandex.net/v1/disk';

export interface DiskFile {
  name: string;
  path: string;
  type: string;
  size: number;
  modified: string;
  public_url?: string;
  public_key?: string;
}

export interface DiskFolder {
  name: string;
  path: string;
  type: 'dir';
}

export interface FolderInfo {
  name: string;
  path: string;
  total_files: number;
  items: DiskFile[];
}

export interface PublishResult {
  success: boolean;
  publicUrl?: string;
  error?: string;
}

export interface UnpublishAllResult {
  success: boolean;
  processedCount: number;
  failedCount: number;
  failedFiles: string[];
}

export interface SharedFileInfo extends DiskFile {
  folderPath: string;
  depth: number;
}

export interface RecursiveSearchResult {
  files: SharedFileInfo[];
  foldersScanned: number;
  totalFilesScanned: number;
}

class YandexDiskService {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private getHeaders(): HeadersInit {
    return {
      'Authorization': `OAuth ${this.token}`,
      'Accept': 'application/json',
    };
  }

  async getFolderContents(folderPath: string, limit: number = 1000, offset: number = 0): Promise<FolderInfo | null> {
    try {
      const response = await fetch(
        `${API_BASE}/resources?path=${encodeURIComponent(folderPath)}&limit=${limit}&offset=${offset}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data._embedded) {
        return null;
      }

      const items = data._embedded.items.map((item: any) => ({
        name: item.name,
        path: item.path,
        type: item.type,
        size: item.size || 0,
        modified: item.modified || '',
        public_url: item.public_url || undefined,
        public_key: item.public_key || undefined,
      }));

      return {
        name: data.name,
        path: data.path,
        total_files: data._embedded.total || items.length,
        items,
      };
    } catch (error) {
      console.error('Error fetching folder contents:', error);
      throw error;
    }
  }

  // Загрузка ВСЕХ файлов из папки (с пагинацией)
  async getAllFolderContents(folderPath: string, onProgress?: (loaded: number, total: number) => void): Promise<FolderInfo | null> {
    const allItems: DiskFile[] = [];
    const batchSize = 1000;
    let offset = 0;
    let totalFiles = 0;

    try {
      const firstBatch = await this.getFolderContents(folderPath, batchSize, 0);
      if (!firstBatch) return null;

      allItems.push(...firstBatch.items);
      totalFiles = firstBatch.total_files;
      
      onProgress?.(allItems.length, totalFiles);

      if (totalFiles > batchSize) {
        const batchesNeeded = Math.ceil((totalFiles - batchSize) / batchSize);
        
        for (let i = 0; i < batchesNeeded; i++) {
          offset = (i + 1) * batchSize;
          const batch = await this.getFolderContents(folderPath, batchSize, offset);
          
          if (batch && batch.items.length > 0) {
            allItems.push(...batch.items);
            onProgress?.(allItems.length, totalFiles);
          } else {
            break;
          }
        }
      }

      return {
        name: firstBatch.name,
        path: firstBatch.path,
        total_files: totalFiles,
        items: allItems,
      };
    } catch (error) {
      console.error('Error fetching all folder contents:', error);
      throw error;
    }
  }

  // Рекурсивный поиск расшаренных файлов во вложенных папках
  async findSharedFilesRecursively(
    folderPath: string,
    onProgress?: (foldersScanned: number, filesScanned: number, sharedFound: number) => void,
    maxDepth: number = 10
  ): Promise<RecursiveSearchResult> {
    const sharedFiles: SharedFileInfo[] = [];
    let foldersScanned = 0;
    let totalFilesScanned = 0;

    const scanFolder = async (path: string, depth: number): Promise<void> => {
      if (depth > maxDepth) return;

      try {
        const folderInfo = await this.getAllFolderContents(path);
        if (!folderInfo) return;

        foldersScanned++;

        for (const item of folderInfo.items) {
          totalFilesScanned++;

          if (item.type === 'dir') {
            // Рекурсивно сканируем вложенную папку
            await scanFolder(item.path, depth + 1);
          } else if (item.public_url) {
            // Нашли расшаренный файл
            sharedFiles.push({
              ...item,
              folderPath: path,
              depth: depth,
            });
          }

          // Обновляем прогресс
          onProgress?.(foldersScanned, totalFilesScanned, sharedFiles.length);
        }
      } catch (error) {
        console.error(`Error scanning folder ${path}:`, error);
      }
    };

    await scanFolder(folderPath, 0);

    return {
      files: sharedFiles,
      foldersScanned,
      totalFilesScanned,
    };
  }

  // Получение списка вложенных папок
  async getSubfolders(folderPath: string): Promise<DiskFolder[]> {
    try {
      const folderInfo = await this.getAllFolderContents(folderPath);
      if (!folderInfo) return [];

      return folderInfo.items
        .filter((item: DiskFile) => item.type === 'dir')
        .map((item: DiskFile) => ({
          name: item.name,
          path: item.path,
          type: 'dir' as const,
        }));
    } catch (error) {
      console.error('Error getting subfolders:', error);
      return [];
    }
  }

  async publishFile(filePath: string): Promise<PublishResult> {
    try {
      const publishResponse = await fetch(
        `${API_BASE}/resources/publish?path=${encodeURIComponent(filePath)}`,
        { 
          method: 'PUT',
          headers: this.getHeaders() 
        }
      );

      if (!publishResponse.ok) {
        throw new Error(`Publish failed: ${publishResponse.status}`);
      }

      const infoResponse = await fetch(
        `${API_BASE}/resources?path=${encodeURIComponent(filePath)}`,
        { headers: this.getHeaders() }
      );

      if (!infoResponse.ok) {
        throw new Error(`Failed to get file info: ${infoResponse.status}`);
      }

      const data = await infoResponse.json();
      
      return {
        success: true,
        publicUrl: data.public_url,
      };
    } catch (error) {
      console.error('Error publishing file:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async unpublishFile(filePath: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${API_BASE}/resources/unpublish?path=${encodeURIComponent(filePath)}`,
        { 
          method: 'PUT',
          headers: this.getHeaders() 
        }
      );

      return response.ok;
    } catch (error) {
      console.error('Error unpublishing file:', error);
      return false;
    }
  }

  async unpublishAllFiles(_folderPath: string, publishedFiles: DiskFile[]): Promise<UnpublishAllResult> {
    let processedCount = 0;
    let failedCount = 0;
    const failedFiles: string[] = [];

    for (const file of publishedFiles) {
      try {
        const success = await this.unpublishFile(file.path);
        if (success) {
          processedCount++;
        } else {
          failedCount++;
          failedFiles.push(file.name);
        }
      } catch (error) {
        failedCount++;
        failedFiles.push(file.name);
        console.error(`Failed to unpublish ${file.name}:`, error);
      }
    }

    return {
      success: failedCount === 0,
      processedCount,
      failedCount,
      failedFiles,
    };
  }

  async getPublicLink(filePath: string): Promise<string | null> {
    try {
      const response = await fetch(
        `${API_BASE}/resources?path=${encodeURIComponent(filePath)}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      return data.public_url || null;
    } catch (error) {
      console.error('Error getting public link:', error);
      return null;
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDate(dateString: string): string {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU');
  }

  // Получение относительного пути от корневой папки
  getRelativePath(fullPath: string, rootFolder: string): string {
    const parts = fullPath.split('/');
    const rootIndex = parts.indexOf(rootFolder);
    if (rootIndex === -1) return fullPath;
    return parts.slice(rootIndex).join('/');
  }
}

export default YandexDiskService;
