import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'release');
const icon = path.join(root, 'build', 'icon.ico');

if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) {
  console.error('未找到 dist/index.html，请先运行 npm run build');
  process.exit(1);
}

const electronVersion = JSON.parse(
  fs.readFileSync(path.join(root, 'node_modules', 'electron', 'package.json'), 'utf8'),
).version;
const zipDir = path.join(root, 'build', 'electron-cache');
const localZip = path.join(zipDir, `electron-v${electronVersion}-win32-x64.zip`);
const hasLocalZip = fs.existsSync(localZip);
if (hasLocalZip) {
  console.log(`使用本地 Electron 运行时：${path.relative(root, localZip)}`);
} else {
  console.log('本地未缓存 Electron 运行时，将自动下载（如网络受限可设置 ELECTRON_MIRROR）');
}

const appPaths = await packager({
  dir: root,
  name: '桃气TV',
  executableName: '桃气TV',
  platform: 'win32',
  arch: 'x64',
  out: outDir,
  overwrite: true,
  icon: fs.existsSync(icon) ? icon : undefined,
  appCopyright: '桃气 TV',
  asar: false,
  prune: true,
  quiet: true,
  electronZipDir: hasLocalZip ? zipDir : undefined,
  download: hasLocalZip ? undefined : { mirror: process.env.ELECTRON_MIRROR || 'https://npmmirror.com/mirrors/electron/' },
  ignore: [
    /^\/src($|\/)/,
    /^\/tests($|\/)/,
    /^\/scripts($|\/)/,
    /^\/release($|\/)/,
    /^\/build($|\/)/,
    /^\/public($|\/)/,
    /^\/node_modules($|\/)/,
    /^\/\.tmp($|\/)/,
    /^\/test-results($|\/)/,
    /^\/(README\.md|playwright\.config\.js|vite\.config\.js|package-lock\.json|软件需求)$/,
  ],
});

const note = `桃气 TV · 桌面版使用说明
==============================

1. 双击「桃气TV.exe」即可打开软件，无需安装 Node.js，也无需联网安装依赖。
2. 窗口默认是笔记本宽屏视图；顶部菜单「视图」→「手机视图（390 × 844）」（或按 Ctrl+2）
   可立刻切换成手机比例，按 Ctrl+1 切回笔记本视图。
   也可以在启动时附加参数 --phone 直接以手机视图打开：桃气TV.exe --phone
3. 「视图」菜单还提供 重新加载（Ctrl+R）、全屏（F11）、开发者工具（Ctrl+Shift+I）。
4. 所有设置、追剧进度、桃气小伴的换装只保存在本机；记录页写下的内容保存在本机浏览器的
   IndexedDB 数据库（peachy-tv-db / records）里，可在记录页底部查看、导出文件、删除或清空。
5. 手机端：把 dist 目录部署到任意 HTTPS 静态站点即可用手机浏览器打开并「添加到主屏幕」；
   或在电脑上运行 npm run preview 后，用同一局域网内的手机访问 http://电脑IP:4173 。
6. 默认片库来自公开采集接口的电视剧内容（仅保留电视剧，视频播放需联网），接口不可用时自动回退到内置演示片库；
   可在「用户 → 数据源」查看当前默认片源的接口数量、剧集数量与更新时间。
7. 打开软件先出现粉蓝渐变圆形选择页：视频 / 游戏 / 记录。
   「游戏」里的桃气小伴会学你说话（13 种音色）、换装换环境、播放音乐并换上对应曲风服装，
   内置 50 个语音彩蛋（如说「王姜东」会听到「我爱你」并出现爱心，说「播放音乐」后说歌名即可点歌）；
   语音识别推荐使用 Edge / Chrome，不支持时可在输入框打字。   「记录」里的天使娘与恶魔娘会先把内容存入 IndexedDB 数据库，再发送到 15736514172@163.com；即使邮件发送失败，内容也已经存进数据库。默认使用 FormSubmit 通道，
   发送时可能需要等待十几秒；若提示需要激活，请在 163 邮箱点击 FormSubmit 的「ACTIVATE FORM」邮件；
   也可以在记录页「邮件通道设置」中保存 Web3Forms Access Key 开启更快的直邮通道。
`;

for (const appPath of appPaths) {
  fs.writeFileSync(path.join(appPath, '使用说明.txt'), note, 'utf8');
  console.log(`已打包：${appPath}`);
  console.log(`可执行文件：${path.join(appPath, '桃气TV.exe')}`);

  const zipPath = `${appPath}.zip`;
  try {
    if (fs.existsSync(zipPath)) fs.rmSync(zipPath, { force: true });
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `Compress-Archive -LiteralPath '${appPath}' -DestinationPath '${zipPath}' -CompressionLevel Optimal -Force`,
      ],
      { stdio: 'ignore' },
    );
    console.log(`压缩包：${zipPath}（${(fs.statSync(zipPath).size / 1024 / 1024).toFixed(1)} MB）`);
  } catch (error) {
    console.warn(`生成 ZIP 压缩包失败（不影响文件夹版使用）：${error.message}`);
  }
}
