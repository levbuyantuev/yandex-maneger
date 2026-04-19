# Yandex Disk Publisher

[![React](https://img.shields.io/badge/React-19-blue)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7-purple)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-cyan)](https://tailwindcss.com)

Web-приложение для автоматической публикации файлов с Яндекс.Диска. Поддерживает работу с папками Avito и Avito2, рекурсивный поиск расшаренных файлов во вложенных папках, массовые операции публикации/снятия с публикации.

## Возможности

- Автоматическая публикация файлов из папок Avito и Avito2
- Массовая публикация всех файлов в папке
- Массовое снятие с публикации всей папки или выбранных файлов
- **Рекурсивный поиск расшаренных файлов во вложенных папках**
- Снятие с публикации найденных файлов во вложенных папках
- Поддержка папок с тысячами файлов (пагинация)
- Копирование публичных ссылок
- Открытие файлов по публичным ссылкам
- Фильтрация файлов (все / расшаренные / не расшаренные)
- Поддержка переменных окружения для токена

## Технологии

- React 19 + TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- Яндекс.Диск REST API

## Быстрый старт

### 1. Клонирование репозитория

```bash
git clone https://github.com/your-username/yandex-disk-publisher.git
cd yandex-disk-publisher
```

### 2. Установка зависимостей

```bash
npm install
```

### 3. Настройка переменных окружения

```bash
cp .env.example .env
```

Отредактируйте файл `.env` и добавьте ваш токен:

```env
VITE_YANDEX_DISK_TOKEN=your_yandex_disk_token_here
```

### 4. Запуск в режиме разработки

```bash
npm run dev
```

Откройте http://localhost:5173 в браузере.

### 5. Сборка для production

```bash
npm run build
```

## Деплой на Vercel

### Способ 1: Через Vercel CLI

1. Установите Vercel CLI:
```bash
npm i -g vercel
```

2. Войдите в аккаунт:
```bash
vercel login
```

3. Деплой:
```bash
vercel
```

### Способ 2: Через GitHub + Vercel Dashboard

1. Загрузите код на GitHub:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/yandex-disk-publisher.git
git push -u origin main
```

2. Перейдите на [vercel.com](https://vercel.com) и нажмите **"Add New Project"**

3. Импортируйте репозиторий с GitHub

4. Настройки оставьте по умолчанию (Vite автоопределяется):
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

5. Добавьте переменную окружения:
   - Нажмите **"Environment Variables"**
   - Name: `VITE_YANDEX_DISK_TOKEN`
   - Value: ваш токен Яндекс.Диска

6. Нажмите **"Deploy"**

### Способ 3: Через кнопку Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

После деплоя не забудьте добавить переменную `VITE_YANDEX_DISK_TOKEN` в настройках проекта на Vercel (Settings > Environment Variables).

## Получение токена Яндекс.Диска

1. Перейдите на [Яндекс.Диск Полигон](https://yandex.ru/dev/disk/poligon/)
2. Авторизуйтесь с помощью Яндекс аккаунта
3. Нажмите кнопку **"Получить OAuth-токен"**
4. Скопируйте токен

> **Важно**: Токен предоставляет полный доступ к вашему Яндекс.Диску. Храните его в безопасности!

## Структура проекта

```
yandex-disk-publisher/
  src/
    components/
      ui/              # shadcn/ui компоненты
      FileItem.tsx     # Карточка файла
      FolderView.tsx   # Просмотр папки с файлами
      UnpublishDialog.tsx    # Диалог снятия с публикации
      SharedFilesFinder.tsx  # Поиск расшаренных файлов
    services/
      yandexDisk.ts    # API сервис для Яндекс.Диска
    App.tsx            # Главный компонент
    main.tsx           # Точка входа
  public/              # Статические файлы
  .env.example         # Пример переменных окружения
  vite.config.ts       # Конфигурация Vite
  tailwind.config.js   # Конфигурация Tailwind
  package.json
```

## Скрипты

| Команда | Описание |
|---------|----------|
| `npm run dev` | Запуск dev-сервера |
| `npm run build` | Сборка для production |
| `npm run preview` | Предпросмотр сборки |
| `npm run lint` | Проверка ESLint |

## API Яндекс.Диска

Приложение использует следующие методы API:

- `GET /v1/disk/resources` — получение списка файлов
- `PUT /v1/disk/resources/publish` — публикация файла
- `PUT /v1/disk/resources/unpublish` — снятие с публикации

## Лицензия

MIT
