# TASK-0003：从零起家四幕成长、世界频道抽卡招募与三路线现实抉择

- **关联规格**：[03-zero-to-hero-gacha-campaign.md](../design/03-zero-to-hero-gacha-campaign.md)
- **状态**：已完成（详见 [QA-0010](../qa/QA-0010-zero-to-hero-gacha-and-routes.md)）

## 范围与写边界
1. **Data & Schema（`packages/shared` + `data/`）**：
   - 升级 `schema.ts`（`rarity`、`isPlayerAvatar`、`raidSize: 5|10|20|25`、`storyAct`、`routeTag`）与 `save-schema.ts`（`Save v10`）。
   - 扩容 `data/members.json` 至 **48 人**（含玩家本人 `mem_player_leader` + 6 位 N 卡菜鸟 + 全员稀有度）；
   - 扩容 `data/bosses.json` 新增 **4 座经典 5 人小本首领**（总计 **27 首领 / 108 完整教学机制**），补齐对应 `items.json` / `loot-tables.json`；
   - 扩容 `data/events.json`（三路线专属事件 + 5人本萌新事件，总计 51+ 事件）与 `data/codex.json`（新增 9 张，总计 90 幅图鉴）。
2. **Core（`packages/core`）**：
   - 新增 `packages/core/src/gacha.ts`（3 大世界频道卡池抽卡、保底、升星、菜鸟逆袭特训、3 路线规则与幕次推进）；
   - 升级 `save.ts`（`v9 → v10` 无损迁移）、`campaign.ts`（5人/10人/20-25人队伍评估、路线影响与 6 结局判定）、`raid-engine.ts`（5人本数值适配、玩家化身动态同步、星级与特训战力生效）。
3. **Web UI（`apps/web`）**：
   - 新增 `PrologueView.tsx`、`TavernGachaModal.tsx`、`RouteChoiceModal.tsx`；
   - 升级 `CharacterCreateView.tsx`、`TopHudBar.tsx`、`PrepPhaseView.tsx`、`MemberInspectModal.tsx`、`WorldMapModal.tsx`、`App.tsx` 与 `useGameStore.ts`。

## 验收标准（Definition of Done）
- `pnpm check:ai`、`pnpm validate:data`、`pnpm typecheck`、`pnpm build` 零报错；
- `pnpm test` 全部通过（含 27 首领全部 100% 认真指挥 vs 0% 挂机蒙特卡洛平衡、抽卡保底/升星/特训、3 路线分岔与 6 结局、Save v1→v10 无损迁移）；
- 真实浏览器实测 `1440×960` 完整走通「被黑心团长坑惨序章 → 选出身 1 人起步 → 酒馆五连抽卡翻牌 → 5人小本实战（含教学黑板）→ 菜鸟特训 → 路线三选一 → Save v10 刷新重载」全程 0 报错 / 0 破图。
