# ADR-0002：选定 pnpm Monorepo + React/Vite + 本地轻量 Hono 服务技术栈

- **状态**：已采纳
- **日期**：2026-12-29
- **决策范围**：仓库结构、前端与 2D 战术渲染方案、本地 Node 服务端、存档持久化、LLM 叙事扩展边界、测试工具链

## 背景与问题

《魔兽世界无限服团长模拟器》已确定以下产品诉求（见 [00-VISION.md](../00-VISION.md)）：

1. 界面为**拟真魔兽 UI 模拟经营**（团队血条框架、聊天窗、YY 气泡、集合石、NGA 面板、图鉴）+ **轻量 2D 团本战术示意图**；
2. 团战为**半即时可暂停/变速指挥**，要求核心模拟确定性可测、支持蒙特卡洛数值校验；
3. 需要**本地轻量 Node 服务端**，既能稳定保存本地存档，又能为后续接入本地（如 Ollama）或云端 LLM 动态生成团员骚话与 NGA 热帖留出标准化后端网关；
4. 所有槽点、温情事件、团员人设、Boss 机制与图鉴均需**数据表驱动**，方便持续往里添加内容而不改引擎代码；
5. 开发环境为 Windows + PowerShell 5.1（本机已安装 Node v24.22.3 与 pnpm 12.4.1），须避免不必要的原生 C++ 编译依赖（`node-gyp`）。

## 候选方案对比

| 方案 | 优点 | 缺点 / 风险 | 适配度 |
| :--- | :--- | :--- | :--- |
| **方案 A（采纳）：pnpm Monorepo（`shared` + `core` + `apps/web` + `apps/server`）+ Vite/React/Tailwind + Canvas/SVG 2D + Hono** | 物理隔离 Sim/Data/View；前端拟真复杂 RPG UI 效率极高；零原生 C++ 编译痛点；服务端极简且天然支持 SSE 流式 LLM 输出；前端可降级纯离线 | 初期需配置一次 workspace tsconfig 与并发启动脚本 | **高（最契合）** |
| 方案 B：Phaser / PixiJS 全画布渲染 + Express + better-sqlite3 | 适合复杂动作/大地图渲染 | 大量聊天窗/表格/集合石/NGA 面板在 Canvas 中重做 UI 成本极高；`better-sqlite3` 在 Windows 偶发原生编译问题 | 中低 |
| 方案 C：Next.js 全栈单体 | 单应用路由方便 | 客户端实时状态机与 SSR 心智负担冲突，不利于把纯无头引擎抽离为独立可测包 | 低 |

## 决策内容

1. **Monorepo 结构（`pnpm` workspaces + TypeScript 5 严格模式）**：
   - `data/`：纯 JSON 游戏内容包（职业、词条、团员、事件、Boss、物品、掉落表、图鉴），支持直接编辑扩展。
   - `packages/shared/`：Zod Schema、全领域 TypeScript 类型、跨表引用完整性校验器、前后端 API 契约。
   - `packages/core/`：纯无头游戏引擎（确定性 PRNG、周循环状态机、集合石盲盒、100ms 固定步长团战引擎、分配与图鉴引擎、版本化存档迁移），严禁引用 DOM 或 Node `fs`。
   - `apps/web/`：Vite + React 19 + TypeScript + Tailwind CSS v4 + Zustand（薄视图同步层），团队/聊天/YY/图鉴用 React 精细还原魔兽 UI，团本战术示意图使用轻量 2D SVG/Canvas 组件渲染。
   - `apps/server/`：本地轻量 Node 服务端（**Hono + `@hono/node-server`**），提供：
     - `GET/PUT/DELETE /api/saves/*`：在仓库根 `saves/` 目录以原子写 + `.bak` 备份方式管理版本化 JSON 存档（零原生编译依赖；未来数据量扩大可平滑启用 Node 24 内置 `node:sqlite`）。
     - `GET /api/narrative/status` 与 `POST /api/narrative/generate`：统一 LLM 叙事适配层，默认内置 `template` 离线实现，预留 `ollama` / `openai-compatible` / `gemini` Provider 扩展口。
2. **LLM 叙事风味隔离红线（硬约束）**：
   - LLM 仅允许生成**风味文本层**（团员 YY 骚话、集合石密语变体、NGA 挂人贴与评论、周报点评），带严格超时控制与确定性模板降级；
   - **禁止** LLM 直接修改战斗伤害、掉落概率、资源数值或存档状态结构，保证 100% 离线可玩与确定性可测。
3. **测试与校验体系**：
   - Vitest 负责 `packages/shared`（数据表 Schema + 跨表引用校验）、`packages/core`（单测 + 存档迁移 + 蒙特卡洛团战/掉落平衡校验）与 `apps/server`（路由集成测试）；
   - `tsc --noEmit` 负责全仓类型检查；
   - 真实浏览器验收按 `web-game-qa` 技能执行。

## 影响与后续动作

- 同步更新 [docs/01-ARCHITECTURE.md](../01-ARCHITECTURE.md)、[AGENTS.md](../../AGENTS.md) 与 [docs/02-ROADMAP.md](../02-ROADMAP.md)；
- 后续在 `TASK-0001` 中落地最小可构建、可测试、可前后端联调的工程脚手架；
- 触发重新评估条件：若后续引入 40 人大团复杂同屏物理弹道或全地图实时寻路，可在 `apps/web` 内仅将战术视图组件平滑替换为 PixiJS，不影响 `packages/core` 与 `data/`。
