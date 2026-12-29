# CLEC 键韵 · 专业中文打字训练

基于《CLEC 宝典》与《理财圣经 CLEC 版》两份原版教材构建的中文打字练习游戏。语料全部来自真实书页 OCR 提取，兼顾打字速度与金融专业术语熟悉度，纯前端运行，无需后端，可直接部署到 Vercel。

## 亮点

- **真书真句**：不是随机拼接的假文，1,962 段原文 + 56 条核心术语（均附释义），带来源、章节与页码标记
- **双输入模式**：拼音速打无需切换中文输入法；原文速打完整支持 IME 组合输入逐字校对
- **智能注音**：按词组上下文标注多音字读音（如「银行」读 `háng`），支持平翘舌、前后鼻音容错，可切换严格模式
- **术语闪卡**：看释义回想术语并打字验证，可标记「已掌握」并持久化学习进度，未掌握优先出现
- **游戏化反馈**：实时 WPM / KPM / 准确率 / 连击 / 得分、下一键位提示、速度曲线、S–D 评级结算、10 枚成就徽章
- **零后端 + 离线可用**：设置、成绩、错字本、成就均保存在浏览器 `localStorage`；PWA 支持离线练习与安装到桌面
- **轻量首屏**：系统字体栈（无外部字体请求）、汉字读音与容错候选缓存、紧凑题库结构（610 KB → 232 KB）
- **响应式**：桌面三栏、移动端纵向重排

## 题库数据

两份 PDF 均为扫描件（无文本层），共 656 页。通过 OCR 对代表性章节抽样识别，并经断行合并、去重、页眉/目录过滤与敏感内容清洗后生成 `src/data/corpus.json`。

| 项目 | 数量 |
| --- | --- |
| 原文语段 | 1,962 段（《CLEC 宝典》603 + 《理财圣经 CLEC 版》1,359） |
| 核心术语 | 56 条（均附独立撰写的中文释义） |
| 语料字数 | 69,717 字 |
| 章节主题 | 36 个（按「资料 + 章节」计） |
| 难度分级 | 短句 450 / 中句 1,089 / 长段 423 |
| 单段长度 | 14–87 字（控制单段摘录密度） |

> OCR 采用章节抽样而非全量逐页，题库文本为原书句子的清洗结果，可能存在少量识别误差。题库以紧凑数组结构存放（`chapters` / `passages` / `terms`），加载时还原为领域对象，`corpus.json` 由 610 KB 降至 232 KB（gzip 约 94 KB）。

## 练习模式

| 模式 | 说明 |
| --- | --- |
| **拼音速打** | 看汉字敲全拼，按词组上下文注音，支持多音字与常见发音容错，无需切换输入法 |
| **原文速打** | 切换中文输入法，逐字对照原文录入，正确处理拼音上屏与组合输入 |
| **术语闪电战** | 60 秒限时循环冲刺，聚焦高频金融术语，按连击与准确率计分 |
| **每日一练** | 按当天日期确定性抽取 3 段，每天 00:00 自动更新，记录连续完成进度 |
| **错字特训** | 自动汇总历史错字，优先挑选包含薄弱字的语段定向强化 |
| **术语闪卡** | 看释义回想术语并打字验证，答对翻卡；支持首字提示、标记已掌握与 Enter/M 快捷键 |

还可以按**资料来源 / 章节主题 / 难度**筛选练习范围（「每日一练」同样遵循当前筛选），并调整「严格拼音（关闭容错）」「显示拼音提示」「每日目标（1/3/5/10 段）」「字号」「行距」「音效」「主题」等偏好。

成长档案提供成绩趋势、徽章墙、错字本、**发音短板分析**（按平翘舌 / 前后鼻音 / n-l 混淆归类容错读音）、**连续打卡天数**，以及本地数据 JSON 导入/导出备份；弹窗支持焦点陷阱与 `Esc` 关闭，并尊重系统的减少动态效果偏好。

### 快捷键

| 按键 | 作用 |
| --- | --- |
| `Esc` | 重开当前语段（结算弹窗打开时进入下一段）；关闭成长档案弹窗 |
| `Tab` | 跳过当前语段，换下一段 |
| `Enter` | 术语闪卡翻卡后进入下一张 |
| `M` | 术语闪卡翻卡后切换「已掌握」标记 |

## 技术栈

