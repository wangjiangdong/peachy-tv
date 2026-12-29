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
  name: 'ZWL',
  executableName: 'ZWL',
  platform: 'win32',
  arch: 'x64',
  out: outDir,
  overwrite: true,
  icon: fs.existsSync(icon) ? icon : undefined,
  appCopyright: 'ZWL',
  asar: false,
  prune: true,
  quiet: true,
  electronZipDir: hasLocalZip ? zipDir : undefined,
  // 本地未缓存运行时：默认使用 Electron 官方发布地址（GitHub Actions 可直连）；
  // 国内网络可设置环境变量 ELECTRON_MIRROR 指定镜像
  download: hasLocalZip
    ? undefined
    : process.env.ELECTRON_MIRROR
      ? { mirror: process.env.ELECTRON_MIRROR }
      : undefined,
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

const note = `ZWL · 桌面版使用说明
==============================

1. 双击「ZWL.exe」即可打开软件，无需安装 Node.js，也无需联网安装依赖。
2. 窗口默认是笔记本宽屏视图；顶部菜单「视图」→「手机视图（390 × 844）」（或按 Ctrl+2）
   可立刻切换成手机比例，按 Ctrl+1 切回笔记本视图。
   也可以在启动时附加参数 --phone 直接以手机视图打开：ZWL.exe --phone
3. 「视图」菜单还提供 重新加载（Ctrl+R）、全屏（F11）、开发者工具（Ctrl+Shift+I）。
4. 所有设置、追剧进度、音乐音量只保存在本机；记录页写下的方言安慰 / 骂人句子保存在本机浏览器里，
   可在记录页底部查看、导出文件、删除或清空。
5. 手机端：把 dist 目录部署到任意 HTTPS 静态站点即可用手机浏览器打开并「添加到主屏幕」；
   或在电脑上运行 npm run preview 后，用同一局域网内的手机访问 http://电脑IP:4173 。
6. 默认片库来自公开采集接口的电视剧内容（仅保留电视剧，视频播放需联网），接口不可用时自动回退到内置演示片库；
   可在「用户 → 数据源」查看当前默认片源的接口数量、剧集数量与更新时间。
7. 打开软件先出现粉蓝渐变圆形选择页：视频 / 游戏 / 记录。
   「游戏」里是动漫二次元风格的「次元音乐盒」：音乐资源来自妖狐接口（酷狗 / Tidal），
   有「推荐 / TOP排行榜 / 收藏」三个分区——推荐会按近期听过的歌曲标签推送相似音乐，
   TOP排行榜按接口热门音乐排行，喜欢的歌点爱心即可收藏；支持播放/暂停、上一首/下一首、
   进度条、音量记忆与搜索，需要联网；没有网络或接口不可用时自动切换成本地旋律。
   「记录」里是方言安慰与骂人：支持四川话、重庆话、东北话、广东话等 11 种方言，
   天使娘说安慰人的话（「暖心安慰」），恶魔娘说骂人的话（「火力全开」），
   四川话与重庆话各 600 条（安慰 300 + 骂人 300）、其余每种 200 条（安慰 100 + 骂人 100），共 3000 条，
   其中川渝骂人话 300 + 300 共 600 条互不重复；可用左右小箭头按顺序切换方言、换一句或自己改字，
   点击句子或「朗读」按钮就能让它读出来（推荐 Edge / Chrome）；
   写好的句子保存在本机，可查看、导出文件、删除单条或清空全部，不再发送邮件。
8. 视频页顶栏左侧有「返回」按钮，可随时回到视频 / 游戏 / 记录选择页；播放器进度条支持点击与拖动；
   播放失败时会自动切换备用片源直到播放成功，播放页下方还会推荐相关题材的视频。
`;

for (const appPath of appPaths) {
  fs.writeFileSync(path.join(appPath, '使用说明.txt'), note, 'utf8');
  console.log(`已打包：${appPath}`);
  console.log(`可执行文件：${path.join(appPath, 'ZWL.exe')}`);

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
