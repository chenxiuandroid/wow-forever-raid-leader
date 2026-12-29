# 《魔兽世界无限服团长模拟器》— AI 协作总纲（AGENTS.md）

本文件是仓库级常驻规则，适用于在本工作区执行任务的所有 AI 代理与子代理。保持本文件精炼（严格低于 16 KB）；详细流程下沉至 `.agents/skills/`，项目设计下沉至 `docs/`。

## 1. 项目定位与当前阶段

- **项目目标**：构建《魔兽世界无限服团长模拟器》——以《魔兽世界：无限》生态为背景的 Web 端单机团长模拟经营 + 半即时团本指挥 + 槽点/温情/名场面图鉴收集游戏。
- **已选技术栈（ADR-0002）**：pnpm Monorepo（`data/` + `packages/shared` + `packages/core` + `apps/web` + `apps/server`），前端 Vite + React 19 + TypeScript + Tailwind v4 + Zustand + 轻量 2D SVG/Canvas 战术图，本地服务 Hono + Node 24。
- **当前阶段**：`Phase 0 ~ Phase 4 + v4–v12《魔兽世界：无限》从零起家四幕成长 & 27 首领 108 技能实战教学典藏版均已交付并全链路验收通过（被黑心团长背刺序章 / 1→5→10→20/25人四幕成长 / 世界频道3池酒馆抽卡与菜鸟特训逆袭 / 中期路线三选一与6结局 / 48角色 / 27首领含4座5人本+23大团本108项教学 / 52装备 / 51事件 / 90幅油画图鉴 / 52张定制原画 / Save v10，见 QA-0010），进入持续打磨期`。
- **事实唯一来源（SSOT）**：一切以仓库内文档与代码实测为准，禁止凭空补全未确认的玩法设定。

## 2. 开工必读协议（Start Here）

开始任何实质任务前，按以下最小路径同步上下文（按需读取，避免全仓盲读）：

1. 核对当前状态：[docs/02-ROADMAP.md](docs/02-ROADMAP.md) 与当前会话 `handoff/session-*/STATE.md`。
2. 涉及玩法/文案/图鉴时读：[docs/00-VISION.md](docs/00-VISION.md) 与对应 [docs/design/](docs/design/README.md) 规格。
3. 涉及代码/架构时读：[docs/01-ARCHITECTURE.md](docs/01-ARCHITECTURE.md) 与相关 [docs/adr/](docs/adr/README.md)。
4. 涉及具体功能交付时读：[docs/tasks/](docs/tasks/README.md) 中对应任务单，先对齐验收标准再写代码。

## 3. 核心工程红线

1. **三层解耦（Sim / Data / View）**：
   - **纯核心模拟层（`packages/core`）**：周循环、盲盒招人、半即时团战 Tick 引擎、掉落分配、图鉴解锁与存档迁移必须零 DOM / 零 `fs` 依赖，可在 Node 无头环境下用确定性种子（Seeded PRNG）单测。
   - **数据驱动层（`data/` + `packages/shared`）**：职业、词条、团员、事件、Boss、物品、掉落表、图鉴必须结构化存储并通过 Zod Schema + 跨表引用校验，严禁在 UI 或逻辑中散落硬编码魔法数字。
   - **表现与交互层（`apps/web`）**：只负责渲染快照与派发玩家意图（Command），不在组件或渲染循环中私自改写核心业务状态。
2. **LLM 叙事风味隔离红线**：
   - `apps/server` 预留的 LLM 接口仅用于生成风味文本（骚话、密语、NGA 贴文），必须具备超时保护与离线模板降级，**严禁参与核心数值结算、掉落判定或存档状态改写**。
3. **存档一等公民（Versioned Saves）**：
   - 任何持久化结构变更必须维护 `schemaVersion` 与旧档迁移链，并在改动后验证“保存 → 刷新/重载 → 状态一致”（支持本地服务原子 JSON 写盘与浏览器本地兜底）。
4. **垂直切片与先规格后编码**：
   - 中大型系统先写规格/任务单、重大技术决策先写 ADR，再按“数据 → 核心 → 存档 → UI → 实测”交付可玩闭环。
5. **零未经验证的断言（Verify Everything）**：
   - 不得仅凭阅读代码声称“已修复/可运行”；按改动类型完成类型检查、无头测试、数据校验及真实浏览器零报错核查，未运行项必须如实说明原因。

## 4. 协作流程与技能路由

本项目通过 `.agents/skills/` 提供按需加载的专用流程，遇到对应场景优先按对应技能执行：

| 场景 | 对应技能 | 主要产出 |
| :--- | :--- | :--- |
| 规划新玩法、核心系统或功能规格 | `game-spec-design` | `docs/design/*.md`、`docs/tasks/*.md` |
| 编写/调整数值表、掉落、经济公式 | `data-table-balance` | 数据表 + Schema/引用校验 + 模拟报告 |
| 端到端实现一个可玩功能切片 | `vertical-slice-delivery` | Core + Data + UI + Save + 测试闭环 |
| 游戏构建、页面交互、视觉与回归验收 | `web-game-qa` | `docs/qa/*.md` 验收报告与问题清单 |
| 技术栈选型、重构边界、规则演进 | `adr-and-governance` | `docs/adr/ADR-*.md`、`docs/01-ARCHITECTURE.md` |

多代理协作、角色分工、写权限隔离与会话交接细则见 [docs/ai/WORKFLOW.md](docs/ai/WORKFLOW.md)。

## 5. 环境、仓库与安全约定

- **操作系统与终端**：当前为 Windows + PowerShell 5.1；避免假设 bash 语法（如 `&&`/`||`、POSIX 工具参数），跨平台脚本优先用 Node.js（`.mjs`）。
- **编码规范**：文本与源码统一 UTF-8（无 BOM）+ LF 换行（`.ps1`/`.bat`/`.cmd` 除外）。
- **Git 与 Handoff 边界**：
  - `handoff/` 与 `saves/` 均已在 `.gitignore` 忽略，禁止提交或推送。
  - 长期有效的结论、决策、里程碑变更必须回写到 `docs/`，不要只留在聊天记录或 `handoff/` 中。
  - 未经用户明确要求，不执行破坏性 Git 操作（如 `reset --hard`、`clean -fd`、强推）或越界删改未关文件。
- **框架自检**：修改 `AGENTS.md`、`.agents/skills/` 或 `docs/` 结构后，运行 `node scripts/ai/check-workspace.mjs` 验证规则体积、技能元数据与文档链接完整性。