- **框架**：Vite 6 + React 19 + TypeScript 5.7
- **样式**：Tailwind CSS v4（CSS-first 配置，自定义主题变量）；系统字体栈，零外部字体请求
- **核心依赖**：`pinyin-pro`（上下文注音与多音字）、`lucide-react`（图标）
- **测试与 CI**：Vitest + Testing Library（26 个用例覆盖注音、容错、IME、结算、闪卡与存储），GitHub Actions 执行 `typecheck / test / build`
- **PWA**：`manifest.webmanifest` + Service Worker（预缓存应用外壳与题库，导航网络优先、静态资源缓存优先），支持离线练习与安装到桌面
- **构建分包**：`index` / `vendor` / `pinyin` / `corpus`，题库 JSON 独立切分

## 本地运行

需要 Node.js 18+ 与 npm：

```bash
npm install
npm run dev        # 开发服务器
npm run build      # 类型检查 + 生产构建，输出到 dist/
npm run preview    # 预览生产构建
npm run typecheck  # 仅类型检查
npm test           # 运行 Vitest 单元测试
```

## 目录结构

```text
.
├── CLEC宝典_SC_V1.14.2.pdf      # 原始语料（扫描件）
├── 理财圣经CLEC版-v3.4.1.pdf    # 原始语料（扫描件）
├── index.html
├── vercel.json                  # Vercel Vite preset + PWA 响应头
├── vite.config.ts               # Vite 分包与 Vitest 配置
├── .github/workflows/ci.yml     # CI：typecheck / test / build
├── public/                      # PWA：manifest.webmanifest / sw.js / icon.svg
└── src/
    ├── main.tsx / App.tsx       # 入口、SW 注册与全局状态编排
    ├── vite-env.d.ts            # Vite 客户端类型
    ├── types.ts                 # 领域类型定义
    ├── data/
    │   ├── corpus.json          # 紧凑数组格式的题库数据
    │   ├── corpus.ts            # 题库还原加载入口
    │   └── glossary.ts          # 56 条术语释义
    ├── hooks/
    │   ├── useTypingEngine.ts   # 打字引擎（Token 匹配、IME、计时、结算、容错记录）
    │   ├── useDialogA11y.ts     # 弹窗焦点陷阱与 Esc 关闭
    │   └── types.ts
    ├── lib/
    │   ├── pinyin.ts            # 词组注音、读音缓存、容错匹配、下一键位提示
    │   ├── metrics.ts           # WPM、评级、成就定义与判定
    │   ├── storage.ts           # localStorage 读写与统计累计
    │   ├── seed.ts              # 确定性随机（每日一练与洗牌）
    │   └── sound.ts             # Web Audio 合成按键/错误音效
    ├── components/              # TopBar / Sidebar / TypingStage / StatsPanel / ResultModal / Dashboard / Flashcards
    └── index.css                # Tailwind 入口与主题变量

> `src/**/*.test.ts(x)` 为对应模块的 Vitest 用例。
```

## 部署到 Vercel

已提供 `vercel.json`（framework `vite`，构建命令 `npm run build`，输出目录 `dist`，含 SPA 重写规则）。

**方式一：CLI 一键部署**

```bash
npx vercel          # 预览环境；首次需登录
npx vercel --prod   # 生产环境
```

**方式二：连接 Git 仓库**

本项目已初始化 Git 并关联 `origin`；提交推送后在 Vercel Dashboard → Add New → Import 即可，CI 会自动运行 `typecheck / test / build`。Vercel 会自动识别 `npm run build` 与 `dist`，无需额外环境变量。

## 数据与隐私

所有练习记录仅存放在当前浏览器的 `localStorage`（`clec-type:settings:v1`、`clec-type:stats:v1`），不上传任何服务器；可通过「成长档案 → 导出/导入备份」迁移或备份 JSON，或点击「清空本地数据」重置。术语掌握进度保存在 `stats.masteredTerms` 中，随备份一同迁移。

## 版权与合理使用

- 题库由《CLEC 宝典_SC_V1.14.2.pdf》与《理财圣经CLEC版-v3.4.1.pdf》经 OCR 抽样清洗而成，**仅供个人非商业打字训练**，不提供原书全文或可检索的完整文本。
- 单段摘录控制在 87 字以内，并保留来源、章节与页码标注；术语释义为本项目独立撰写的简要说明。
- 若需公开分发、商用或扩大摘录范围，请先取得原书权利人的授权，并酌情移除或替换 `src/data/corpus.json`。

## 免责声明

题库内容摘录自原教材，仅用于中文打字技能训练与术语熟悉，**不构成任何投资建议**。
