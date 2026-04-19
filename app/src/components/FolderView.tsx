import { useState, useEffect } from 'react';
import { Folder, RefreshCw, Link2, Loader2, FolderX, Eye, EyeOff, Filter, Database } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { FileItem } from './FileItem';
import { UnpublishDialog } from './UnpublishDialog';
import { SharedFilesFinder } from './SharedFilesFinder';
import type { DiskFile, FolderInfo } from '@/services/yandexDisk';

interface FolderViewProps {
  folderPath: string;
  service: any;
}

export function FolderView({ folderPath, service }: FolderViewProps) {
  const [folderInfo, setFolderInfo] = useState<FolderInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPublishingAll, setIsPublishingAll] = useState(false);
  const [isUnpublishingAll, setIsUnpublishingAll] = useState(false);
  const [showUnpublishDialog, setShowUnpublishDialog] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'published' | 'unpublished'>('all');
  const [loadingProgress, setLoadingProgress] = useState({ loaded: 0, total: 0 });

  const loadFolder = async () => {
    setIsLoading(true);
    setLoadingProgress({ loaded: 0, total: 0 });
    try {
      const info = await service.getAllFolderContents(folderPath, (loaded: number, total: number) => {
        setLoadingProgress({ loaded, total });
      });
      setFolderInfo(info);
    } catch (error) {
      toast.error(`Ошибка загрузки папки ${folderPath}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFolder();
  }, [folderPath]);

  const handlePublish = async (filePath: string): Promise<string | null> => {
    const result = await service.publishFile(filePath);
    if (result.success) {
      await loadFolder();
      return result.publicUrl || null;
    }
    return null;
  };

  const handleUnpublish = async (filePath: string): Promise<boolean> => {
    const success = await service.unpublishFile(filePath);
    if (success) {
      await loadFolder();
    }
    return success;
  };

  const handlePublishAll = async () => {
    if (!folderInfo) return;
    
    const unpublishedFiles = folderInfo.items.filter((f: DiskFile) => !f.public_url);
    if (unpublishedFiles.length === 0) {
      toast.info('Все файлы уже опубликованы');
      return;
    }

    setIsPublishingAll(true);
    let successCount = 0;

    for (const file of unpublishedFiles) {
      try {
        const result = await service.publishFile(file.path);
        if (result.success) {
          successCount++;
        }
      } catch (error) {
        console.error(`Failed to publish ${file.name}:`, error);
      }
    }

    await loadFolder();
    setIsPublishingAll(false);
    toast.success(`Опубликовано ${successCount} из ${unpublishedFiles.length} файлов`);
  };

  const handleUnpublishAll = async () => {
    if (!folderInfo) return;
    
    const publishedFiles = folderInfo.items.filter((f: DiskFile) => f.public_url);
    if (publishedFiles.length === 0) {
      toast.info('Нет опубликованных файлов для снятия с публикации');
      return;
    }

    setShowUnpublishDialog(true);
  };

  const confirmUnpublishAll = async () => {
    if (!folderInfo) return;
    
    setIsUnpublishingAll(true);
    const publishedFiles = folderInfo.items.filter((f: DiskFile) => f.public_url);
    
    try {
      const result = await service.unpublishAllFiles(folderPath, publishedFiles);
      
      await loadFolder();
      setShowUnpublishDialog(false);
      
      if (result.failedCount === 0) {
        toast.success(`Успешно снято с публикации ${result.processedCount} файлов`);
      } else {
        toast.warning(
          `Снято с публикации: ${result.processedCount}, Ошибок: ${result.failedCount}`
        );
      }
    } catch (error) {
      toast.error('Ошибка при снятии с публикации');
    } finally {
      setIsUnpublishingAll(false);
    }
  };

  const publishedCount = folderInfo?.items.filter((f: DiskFile) => f.public_url).length || 0;
  const unpublishedCount = (folderInfo?.items.length || 0) - publishedCount;
  const publishedFiles = folderInfo?.items.filter((f: DiskFile) => f.public_url) || [];

  const filteredFiles = folderInfo?.items.filter((file: DiskFile) => {
    if (activeFilter === 'published') return file.public_url;
    if (activeFilter === 'unpublished') return !file.public_url;
    return true;
  }) || [];

  const hasManyFiles = (folderInfo?.total_files || 0) > 1000;

  return (
    <div className="space-y-6">
      <Card className="w-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Folder className="w-5 h-5 text-yellow-500" />
              <CardTitle className="text-lg">{folderPath}</CardTitle>
              {hasManyFiles && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  {folderInfo?.total_files.toLocaleString('ru-RU')} файлов
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={loadFolder}
                disabled={isLoading}
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              {publishedCount > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleUnpublishAll}
                  disabled={isUnpublishingAll}
                  className="flex items-center gap-1"
                >
                  {isUnpublishingAll ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FolderX className="w-4 h-4" />
                  )}
                  Снять с публикации папку
                </Button>
              )}
              {unpublishedCount > 0 && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handlePublishAll}
                  disabled={isPublishingAll}
                  className="flex items-center gap-1"
                >
                  {isPublishingAll ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Link2 className="w-4 h-4" />
                  )}
                  Опубликовать все ({unpublishedCount.toLocaleString('ru-RU')})
                </Button>
              )}
            </div>
          </div>
          
          {folderInfo && (
            <div className="mt-3 space-y-3">
              {/* Статистика */}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className="text-sm px-3 py-1">
                  <Database className="w-3 h-3 mr-1" />
                  Всего: {folderInfo.total_files.toLocaleString('ru-RU')}
                </Badge>
                <Badge className="bg-green-500 text-white text-sm px-3 py-1 flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  Расшарено: {publishedCount.toLocaleString('ru-RU')}
                </Badge>
                {unpublishedCount > 0 && (
                  <Badge variant="outline" className="text-sm px-3 py-1 flex items-center gap-1 border-gray-400">
                    <EyeOff className="w-3 h-3" />
                    Не расшарено: {unpublishedCount.toLocaleString('ru-RU')}
                  </Badge>
                )}
              </div>

              {/* Фильтры */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <Tabs value={activeFilter} onValueChange={(v) => setActiveFilter(v as any)} className="w-auto">
                  <TabsList className="h-8">
                    <TabsTrigger value="all" className="text-xs px-3">
                      Все ({folderInfo.total_files.toLocaleString('ru-RU')})
                    </TabsTrigger>
                    <TabsTrigger value="published" className="text-xs px-3">
                      Расшарено ({publishedCount.toLocaleString('ru-RU')})
                    </TabsTrigger>
                    <TabsTrigger value="unpublished" className="text-xs px-3">
                      Не расшарено ({unpublishedCount.toLocaleString('ru-RU')})
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              {loadingProgress.total > 0 && (
                <div className="w-full max-w-md space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Загрузка файлов...</span>
                    <span>{loadingProgress.loaded.toLocaleString('ru-RU')} / {loadingProgress.total.toLocaleString('ru-RU')}</span>
                  </div>
                  <Progress 
                    value={(loadingProgress.loaded / loadingProgress.total) * 100} 
                    className="h-2"
                  />
                  <p className="text-xs text-gray-500 text-center">
                    {hasManyFiles ? 'Загружено большое количество файлов, подождите...' : 'Загрузка...'}
                  </p>
                </div>
              )}
            </div>
          ) : folderInfo?.items.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              Папка пуста
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {activeFilter === 'published' 
                ? 'Нет расшаренных файлов' 
                : activeFilter === 'unpublished' 
                  ? 'Все файлы уже расшарены' 
                  : 'Нет файлов'}
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              <div className="text-xs text-gray-500 mb-2">
                Показано {filteredFiles.length.toLocaleString('ru-RU')} из {folderInfo?.total_files.toLocaleString('ru-RU')} файлов
              </div>
              {filteredFiles.map((file) => (
                <FileItem
                  key={file.path}
                  file={file}
                  onPublish={handlePublish}
                  onUnpublish={handleUnpublish}
                  formatSize={service.formatFileSize}
                  formatDate={service.formatDate}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Поиск расшаренных файлов во вложенных папках */}
      <SharedFilesFinder folderPath={folderPath} service={service} />

      <UnpublishDialog
        isOpen={showUnpublishDialog}
        onClose={() => setShowUnpublishDialog(false)}
        folderName={folderPath}
        publishedFiles={publishedFiles}
        onConfirm={confirmUnpublishAll}
        formatSize={service.formatFileSize}
      />
    </div>
  );
}
