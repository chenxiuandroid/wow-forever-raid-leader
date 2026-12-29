---
name: web-game-qa
description: >-
  Use this skill when verifying a playable Web game build, diagnosing runtime/UI/rendering
  issues, validating save/reload persistence, or conducting milestone acceptance testing.
---

# Web 游戏实机验收与质量排查（Web Game QA）

建立“自动化检查 + 浏览器实机运行 + 存档回归”的三层质量防线，杜绝仅凭静态读代码声称功能可用。

## 验收三层金字塔

### L1：静态与结构层

1. 运行 `node scripts/ai/check-workspace.mjs`（确认文档、规则、技能健康）。
2. 运行项目类型检查、Lint、生产构建与数据表 Schema/跨表引用校验（以当前技术栈配置为准）。

### L2：无头逻辑与数值层

1. 运行 Core 单元测试与存档序列化/旧档迁移测试。
2. 如涉及战斗公式、掉落或经济变更，运行确定性数值模拟确认无 NaN、无死循环、无爆表数值。

### L3：真实浏览器实机层

启动本地开发/预览服务并在真实浏览器中核查（优先通过浏览器工具交互检查，而非仅用 `curl`）：

1. **启动与错误检查**：页面完整加载，浏览器 `console.error`、未捕获异常（`pageerror`）、失败资源请求（404/500）必须为 0。
2. **核心游玩流实测**：实际点击/按键走完本切片主路径（如进入地图 → 战斗/释放技能 → 拾取掉落 → 打开背包装备 → 面板属性实时更新）。
3. **存档与重载实测**：触发存档后刷新页面，确认角色属性、装备、背包、任务进度等核心状态与刷新前一致。
4. **视觉与布局核查**：检查关键界面无文字重叠、按钮越界、弹窗遮挡主操作或画布比例错乱。
5. **长时稳定性抽检（里程碑验收）**：持续运行若干周期（如自动战斗/AI 模拟数分钟），确认无明显卡顿、定时器泄漏或日志无限增长。

## 报告沉淀

- 里程碑或重大缺陷修复验收完成后，按 [QA 报告模板](../../../docs/_templates/QA_REPORT_TEMPLATE.md) 在 `docs/qa/` 输出报告并更新 [docs/qa/README.md](../../../docs/qa/README.md)。
- 任何未执行的检查项必须明确标出“未运行及原因”，禁止模糊表述为“已验证”。
