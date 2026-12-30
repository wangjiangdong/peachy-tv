# ZWL

淡粉与淡蓝配色的移动端追剧视频播放器（PWA），应用名与品牌字标为连笔手写的 **ZWL**（SVG 一笔连写 Z → W → L，用于入口页、首页、启动屏、记录页与播放器顶栏以及桌面版名称）。打开应用会先出现粉蓝渐变的圆形入口选择页（视频 / 游戏 / 记录）：视频页默认片源聚合了多个公开采集接口与**妖狐影视接口**（`/api/v5/yingshi`）的真实电视剧（仅保留电视剧内容，不采集电影、综艺、动漫、短剧等；地区统一归为国产剧 / 韩剧 / 日剧 / 美剧 / 英剧与其他），提供韩国剧 / 中国剧 / 日本剧三个剧场、分类筛选、**直连妖狐影视接口的实时搜索**、追剧进度记忆、自定义视频播放器、主题配色与自定义数据源，视频页底部还有独立的「电影」按键（每周自动更新的电影片库，可按题材筛选并播放）；视频页顶部有「返回」键可随时回主页，播放器进度条支持点击与拖动，播放失败时会自动切换备用片源直到播放成功，播放页下方展示相关题材的视频；每次刷新页面都会换一批不同的推荐剧集。游戏页是动漫二次元风格的**次元音乐盒**，接入妖狐音乐接口（酷狗 `/api/music/kg`、Tidal `/api/music/tidal` 与网易云 `/api/music/wy`），并支持通过本地 OmniRoute AI 网关按心情「AI 点歌」，分为「推荐 / TOP排行榜 / 收藏」三个分区：推荐按近期听过的歌曲标签推送相似音乐，TOP排行榜聚合两边接口的热门音乐排行，喜欢的歌点击爱心即可收藏到收藏分区，没有网络时自动切换本地旋律；影视与音乐快照由 GitHub Actions **每周自动更新**并回写仓库，桌面版也由云端打包发布到 GitHub Releases。记录页不再显示恶魔娘形象或 3D 立绘，只保留恶魔娘聊天（接入免密钥在线 AI，OmniRoute 可用时优先走 OmniRoute，和 DeepSeek 一样是通用助手），下方三个按键：**川渝骂人方言**（四川话 + 重庆话共 600 条且全部不重复，点词条即朗读、可收藏）、**AI 连接**（单独列出 OmniRoute / Ollama / 通义千问 Qwen Code / Cherry Studio 的用处、介绍链接与「直接安装」，安装时自动下载并给出保存位置、需要内存、磁盘占用与配置，完成后进入我的下载）、**我的下载**（分为收藏的方言与下载的 AI 两部分，点删除弹出确认框，确认后一次性清空全部下载文件）。应用可部署到 GitHub Pages 供笔记本与手机同时访问。

## 功能一览（对照需求）

1. **视频播放器与三大剧场**
   - 首页分为「韩国剧 / 中国剧 / 日本剧」三个剧场，默认展示韩国剧。
   - 默认片库来自多源电视剧聚合快照（见下文「默认片源与电视剧过滤」），每部剧的选集均为真实可播放的 m3u8 地址；接口或快照不可用时自动回退到内置的 87 部虚构演示剧与 10 段本地示例短片。
   - 自建播放器：HLS（懒加载 hls.js）与 MP4 播放、播放 / 暂停、前进后退 10 秒、**可点击 / 拖动的进度条**、缓冲显示、静音、倍速、画中画、全屏、横向选集、自动连播下一集、控制栏 3.2 秒自动隐藏、键盘快捷键（空格 / ← / → / M / F / Esc）。
   - **播放失败自动换源**：快照会为同一部剧保留其他片源的备用线路（`alternates`）。播放失败时不弹出错误提示，而是按顺序自动切换到下一条备用片源的同集地址，最多自动尝试两轮；全部片源都不可用时才显示重试提示。
   - **相关题材推荐**：播放页选集下方展示「相关题材的视频」，按共同题材 / 标签与地区匹配推荐其他剧集，横向滑动，点击即可直接播放。
   - 视频页（首页与分类页）顶部有「返回」按钮，一键返回主页（视频 / 游戏 / 记录选择页）；从主页重新进入视频时默认回到首页。
   - 播放进度每 3.5 秒及暂停、切集、退出时保存，首页出现「继续观看」，详情页按钮变为「继续观看 · 第 N 集」。
   - 首次打开时显示启动页，加载默认片源快照期间提示「正在连接片源…」。
2. **淡粉 × 淡蓝配色**
   - 默认主题「樱粉雾蓝」：`#FF8FAE` × `#7FB1FF`，所有前景 / 背景组合均通过 WCAG AA 对比度校验。
   - 另有 5 套预设（蜜桃奶油、薄荷海盐、香芋晚霞、海盐苏打、莓果奶昔）、自定义双色、浅色 / 夜览、3 档圆角、3 种背景纹理。
3. **流式布局与横向滚动**
   - 顶部精选轮播、本周心动榜、继续观看、我的片源、选集列表、分类筛选 chips 均支持横向滑动；卡片流式网格自适应屏幕宽度。
4. **底部分区按钮**
   - 底部固定「首页 / 电影 / 分类 / 用户」四个入口，采用半透明淡色毛玻璃与低对比图标，不抢内容。
   - 点击「电影」进入电影页：展示 `public/live-movies/movies.json` 中的电影片库（动作、喜剧、爱情、科幻、剧情、悬疑等题材 chips 与数量、结果计数、每页 12 部加载更多、空状态与加载失败重试），点击电影卡片可直接进入详情并播放；电影与电视剧片库相互独立，不会混入分类页的剧集列表。
