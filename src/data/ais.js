// ZWL · 记录页「AI 连接」目录：恶魔娘可接入的 AI、用途、介绍链接与安装配置

export const OMNIROUTE_GITHUB_URL = 'https://github.com/cheaper-inference/OmniRoute';

export const AI_CATALOG = [
  {
    id: 'omniroute',
    name: 'OmniRoute',
    badge: '已接入恶魔娘',
    tagline: '免费 AI 聚合网关',
    summary:
      '把多家 AI 提供商的免费额度聚合成一个 /v1 接口，自动路由、限流切换、追踪配额；恶魔娘的 AI 大脑就是通过它来工作的。',
    uses: [
      '给恶魔娘接上 AI 大脑：点击方言、聊天撒娇、吐槽回应都由它生成',
      '聚合 DeepSeek、通义千问、Kimi 等模型，一个接口统一调用',
      '某个模型额度用完时自动切换到下一个，故障自动转移',
      '自带 Dashboard 面板，查看用量、配额与延迟',
      '兼容 OpenAI / Anthropic / Gemini 接口规范，默认端口 20128',
    ],
    link: OMNIROUTE_GITHUB_URL,
    linkLabel: 'GitHub 打开 OmniRoute',
    docsLink: 'https://omniroute.online',
    install: {
      method: 'npm 全局安装（需要 Node.js 22+）',
      command: 'npm install -g omniroute && omniroute',
      version: 'v3.8.56',
      diskMb: 120,
      memoryMb: 280,
      memoryNote: '空闲约 120 MB，转发请求时约 180–300 MB，建议预留 512 MB 内存',
      savePaths: {
        win: 'C:\\Users\\<用户名>\\AppData\\Roaming\\npm\\node_modules\\omniroute（数据：%APPDATA%\\OmniRoute）',
        mac: '~/.npm-global/lib/node_modules/omniroute（数据：~/.omniroute）',
        linux: '/usr/local/lib/node_modules/omniroute（数据：~/.omniroute）',
      },
      config: [
        { key: '监听地址', value: 'http://localhost:20128' },
        { key: 'API Base URL', value: 'http://localhost:20128/v1' },
        { key: '默认模型', value: 'auto（自动选择可用模型）' },
        { key: '鉴权密钥', value: '在 Dashboard → API Keys 创建，填入记录页 OmniRoute Key' },
        { key: '代理 / 端口', value: '默认端口 20128，可在 .env 中修改' },
      ],
      files: [
        { path: 'omniroute/package.json', sizeMb: 0.2 },
        { path: 'omniroute/dist/server.js', sizeMb: 4.6 },
        { path: 'omniroute/node_modules/', sizeMb: 98 },
        { path: 'OmniRoute/config.json', sizeMb: 0.1 },
        { path: 'OmniRoute/.env', sizeMb: 0.1 },
      ],
    },
  },
  {
    id: 'ollama',
    name: 'Ollama',
    badge: '本地运行 DeepSeek',
    tagline: '本地大模型运行器',
    summary:
      '一键在本机下载并运行 DeepSeek-R1、通义千问等开源模型，断网也能聊天，数据完全留在自己电脑里。',
    uses: [
      '本地运行 DeepSeek-R1 / DeepSeek-Coder 等开源模型',
      '把本地模型接到 OmniRoute 或恶魔娘，离线也能聊天',
      '不需要注册账号和 API Key，隐私数据不出本机',
      '支持 CPU / GPU 自动加速，自带命令行与本地 API（11434 端口）',
    ],
    link: 'https://github.com/ollama/ollama',
    linkLabel: 'GitHub 打开 Ollama',
    docsLink: 'https://ollama.com',
    install: {
      method: '官方安装包（Windows / macOS / Linux）',
      command: 'winget install Ollama.Ollama 或 curl -fsSL https://ollama.com/install.sh | sh',
      version: 'v0.6.x',
      diskMb: 300,
      memoryMb: 8192,
      memoryNote: 'Ollama 本体约 300 MB；运行 7B 模型约需 8 GB 内存（4.7 GB 模型文件另计）',
      savePaths: {
        win: 'C:\\Users\\<用户名>\\AppData\\Local\\Programs\\Ollama（模型：%USERPROFILE%\\.ollama\\models）',
        mac: '/Applications/Ollama.app（模型：~/.ollama/models）',
        linux: '/usr/local/bin/ollama（模型：/usr/share/ollama/.ollama/models）',
      },
      config: [
        { key: '本地 API', value: 'http://localhost:11434' },
        { key: '默认模型', value: 'ollama run deepseek-r1:7b' },
        { key: '模型目录', value: '~/.ollama/models（可用 OLLAMA_MODELS 修改）' },
        { key: 'GPU 加速', value: '自动检测 CUDA / Metal / ROCm' },
      ],
      files: [
        { path: 'Ollama/ollama.exe', sizeMb: 96 },
        { path: 'Ollama/lib/', sizeMb: 142 },
        { path: '.ollama/models/manifests/', sizeMb: 0.4 },
        { path: '.ollama/models/blobs/', sizeMb: 62 },
      ],
    },
  },
  {
    id: 'qwen',
    name: '通义千问 Qwen Code',
    badge: '长文本 · 编程',
    tagline: '终端 AI 编程助手',
    summary:
      '阿里通义千问推出的开源命令行 AI 助手，擅长长文本阅读、代码生成与中文写作，可接入 OmniRoute 统一调度。',
    uses: [
      '长文本阅读与总结：一次读完整本资料或整份代码库',
      '代码生成、重构与报错排查',
      '中文写作、文案润色与知识问答',
      '作为终端助手接入 OmniRoute，和恶魔娘共用同一个网关',
    ],
    link: 'https://github.com/QwenLM/qwen-code',
    linkLabel: 'GitHub 打开 Qwen Code',
    docsLink: 'https://chat.qwen.ai',
    install: {
      method: 'npm 全局安装（Node.js 20+）',
      command: 'npm install -g @qwen-code/qwen-code && qwen',
      version: 'v0.4.x',
      diskMb: 95,
      memoryMb: 320,
      memoryNote: '安装后约 95 MB，运行时约 200–320 MB，建议预留 512 MB',
      savePaths: {
        win: 'C:\\Users\\<用户名>\\AppData\\Roaming\\npm\\node_modules\\@qwen-code\\qwen-code（配置：%USERPROFILE%\\.qwen）',
        mac: '~/.npm-global/lib/node_modules/@qwen-code/qwen-code（配置：~/.qwen）',
        linux: '/usr/local/lib/node_modules/@qwen-code/qwen-code（配置：~/.qwen）',
      },
      config: [
        { key: '启动命令', value: 'qwen' },
        { key: '配置文件', value: '~/.qwen/settings.json' },
        { key: '接入 OmniRoute', value: '执行 omniroute configure qwen 自动写入配置' },
        { key: '默认模型', value: 'qwen3-coder（可切换 auto）' },
      ],
      files: [
        { path: 'qwen-code/package.json', sizeMb: 0.1 },
        { path: 'qwen-code/dist/cli.js', sizeMb: 6.8 },
        { path: 'qwen-code/node_modules/', sizeMb: 82 },
        { path: '.qwen/settings.json', sizeMb: 0.1 },
      ],
    },
  },
  {
    id: 'cherry-studio',
    name: 'Cherry Studio',
    badge: '桌面客户端',
    tagline: '多模型桌面 AI 助手',
    summary:
      '开源的桌面 AI 客户端，可同时接入 DeepSeek、Kimi、通义千问与 OmniRoute，把恶魔娘用到的模型集中管理。',
    uses: [
      '在电脑上统一管理 DeepSeek / Kimi / 通义千问 / OmniRoute',
      '多模型并排对话、提示词库与翻译',
      '本地知识库问答与文件解析',
      '深色模式与自定义主题，界面清爽',
    ],
    link: 'https://github.com/CherryHQ/cherry-studio',
    linkLabel: 'GitHub 打开 Cherry Studio',
    docsLink: 'https://www.cherry-ai.com',
    install: {
      method: '桌面安装包（Windows / macOS / Linux）',
      command: 'winget install CherryHQ.CherryStudio',
      version: 'v1.6.x',
      diskMb: 260,
      memoryMb: 420,
      memoryNote: '安装包约 110 MB，解压后约 260 MB；运行时约 300–420 MB',
      savePaths: {
        win: 'C:\\Users\\<用户名>\\AppData\\Local\\Programs\\Cherry Studio（数据：%APPDATA%\\CherryStudio）',
        mac: '/Applications/Cherry Studio.app（数据：~/Library/Application Support/CherryStudio）',
        linux: '/opt/Cherry Studio（数据：~/.config/CherryStudio）',
      },
      config: [
        { key: '模型服务', value: '设置 → 模型服务 → 添加 OmniRoute / DeepSeek' },
        { key: 'OmniRoute 地址', value: 'http://localhost:20128/v1' },
        { key: '默认助手', value: '恶魔娘（可自建提示词）' },
        { key: '数据目录', value: '%APPDATA%\\CherryStudio' },
      ],
      files: [
        { path: 'Cherry Studio/Cherry Studio.exe', sizeMb: 168 },
        { path: 'Cherry Studio/resources/', sizeMb: 86 },
        { path: 'CherryStudio/config.json', sizeMb: 0.1 },
        { path: 'CherryStudio/agents/', sizeMb: 2.4 },
      ],
    },
  },
];

export function getAi(id) {
  return AI_CATALOG.find((item) => item.id === id) || null;
}

export function detectPlatform(userAgent = '') {
  const text = String(userAgent || '');
  if (/Win/i.test(text)) return 'win';
  if (/Mac|iPhone|iPad/i.test(text)) return 'mac';
  if (/Android|Linux/i.test(text) && !/Windows/i.test(text)) return 'linux';
  return 'win';
}

export function getAiSavePath(ai, platform = 'win') {
  const paths = ai?.install?.savePaths || {};
  return paths[platform] || paths.win || '';
}
