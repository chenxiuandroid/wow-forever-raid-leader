# 技术架构蓝图（01-ARCHITECTURE）

> 状态：`已锁定（由 ADR-0002 确立，待 TASK-0001 落地脚手架）`  
> 关联愿景：[00-VISION.md](00-VISION.md) | 首个玩法规格：[design/01-core-loop-and-raid-slice.md](design/01-core-loop-and-raid-slice.md)

## 1. 系统分层与单向依赖

```text
+-----------------------------------------------------------------------+
|  apps/web (Vite + React 19 + TypeScript + Tailwind v4 + Zustand)      |
|  - 拟真魔兽团队血条框架 / 聊天窗 / YY气泡 / 集合石 / NGA / 图鉴UI       |
|  - 轻量 2D 团本战术示意图 (SVG / Canvas)                               |
|  - 仅读取 Core 状态快照并派发 Command；脱机时自动降级本地浏览器存档      |
+---------------------+---------------------------------+---------------+
                      | Command / Snapshot              | HTTP /api/*
                      v                                 v
+-----------------------------------------+   +-------------------------+
| packages/core (纯无头模拟引擎, 零DOM)    |   | apps/server (Hono Node) |
| - 确定性 PRNG & 100ms 固定步长团战引擎   |   | - /api/saves/* 本地存档  |
| - 周 CD 状态机 / 盲盒招人 / 事件与图鉴   |   |   (saves/*.json 原子写) |
| - 存档 schemaVersion 序列化与迁移链      |   | - /api/narrative/*      |
+---------------------+-------------------+   |   LLM 叙事风味网关预留   |
                      |                       |   (默认离线模板兜底)     |
                      v                       +------------+------------+
+----------------------------------------------------------+------------+
| packages/shared (Zod Schema / 领域类型 / 跨表校验器 / API 协议)        |
+-----------------------------------------------------------------------+
                      ^
                      | 校验与只读加载
+-----------------------------------------------------------------------+
| data/ (纯 JSON 内容包：职业、词条、团员、事件、Boss、物品、掉落、图鉴)  |
+-----------------------------------------------------------------------+
```

## 2. 已落定的技术选型（ADR-0002）

| 维度 | 选定方案 | 核心理由 |
| :--- | :--- | :--- |
| 包管理与工程 | `pnpm` workspaces + Node 24 LTS + TypeScript 5（strict） | 物理隔离 Core/Shared/Web/Server，防越层依赖 |
| Web 前端与 UI | Vite + React 19 + Tailwind CSS v4 + Zustand | 高效还原高信息密度魔兽 UI（团队框架、聊天、集合石、图鉴） |
| 2D 战术视图 | 轻量 2D SVG / Canvas 组件（后续可平滑换 PixiJS） | 精准呈现 Boss 朝向、冰刺/火圈预警、光柱标记，零重引擎包袱 |
| 本地轻量服务 | Hono + `@hono/node-server` | 极简 TS 原生服务端，支持本地存档与未来 SSE 流式 LLM 叙事 |
| 数据与校验 | `data/*.json` + Zod Schema + 跨表引用完整性校验器 | 随时扩充无限服新梗/新副本，编译与测试阶段 0 悬空 ID |
| 存档与迁移 | `SaveEnvelope (schemaVersion)`；服务端 `saves/` 原子 JSON + 浏览器兜底 + 导入导出 | 零 Windows 原生 C++ 编译痛点，备份安全、易于调试与迁移 |
| 测试体系 | Vitest（无头单测 / 跨表校验 / 蒙特卡洛平衡）+ `tsc --noEmit` + 浏览器实测 | 覆盖静态、数值、逻辑与实机交互全链路 |

## 3. 目标目录布局（待 TASK-0001 生成）

```text
.
├── data/                       # 结构化 JSON 游戏内容包（梗、事件、团员、Boss、物品、图鉴）
├── packages/
│   ├── shared/                 # Zod Schema、共享类型、跨表引用校验、API 契约
│   └── core/                   # 纯无头确定性核心引擎与存档迁移（零 DOM / 零 fs）
├── apps/
│   ├── web/                    # Vite + React 拟真魔兽客户端与 2D 战术视图
│   └── server/                 # 本地 Hono 服务（存档接口 + LLM 叙事网关预留）
├── saves/                      # 本地运行时存档目录（已列入 .gitignore）
├── docs/                       # 项目 SSOT 文档库
└── scripts/ai/                 # AI 治理与校验脚本
```

## 4. 不可妥协的工程约束

1. **确定性核心（Seeded PRNG + Fixed Tick）**：所有战斗结算、事件抽取、掉落随机使用可注入种子的 PRNG；团本模拟采用固定步长（`100ms`），与浏览器渲染帧率解耦。
2. **LLM 风味隔离红线**：`apps/server` 预留的 LLM 叙事接口仅输出风味文本（骚话、密语、NGA 贴文），必须带超时与离线模板兜底，**绝不参与核心数值结算、掉落判定或存档状态改写**。
3. **跨表引用完整性**：所有 `classId` / `traitId` / `itemId` / `lootTableId` / `codexId` 均须通过自动化脚本校验，严禁运行时 `undefined`。
4. **存档防御性读写**：写入先写临时文件再原子重命名并轮转 `.bak`；加载前先经 Zod 校验与 `schemaVersion` 迁移链。

## 5. 架构决策索引

- 全部决策列表：[adr/README.md](adr/README.md)
- [ADR-0001：AI 工程工作框架与治理基线](adr/ADR-0001-ai-workspace-framework.md)
- [ADR-0002：选定 pnpm Monorepo + React/Vite + 本地轻量 Hono 服务技术栈](adr/ADR-0002-tech-stack-and-monorepo.md)
