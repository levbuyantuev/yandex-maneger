import { useState } from 'react';
import { FileText, Image, File, Link2, Loader2, ExternalLink, Copy, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import type { DiskFile } from '@/services/yandexDisk';

interface FileItemProps {
  file: DiskFile;
  onPublish: (path: string) => Promise<string | null>;
  onUnpublish: (path: string) => Promise<boolean>;
  formatSize: (bytes: number) => string;
  formatDate: (date: string) => string;
}

export function FileItem({ file, onPublish, onUnpublish, formatSize, formatDate }: FileItemProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [publicUrl, setPublicUrl] = useState<string | null>(file.public_url || null);
  const isPublished = !!publicUrl;

  const getFileIcon = () => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'].includes(ext || '')) {
      return <Image className="w-5 h-5 text-blue-500" />;
    }
    if (['pdf', 'doc', 'docx', 'txt', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-orange-500" />;
    }
    if (['mp4', 'avi', 'mov', 'mkv', 'webm'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-purple-500" />;
    }
    if (['mp3', 'wav', 'flac', 'aac'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-pink-500" />;
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-gray-500" />;
    }
    return <File className="w-5 h-5 text-gray-400" />;
  };

  const handlePublish = async () => {
    setIsLoading(true);
    try {
      const url = await onPublish(file.path);
      if (url) {
        setPublicUrl(url);
        toast.success(`Файл "${file.name}" успешно опубликован!`);
      } else {
        toast.error('Не удалось опубликовать файл');
      }
    } catch (error) {
      toast.error('Ошибка при публикации файла');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnpublish = async () => {
    setIsLoading(true);
    try {
      const success = await onUnpublish(file.path);
      if (success) {
        setPublicUrl(null);
        toast.success(`Публикация "${file.name}" отменена`);
      } else {
        toast.error('Не удалось отменить публикацию');
      }
    } catch (error) {
      toast.error('Ошибка при отмене публикации');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Ссылка скопирована в буфер обмена!');
    } catch {
      toast.error('Не удалось скопировать ссылку');
    }
  };

  return (
    <div 
      className={`flex items-center justify-between p-3 border rounded-lg transition-all ${
        isPublished 
          ? 'bg-green-50 border-green-200 hover:shadow-md hover:border-green-300' 
          : 'bg-white border-gray-200 hover:shadow-md hover:border-gray-300'
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className={`p-2 rounded-lg ${isPublished ? 'bg-green-100' : 'bg-gray-100'}`}>
          {getFileIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className={`font-medium text-sm truncate ${isPublished ? 'text-green-900' : 'text-gray-900'}`} title={file.name}>
              {file.name}
            </p>
            {isPublished && (
              <Badge className="bg-green-500 text-white text-[10px] px-1.5 py-0 flex items-center gap-1">
                <Eye className="w-3 h-3" />
                Расшарен
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
            <span className="font-medium">{formatSize(file.size)}</span>
            <span>•</span>
            <span>{formatDate(file.modified)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 ml-4">
        {isPublished ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(publicUrl)}
              className="flex items-center gap-1 border-green-300 hover:bg-green-100"
            >
              <Copy className="w-4 h-4" />
              Копировать
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(publicUrl, '_blank')}
              className="flex items-center gap-1 border-green-300 hover:bg-green-100"
            >
              <ExternalLink className="w-4 h-4" />
              Открыть
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleUnpublish}
              disabled={isLoading}
              className="flex items-center gap-1"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <EyeOff className="w-4 h-4" />}
              Скрыть
            </Button>
          </>
        ) : (
          <Button
            variant="default"
            size="sm"
            onClick={handlePublish}
            disabled={isLoading}
            className="flex items-center gap-1"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
            Опубликовать
          </Button>
        )}
      </div>
    </div>
  );
}
