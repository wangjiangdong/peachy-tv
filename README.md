# 桃气 TV

淡粉与淡蓝配色的移动端追剧视频播放器（PWA），同时内置「桃气小伴」语音互动游戏与「心情信箱」记录页。打开应用会先出现粉蓝渐变的圆形入口选择页（视频 / 游戏 / 记录）：视频页默认片源聚合了多个公开采集接口的**真实电视剧**（仅保留韩剧 / 国产剧 / 日剧及欧美、港台、泰国等地区剧集，不采集电影、综艺、动漫、短剧等内容），提供韩国剧 / 中国剧 / 日本剧三个剧场、分类筛选、搜索、追剧进度记忆、自定义视频播放器、主题配色与自定义数据源；每次刷新页面都会换一批不同的推荐剧集。游戏页的卡通形象「桃气小伴」可以听你说话并重复、换装换环境、播放音乐并换上对应曲风的服装，还内置 50 个语音彩蛋；记录页的天使娘与恶魔娘会把你的好心情 / 坏心情存进浏览器内置数据库 IndexedDB，并发送到指定邮箱。应用可部署到 GitHub Pages 供笔记本与手机同时访问。

## 功能一览（对照需求）

1. **视频播放器与三大剧场**
   - 首页分为「韩国剧 / 中国剧 / 日本剧」三个剧场，默认展示韩国剧。
   - 默认片库来自多源电视剧聚合快照（见下文「默认片源与电视剧过滤」），每部剧的选集均为真实可播放的 m3u8 地址；接口或快照不可用时自动回退到内置的 87 部虚构演示剧与 10 段本地示例短片。
   - 自建播放器：HLS（懒加载 hls.js）与 MP4 播放、播放 / 暂停、前进后退 10 秒、进度条与缓冲显示、静音、倍速、画中画、全屏、横向选集、自动连播下一集、播放结束与失败重试覆盖层、控制栏 3.2 秒自动隐藏、键盘快捷键（空格 / ← / → / M / F / Esc）。
   - 播放进度每 3.5 秒及暂停、切集、退出时保存，首页出现「继续观看」，详情页按钮变为「继续观看 · 第 N 集」。
   - 首次打开时显示启动页，加载默认片源快照期间提示「正在连接片源…」。
2. **淡粉 × 淡蓝配色**
   - 默认主题「樱粉雾蓝」：`#FF8FAE` × `#7FB1FF`，所有前景 / 背景组合均通过 WCAG AA 对比度校验。
   - 另有 5 套预设（蜜桃奶油、薄荷海盐、香芋晚霞、海盐苏打、莓果奶昔）、自定义双色、浅色 / 夜览、3 档圆角、3 种背景纹理。
3. **流式布局与横向滚动**
   - 顶部精选轮播、本周心动榜、继续观看、我的片源、选集列表、分类筛选 chips 均支持横向滑动；卡片流式网格自适应屏幕宽度。
4. **底部分区按钮**
   - 底部固定「首页 / 分类 / 用户」三个入口，采用半透明淡色毛玻璃与低对比图标，不抢内容。
5. **首页以韩国偶像剧为主，下滑自动加载，每次刷新都不一样**
   - 默认韩国剧：首屏 6 部，滚动到列表底部自动追加下一批（韩剧每批 6 部、其他剧场每批 4 部），带骨架屏与加载提示，全部加载完后展示结束卡片。
   - 每次刷新页面都会生成新的随机种子，精选轮播、推荐列表与榜单会重新洗牌，出现不同的电视剧；右上角「换一批」按钮（刷新图标）也可以随时手动换一批。
   - 支持切换中国剧 / 日本剧剧场。
6. **分类页面**
   - 19 个题材分类：动作片、喜剧片、爱情片、科幻片、恐怖片、惊悚片、犯罪片、战争片、剧情片、悬疑片、古装片、历史片、武侠片、传记片、音乐片、动画片、纪录片、综艺片、儿童片。
   - 17 个地区分类：国产剧、美剧、日剧、韩剧、泰剧、印度剧、越南剧、法国剧、英国剧、美国剧、德国剧、意大利剧、西班牙剧、俄罗斯剧、加拿大剧、澳大利亚剧、巴西剧。
   - 共 36 个标签，覆盖需求清单中的全部 35 个分类（重复的「战争片」「泰剧」只保留一次，并补充「国产剧」）；默认片库的每部剧只保留分类体系内的题材标签，空分类展示空状态提示。
   - 地区 × 题材交集筛选、展开全部 / 收起、结果计数、清除筛选、每页 12 部「加载更多」、无结果空状态。
