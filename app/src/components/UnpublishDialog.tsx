import { useState } from 'react';
import { X, FileText, Image, File, AlertTriangle, Loader2, Eye, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import type { DiskFile } from '@/services/yandexDisk';

interface UnpublishDialogProps {
  isOpen: boolean;
  onClose: () => void;
  folderName: string;
  publishedFiles: DiskFile[];
  onConfirm: () => Promise<void>;
  formatSize: (bytes: number) => string;
}

export function UnpublishDialog({
  isOpen,
  onClose,
  folderName,
  publishedFiles,
  onConfirm,
  formatSize,
}: UnpublishDialogProps) {
  const [isProcessing, setIsProcessing] = useState(false);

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

  const handleConfirm = async () => {
    setIsProcessing(true);
    try {
      await onConfirm();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            Снять с публикации папку
          </DialogTitle>
          <DialogDescription>
            Вы собираетесь снять с публикации все файлы из папки <strong>{folderName}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 flex-1 overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-700">Файлы, которые будут сняты с публикации:</span>
            <Badge className="bg-green-500 text-white flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {publishedFiles.length} расшарено
            </Badge>
          </div>

          <div className="border rounded-lg bg-gray-50">
            <ScrollArea className="h-[350px]">
              <div className="p-3 space-y-2">
                {publishedFiles.map((file, index) => (
                  <div
                    key={file.path}
                    className="flex items-center gap-3 p-3 bg-white rounded-lg border border-green-200 hover:border-green-300 transition-colors"
                  >
                    <span className="text-xs text-gray-400 w-6 font-mono">{index + 1}.</span>
                    <div className="p-1.5 bg-green-100 rounded">
                      {getFileIcon(file.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate text-green-900" title={file.name}>
                        {file.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{formatSize(file.size)}</span>
                        {file.public_url && (
                          <>
                            <span>•</span>
                            <a 
                              href={file.public_url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline flex items-center gap-0.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="w-3 h-3" />
                              Открыть ссылку
                            </a>
                          </>
                        )}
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

          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                <strong>Внимание:</strong> После снятия с публикации все публичные ссылки на эти файлы 
                перестанут работать. Действие нельзя отменить. Файлы останутся на диске, но станут приватными.
              </span>
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isProcessing}
          >
            Отмена
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isProcessing || publishedFiles.length === 0}
            className="flex items-center gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Обработка...
              </>
            ) : (
              <>
                <X className="w-4 h-4" />
                Снять с публикации ({publishedFiles.length})
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
