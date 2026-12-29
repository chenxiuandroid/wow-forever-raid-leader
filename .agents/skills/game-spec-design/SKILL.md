---
name: game-spec-design
description: >-
  Use this skill when designing the game vision, core gameplay loop, simulated MMO systems
  (combat, loot, quests, economy, AI companions/world chat, crafting, progression), or
  breaking a feature into an executable task brief before writing code.
---

# 游戏系统与功能规格设计（Game Spec Design）

在编写复杂游戏逻辑或新系统代码前，先用最小成本把玩法规则、数据契约、存档影响与验收标准书面化，避免多轮开发漂移。

## 触发前必读

1. [项目愿景](../../../docs/00-VISION.md)
2. [技术架构蓝图](../../../docs/01-ARCHITECTURE.md)
3. [里程碑路线图](../../../docs/02-ROADMAP.md)
4. 模板：[系统规格模板](../../../docs/_templates/FEATURE_SPEC_TEMPLATE.md)、[任务单模板](../../../docs/_templates/TASK_BRIEF_TEMPLATE.md)

## 执行步骤

1. **对齐未决关键问题（避免拍脑袋）**：
   - 核查当前需求是否依赖尚未锁定的愿景或架构项（如战斗模式、视角、是否含模拟玩家/拍卖行、本地运行形态）。
   - 若存在高影响歧义，先向用户提出 2–4 个高价值选择题并附推荐项，再落文档。
2. **明确范围与非目标（Scope / Non-Goals）**：
   - 先划出“本切片必须可玩”的最小闭环，显式列出“暂不做”的能力，防止功能蔓延。
3. **沉淀系统设计规格**：
   - 在 `docs/design/` 创建系统规格文档（套用 `FEATURE_SPEC_TEMPLATE.md`），并在 [docs/design/README.md](../../../docs/design/README.md) 登记。
   - 必须写清：核心状态机/规则公式、配置表 Schema 与跨表外键、存档字段及 `schemaVersion` 迁移影响、UI 感知反馈。
4. **切分可执行任务单**：
   - 在 `docs/tasks/` 创建编号任务单（如 `TASK-0001-*.md`，套用 `TASK_BRIEF_TEMPLATE.md`），登记到 [docs/tasks/README.md](../../../docs/tasks/README.md)。
   - 明确数据层、Core 层、Save 层、Client 层的文件写边界，以及可自动化检验的 Definition of Done。

## 完成校验

- 规格中无悬空的“待定核心字段”即可进入开发；涉及技术栈或分层变动时同步走 `adr-and-governance` 技能。
- 运行 `node scripts/ai/check-workspace.mjs` 确认新增文档的索引与相对链接无断链。
