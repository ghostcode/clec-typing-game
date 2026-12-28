# CLEC 键韵 · 专业中文打字训练

基于《CLEC 宝典》与《理财圣经 CLEC 版》两份原版教材构建的中文打字练习游戏。语料全部来自真实书页 OCR 提取，兼顾打字速度与金融专业术语熟悉度，纯前端运行，无需后端，可直接部署到 Vercel。

## 亮点

- **真书真句**：不是随机拼接的假文，1,962 段原文 + 56 条核心术语，带来源、章节与页码标记
- **双输入模式**：拼音速打无需切换中文输入法；原文速打完整支持 IME 组合输入逐字校对
- **智能注音**：按词组上下文标注多音字读音（如「银行」读 `háng`），支持平翘舌、前后鼻音容错，可切换严格模式
- **游戏化反馈**：实时 WPM / KPM / 准确率 / 连击 / 得分、下一键位提示、速度曲线、S–D 评级结算、10 枚成就徽章
- **零后端**：设置、成绩、错字本、成就均保存在浏览器 `localStorage`，深浅色主题与合成音效可自由开关
- **响应式**：桌面三栏、移动端纵向重排

## 题库数据

两份 PDF 均为扫描件（无文本层），共 656 页。通过 OCR 对代表性章节抽样识别，并经断行合并、去重、页眉/目录过滤与敏感内容清洗后生成 `src/data/corpus.json`。

| 项目 | 数量 |
| --- | --- |
| 原文语段 | 1,962 段（《CLEC 宝典》603 + 《理财圣经 CLEC 版》1,359） |
| 核心术语 | 56 条 |
| 语料字数 | 69,717 字 |
| 章节主题 | 36 个（按「资料 + 章节」计） |
| 难度分级 | 短句 450 / 中句 1,089 / 长段 423 |

> OCR 采用章节抽样而非全量逐页，题库文本为原书句子的清洗结果，可能存在少量识别误差。

## 练习模式

| 模式 | 说明 |
| --- | --- |
| **拼音速打** | 看汉字敲全拼，按词组上下文注音，支持多音字与常见发音容错，无需切换输入法 |
| **原文速打** | 切换中文输入法，逐字对照原文录入，正确处理拼音上屏与组合输入 |
| **术语闪电战** | 60 秒限时循环冲刺，聚焦高频金融术语，按连击与准确率计分 |
| **每日一练** | 按当天日期确定性抽取 3 段，每天 00:00 自动更新，记录连续完成进度 |
| **错字特训** | 自动汇总历史错字，优先挑选包含薄弱字的语段定向强化 |

还可以按**资料来源 / 章节主题 / 难度**筛选练习范围，并调整「严格拼音（关闭容错）」「显示拼音提示」「每日目标」「音效」「主题」等偏好。

### 快捷键

| 按键 | 作用 |
| --- | --- |
| `Esc` | 重开当前语段（结算弹窗打开时进入下一段） |
| `Tab` | 跳过当前语段，换下一段 |

## 技术栈

- **框架**：Vite 6 + React 19 + TypeScript 5.7
- **样式**：Tailwind CSS v4（CSS-first 配置，自定义主题变量）
- **核心依赖**：`pinyin-pro`（上下文注音与多音字）、`lucide-react`（图标）
- **构建分包**：`index` / `vendor` / `pinyin` / `corpus`，题库 JSON 独立懒加载切分

## 本地运行

需要 Node.js 18+ 与 npm：

```bash
npm install
npm run dev        # 开发服务器
npm run build      # 类型检查 + 生产构建，输出到 dist/
npm run preview    # 预览生产构建
npm run typecheck  # 仅类型检查
```

## 目录结构

```text
.
├── CLEC宝典_SC_V1.14.2.pdf      # 原始语料（扫描件）
├── 理财圣经CLEC版-v3.4.1.pdf    # 原始语料（扫描件）
├── index.html
├── vercel.json                  # Vercel Vite preset
├── vite.config.ts
└── src/
    ├── main.tsx / App.tsx       # 入口与全局状态编排
    ├── types.ts                 # 领域类型定义
    ├── data/
    │   ├── corpus.json          # 清洗后的题库数据
    │   └── corpus.ts            # 题库加载入口
    ├── hooks/
    │   ├── useTypingEngine.ts   # 打字引擎（Token 匹配、IME、计时、结算）
    │   └── types.ts
    ├── lib/
    │   ├── pinyin.ts            # 词组注音、多音字与容错匹配、下一键位提示
    │   ├── metrics.ts           # WPM、评级、成就定义与判定
    │   ├── storage.ts           # localStorage 读写与统计累计
    │   ├── seed.ts              # 确定性随机（每日一练与洗牌）
    │   └── sound.ts             # Web Audio 合成按键/错误音效
    ├── components/              # TopBar / Sidebar / TypingStage / StatsPanel / ResultModal / Dashboard
    └── index.css                # Tailwind 入口与主题变量
```

## 部署到 Vercel

已提供 `vercel.json`（framework `vite`，构建命令 `npm run build`，输出目录 `dist`，含 SPA 重写规则）。

**方式一：CLI 一键部署**

```bash
npx vercel          # 预览环境；首次需登录
npx vercel --prod   # 生产环境
```

**方式二：连接 Git 仓库**

```bash
git init
git add .
git commit -m "init clec typing game"
# 关联并推送到 GitHub 后，在 Vercel Dashboard → Add New → Import
```

Vercel 会自动识别 `npm run build` 与 `dist`，无需额外环境变量。

## 数据与隐私

所有练习记录仅存放在当前浏览器的 `localStorage`（`clec-type:settings:v1`、`clec-type:stats:v1`），不上传任何服务器；清除浏览器数据或点击「成长档案 → 清空记录」即可重置。

## 免责声明

题库内容摘录自原教材，仅用于中文打字技能训练与术语熟悉，**不构成任何投资建议**。