7. **用户页面**
   - 个人概览（追剧 / 看过 / 启用片源数量）。
   - 外观与配色：预设主题、自定义主色 / 辅色色盘、浅色 / 夜览、圆角风格、背景样式，修改后立即生效并持久化。
   - 播放设置：自动连播下一集开关。
   - 数据源管理：内置「默认聚合片源」+ 自定义片源，支持启用 / 停用、删除、重试、刷新全部、添加；新增内容同步出现在首页「来自我的片源」、分类与搜索。默认片源行显示当前来源名称、接口数量、电视剧数量与快照更新时间。
   - 清空观看记录、恢复默认外观。
   - 「返回入口选择」按钮可回到视频 / 游戏 / 记录选择页。
8. **入口选择页**
   - 打开应用首先出现粉蓝渐变圆形的「视频 / 游戏 / 记录」三个选项，轻触进入对应页面；视频页仍保留原有加载、导航与全部播放功能，也可从用户页返回入口重新选择。桌面端与手机端均自适应排版。
9. **游戏页「桃气小伴」**
   - **学说话**：点击麦克风后通过 Web Speech API 识别你说的话，说出 / 输入一句，卡通形象就用当前音色重复一句；开启「连续聆听」后会自动继续听下一句。浏览器不支持语音识别时可在输入框打字，同样会重复你说的话。
   - **至少 10 种音色**：内置 13 种音色（甜心蜜糖、元气萝莉、清澈正太、温柔御姐、清冷御姐、沉稳大叔、机械电子、软萌奶音、机灵小黄人、慢吞吞树懒、急性子麻雀、空灵仙子、小恶魔低语），通过系统语音与音高 / 语速组合模拟，可在「设置」中一键切换并试听。
   - **底部三个入口**：首页 / 换装 / 设置；顶栏显示当前音色并可快速跳转设置。
   - **换装**：8 款发型、6 套服装（含淡青旗袍 / 汉服、粉色 JK / 洛丽塔、酷潮流外套）、6 双鞋子、7 个环境（樱花庭院、星空夜晚、温馨卧室、云朵仙境、炫彩舞台、海边日落、雪夜童话）；切换环境时人物会做出对应表情、动作与台词，点击或摸摸人物会轮换 10 组动作与台词。
   - **50 个语音彩蛋**：提到「王姜东」会说出「我爱你」并出现爱心；说「播放音乐」会先问「想听什么歌曲呀？」，再说出歌名即可点歌；完整审核清单见仓库根目录 [彩蛋清单.md](./彩蛋清单.md)，与 `src/data/easterEggs.js` 一一对应。
   - **音乐与曲风换装**：点歌后通过 iTunes Search API 播放在线试听（失败或受限时用 Web Audio 本地旋律兜底）；古风歌曲换上淡青旗袍 / 汉服跳古典舞，可爱歌曲换上粉色 JK / 洛丽塔跳可爱舞，潮流歌曲换上酷外套耍酷，其他流行歌随音乐摇摆；底部音乐条支持暂停提示后继续播放与停止。
10. **记录页「心情信箱」**
    - 展示两个卡通形象：天使娘（表示好心情）与恶魔娘（表示坏心情），点击形象或按钮打开输入页。
    - **数据库存储**：写好的内容会先存入浏览器内置数据库 IndexedDB —— 数据库名 `peachy-tv-db`（版本 1），数据表 `records`，主键 `id`，索引 `byCreatedAt / byTarget / byEmailStatus`。每条记录包含 `id / target / role / mood / content / createdAt / time / words / emailTo / emailStatus / channel / updatedAt` 字段；即使邮件发送失败或待激活，内容也已经先保存进数据库，不会丢失。旧版本保存在 `localStorage` 的最近记录会在首次打开时自动迁移进数据库。
    - **数据库管理**：页面底部「数据库里的心情」实时读取数据库，显示记录条数与邮件状态（已寄往邮箱 / 邮件待激活 / 邮件未寄出），支持导出 JSON 文件、删除单条记录、清空全部记录。
    - 写完点击发送后会把记录发送到 `15736514172@163.com`，支持两个免后端邮件通道：
      - **FormSubmit（默认）**：首次使用需要在 163 邮箱点击 FormSubmit 发来的「ACTIVATE FORM」激活邮件（仅一次）；发送请求可能较慢，页面会等待最长 60 秒并提示进度。未激活时输入页会显示中文激活步骤、打开 163 邮箱链接与「我已激活，重新发送」按钮（重发只更新同一条数据库记录的邮件状态，不会重复写入）；发送数据使用 ASCII 字段名（`name / role / mood / message / time`），避免中文键名被服务端丢弃。
      - **Web3Forms（可选，更快）**：在记录页「邮件通道设置」里粘贴一次 Access Key（到 web3forms.com 输入收件邮箱即可免费获取，保存在本机浏览器），之后几十毫秒内直达邮箱。
    - 发送失败时给出原因提示，并提供 `mailto:` 邮件客户端链接、「复制内容并打开 163 邮箱」与复制邮箱地址的兜底；内容仍保留在数据库里，可随时查看或导出。

