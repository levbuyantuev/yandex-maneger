import { useState } from 'react';
import { Search, FolderTree, Loader2, X, Eye, FolderOpen, FileText, Image, File, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import type { RecursiveSearchResult } from '@/services/yandexDisk';

interface SharedFilesFinderProps {
  folderPath: string;
  service: any;
}

export function SharedFilesFinder({ folderPath, service }: SharedFilesFinderProps) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<RecursiveSearchResult | null>(null);
  const [progress, setProgress] = useState({ folders: 0, files: 0, shared: 0 });
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [unpublishProgress, setUnpublishProgress] = useState(0);

  const handleSearch = async () => {
    setIsSearching(true);
    setSearchResult(null);
    setProgress({ folders: 0, files: 0, shared: 0 });

    try {
      const result = await service.findSharedFilesRecursively(
        folderPath,
        (folders: number, files: number, shared: number) => {
          setProgress({ folders, files, shared });
        }
      );
      setSearchResult(result);
      
      if (result.files.length === 0) {
        toast.info('Расшаренные файлы не найдены во вложенных папках');
      } else {
        toast.success(`Найдено ${result.files.length} расшаренных файлов в ${result.foldersScanned} папках`);
      }
    } catch (error) {
      toast.error('Ошибка при поиске расшаренных файлов');
    } finally {
      setIsSearching(false);
    }
  };

  const handleUnpublishAll = async () => {
    if (!searchResult || searchResult.files.length === 0) return;

    const confirmed = window.confirm(
      `Вы уверены, что хотите снять с публикации ${searchResult.files.length} файлов?\n\n` +
      `Это действие нельзя отменить!`
    );

    if (!confirmed) return;

    setIsUnpublishing(true);
    setUnpublishProgress(0);

    let processed = 0;
    let failed = 0;

    for (const file of searchResult.files) {
      try {
        const success = await service.unpublishFile(file.path);
        if (success) {
          processed++;
        } else {
          failed++;
        }
      } catch (error) {
        failed++;
      }
      setUnpublishProgress(Math.round(((processed + failed) / searchResult.files.length) * 100));
    }

    setIsUnpublishing(false);
    
    if (failed === 0) {
      toast.success(`Успешно снято с публикации ${processed} файлов`);
    } else {
      toast.warning(`Снято с публикации: ${processed}, Ошибок: ${failed}`);
    }

    // Обновляем результаты поиска
    await handleSearch();
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) {
      return <Image className="w-4 h-4 text-blue-500" />;
    }
    if (['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx'].includes(ext || '')) {
      return <FileText className="w-4 h-4 text-orange-500" />;
    }
    return <File className="w-4 h-4 text-gray-500" />;
  };

  const getRelativePath = (fullPath: string) => {
    const parts = fullPath.split('/');
    const folderIndex = parts.indexOf(folderPath);
    if (folderIndex === -1) return fullPath;
    return parts.slice(folderIndex + 1, -1).join(' / ') || 'Корневая папка';
  };

  return (
    <Card className="w-full mt-6">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-purple-500" />
            <CardTitle className="text-lg">Поиск расшаренных файлов во вложенных папках</CardTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSearch}
            disabled={isSearching}
            className="flex items-center gap-1"
          >
            {isSearching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            {isSearching ? 'Поиск...' : 'Найти расшаренные файлы'}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isSearching && (
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Сканирование папок...</span>
              <span>
                Папок: {progress.folders} | Файлов: {progress.files.toLocaleString('ru-RU')} | 
                Найдено расшаренных: {progress.shared}
              </span>
            </div>
            <Progress value={undefined} className="h-2" />
            <p className="text-xs text-gray-500 text-center">
              Поиск может занять некоторое время при большом количестве вложенных папок
            </p>
          </div>
        )}

        {searchResult && (
          <div className="space-y-4">
            {/* Статистика поиска */}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="flex items-center gap-1">
                <FolderOpen className="w-3 h-3" />
                Папок просканировано: {searchResult.foldersScanned}
              </Badge>
              <Badge variant="outline" className="flex items-center gap-1">
                <File className="w-3 h-3" />
                Файлов просканировано: {searchResult.totalFilesScanned.toLocaleString('ru-RU')}
              </Badge>
              <Badge className="bg-green-500 text-white flex items-center gap-1">
                <Eye className="w-3 h-3" />
                Расшаренных найдено: {searchResult.files.length}
              </Badge>
            </div>

            {searchResult.files.length > 0 && (
              <>
                {/* Кнопка снятия с публикации */}
                <div className="flex justify-end">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleUnpublishAll}
                    disabled={isUnpublishing}
                    className="flex items-center gap-1"
                  >
                    {isUnpublishing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <X className="w-4 h-4" />
                    )}
                    {isUnpublishing 
                      ? `Снятие с публикации... ${unpublishProgress}%` 
                      : `Снять с публикации все (${searchResult.files.length})`
                    }
                  </Button>
                </div>

                {isUnpublishing && (
                  <Progress value={unpublishProgress} className="h-2" />
                )}

                {/* Список найденных файлов */}
                <div className="border rounded-lg bg-gray-50">
                  <ScrollArea className="h-[400px]">
                    <div className="p-3 space-y-2">
                      {searchResult.files.map((file, index) => (
                        <div
                          key={file.path}
                          className="flex items-center gap-3 p-3 bg-white rounded-lg border border-green-200"
                        >
                          <span className="text-xs text-gray-400 w-8 font-mono">
                            {index + 1}.
                          </span>
                          <div className="p-1.5 bg-green-100 rounded">
                            {getFileIcon(file.name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate text-green-900" title={file.name}>
                              {file.name}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span className="text-purple-600 font-medium">
                                📁 {getRelativePath(file.path)}
                              </span>
                              <span>•</span>
                              <span>{service.formatFileSize(file.size)}</span>
                            </div>
                          </div>
                          <Badge className="bg-green-100 text-green-700 text-[10px]">
                            Расшарен
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                {/* Предупреждение */}
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      Найдены расшаренные файлы во вложенных папках. 
                      Вы можете снять их с публикации одной кнопкой выше.
                    </span>
                  </p>
                </div>
              </>
            )}

            {searchResult.files.length === 0 && (
              <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                <Eye className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>Расшаренные файлы во вложенных папках не найдены</p>
                <p className="text-sm text-gray-400 mt-1">
                  Просканировано {searchResult.foldersScanned} папок
                </p>
              </div>
            )}
          </div>
        )}

        {!isSearching && !searchResult && (
          <div className="text-center py-8 text-gray-500">
            <FolderTree className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>Нажмите "Найти расшаренные файлы" для поиска</p>
            <p className="text-sm text-gray-400 mt-1">
              Поиск выполняется рекурсивно во всех вложенных папках
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
