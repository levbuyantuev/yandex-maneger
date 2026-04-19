import { useState, useEffect } from 'react';
import { Cloud, Settings, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast, Toaster } from 'sonner';
import { FolderView } from '@/components/FolderView';
import YandexDiskService from '@/services/yandexDisk';

const DEFAULT_TOKEN = import.meta.env.VITE_YANDEX_DISK_TOKEN || '';
const FOLDERS = ['Avito', 'Avito2'];

function App() {
  const [token, setToken] = useState(DEFAULT_TOKEN);
  const [service, setService] = useState<YandexDiskService | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    // Auto-connect with default token on mount
    handleConnect();
  }, []);

  const handleConnect = async () => {
    if (!token.trim()) {
      toast.error('Введите токен Яндекс.Диска');
      return;
    }

    setIsChecking(true);
    const newService = new YandexDiskService(token);
    
    try {
      // Test connection by trying to get root folder
      await newService.getFolderContents('/');
      setService(newService);
      setIsConnected(true);
      toast.success('Подключение успешно!');
    } catch (error) {
      toast.error('Ошибка подключения. Проверьте токен.');
      setIsConnected(false);
    } finally {
      setIsChecking(false);
    }
  };

  const handleDisconnect = () => {
    setService(null);
    setIsConnected(false);
    toast.info('Отключено от Яндекс.Диска');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" richColors />
      
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-red-500 p-2 rounded-lg">
                <Cloud className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Yandex Disk Publisher</h1>
                <p className="text-sm text-gray-500">Автоматическая публикация файлов</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <Badge className="bg-green-100 text-green-700 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Подключено
                </Badge>
              ) : (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Не подключено
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Connection Card */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              <CardTitle>Настройки подключения</CardTitle>
            </div>
            <CardDescription>
              Введите OAuth токен для доступа к Яндекс.Диску
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <Label htmlFor="token" className="mb-2 block">
                  OAuth Токен
                </Label>
                <Input
                  id="token"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Введите токен..."
                  className="font-mono"
                />
              </div>
              {isConnected ? (
                <Button variant="destructive" onClick={handleDisconnect}>
                  Отключить
                </Button>
              ) : (
                <Button 
                  onClick={handleConnect} 
                  disabled={isChecking}
                  className="min-w-[120px]"
                >
                  {isChecking ? 'Проверка...' : 'Подключить'}
                </Button>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Токен можно получить на {' '}
              <a 
                href="https://yandex.ru/dev/disk/poligon/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Яндекс.Диск Полигон
              </a>
            </p>
          </CardContent>
        </Card>

        {/* Folders Tabs */}
        {isConnected && service && (
          <Tabs defaultValue={FOLDERS[0]} className="w-full">
            <TabsList className="mb-4">
              {FOLDERS.map((folder) => (
                <TabsTrigger key={folder} value={folder}>
                  {folder}
                </TabsTrigger>
              ))}
            </TabsList>
            {FOLDERS.map((folder) => (
              <TabsContent key={folder} value={folder}>
                <FolderView folderPath={folder} service={service} />
              </TabsContent>
            ))}
          </Tabs>
        )}

        {/* Instructions */}
        {!isConnected && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Как получить токен</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-decimal list-inside space-y-2 text-gray-700">
                <li>Перейдите на <a href="https://yandex.ru/dev/disk/poligon/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Яндекс.Диск Полигон</a></li>
                <li>Авторизуйтесь с помощью своего Яндекс аккаунта</li>
                <li>Нажмите кнопку "Получить OAuth-токен"</li>
                <li>Скопируйте токен и вставьте в поле выше</li>
                <li>Нажмите "Подключить"</li>
              </ol>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
                <p className="text-sm text-yellow-800">
                  <strong>Важно:</strong> Токен предоставляет полный доступ к вашему Яндекс.Диску. 
                  Не передавайте его третьим лицам.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-sm text-gray-500">
            Yandex Disk Publisher © 2024
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