5. **首页以韩国偶像剧为主，下滑自动加载，每次刷新都不一样**
   - 默认韩国剧：首屏 6 部，滚动到列表底部自动追加下一批（韩剧每批 6 部、其他剧场每批 4 部），带骨架屏与加载提示，全部加载完后展示结束卡片。
   - 每次刷新页面都会生成新的随机种子，精选轮播、推荐列表与榜单会重新洗牌，出现不同的电视剧；右上角「换一批」按钮（刷新图标）也可以随时手动换一批。
   - 支持切换中国剧 / 日本剧剧场。
6. **分类页面**
   - 19 个题材分类：动作片、喜剧片、爱情片、科幻片、恐怖片、惊悚片、犯罪片、战争片、剧情片、悬疑片、古装片、历史片、武侠片、传记片、音乐片、动画片、纪录片、综艺片、儿童片。
   - 6 个地区分类：国产剧、韩剧、日剧、美剧、英剧、其他；除这五类以外的所有地区（泰剧、印度剧、法国剧、德国剧、意大利剧、西班牙剧、俄罗斯剧、加拿大剧、澳大利亚剧、巴西剧、港台剧、海外剧等）统一归入「其他」，美国剧并入美剧、英国剧并入英剧。
   - 共 25 个分类标签；默认片库与线上快照的每部剧只保留分类体系内的地区与题材标签，旧的地区标签在读取快照时自动归并，空分类展示空状态提示。
   - 地区 × 题材交集筛选、展开全部 / 收起、结果计数、清除筛选、每页 12 部「加载更多」、无结果空状态。
   - **视频搜索直连妖狐影视接口**：搜索框输入时（350ms 防抖并自动取消过期请求）直接请求 `https://api.yaohud.cn/api/v5/yingshi`（参数 `key` + `msg` + `source=1`，主站无结果时尝试 `source=3`，不传不支持的 `page`），用 `isYaohudDramaItem` 过滤掉综艺、动漫、电影、短剧等非电视剧；点击接口结果时按 `n=序号` 请求详情解析出 m3u8 选集，进入详情 / 播放器并显示片源「妖狐影视」；接口失败或无结果时自动回退站内片库（快照 + 演示片库 + 自定义数据源）匹配。
7. **用户页面**
   - 个人概览（追剧 / 看过 / 启用片源数量）。
   - 外观与配色：预设主题、自定义主色 / 辅色色盘、浅色 / 夜览、圆角风格、背景样式，修改后立即生效并持久化。
   - 播放设置：自动连播下一集开关。
   - 数据源管理：内置「默认聚合片源」+ 自定义片源，支持启用 / 停用、删除、重试、刷新全部、添加；新增内容同步出现在首页「来自我的片源」、分类与搜索。默认片源行显示当前来源名称、接口数量、电视剧数量与快照更新时间。
   - 清空观看记录、恢复默认外观。
   - 「返回入口选择」按钮可回到视频 / 游戏 / 记录选择页。
8. **入口选择页**
   - 打开应用首先出现粉蓝渐变圆形的「视频 / 游戏 / 记录」三个选项，轻触进入对应页面；顶部与各页面使用 ZWL 连笔字标，视频页仍保留原有加载、导航与全部播放功能，也可从用户页返回入口重新选择。桌面端与手机端均自适应排版。
