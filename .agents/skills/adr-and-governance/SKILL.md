---
name: adr-and-governance
description: >-
  Use this skill when making or revisiting major technical/architectural decisions (tech stack,
  rendering engine, client-only vs local backend, save storage, monorepo layout) or updating
  project-level AI rules, skills, and workspace governance.
---

# 架构决策与框架治理（ADR & Governance）

保持项目技术决策可追溯、架构边界清晰，并防止 AI 常驻规则随项目演进而膨胀腐化。

## 适用场景

- 选定或变更前端框架、渲染引擎、状态管理、数据表格式、持久化方案或本地服务端形态；
- 调整核心目录结构、构建/测试工具链；
- 扩展或精简 `AGENTS.md`、`.agents/skills/` 或新增子目录级 `AGENTS.md`。

## 执行步骤

1. **编写编号 ADR**：
   - 查看 [docs/adr/README.md](../../../docs/adr/README.md) 获取下一个递增编号（`ADR-XXXX`）。
   - 使用 [ADR 模板](../../../docs/_templates/ADR_TEMPLATE.md) 在 `docs/adr/` 创建记录，写明背景、至少 2 个候选方案对比、最终决策、代价与触发重评条件。
   - 若取代旧决策，将旧 ADR 状态更新为“已废弃（替代者：ADR-YYYY）”，不要静默删除历史记录。
2. **同步架构真相与导航**：
   - 更新 [docs/01-ARCHITECTURE.md](../../../docs/01-ARCHITECTURE.md) 与 [docs/adr/README.md](../../../docs/adr/README.md)。
   - 若影响全局开发红线或常用命令，精简同步到根目录 [AGENTS.md](../../../AGENTS.md)。
3. **控制规则上下文预算**：
   - 根 `AGENTS.md` 始终保持高信噪比，控制在 **16 KB 以内**（Antigravity 单文件硬上限为 24 KB）。
   - 复杂操作指南下沉到 `.agents/skills/<name>/SKILL.md` 或子目录 `AGENTS.md`（例如仅在 `data/` 下放置数值表局部规则），避免塞进全局常驻规则。

## 完成校验

运行工作区治理自检脚本确认全部通过：

```powershell
node scripts/ai/check-workspace.mjs
```
