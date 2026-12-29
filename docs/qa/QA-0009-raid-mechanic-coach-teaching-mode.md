# QA-0009：新副本机制实战教学系统（23 首领 / 92 技能暴雪战术黑板 + Save v9）全链路验收报告

- **验收日期**：2026-12-29
- **验收范围**：v11「狗团实战教学系统」（92 个真实无限服团本技能的结构化教学指南、新本首次触发自动战术暂停黑板、肌肉记忆一键喊宏继续、战斗中随时点击 DBM 胶囊复习、战前可展开讲本与单王重置、第 81 张图鉴与 Save v9 持久化）
- **环境**：Windows 11 + Node v24.22.3 + pnpm 12.4.1 + Hono `:3001` + Vite `:5173`（桌面端 `1440×960`）
- **总体结论**：**通过（PASS）**

---

## 1. 核心交付内容核对

| 模块 | 交付内容 | 核对结果 |
| :--- | :--- | :--- |
| 数据结构与内容包 | `packages/shared/src/schema.ts` 新增 `MechanicGuideSchema`（`mechanicDetail` / `tankTask` / `healerTask` / `dpsTask` / `wipeTrap`）；`data/bosses.json` 全部 **23 个首领共 92 个机制** 100% 写入基于 `docs/research/raids/01..03*.md` 实证资料的详细教学；`data/codex.json` 新增第 81 张图鉴 `codex_raid_coach_graduate`（《艾泽拉斯金牌讲本团长：实战机制全精通》） | PASS（92/92 覆盖） |
| 存档体系（Save v9） | `packages/shared/src/save-schema.ts` 新增 `coachModeEnabled`（默认 `true`）与 `taughtMechanicIds`；`packages/core/src/save.ts` 升级 `CURRENT_SAVE_SCHEMA_VERSION = 9` 并补齐 `v1 → v9` 无损迁移链 | PASS |
| 无头核心引擎 | `packages/core/src/raid-engine.ts` 新增 `paused_tutorial` 暂停态、`PendingMechanicTutorial` 快照、`openMechanicGuideReview`（随时手查复习）、`acknowledgeMechanicTutorial`（读懂后可选一键自动施放最优指挥宏并解锁图鉴）、`toggleEncounterCoachMode`；`packages/core/src/campaign.ts` 新增 `setCoachModeEnabled` / `resetBossTutorials` | PASS（零 DOM/fs） |
| 战前与战中交互 UI | `BriefingPhaseView.tsx`：显示已学进度（`已学 X/4`）、`首遇自动暂停教学:开/关`、`重置本王教学` 与 4 技能可展开详讲卡片；`RaidCombatView.tsx`：顶部 `机制教学:开/关`、4 枚可点击 DBM 倒计时胶囊与报警横幅「暂停看机制详解」、以及带 Boss 原画立绘 + 高亮 `[1–6]` 手绘技能标 + 原理/坦/奶/DPS/坑点五板块 + 一键演练热键（`Enter`/`Esc`）的暴雪战术黑板弹窗 | PASS |

---

## 2. 自动化校验矩阵（L1 & L2）

| 检查项 | 命令 | 结果 |
| :--- | :--- | :--- |
| AI 协作框架与文档断链 | `pnpm check:ai` | PASS（5/5） |
| 内容包 Schema 与跨表外键 | `pnpm validate:data` | PASS（职业 9 / 词条 29 / 团员 41 / 事件 42 / 首领 23 / 物品 44 / 掉落表 23 / 图鉴 81） |
| 全仓 TypeScript 严格模式 | `pnpm typecheck` | PASS（4/4 包零错误） |
| 无头单测 + 全 23 王蒙特卡洛 | `pnpm test` | PASS（4 文件 **24/24** 通过，含 92/92 指南全检、Save v1→v9 迁移、首遇暂停/一键化解/手查复习/重置单测、全 23/23 首领 304 场蒙特卡洛 100.0% vs 0.0%） |
| 全仓生产构建 | `pnpm build` | PASS（`vite build` 零告警） |

---

## 3. 真实浏览器实机验收（L3 · Pass 12A + Pass 12B，`1440×960`）

1. **战前讲本面板（`RAID_BRIEFING` · `深穴（10人） · 长者纠爪`）**：
   - 顶栏确认显示 `图鉴 23/81` 与 `在线`。
   - 左侧正确显示 `实战机制精讲黑板（已学 0/4）` 与 `首遇自动暂停教学:开`；展开 `熊怪闪电链` 卡片后，机制原理、坦克/治疗/DPS 职责与野团坑点全部清晰可读。
2. **新本首次遭遇自动战术暂停（Pass 12A）**：
   - 点击 `/dbm pull 3` 进本后，于 `0:06` 触发【熊怪闪电链】瞬间自动进入 `paused_tutorial` 暂停并弹出暴雪战术黑板。
   - 实测弹窗矩形 `{ x: 336, y: 229.43, w: 768, h: 501.15 }` 与主按钮 `{ y: 682.58, bottom: 717.78 <= 960 }` 完整居中无裁切；Boss 立绘与 `[2]` 光柱技能图标均正常渲染。
3. **一键演练继续 + 图鉴解锁 + 随时手查复习（Pass 12B）**：
   - 点击 `⚡ 懂了！立刻按 [2] 分散标光柱 并继续战斗！(Enter)` 后弹窗立即关闭、战斗恢复，聊天栏输出 `指挥精准！成功化解【熊怪闪电链】，全团士气大振！`，顶栏图鉴由 `23/81` 跃升至 **`24/81`** 并弹出 `艾泽拉斯金牌讲本团长：实战机制全精通` 通知。
   - 战斗中点击顶部 DBM 倒计时胶囊 `火+水双图腾（先火后水牢）` 正常暂停并展开复习黑板，点「复习完毕」无缝返回战斗。
4. **Save v9 刷新重载持久化**：
   - 确认 `PUT /api/saves/slot-3` 返回 `200 OK`；执行 `page.reload()` 后点击续档，`图鉴 24/81`、`实战机制精讲黑板（已学 2/4）`、`已学会` 徽标与 `重置本王教学` 按钮全部完整复原。
5. **零错误与肉眼复查修复**：
   - Pass 12A + 12B 全程 **0 Console Errors / 0 PageErrors / 0 Failed HTTP Requests / 0 Broken Images**。
   - 截图目视复查发现弹窗顶部绿色胶囊在 `<GraduationCap />` 旁重复渲染了 Unicode 表情 `🎓`/`📖`，已于同轮直接清理并复跑全量构建。