9. **游戏页「次元音乐盒」（动漫二次元风格音乐播放器）**
   - 入口仍叫「游戏」（英文标注 MUSIC），页面内是一个完整的音乐播放器，原「桃气小伴」语音学说话、换装、环境、50 个彩蛋与按曲风换装跳舞等玩法已全部移除。界面改为动漫二次元、可爱青春唯美风格：粉紫蓝渐变星空背景、飘落花瓣与星光、自绘紫发猫耳少女 SVG 插画（`src/components/music/AnimeGirl.jsx`）、圆润玻璃卡片、旋转唱片与渐变播放按钮，宽屏下为左侧播放器 + 右侧分区列表布局。
   - **三个分区按键**：「推荐 / TOP排行榜 / 收藏」三个 tab 分别对应三块内容——
     - **推荐**：根据近期听过的歌曲标签推送相似音乐。播放成功会把歌曲写入最近播放历史（含按歌名 / 歌手 / 专辑推导的标签），推荐按最近 12 首历史的标签频次与时间排序选出主要标签（默认「二次元 / 可爱 / 甜歌」），向妖狐接口按标签关键词拉取同标签歌曲并排除已听过的曲目，每条标注「同标签 · X」；点「换一批」会轮换标签重新推荐。
     - **TOP排行榜**：首屏并行请求酷狗、Tidal 与网易云的「热歌榜」接口，交错合并去重后按热度生成排行榜（金 / 紫 / 粉排名徽章），标注来源（酷狗 / Tidal / 网易云）。页面每次展示 10 名，一直往下滑会自动分页加载更多：先展示已拉取的歌曲，用完后继续请求飙升榜、新歌榜、流行榜、热播榜、抖音热歌、网络热歌、TOP500、古风榜等榜单去重补足，**最多展示到第 50 名**，到底后显示「已展示全部前 50 名」且不再请求更新；可点「刷新」重新拉取并回到第一页。
     - **收藏**：点击歌曲右侧爱心即可收藏 / 取消收藏，收藏的歌曲保存在收藏分区并可随时点播，空状态有引导提示。
   - **妖狐音乐接口**：曲库、搜索、热门榜单与播放地址来自 `https://api.yaohud.cn/api/music/kg`（酷狗）、`https://api.yaohud.cn/api/music/tidal`（Tidal）与 `https://api.yaohud.cn/api/music/wy`（网易云），请求携带 `key` 与 `msg` 参数。搜索歌曲 / 标签 / 歌手时依次尝试酷狗、Tidal、网易云，任一来源有结果就返回；播放时按来源与序号取单曲详情里的真实播放链接，失败时以「歌名 + 歌手」搜索兜底并自动在三个来源之间换源。网易云接口一次只返回一首（按 `n` 序号翻页），搜索时取前 4~6 首、热歌榜取前 3 首，详情播放链接取 `musicurl`。前端对接口请求做了全局串行队列与失败重试（防止并发被接口拦截），Tidal 封面使用官方 CDN 地址并在失败时回退妖狐代理。接口密钥内置在 `src/lib/music.js` 的 `YAOHUD_API_KEY`，若密钥失效或需要更换，替换该常量即可。
   - **AI 点歌**：音乐搜索栏下方免密钥在线 AI 点歌，输入心情后由 AI 推荐 3 首「歌名 - 歌手」，再自动用音乐接口搜索并展示结果。仅当显式配置了 OmniRoute 时才先走 `https://github.com/cheaper-inference/OmniRoute`（网关 `http://localhost:20128/v1`，模型 `auto`）；否则直接走免密钥在线 AI（Kilo Gateway 高速模型 `upstage/solar-mini-4-5-free`，备用 `reflection/beam-contributor` 与 Pollinations），**无需在本地部署任何服务**，在 GitHub Pages 线上即可直接使用；全部不可用时给出中文提示与 OmniRoute GitHub 说明链接，不影响普通搜索与播放。   - **播放控制与搜索**：播放 / 暂停、上一首 / 下一首、可拖动进度条、音量滑杆与一键静音；支持输入框搜索（歌名、歌手或标签）与 5 个快捷搜索标签（二次元、甜歌、古风、周杰伦、治愈），点击结果即可播放。音量、收藏与最近播放历史保存在本机 `peachy.v1.music`，刷新后自动恢复。
   - **本地旋律兜底**：没有网络、接口不可用、播放地址失效或被浏览器自动播放策略拦截时，用 Web Audio 振荡器按曲风合成 96 秒本地旋律，依然可以播放 / 暂停 / 切歌 / 调音量，不会出现点了没反应的情况。
   - **每周音乐快照**：`public/live-music/music.json` 由 `scripts/fetch-music.mjs` 从妖狐接口生成（酷狗 / Tidal / 网易云多榜单合并去重的前 50 名热歌榜 + 13 个标签歌曲池）。在线接口失败或网络不可用时，推荐与 TOP 排行榜自动回退到快照并标注「每周快照 / 每周自动更新快照」；快照歌曲的真实播放地址仍取不到时再切换本地旋律。
   - **二次元照片形象**：音乐盒顶部头图固定为本地原创的紫发猫耳少女 SVG 插画（`AnimeGirl`），不再随接口或刷新变化；用户页头像通过妖狐 `https://api.yaohud.cn/api/acg/adaptive` 获取（携带 `key`），兼容 JSON（优先 `image_url`，也支持 `url / image / imgurl / pic / base_api_url ...`）、纯文本链接与 `image/*` 图片流多种返回格式；链接缓存上限 7 天（`peachy.v1.acg.image`），同时遵循接口返回的 `expire_seconds` / `expire_time`（如签名图片链接约 180 秒）提前 10 秒自动重新获取；图片地址失效时强制重取一次，接口不可用或没有返回图片时自动回退到用户页花朵图标。
10. **记录页「恶魔娘 · AI 助手」**
    - **不显示恶魔娘形象**：记录页完全重做，移除天使娘、输入页、旧版方言记录列表，以及恶魔娘 3D 形象 / 妖狐二次元照片（原 `DemonMascot3D` 组件已删除）；页面只保留状态标签、对话气泡、输入框与下方三个按键。妖狐二次元形象接口仍用于用户页头像。
    - **接入 AI（DeepSeek 式通用助手 + OmniRoute + 免部署在线 AI）**：恶魔娘通过 `src/lib/omniroute.js` 的 `askDemonAi` 获取回复，系统提示词把它定位成和 DeepSeek 一样的通用智能助手（学习、编程、写作、翻译、生活、闲聊都能认真回答，不主动骂人、不说脏话，只保留一点傲娇可爱的二次元语气），聊天保留最近 5 轮上下文支持连续追问；AI 回复只显示文字、不自动朗读（只有点击川渝方言词条时才语音朗读），回答较长时气泡可滚动。只有在 `peachy.v1.omniroute` 显式配置过 OmniRoute 地址 / 密钥 / 模型时才先尝试 OmniRoute 网关（默认超时缩短到 2.5 秒，避免本机未启动时白等），否则直接调用免密钥在线 AI（Kilo Gateway 的 `upstage/solar-mini-4-5-free` 高速免推理模型，正文 1~2 秒返回；备用 `reflection/beam-contributor` 与 Pollinations），**无需在本地部署任何服务**。请求开启流式输出（SSE），聊天时会逐字显示回复；全部不可用时自动切换本地人格并给出中文提示，网络恢复后自动重连。状态标签会显示「OmniRoute 已响应 / 在线 AI 已响应 / AI 离线 · 本地人格」。
    - **按键一 · 川渝骂人方言**：合并四川话与重庆话的骂人语料并按文本去重，共 **600 条且全部不重复**（满足至少 300 条的要求），可按全部 / 四川话 / 重庆话筛选并分页加载；点击任意词条，恶魔娘立即用浏览器语音合成读出（四川话 / 重庆话均为 `zh-CN`），词条右侧小爱心可收藏到「我的下载」。
    - **按键二 · AI 连接**：单独列出 4 个可连接的 AI（OmniRoute、Ollama、通义千问 Qwen Code、Cherry Studio），每项显示用处与内存 / 磁盘占用；点击进入介绍页，展示它能帮你做什么、GitHub / 官网链接与「直接安装」按钮。点击直接安装后由接入的 AI 模拟自动下载并显示进度，完成后给出保存位置、需要内存、磁盘占用、安装命令与配置项、下载文件列表，并写入「我的下载 → 下载的 AI」。
    - **按键三 · 我的下载**：分为「收藏的方言」与「下载的 AI」两部分，刷新页面后仍保留（`localStorage`：`peachy.v1.record.favorites`、`peachy.v1.record.downloads`）。点击右上角「删除」会弹出确认框，点「确认删除」后一次性清空所有收藏的方言与已下载的 AI 文件记录，点「取消」则不做任何修改；也可以单独删除某一条收藏或某一个 AI。
    - **方言朗读**：基于浏览器 Web Speech API，点击词条、收藏的方言或发送聊天后都可以朗读，当前设备不支持时会给出提示；不再包含任何邮件或旧版数据库界面元素。
