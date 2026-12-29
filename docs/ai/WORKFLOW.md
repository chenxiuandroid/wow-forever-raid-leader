# AI 协同工作流与多代理分工协议

本文件定义本项目中“人类开发者 + 主 AI 代理 + 子代理”的标准协作机制，作为 [AGENTS.md](../../AGENTS.md) 的操作细则。

## 1. 标准研发流水线（5 步闭环）

所有中大型功能与系统建设按以下闭环推进，小改动可按比例精简但不可跳过验证：

```text
1. 对齐意图 & 规格 (Spec)
   -> 读 00-VISION / 01-ARCHITECTURE
   -> 必要时澄清未决设定，写入 docs/design/ 或 docs/tasks/
   -> 重大架构变更先写 docs/adr/ADR-XXXX-*.md
        |
        v
2. 切分可执行任务 (Plan)
   -> 拆成可独立验证的小步骤（数据 -> 核心模拟 -> 存档 -> UI -> 验收）
   -> 明确每个子任务涉及的文件边界与验收标准
        |
        v
3. 并行/分层实现 (Implement)
   -> 严格遵守 Sim / Data / View 解耦
   -> 配置表走 Schema 校验，不硬编码数值
        |
        v
4. 分层实测验收 (Verify)
   -> L1 静态层：类型检查 / Lint / Schema 与跨表引用校验 / check-workspace
   -> L2 逻辑层：无头 Core 单元测试 / 存档序列化与迁移测试 / 数值模拟
   -> L3 实机层：真实浏览器运行、控制台零报错、核心交互流与视觉截图核查
        |
        v
5. 知识回写与交接 (Document & Handoff)
   -> 更新 docs/02-ROADMAP.md、对应任务单状态与 docs/qa/ 报告
   -> 更新当前会话 handoff/session-<id>/STATE.md
```

## 2. 多代理角色分工与写权限边界

当任务规模扩大、适合使用子代理（`invoke_subagent` / 团队协作）并行推进时，按以下角色切分，**严禁两个并行写代理同时修改同一组文件**：

| 角色 | 职责范围 | 典型可写目录 | 禁止事项 |
| :--- | :--- | :--- | :--- |
| **策划与架构师（Designer / Architect）** | 需求澄清、系统规格、接口契约、ADR 决策、里程碑拆解 | `docs/00-VISION.md`、`docs/01-ARCHITECTURE.md`、`docs/design/`、`docs/adr/`、`docs/tasks/` | 不越权直接大改生产业务代码 |
| **核心引擎工程师（Core Sim）** | 纯无头状态机、战斗/技能/掉落/任务/AI 模拟引擎、存档 Schema 与迁移、单测 | `packages/core/`（或 `src/core/`）、核心单测 | 禁止引入 DOM/Canvas/浏览器全局对象；不直接改 UI |
| **数值与配置工程师（Data & Balance）** | 装备/怪物/技能/掉落表、Schema 定义、跨表引用校验、数值平衡模拟脚本 | `data/`、Schema 定义、平衡模拟脚本 | 不绕过 Schema 校验；修改关键公式须附模拟前后对比 |
| **客户端与表现工程师（Client / UI）** | HUD、面板交互、Canvas/WebGL 场景渲染、动画、音效、本地存档适配 | `apps/web/`（或 `src/ui/`、`src/render/`） | 不在渲染层私自实现核心战斗或掉落判定逻辑 |
| **QA 与实机验收官（QA / Verifier）** | 构建检查、单测回归、浏览器实机点击与视觉审查、缺陷复现与报告 | `docs/qa/`、测试脚本 | 不以“看代码推断”替代真实运行；发现缺陷记录复现步骤 |

> 并行原则：**读研究可随时并行**；**写代码仅在目录边界互斥且接口契约已书面锁定后并行**。

## 3. 记忆体系分层（避免重复劳动与信息丢失）

本项目明确区分三层记忆，各有职责：

| 层级 | 存储位置 | 生命周期 | 放什么 |
| :--- | :--- | :--- | :--- |
| **常驻规则层** | [AGENTS.md](../../AGENTS.md) | 随仓库长期演进 | 工程红线、目录路由、安全边界（必须保持精简） |
| **按需技能层** | `.agents/skills/*/SKILL.md` | 随仓库长期演进 | 复杂工序 SOP（策划、数值、切片交付、QA、ADR） |
| **项目事实层** | `docs/`（Vision/Arch/ADR/Design/Tasks/QA） | 永久版本控制 | 已确认的玩法、架构、接口、任务验收与缺陷结论 |
| **会话交接层** | `handoff/session-<id>/STATE.md` | 单会话隔离（不入 Git） | 当前会话进度、临时决策、未完成步骤与实测现场 |

规则：**一旦某项结论成为项目长期约定，必须沉淀到 `docs/`，不可仅停留在 `handoff/`。**

## 4. 标准化模板清单

- 架构决策记录：[ADR_TEMPLATE.md](../_templates/ADR_TEMPLATE.md)
- 系统设计规格：[FEATURE_SPEC_TEMPLATE.md](../_templates/FEATURE_SPEC_TEMPLATE.md)
- 可执行任务单：[TASK_BRIEF_TEMPLATE.md](../_templates/TASK_BRIEF_TEMPLATE.md)
- 验收与回归报告：[QA_REPORT_TEMPLATE.md](../_templates/QA_REPORT_TEMPLATE.md)

## 5. 文档关联

- [00-VISION.md](../00-VISION.md)
- [01-ARCHITECTURE.md](../01-ARCHITECTURE.md)
- [02-ROADMAP.md](../02-ROADMAP.md)
