const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');

const DIST_DIR = path.join(__dirname, '..', 'dist');
const APP_TITLE = 'ZWL';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
};

let mainWindow = null;
let appUrl = '';

function sendFile(req, res, filePath, stat) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const size = stat.size;
      let start = match[1] === '' ? NaN : Number(match[1]);
      let end = match[2] === '' ? NaN : Number(match[2]);
      if (Number.isNaN(start)) {
        start = Math.max(0, size - (Number.isNaN(end) ? 0 : end));
        end = size - 1;
      } else if (Number.isNaN(end) || end >= size) {
        end = size - 1;
      }
      if (start > end || start >= size) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Length': end - start + 1,
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const indexFile = path.join(DIST_DIR, 'index.html');
    if (!fs.existsSync(indexFile)) {
      reject(new Error(`未找到构建产物：${indexFile}，请先执行 npm run build`));
      return;
    }

    const server = http.createServer((req, res) => {
      try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
        const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        let filePath = path.resolve(DIST_DIR, relative);
        if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }

        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          // 页面路由回退到 index.html；缺失的静态资源返回 404
          if (path.extname(relative) && path.extname(relative) !== '.html') {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not Found');
            return;
          }
          filePath = indexFile;
        }

        sendFile(req, res, filePath, fs.statSync(filePath));
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Server Error');
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

function setWindowMode(mode) {
  if (!mainWindow) return;
  const phone = mode === 'phone';
  mainWindow.setContentSize(phone ? 390 : 1280, phone ? 844 : 840);
  mainWindow.center();
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
}

function buildMenu() {
  const template = [
    {
      label: '视图',
      submenu: [
        {
          label: '笔记本视图（宽屏）',
          accelerator: 'CmdOrCtrl+1',
          click: () => setWindowMode('laptop'),
        },
        {
          label: '手机视图（390 × 844）',
          accelerator: 'CmdOrCtrl+2',
          click: () => setWindowMode('phone'),
        },
        { type: 'separator' },
        { label: '重新加载', accelerator: 'CmdOrCtrl+R', click: () => mainWindow?.webContents.reload() },
        { label: '全屏', accelerator: 'F11', click: () => mainWindow?.setFullScreen(!mainWindow.isFullScreen()) },
        {
          label: '开发者工具',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => mainWindow?.webContents.toggleDevTools(),
        },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', role: 'undo' },
        { label: '重做', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', role: 'cut' },
        { label: '复制', role: 'copy' },
        { label: '粘贴', role: 'paste' },
        { label: '全选', role: 'selectAll' },
      ],
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于 ZWL',
          click: () => {
            const { dialog } = require('electron');
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '关于 ZWL',
              message: 'ZWL · v1.0.0',
              detail:
                '淡粉与淡蓝的移动端追剧视频播放器，内置音乐播放器与方言安慰、骂人记录。\n\n按 Ctrl+1 切换笔记本视图，按 Ctrl+2 切换手机视图。\n内置片库为演示内容，示例视频仅用于功能演示。',
            });
          },
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow(initialMode = 'laptop') {
  const phone = initialMode === 'phone';
  mainWindow = new BrowserWindow({
    width: phone ? 390 : 1280,
    height: phone ? 844 : 840,
    minWidth: 360,
    minHeight: 600,
    useContentSize: true,
    backgroundColor: '#FFF7F9',
    title: APP_TITLE,
    icon: path.join(DIST_DIR, 'icons', 'icon-512.png'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.center();
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(appUrl);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId('com.peachy.tv');
    try {
      const { url } = await startStaticServer();
      appUrl = url;
    } catch (error) {
      const { dialog } = require('electron');
      dialog.showErrorBox('无法启动 ZWL', error.message || String(error));
      app.quit();
      return;
    }
    buildMenu();
    createWindow(process.argv.includes('--phone') ? 'phone' : 'laptop');

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
