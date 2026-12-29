---
name: vertical-slice-delivery
description: >-
  Use this skill when implementing an end-to-end playable game feature or milestone vertical
  slice across data tables, headless core simulation, save persistence, and Web UI/rendering.
---

# 垂直切片端到端交付（Vertical Slice Delivery）

用“数据 → 无头核心 → 存档 → Web 表现 → 实机验证”的顺序交付最小可玩闭环，确保每轮迭代后游戏都处于可构建、可测试、可实际游玩的状态。

## 开工检查

1. 确认已存在明确的任务目标或任务单（[docs/tasks/README.md](../../../docs/tasks/README.md)）。
2. 确认遵守 [技术架构蓝图](../../../docs/01-ARCHITECTURE.md) 中的单向依赖：`Client/UI -> Core -> Data/Save`，Core 层零 DOM 依赖。

## 分层实施顺序

1. **Step 1 — 数据与契约（Data & Types）**：
   - 先定义或更新配置 Schema、样例数据与跨层只读快照类型/Command 类型。
2. **Step 2 — 纯无头核心（Core Simulation）**：
   - 在无头核心层实现状态流转、规则结算与确定性随机逻辑。
   - 同步编写核心单元测试，覆盖正常路径、边界条件（背包满、蓝量不足、死亡复活、非法指令等）与固定种子复现。
3. **Step 3 — 存档与迁移（Persistence & Save）**：
   - 更新存档序列化结构；若结构不向后兼容，递增 `schemaVersion` 并编写迁移函数与旧档回归测试。
4. **Step 4 — Web 表现与交互（Client / UI / Renderer）**：
   - 绑定状态快照与玩家 Command；补齐清晰反馈（状态变化提示、战斗/掉落日志、禁用态与防误触）。
   - 严禁在 UI 组件或渲染帧回调中绕过 Core 直接修改核心状态。
5. **Step 5 — 分层验收与状态回写**：
   - 按 `web-game-qa` 技能完成静态检查、无头单测与真实浏览器实机验证；
   - 更新任务单状态与 [里程碑路线图](../../../docs/02-ROADMAP.md)，并在会话结束前更新本会话 `handoff/session-*/STATE.md`。

## 完成校验

- 所有受影响测试与构建命令实测通过；
- 浏览器中实际跑通本切片核心玩法与“保存 → 刷新 → 重载”闭环；
- 未留下无调用的死代码、临时调试日志或未更新的过期文档。
