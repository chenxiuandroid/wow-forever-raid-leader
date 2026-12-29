---
name: data-table-balance
description: >-
  Use this skill when adding or editing game data tables, schemas, drop tables, item affixes,
  monster stats, skill formulas, XP curves, or economy sinks/faucets, and when running
  headless numerical or Monte Carlo balance checks.
---

# 游戏数值表与平衡校验（Data Table & Balance）

确保网游单机版的装备、怪物、技能、掉落与经济体系始终数据驱动、跨表一致、数值可验证，杜绝“拍脑袋改爆率/公式导致经济崩盘或运行时空引用”。

## 核心原则

1. **禁止硬编码业务数值**：除通用数学常量外，职业成长、技能倍率、怪物血攻防、掉落权重、商城/拍卖价格均放在结构化数据表层（如 `data/`）。
2. **Schema 与跨表引用强校验**：每次修改配置表，必须同时保证字段类型合法与跨表 ID 引用闭环（如怪物 `lootTableId` 存在、掉落条目 `itemId` 存在、任务奖励 `itemId`/`mapId` 存在）。
3. **可复现的数值验证**：涉及公式、掉率、经验曲线或经济产出/回收的改动，必须通过确定性种子（Seeded PRNG）的无头脚本跑基线模拟。

## 执行步骤

1. **核对规格与现有表结构**：
   - 阅读对应系统规格（[docs/design/README.md](../../../docs/design/README.md)）与现有 Schema 定义。
2. **设计或修改配置数据**：
   - 为每条记录使用稳定、语义化且唯一的 ID（如 `item_sword_iron_01`、`mob_slime_green`），避免用易变的数组下标做外键。
   - 显式声明数值不变量（非负值、权重 > 0、概率 ∈ [0, 1]、等级区间合法等）。
3. **执行静态与跨表校验**：
   - 运行项目的数据 Schema 校验与跨表引用校验命令（随 Phase 1 脚手架接入）。
4. **执行无头数值模拟（改动核心公式或爆率时必做）**：
   - 统计关键指标并记录改动前后对比：
     - **战斗节奏**：典型同级怪/精英/Boss 的 TTK（击杀耗时）与玩家生存回合/时长；
     - **掉落期望**：N 次（如 10,000 次）蒙特卡洛抽样验证稀有度分布与保底/词条合法性；
     - **经济与成长**：每小时经验/金币产出与强化/消耗回收比，避免指数爆炸或死锁。
5. **沉淀数值记录**：
   - 重大平衡调整将模拟摘要写入 `docs/qa/`（参考 [QA 报告模板](../../../docs/_templates/QA_REPORT_TEMPLATE.md)）。

## 完成校验

- Schema 校验 0 错误、跨表引用 0 悬空 ID；
- 核心无头单测全部通过；
- 关键数值指标变动有定量对比数据支撑。