## 技术栈

- [Vite 8](https://vite.dev) + [React 19](https://react.dev)
- `lucide-react` 图标、`hls.js` 播放 HLS
- Vitest（单元测试）、Playwright（手机与笔记本双端冒烟测试）
- 手写 Service Worker + Web App Manifest（可安装 PWA，无 UI 框架依赖）

## 两种形态：笔记本宽屏与手机

同一套代码同时适配手机与笔记本：

- **手机形态（< 900px）**：单列轮播、双列海报网格、底部胶囊导航；可安装为 PWA。
- **笔记本形态（≥ 900px）**：首页头部单行排列（品牌 / 地区标签 / 搜索）、轮播两张并排、4～5 列海报网格、分类筛选自动换行、用户页双列面板；详情、搜索、数据源弹层变为居中对话框，播放器宽屏居中，底部导航变为悬浮胶囊。
- **桌面软件（Windows）**：Electron 打包为便携版 `release/桃气TV-win32-x64/桃气TV.exe`，双击即用，无需安装 Node.js。菜单「视图」可在 **笔记本视图（Ctrl+1）** 与 **手机视图 390×844（Ctrl+2）** 之间一键切换；也可以用 `桃气TV.exe --phone` 直接以手机视图启动，在电脑上直接查看两种形态。
- **手机访问**：把 `dist/` 部署到 GitHub Pages 等 HTTPS 静态站点后，用手机浏览器打开并「添加到主屏幕」；本地预览时运行 `npm run preview`，同一局域网手机访问 `http://<电脑IP>:4173`。

## 默认片源与电视剧过滤

默认片库由 `scripts/fetch-feed.mjs` 在构建期 / 定时任务中抓取多个公开苹果 CMS V10 接口的**电视剧分类**，生成静态快照 `public/live-feed/feed.json`，前端 `src/data/live.js` 启动时读取并注入片库。这样做是因为这些接口不提供 CORS 响应头、部分仅支持 HTTP，浏览器无法直接调用；而快照随站点一起部署，所有用户都能直接访问，视频 m3u8 地址由 hls.js 直接拉取播放。

- **多源自动回退**：脚本内置 30 个接口地址（含量子资源 lzm3u8、红牛资源 hnm3u8、閃電資源、金鹰资源、光速资源、艾旦影视、百度资源等），并额外读取聚合配置 `https://raw.iqiq.io/2hacc/Video/main/zy.json`（自动回退到 GitHub Raw / jsDelivr / GitHub API），把其中 100 个站点地址转换为苹果 CMS JSON 接口后按名称与域名去重，与内置接口一起探测；每个接口同时尝试原始地址与 `https://` 版本，先探测分类表确认存在电视剧分类，再并发采集，单接口失败不影响其他接口。
- **只采集电视剧**：无论接口来自内置列表还是聚合配置，都只采集分类名属于 `国产剧 / 大陆剧 / 内地剧`、`韩国剧 / 韩剧(非日韩)`、`日本剧 / 日剧(非日韩)`、`日韩剧`（按地区拆分）、`欧美剧 / 美剧 / 英国剧 / 港台剧 / 香港剧 / 台湾剧 / 泰国剧 / 海外剧 / 新加坡剧` 等电视剧分类；动漫、综艺、电影、短剧、爽剧、解说、体育、演唱会、纪录片等分类与标题一律跳过；名称含动漫 / 动画 / 漫画 / 伦理 / 成人等的站点不参与探测。
- **内容安全**：伦理、三级、写真、福利、擦边、情色、成人等分类与标题直接丢弃；森林资源、奥斯卡资源网、丝袜资源等成人站点整体排除在采集列表之外。
- **地区归类**：韩剧 / 日剧按题材关键词纠正；港台剧不归入国产剧，统一显示为「海外剧」。
- **数据清洗**：只保留 `.m3u8` 选集并优先升级为 `https://`，单剧最多 120 集；按标题去重时统一「第二季 / 第2季」写法并忽略末尾年份后缀（如「爱情来了2026」与「爱情来了」视为同一部剧，优先保留集数更多的版本）；单个地区上限 100 部、总片库上限 900 部。
- **自动刷新**：GitHub Actions 的 `Deploy GitHub Pages` 工作流每 6 小时运行一次，在构建前执行 `node scripts/fetch-feed.mjs` 刷新快照；若所有接口均不可用则保留仓库内已有快照继续构建，因此线上片库会随时间自动更新。
- **当前快照**：同时聚合内置接口与 `zy.json` 中可用的电视剧接口（最多 20 个来源），共数百部电视剧（韩剧 / 国产剧 / 日剧及美剧、英国剧、德国剧、法国剧、加拿大剧、澳大利亚剧、泰国剧、海外剧等）；每次工作流刷新后来源与数量会自动变化，可在「用户 → 数据源」查看实际来源数、剧集数与更新时间。
- **离线回退**：若快照请求失败，应用自动切换到内置演示片库并提示，不影响使用。

手动刷新快照：

```bash
npm run fetch:feed
```

## 快速开始

需要 Node.js `^20.19.0 || >=22.12.0`。

```bash
npm install
npm run dev        # 开发环境，默认 http://localhost:5173
npm run fetch:feed # 重新抓取默认片源快照到 public/live-feed/feed.json
npm run build      # 生产构建到 dist/
npm run preview    # 预览生产包，默认 http://localhost:4173（监听 0.0.0.0，可供手机访问）
```

开发服务器监听 `0.0.0.0`。界面在手机宽度（如 390×844）显示移动端布局，在笔记本宽度（≥ 900px）自动切换为宽屏布局。

### 打包桌面软件（Windows）

```bash
npm run desktop       # 构建并以桌面窗口启动（开发调试用）
npm run dist:desktop  # 构建并打包为 release/桃气TV-win32-x64/桃气TV.exe
```

打包产物为便携版文件夹 `release/桃气TV-win32-x64`，整个目录复制到其他 Windows 电脑即可运行；同目录下也会生成压缩包 `release/桃气TV-win32-x64.zip`，方便发送给他人。首次打包时若本地 `build/electron-cache/` 中没有对应的 Electron 运行时压缩包，会自动下载一次。

## 部署到 GitHub Pages

应用与全部视频资源都使用相对路径，构建产物（`dist/`）可以直接放在 GitHub Pages 的项目子路径下访问，例如 `https://<用户名>.github.io/peachy-tv/`。

1. 在 GitHub 新建一个空仓库（不要勾选初始化 README / .gitignore）。
2. 在本项目目录关联远程仓库并推送 `main` 分支：

```bash
git init
git branch -M main
git remote add origin git@github.com:<用户名>/<仓库名>.git
git add .
git commit -m "feat: 桃气 TV"
git push -u origin main
```

3. 在仓库页面进入 **Settings → Pages → Build and deployment**，把 **Source** 选为 **GitHub Actions**。
4. 推送后仓库里的 `.github/workflows/deploy.yml` 会自动执行 `npm ci`、刷新默认片源快照（`node scripts/fetch-feed.mjs`，失败时沿用仓库快照）、`npm run build` 并把 `dist/` 发布到 Pages；工作流同时配置了每 6 小时一次的定时任务以刷新线上片库。在 **Actions** 中看到 `Deploy GitHub Pages` 成功即可访问 `https://<用户名>.github.io/<仓库名>/`。
5. 手机浏览器打开该地址后，可在菜单里选择「添加到主屏幕」，以 PWA 形式安装。

> 仓库体积：`public/videos/` 约 22 MB，已随源码纳入版本管理；`node_modules/`、`dist/`、`release/`、`build/electron-cache/` 已写入 `.gitignore`，不会被推送。本地打包用的 Electron 运行时缓存（约 158 MB）不会上传到 GitHub。

## 测试

```bash
npm test          # Vitest：片库、视频映射与随机换剧、主题对比度、数据源解析、播放进度、默认片源快照、彩蛋 / 音色 / 音乐分类 / 换装 / 邮件双通道 / 数据库存储共 61 条
npm run test:e2e  # Playwright：入口与游戏 / 记录 7 条 + 笔记本宽屏 2 条 + 手机视口与默认片源冒烟 9 条，共 18 条
```

首次运行端到端测试前需安装浏览器：`npx playwright install chromium`。端到端测试覆盖：粉蓝渐变入口选择页、游戏页语音 / 彩蛋告白 / 换装 / 环境反应 / 13 种音色切换、播放音乐先问歌名并按曲风换装跳舞、记录页天使娘与恶魔娘写内容发送到指定邮箱及失败兜底，写入后直接校验 IndexedDB `peachy-tv-db / records` 中的结构化记录、发送失败时仍先入库、未激活时的激活引导与重新发送（不重复写入）、配置 Web3Forms Access Key 后的快速直邮通道，以及刷新后数据库持久化、导出 JSON 文件、删除单条与清空全部记录；以及底部三个入口与下滑自动加载、分类筛选、刷新 / 换一批后展示不同剧情、搜索 → 详情 → 播放与继续观看、主题持久化与数据源添加校验，笔记本宽屏下的单行头部、五列网格、居中对话框与用户页双列布局，还有默认片源聚合快照下的首页推荐、详情来源、播放器加载、换一批与刷新换剧、用户页片源信息展示（移动端冒烟用例会拦截快照请求以验证演示片库回退路径）。

## 添加数据源

在「用户 → 数据源 → 添加」中填入名称与地址，支持三种类型：

| 类型 | 地址示例 | 说明 |
| --- | --- | --- |
| 苹果 CMS V10 接口 | `https://example.com/api.php/provide/vod/` | 自动补齐 `ac=videolist&pg=1`，解析 `vod_play_url` 中的 `$$$`、`#`、`$` 选集格式 |
| JSON 片单 | `https://example.com/feed.json` | 顶层为数组，或 `{ list / items / videos: [...] }`，或 `{ data: ... }` 包装 |
| 视频直链 | `https://cdn.example.com/video.m3u8` | 以 `.m3u8 / .mp4 / .webm / .mov / .m4v` 结尾，直接生成单部影片 |

JSON 片单每个条目的字段：

```json
{
  "list": [
    {
      "title": "剧名",
      "subtitle": "英文副标题（可选）",
      "region": "韩国",
      "tags": ["爱情片", "剧情片"],
      "year": 2026,
      "rating": 8.8,
      "synopsis": "简介（可选）",
      "poster": "https://example.com/poster.jpg",
      "episodes": [
        { "name": "第1集", "url": "https://example.com/ep1.m3u8" },
        { "name": "第2集", "url": "https://example.com/ep2.m3u8" }
      ]
    }
  ]
}
```

- `title` 也可写作 `name` / `vod_name`；选集字段也支持 `playlist` / `sources` / `urls`，或直接给单个 `url` / `src` / `link`。
- 仓库自带示例片单 `public/demo-feed.json`，预览时可直接添加 `http://localhost:4173/demo-feed.json` 体验。
- 地址仅接受 `http://` / `https://`；请求 12 秒超时；返回网页或非 JSON 时会给出中文提示；跨域（CORS）由目标接口决定。
- 远程海报加载失败时自动回退为本地生成的插画封面。

## 本地存储

所有数据仅保存在当前浏览器，不会上传：

- **IndexedDB 数据库 `peachy-tv-db`（版本 1）**：数据表 `records` 保存记录页写下的心情，字段包括 `id / target / role / mood / content / createdAt / time / words / emailTo / emailStatus / channel / updatedAt`，带 `byCreatedAt / byTarget / byEmailStatus` 索引；支持新增、读取、更新邮件状态、删除单条、清空与导出 JSON 文件。浏览器不支持 IndexedDB 时自动退回 `localStorage`（键 `peachy.v1.records.db`）。
- `peachy.v1.settings`：主题、外观、自动连播等设置
- `peachy.v1.favorites`：追剧列表
- `peachy.v1.progress`：观看进度
- `peachy.v1.sources`：自定义数据源
- `peachy.v1.game`：桃气小伴的发型、服装、鞋子、环境、音色与连续聆听设置
- `peachy.v1.mail`：记录页的 Web3Forms Access Key（若已配置）
- `peachy.v1.records`：旧版本记录页的最近心情列表，首次打开记录页时会自动迁移进 IndexedDB 并移除

## PWA

- `public/manifest.webmanifest` 提供应用名称、图标与独立窗口配置，可「添加到主屏幕」；清单使用相对路径，兼容 GitHub Pages 子路径。
- `public/sw.js` 在生产环境注册：静态资源缓存优先并在后台更新，页面导航网络优先、离线时回退到作用域内的 `index.html`，示例视频在首次播放后自动缓存以供离线观看。修改缓存策略后请递增文件顶部的 `CACHE_NAME`。

## 目录结构

```
index.html
vite.config.js
playwright.config.js
.gitignore
.github/workflows/
  deploy.yml              推送到 main 后自动构建并发布到 GitHub Pages
electron/
  main.cjs                桌面端主进程：内置静态服务、宽屏/手机视图切换菜单
scripts/
  fetch-feed.mjs          抓取多源电视剧接口并生成默认片源快照
  dist.mjs                使用 @electron/packager 打包 Windows 便携版
build/
  icon.ico                桌面软件图标
public/
  live-feed/feed.json     默认片源快照（多源聚合的电视剧列表，由 fetch-feed.mjs 生成）
  demo-feed.json          示例 JSON 片单（视频使用相对路径）
  manifest.webmanifest    PWA 清单（相对路径）
  sw.js                   Service Worker（按作用域缓存，兼容子路径部署）
  icons/                  PWA 图标（SVG / PNG / maskable）
  videos/                 10 段本地示例短片（离线回退用，约 22 MB）
src/
  App.jsx                 页面切换、入口选择、全局状态、默认片源加载与弹层
  components/             EntryScreen / Home / HeroCarousel / Category / Profile
                          SearchOverlay / Detail / Player / SourceSheet / ShowCard / Poster
  components/game/        GameApp（游戏首页 / 换装 / 设置）、RecordApp（记录页）
                          CartoonCharacter（SVG 卡通形象与动作）、EnvironmentScene（7 个场景）
  data/companion.js       发型、服装、鞋子、环境、点击反应与默认设置
  data/easterEggs.js      50 个语音彩蛋与触发词匹配
  data/live.js            读取默认片源快照、校验、去重与地区分组
  data/catalog.js         分类体系、演示片库、选集与筛选
  data/art.js             插画风 SVG 海报与横版背景生成
  hooks/usePersistentState.js
  lib/theme.js            配色生成与对比度校验
  lib/voice.js            13 种音色、语音合成 / 识别、音乐分类与 iTunes 试听
  lib/records.js          记录页邮件发送（FormSubmit / Web3Forms 双通道、激活引导与 mailto 兜底）
  lib/recordDb.js         记录页数据库层（IndexedDB peachy-tv-db / records 的增删改查、旧数据迁移与文件导出）
  lib/sources.js          数据源识别、解析与连接
  lib/progress.js         进度合并与继续观看列表
  lib/storage.js          localStorage 安全读写
  styles/index.css        设计系统与全部页面样式（含入口页 / 游戏 / 记录）
彩蛋清单.md               50 个彩蛋审核清单（与 easterEggs.js 对应）
tests/
  *.test.js               Vitest 单元测试（含 live.test.js 快照校验与 companion.test.js 新功能测试）
  e2e/companion.spec.js   Playwright 入口 / 游戏 / 彩蛋 / 音乐 / 记录测试
  e2e/smoke.spec.js       Playwright 手机视口端到端测试
  e2e/desktop.spec.js     Playwright 笔记本宽屏布局测试
```

## 内容说明

- 默认片库的剧名、海报、简介与 m3u8 播放地址来自公开采集接口，视频内容仅供学习与功能演示，版权归原平台所有。
- 内置演示片库中的剧名、简介、评分均为虚构演示内容，封面由程序生成，不代表任何真实影视作品。
- 演示片库的选集播放本地公开示例短片，每部剧固定对应其中一段，仅用于演示播放器功能与离线回退，与剧情无关。
- 示例视频来源与许可：
  - `flower.mp4`、`friday.mp4`、`crystal.mp4`、`elf.mp4`、`frog.mp4`、`monster.mp4`、`pig.mp4`、`rabbit.mp4`：来自 [mdn/learning-area](https://github.com/mdn/learning-area)（CC0 1.0 公有领域）。
  - `big-buck-bunny-30s.mp4`：《Big Buck Bunny》30 秒片花，Blender Foundation（CC BY 3.0，取自 [bower-media-samples](https://github.com/bower-media-samples/big-buck-bunny-480p-30s)）。
  - `sintel-trailer.mp4`：Blender Foundation《Sintel》预告片（CC BY 3.0，取自 W3C 示例资源并本地化）。