11. **每周自动更新与云端产物**
    - GitHub Actions 的 `Deploy GitHub Pages` 工作流改为**每周一 03:00（UTC，北京时间 11:00）**定时运行（同时保留 push 到 `main` 与手动触发）：构建前执行 `node scripts/fetch-feed.mjs` 与 `node scripts/fetch-music.mjs` 刷新影视 / 电影 / 音乐资源；快照有变化时自动提交并回写仓库（提交信息带 `[skip ci]`），再执行 `npm run build` 并发布到 Pages。
    - 同一工作流的 Windows 任务会自动打包桌面版，并把 `ZWL-win32-x64.zip` 上传到 GitHub Releases（固定标签 `desktop-latest`，每次覆盖更新）。网页产物在 GitHub Pages、桌面安装包在 GitHub Releases、运行时缓存在 Actions，本地电脑不再需要保留任何生成文件。

## 技术栈

- [Vite 8](https://vite.dev) + [React 19](https://react.dev)
- `lucide-react` 图标、`hls.js` 播放 HLS
- Vitest（单元测试）、Playwright（手机与笔记本双端冒烟测试）
- 手写 Service Worker + Web App Manifest（可安装 PWA，无 UI 框架依赖）

## 两种形态：笔记本宽屏与手机

同一套代码同时适配手机与笔记本：

- **手机形态（< 900px）**：单列轮播、双列海报网格、底部胶囊导航；可安装为 PWA。
- **笔记本形态（≥ 900px）**：首页头部单行排列（品牌 / 地区标签 / 搜索）、轮播两张并排、4～5 列海报网格、分类筛选自动换行、用户页双列面板；详情、搜索、数据源弹层变为居中对话框，播放器宽屏居中，底部导航变为悬浮胶囊。
- **桌面软件（Windows）**：Electron 便携版（`ZWL-win32-x64.zip`）由 GitHub Actions 自动打包并发布到 GitHub Releases（`desktop-latest`），下载解压后双击 `ZWL.exe` 即用，无需安装 Node.js。菜单「视图」可在 **笔记本视图（Ctrl+1）** 与 **手机视图 390×844（Ctrl+2）** 之间一键切换；也可以用 `ZWL.exe --phone` 直接以手机视图启动，在电脑上直接查看两种形态。
- **手机访问**：把 `dist/` 部署到 GitHub Pages 等 HTTPS 静态站点后，用手机浏览器打开并「添加到主屏幕」；本地预览时运行 `npm run preview`，同一局域网手机访问 `http://<电脑IP>:4173`。

## 默认片源与电视剧过滤

默认片库由 `scripts/fetch-feed.mjs` 在构建期 / 每周定时任务中抓取多个公开苹果 CMS V10 接口与妖狐影视接口（`/api/v5/yingshi`）的**电视剧分类**，生成静态快照 `public/live-feed/feed.json`，前端 `src/data/live.js` 启动时读取并注入片库。这样做是因为这些接口不提供 CORS 响应头、部分仅支持 HTTP，浏览器无法直接调用；而快照随站点一起部署，所有用户都能直接访问，视频 m3u8 地址由 hls.js 直接拉取播放。

- **多源自动回退**：脚本内置 30 个接口地址（含量子资源 lzm3u8、红牛资源 hnm3u8、閃電資源、金鹰资源、光速资源、艾旦影视、百度资源等），并额外读取聚合配置 `https://raw.iqiq.io/2hacc/Video/main/zy.json`（自动回退到 GitHub Raw / jsDelivr / GitHub API）与 TVBox 多仓订阅 `https://raw.githubusercontent.com/Lightconer/tvbox-ysc-config/main/output/多仓订阅.json`（同样带 jsDelivr / raw.iqiq.io 回退，并会自动把子仓里的 `gh-proxy` 链接还原为直连 / 镜像地址后读取其 9 个子仓配置），把其中类型为苹果 CMS 的站点地址转换为 JSON 接口后按名称与域名去重，与内置接口一起探测；每个接口同时尝试原始地址与 `https://` 版本，先探测分类表确认存在电视剧分类，再并发采集，单接口失败不影响其他接口。
- **妖狐影视接口（`/api/v5/yingshi`）**：脚本同时接入 `https://api.yaohud.cn/api/v5/yingshi`（请求参数 `key` + `msg` 搜索关键词、可选 `source` 资源站与 `n` 详情序号，接口不允许传 `page`）。按 `爱情 / 家庭 / 悬疑 / 犯罪 / 喜剧 / 奇幻 / 青春 / 都市 / 古装 / 武侠 / 韩剧 / 日剧 / 医疗 / 职场 / 年代 / 谍战 / 甜宠 / 治愈 / 校园 / 刑侦` 20 个关键词搜索资源站 1（鸿牛影视）与 3（悠悠影院），资源站 4（无界视频）忽略关键词只请求一次；用 `isYaohudDramaItem` 只保留电视剧（排除综艺、动漫、短剧、体育、电影、纪录片等），每个资源站最多 18 条候选、去重后取前 36 条逐条请求详情（`n=序号`，无选集或序号不匹配时改用剧名搜索第一条并校验剧名一致），解析 `episodes[].m3u8url` 后归入韩剧 / 国产剧 / 日剧 / 其他剧集并作为「妖狐影视」来源写入快照。`node scripts/fetch-feed.mjs --yingshi-only` 可只采集并调试该接口。
- **只采集电视剧**：无论接口来自内置列表、聚合配置还是多仓订阅，都只采集分类名属于 `国产剧 / 大陆剧 / 内地剧`、`韩国剧 / 韩剧(非日韩)`、`日本剧 / 日剧(非日韩)`、`日韩剧`（按地区拆分）、`欧美剧 / 美剧 / 英国剧 / 港台剧 / 香港剧 / 台湾剧 / 泰国剧 / 海外剧 / 新加坡剧` 等电视剧分类；动漫、综艺、电影、短剧、爽剧、解说、体育、演唱会、纪录片等分类与标题一律跳过；名称含动漫 / 动画 / 漫画 / 伦理 / 成人等的站点不参与探测。
- **内容安全**：伦理、三级、写真、福利、擦边、情色、成人等分类与标题直接丢弃；森林资源、奥斯卡资源网、丝袜资源等成人站点整体排除在采集列表之外。
- **地区归类**：所有电视剧的地区统一归并为 国产剧 / 韩剧 / 日剧 / 美剧 / 英剧 / 其他（美国剧→美剧、英国剧→英剧，泰剧、印度剧、越南剧、法国剧、德国剧、意大利剧、西班牙剧、俄罗斯剧、加拿大剧、澳大利亚剧、巴西剧、港台剧、海外剧等其余地区全部归入「其他」）；旧快照在读取时也会自动归并，保证稳定的六大地区筛选；已归属某地区的剧集不会因多标签被错误放进其他地区的列表。
- **数据清洗**：只保留 `.m3u8` 选集并优先升级为 `https://`，单剧最多 120 集；按标题去重时统一「第二季 / 第2季」写法并忽略末尾年份后缀（如「爱情来了2026」与「爱情来了」视为同一部剧）；同一部剧在多个片源出现时，首个片源作为主线路，其余来源的选集写入 `alternates` 作为备用线路（最多 2 条，每条最多保留前 40 集），供播放失败时自动切换；单个地区上限 100 部、总片库上限 900 部。
- **自动刷新（每周）**：GitHub Actions 的 `Deploy GitHub Pages` 工作流每周一 03:00（UTC）定时运行，在构建前执行 `node scripts/fetch-feed.mjs` 刷新影视快照；若所有接口均不可用则保留仓库内已有快照继续构建。刷新后若快照有变化，工作流会自动提交并回写仓库，因此线上片库与仓库快照都会随时间自动更新。
- **当前快照**：同时聚合内置接口、`zy.json` 与多仓订阅中可用的电视剧接口（最多 24 个来源），共数百部电视剧（地区统一归为 韩剧 / 国产剧 / 日剧 / 美剧 / 英剧 / 其他，其中「其他」包含泰剧、欧洲剧、加拿大剧、澳大利亚剧等海外剧），其中大量剧集带有备用线路；每次工作流刷新后来源与数量会自动变化，可在「用户 → 数据源」查看实际来源数、剧集数与更新时间。
- **离线回退**：若快照请求失败，应用自动切换到内置演示片库并提示，不影响使用。

手动刷新快照：

```bash
npm run fetch:feed    # 只刷新影视与电影快照（public/live-feed/feed.json、public/live-movies/movies.json）
npm run fetch:music   # 只刷新音乐快照 public/live-music/music.json
npm run fetch:resources # 依次刷新影视、电影与音乐快照
```

### 电影每周快照

`scripts/fetch-feed.mjs` 在采集电视剧的同时，还会从各公开苹果 CMS 接口中识别 `动作片 / 喜剧片 / 爱情片 / 科幻片 / 恐怖片 / 惊悚片 / 犯罪片 / 战争片 / 剧情片 / 悬疑片 / 古装片 / 历史片 / 武侠片 / 传记片 / 音乐片 / 动画片 / 儿童片` 等电影分类，采集真实电影并写入独立的 `public/live-movies/movies.json`（每部电影固定 `regionLabel: "电影"` 与题材标签，保留可播放的 m3u8 选集与备用线路，最多 300 部）。当前快照收录 181 部电影、聚合 6 个来源。影视与电影快照由同一个每周任务自动刷新并回写仓库；电影页读取该快照，加载失败时提供重新加载按钮。

### 音乐每周快照

`scripts/fetch-music.mjs` 调用妖狐音乐接口（酷狗 `/api/music/kg`、Tidal `/api/music/tidal` 与网易云 `/api/music/wy`，`key` 参数默认使用内置密钥，可用环境变量 `YAOHUD_API_KEY` 覆盖），先生成聚合热歌榜（最多 24 首，记录酷狗 / Tidal 可用状态），再按 13 个音乐标签逐个搜索并整理为标签歌曲池（每池最多 12 首），写入 `public/live-music/music.json`。脚本对每个请求做串行节流与重试（不向接口追加未配置的参数），全部失败时保留仓库内已有快照。前端 `src/lib/music.js` 的 `loadMusicSnapshot` 在在线接口失败时读取该快照，并在推荐 / TOP 榜单面板标注「每周快照 / 每周自动更新快照」；快照本身在每周定时任务与每次推送时自动刷新。

## 快速开始

需要 Node.js `^20.19.0 || >=22.12.0`。

```bash
npm install
npm run dev        # 开发环境，默认 http://localhost:5173
npm run fetch:feed # 重新抓取默认片源快照到 public/live-feed/feed.json
npm run fetch:music # 重新抓取音乐热歌榜与标签歌曲池到 public/live-music/music.json
npm run build      # 生产构建到 dist/
npm run preview    # 预览生产包，默认 http://localhost:4173（监听 0.0.0.0，可供手机访问）
```

开发服务器监听 `0.0.0.0`。界面在手机宽度（如 390×844）显示移动端布局，在笔记本宽度（≥ 900px）自动切换为宽屏布局。

### 打包桌面软件（Windows）

```bash
npm run desktop       # 构建并以桌面窗口启动（开发调试用）
npm run dist:desktop  # 在本机构建并打包为 release/ZWL-win32-x64/ZWL.exe（一般无需手动执行）
```

日常使用不需要在本地打包：推送到 `main` 或每周定时任务时，GitHub Actions 的 `desktop` 任务会在 Windows 云端自动执行 `npm run dist:desktop`，并把压缩包 `ZWL-win32-x64.zip` 上传到仓库的 **Releases**（标签 `desktop-latest`），在 GitHub 页面直接下载解压后双击 `ZWL.exe` 即可运行，兼容 Windows x64，无需安装 Node.js。打包产物只存在于 GitHub，本机执行 `dist:desktop` 才会生成 `release/` 与 `build/electron-cache/`，可随时删除。

## 部署到 GitHub Pages

应用与全部视频资源都使用相对路径，构建产物（`dist/`）可以直接放在 GitHub Pages 的项目子路径下访问，例如 `https://<用户名>.github.io/peachy-tv/`。

1. 在 GitHub 新建一个空仓库（不要勾选初始化 README / .gitignore）。
2. 在本项目目录关联远程仓库并推送 `main` 分支：

```bash
git init
git branch -M main
git remote add origin git@github.com:<用户名>/<仓库名>.git
git add .
git commit -m "feat: ZWL"
git push -u origin main
```

3. 在仓库页面进入 **Settings → Pages → Build and deployment**，把 **Source** 选为 **GitHub Actions**。
4. 推送后仓库里的 `.github/workflows/deploy.yml` 会自动执行 `npm ci`、刷新影视与音乐快照（`node scripts/fetch-feed.mjs`、`node scripts/fetch-music.mjs`，失败时沿用仓库快照）、把变动快照提交并回写仓库、`npm run build` 并把 `dist/` 发布到 Pages；工作流同时配置了**每周一 03:00（UTC）**的定时任务以持续刷新线上资源。在 **Actions** 中看到 `Deploy GitHub Pages` 成功即可访问 `https://<用户名>.github.io/<仓库名>/`。同一工作流还会在 Windows 环境自动打包桌面版并发布到 **Releases**（`desktop-latest`），无需在电脑上保存任何安装包。
5. 手机浏览器打开该地址后，可在菜单里选择「添加到主屏幕」，以 PWA 形式安装。

> 仓库体积：`public/videos/` 约 22 MB，已随源码与快照纳入版本管理；`node_modules/`、`dist/`、`release/`、`build/electron-cache/`、`test-results/` 已写入 `.gitignore`，不会被推送，也不会留在 GitHub 仓库中。线上产物全部放在 GitHub Pages 与 Releases，可在本机删除 `dist/`、`release/`、`build/electron-cache/`、`test-results/` 等目录以释放空间。

## 测试

```bash
```bash
npm test          # Vitest：片库与地区归并、视频映射与随机换剧、主题对比度、数据源解析（含妖狐影视列表 / 详情与浏览器端直连搜索 / 详情获取）、播放进度、默认片源快照与地区归一化 / 备用线路、电影快照与 normalize / load / filter 工具、11 种方言语料数量 / 川渝骂人词条 600 条不重复 / 音乐分类、标签推导、妖狐接口（酷狗 / Tidal / 网易云）搜索与热门排行（含按榜单分页拉取与第 50 名截断）、标签推荐、每周音乐快照（热歌榜上限 50 名）与推荐挑选、播放链接解析与换源、收藏与播放历史 / 二次元照片形象接口解析（image_url 优先、有效期）与 7 天 / 链接有效期缓存 / 卡通素材 / 本地存储 / 方言朗读 / AI 连接目录、OmniRoute 接入、免密钥在线 AI 自动切换与流式输出、我的下载收藏与安装记录共 104 条
npm run test:e2e  # Playwright：入口与次元音乐盒（推荐 / TOP排行榜 / 收藏 / 搜索 / 每周快照与本地旋律兜底）/ TOP 排行榜下滑分页加载到第 50 名后不再更新 1 条 / 二次元照片形象 2 条 / 恶魔娘记录页 3 条（无 3D 形象 / 照片、川渝方言点读收藏、OmniRoute 对话与多轮上下文、OmniRoute 不可用时自动切换免密钥在线 AI、AI 介绍与直接安装、我的下载确认删除）/ 网易云搜索与 AI 点歌 1 条 + 笔记本宽屏 2 条 + 手机视口与默认片源冒烟 11 条（含备用线路自动切换与视频搜索直连妖狐影视接口）+ 电影按键与电影片库 1 条，共 25 条
```

首次运行端到端测试前需安装浏览器：`npx playwright install chromium`。端到端测试覆盖：粉蓝渐变入口选择页与 ZWL 连笔字标、次元音乐盒二次元界面与三个分区（推荐的标签推荐与换一批、TOP 热歌榜聚合排行与下滑分页加载最多到第 50 名、收藏与取消收藏）、搜索歌曲与快捷搜索（用本地 WAV 与模拟妖狐酷狗 / Tidal 接口，校验请求均带密钥）、网易云接口搜索播放与 OmniRoute AI 点歌、在线播放与本地旋律兜底（离线时推荐 / TOP 自动回退到 `public/live-music/music.json` 并标注「每周快照 / 每周自动更新快照」，快照歌曲播放地址获取失败时切本地旋律，切歌 / 暂停 / 音量记忆）、二次元照片形象（模拟 `/api/acg/adaptive` 返回 `base_api_url + image_url + expire_seconds`，校验优先取 `image_url`、用户页头像展示与缓存复用，以及接口不可用时回退本地 SVG 插画；音乐盒头图固定为本地 SVG 插画且不请求 acg 接口）、收藏与设置持久化、记录页只有恶魔娘对话与三个按键（不显示 3D 形象或照片；川渝方言 600 条不重复、筛选、分页、点词条朗读、收藏；OmniRoute 对话与状态；AI 连接列表 / 介绍页 / 链接 / 直接安装进度与保存位置 / 内存 / 配置 / 文件；我的下载两部分、刷新保留、删除确认框取消与确认后清空、界面不出现邮件 / 数据库字样）；视频页顶栏返回主页按钮（首页与分类页）、播放器进度条真实拖动定位、主线路失败时自动切换备用线路且不显示错误提示、播放页相关题材推荐与点击切换；以及底部四个入口（首页 / 电影 / 分类 / 用户）与下滑自动加载、分类地区 chips（国产剧 / 韩剧 / 日剧 / 美剧 / 英剧 / 其他）与「其他」筛选、刷新 / 换一批后展示不同剧情、搜索 → 详情 → 播放与继续观看（离线时回退站内片库）、视频搜索直连妖狐影视接口（模拟列表与详情返回，校验请求带 `key` / `msg` / `source` 且不带 `page`、综艺被过滤、点击结果进入详情获取选集并播放）、底部「电影」按键进入电影页（模拟电影快照，校验题材筛选、详情来源、播放与返回主页）、主题持久化与数据源添加校验，笔记本宽屏下的单行头部、五列网格、居中对话框与用户页双列布局，还有默认片源聚合快照下的首页推荐、详情来源、播放器加载、换一批与刷新换剧、用户页片源信息展示（移动端冒烟用例会拦截快照请求以验证演示片库回退路径）。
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

- **记录页「我的下载」**：`peachy.v1.record.favorites` 保存收藏的川渝方言词条（`{ id, text, dialectId, dialect, savedAt }`），`peachy.v1.record.downloads` 保存已下载 AI 的安装记录（名称、版本、保存位置、磁盘 / 内存占用、配置、文件列表与时间）；点击删除并确认后会清空这两个键。
- `peachy.v1.omniroute`：恶魔娘的 OmniRoute 网关配置（`{ baseUrl, apiKey, model }`，默认 `http://localhost:20128/v1` 与 `auto` 模型）；只有显式写入该配置后才会优先尝试 OmniRoute，否则直接使用免密钥在线 AI（Kilo Gateway 高速模型 / Pollinations），无需本地部署。
- **IndexedDB 数据库 `peachy-tv-db`（版本 2）**：旧版记录页的方言数据库模块（`src/lib/recordDb.js`）与测试仍保留，用于旧数据迁移与导出能力；新记录页不再写入该数据库。
- `peachy.v1.settings`：主题、外观、自动连播等设置
- `peachy.v1.favorites`：追剧列表
- `peachy.v1.progress`：观看进度
- `peachy.v1.sources`：自定义数据源
- `peachy.v1.music`：音乐播放器设置（`{ volume: 0 ~ 1, favorites: [], history: [] }`），`favorites` 为收藏的歌曲，`history` 为最近播放的 12 首歌曲（含标签与播放时间，用于推荐相似音乐）；兼容旧版仅含 `volume` 的数据
- `peachy.v1.acg.image`：二次元照片形象的缓存（`{ url, fetchedAt, expiresAt? }`），最长缓存 7 天，并遵循接口返回的链接有效期（`expire_seconds` / `expire_time`），到期后自动向 `acg/adaptive` 接口重新获取；接口不可用或图片加载失败时保留旧缓存或回退本地插画
- `peachy.v1.records`：旧版本记录页的最近记录键（仅兼容旧数据迁移）；原 `peachy.v1.game`、`peachy.v1.mail` 键已不再使用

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
  deploy.yml              推送 / 每周定时刷新影视、电影与音乐快照、发布 Pages，并把桌面版打包发布到 GitHub Releases
electron/
  main.cjs                桌面端主进程：内置静态服务、宽屏/手机视图切换菜单
scripts/
  fetch-feed.mjs          抓取多源电视剧接口（含妖狐影视 /api/v5/yingshi）并生成默认片源快照与电影快照
  fetch-music.mjs         抓取妖狐音乐热歌榜与标签歌曲池并生成每周音乐快照
  dist.mjs                使用 @electron/packager 打包 Windows 便携版
build/
  icon.ico                桌面软件图标
public/
  live-feed/feed.json     默认片源快照（多源聚合的电视剧列表，由 fetch-feed.mjs 生成）
  live-movies/movies.json 电影片库快照（多源聚合的电影列表，由 fetch-feed.mjs 生成）
  live-music/music.json   每周音乐快照（热歌榜 + 13 个标签歌曲池，由 fetch-music.mjs 生成）
  demo-feed.json          示例 JSON 片单（视频使用相对路径）
  manifest.webmanifest    PWA 清单（相对路径）
  sw.js                   Service Worker（按作用域缓存，兼容子路径部署）
  icons/                  PWA 图标（SVG / PNG / maskable）
  videos/                 10 段本地示例短片（离线回退用，约 22 MB）
src/
  App.jsx                 页面切换、入口选择、全局状态、默认片源加载与弹层
  components/             EntryScreen / ZwlLogo（连笔字标）/ Home / HeroCarousel / Category / MoviePage（电影片库）/ Profile
                          SearchOverlay / Detail / Player / SourceSheet / ShowCard / Poster / AcgImage（二次元照片形象）
  components/music/       MusicPlayer（次元音乐盒：推荐 / TOP排行榜 / 收藏、标签推荐、搜索、妖狐接口播放、每周快照与本地旋律兜底）、AnimeGirl（二次元猫耳少女 SVG 插画）
  components/game/        RecordApp（记录页：恶魔娘 AI 对话 + 川渝骂人方言 / AI 连接 / 我的下载三个按键）、CartoonCharacter（旧版卡通形象，保留组件）
  data/companion.js       卡通形象使用的发型与服装素材
  data/dialects.js        11 种方言 × 天使娘安慰（soft）/ 恶魔娘骂人（sharp）语料（共 3000 条）、川渝骂人词条 CHUANYU_SCOLD_PHRASES（600 条去重）与随机取句
  data/ais.js             AI 连接目录（OmniRoute / Ollama / Qwen Code / Cherry Studio 的用处、链接、保存位置、内存 / 磁盘与配置）
  data/live.js            读取默认片源快照、校验、去重、清洗备用线路、地区标签归并（六大地区）与地区分组
  data/movies.js          读取电影片库快照、校验去重与电影题材 / 关键词筛选
  data/catalog.js         分类体系（19 题材 + 6 地区）、地区标签归并、演示片库、选集与筛选
  data/art.js             插画风 SVG 海报与横版背景生成
  hooks/usePersistentState.js
  hooks/useAcgImage.js    读取 / 刷新二次元照片形象（缓存上限 7 天并按链接有效期刷新、加载失败重取一次）
  lib/theme.js            配色生成与对比度校验
  lib/acg.js              妖狐二次元照片形象接口（/api/acg/adaptive）解析（image_url 优先）、7 天上限 / 链接有效期缓存与兜底
  lib/music.js            音乐分类与标签体系、妖狐音乐接口（酷狗 / Tidal / 网易云）请求队列与重试、热门排行合并、标签推荐、每周快照加载与推荐挑选、播放链接解析与换源、收藏 / 历史工具与 Web Audio 本地旋律合成
  lib/omniroute.js        OmniRoute AI 网关接入（/v1/chat/completions、配置读写、回复与歌单解析）
  lib/recordDownloads.js  我的下载本地存储（收藏的方言、已下载 AI 的安装记录、删除全部）
  lib/speech.js           方言朗读（Web Speech API 语音合成、中文 / 粤语语音匹配）
  lib/recordDb.js         记录页数据库层（IndexedDB peachy-tv-db v2 / records 的增删改查、旧数据迁移与文件导出）
  lib/sources.js          数据源识别、解析与连接（含妖狐影视列表 / 详情解析与浏览器端直连搜索 searchYaohudYingshi / fetchYaohudYingshiDetail）
  lib/progress.js         进度合并与继续观看列表
  lib/storage.js          localStorage 安全读写
  styles/index.css        设计系统与全部页面样式（含入口页 / 音乐播放器 / 恶魔娘记录页 / AI 连接 / 我的下载）
tests/
  *.test.js               Vitest 单元测试（含 live.test.js 快照校验、movies.test.js 电影片库、acg.test.js 形象接口、record-demon.test.js 川渝词条 / AI 目录 / OmniRoute / 我的下载与 companion.test.js 方言 / 音乐 / 数据库测试）
  e2e/companion.spec.js   Playwright 入口 / ZWL 字标 / 音乐播放器（含网易云与 OmniRoute AI 点歌）/ 照片形象 / 恶魔娘记录页与我的下载测试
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
