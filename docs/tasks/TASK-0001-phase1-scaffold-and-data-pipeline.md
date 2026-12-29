# TASK-0001：搭建 pnpm Monorepo 工程脚手架、内容包校验与前后端联调骨架

- **状态**：已完成（2026-12-29，详见 [QA-0001](../qa/QA-0001-task-0001-scaffold.md)）
- **关联设计/ADR**：[ADR-0002](../adr/ADR-0002-tech-stack-and-monorepo.md)、[01-ARCHITECTURE.md](../01-ARCHITECTURE.md)
- **目标切片**：一键完成构建、类型检查、数据表跨表校验、无头单测，并在浏览器中打开前端壳页成功联调本地 Hono 服务端（健康检查 + 存档接口 + 离线叙事模板接口）。

## 1. 变更范围（In Scope / Out of Scope）

- **包含**：
  - 根目录 `pnpm-workspace.yaml`、`package.json`、`tsconfig.base.json` 与统一脚本（`dev` / `build` / `typecheck` / `test` / `validate:data`）；
  - `packages/shared`：核心领域 Zod Schema、TypeScript 类型、`validateContentPack` 跨表引用校验器与前后端 API 契约；
  - `data/`：首批无限服内容包 JSON 种子数据（职业含天裔/矮人萨满/被遗忘者圣骑士、词条、团员、事件、寒嚎 Boss、物品、掉落表、图鉴）；
  - `packages/core`：确定性 PRNG（Mulberry32）、`SaveEnvelope (schemaVersion: 1)` 序列化与迁移入口、基础单测；
  - `apps/server`：本地 Hono 服务（`/api/health`、`/api/saves/:slot` 原子 JSON 读写与 `.bak` 备份、`/api/narrative/status` 与 `/api/narrative/generate` 离线模板 Provider）；
  - `apps/web`：Vite + React 19 + Tailwind CSS v4 + Zustand 基础暗黑魔兽风主壳页，验证与 `packages/core`、`data/` 及 `/api/health` 连通。
- **不包含**：
  - 完整的周循环、集合石招人交互与半即时「寒嚎」团本战斗（归属 `TASK-0002`）；
  - 真实外部 LLM API 调用。

## 2. 模块与写边界拆分

- **数据层（Data）**：`data/*.json`
- **共享契约层（Shared）**：`packages/shared/`
- **核心模拟层（Core）**：`packages/core/`（严禁引入 DOM 或 Node `fs`）
- **本地服务层（Server）**：`apps/server/`
- **客户端层（Web）**：`apps/web/`

## 3. 实现清单

- [x] 初始化 pnpm Monorepo 与共享 TypeScript / Vitest 配置
- [x] 实现 `packages/shared` Zod Schema 与跨表引用校验器，并编写 `data/*.json` 首批无限服种子表（含全部 25 位真实团员与「狗团」风味文案）
- [x] 实现 `packages/core` 确定性 PRNG 与 `SaveEnvelope` 序列化/迁移单元测试
- [x] 实现 `apps/server` Hono 服务（健康检查、原子存档 CRUD、离线叙事模板接口）及路由集成测试
- [x] 实现 `apps/web` 暗黑魔兽风启动壳页（复刻团队框架与 Details! 伤害统计面板）与 Vite `/api` 代理联调
- [x] 运行全量静态检查、单测、数据校验与浏览器实机冒烟验证

## 4. 验收标准（Definition of Done）

1. `node scripts/ai/check-workspace.mjs`、`pnpm typecheck`、`pnpm validate:data`、`pnpm test`、`pnpm build` 全部 0 错误通过；
2. 启动本地前后端后，浏览器打开前端页面可看到正确加载的无限服内容包统计与服务端在线状态，控制台（Console / PageError / Network）零报错；
3. 通过 `/api/saves/slot-1` 验证写入、读取与 `.bak` 备份生效，且 `saves/` 保持被 `.gitignore` 忽略。
