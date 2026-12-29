# QA 验收报告：QA-0004 — v4 绘卷级全画幅视觉革命（52 张定制原画 + 17 位独立立绘 + 5 张手绘副本地图 + 38 卡片画册）

- **验收日期**：2026-12-29
- **验收目标**：响应用户「不做纯文字游戏、多用生图来做」的明确方向，将全游戏升级为 **52 张定制暗黑奇幻风原画驱动**的高品质视觉体验，杜绝同职业撞脸与文字弹窗墙。
- **验收环境**：Windows 11 + PowerShell 5.1 / Node v24.22.3 / pnpm 12.4.1 / Hono `:3001` + Vite `:5173` / Chromium `1440×960`
- **验收结论**：**通过（L1 / L2 / L3 全链路 0 报错、0 坏图、0 断链、全视觉缺陷闭环修复）**

---

## 1. 定制原画资产清点（52 张，全部归档于 `apps/web/public/art/`）

| 类别 | 数量 | 文件清单与用途 |
| :--- | :---: | :--- |
| 9 位魔兽热门主播独立专属立绘 | 9 | `str-bangbanxian.jpg`、`str-maofeng.jpg`、`str-huaimuyang.jpg`、`str-yeluo.jpg`、`str-heihuanxi.jpg`、`str-erxi.jpg`、`str-xiayige.jpg`、`str-qingpingguo.jpg`、`str-laodao.jpg` |
| 8 位核心老战友独立专属立绘 | 8 | `mem-hengji.jpg`、`mem-yeyu.jpg`、`mem-jiduo.jpg`、`mem-guituizhi.jpg`、`mem-wudi.jpg`、`mem-anhor.jpg`、`mem-bate.jpg`、`mem-beiduofen.jpg` |
| 5 张 16:9 俯视手绘副本战场地图 | 5 | `arena-frost.jpg`（深穴冰窟）、`arena-totem.jpg`（图腾密林）、`arena-shadow.jpg`（暗影牢狱）、`arena-thorns.jpg`（荆棘议会）、`arena-wildking.jpg`（荒野峰顶） |
| 8 张 16:9 绘卷级剧情/跑尸/庆功 CG | 8 | `cg-spirit-healer.jpg`（灵魂医者跑尸）、`cg-tent-888.jpg`（888 豪华大帐篷）、`cg-meeting-stone.jpg`（集合石盲盒）、`cg-bonfire-toast.jpg`（全团篝火举杯）、`cg-nga-tavern.jpg`（NGA 酒馆布告栏）、`cg-streamer-mic.jpg`（主播连麦舞台）、`cg-raid-victory.jpg`（首杀庆典结局）、`cg-supplies-goblin.jpg`（地精补给车） |
| 手绘技能图标与既有基础原画 | 22 | `icon-cmd-beacon.jpg`（世界光柱技能图标）+ 标题图/营地全景/紫光宝箱/5 大首领/4 狗团出身/9 基础职业立绘 |

---

## 2. L1 & L2 自动化校验结果

- `pnpm check:ai`：PASS（0 警告，全量相对链接完整）
- `pnpm validate:data`：PASS（职业 9 \| 词条 29 \| 团员 41 \| 事件 26 \| 首领 5 \| 物品 14 \| 掉落表 5 \| 图鉴 38）
- `pnpm typecheck`：PASS（4/4 workspace 包零错误）
- `pnpm test`：PASS（4 测试文件 / 18 项测试通过，5 大首领蒙特卡洛认真指挥 100% 通关 vs 挂机 0% 通关）
- `pnpm build`：PASS（Vite 手动分包 `2.14s` 零体积告警）

---

## 3. L3 真实浏览器 4 轮视觉审阅与缺陷闭环（`1440×960`）

全程 `console.error = 0`、`pageerror = 0`、HTTP `>= 400` 请求 = `0`、坏图 = `0`：

1. **Pass V1 — 酒馆 9 主播独立立绘点将台**：
   - 审阅发现 `青苹果 老牛哥`（ID 为 `str_pingguoniu`）与 `安霍尔`（ID 为 `mem_anhuoer`）因键名差异回落至职业图；立即在 `apps/web/src/data/art.ts` 修正映射，并在 Pass V2 复验确认 **9/9 主播独立立绘与 10/10 首发阵容头像全部唯一无撞脸**。
2. **Pass V2 — 营地全画幅剧情 CG 弹窗 & 38 卡片手绘图鉴画册**：
   - 营地底部 YY 频道 3/3 头像、篝火事件 16:9 CG 横幅 + 发言人立绘徽章、成就缩略图弹窗均零报错渲染。
   - **视觉缺陷捕捉与修复**：首轮实拍发现 `CodexModal` 因直接将 `grid` 设为 `flex-1 overflow-y-auto` 导致多行画册卡片底部被垂直压缩裁切；改为独立 `min-h-0 flex-1 overflow-y-auto` 外层滚动容器包裹内层 `grid` 后，Pass V3 复验 17 张卡片完整展开无裁切。
3. **Pass V3 — 16:9 手绘冰窟俯视战场 + 暴雪 5 格手绘技能动作条 + Boss 读条切入**：
   - 核实 `/art/arena-frost.jpg` 完整渲染在 `512.8px × 288.45px`（精确 16:9）HiDPI 画布上，Boss 读条立绘切入横幅（`⚠ 白霜猛击` + 锥形红圈 + `[1] 喊换T` 金色高亮发光图标）、5/5 暴雪风技能图标与点击画布插 `★ 世界光柱` 全部完美呈现。
   - 审阅发现画布角色长台词气泡略有溢框，随即在 `RaidArenaCanvas.tsx` 加入 `14` 字智能省略裁切确保文字严格内嵌金色圆角边框。
4. **Pass V4 — 战中 CG、史诗紫装图标、NGA 酒馆 & 篝火庆功复盘**：
   - 核实战中突发事件 `/art/cg-streamer-mic.jpg`、开箱后中标团员独立立绘与手绘装备图标、NGA 回复头像（4/4 独立立绘）。
   - 针对复盘页左右两栏恰好同用酒馆 CG 及代币/合剂沿用宝箱图标的 2 处细节，立即优化 `WeekSummaryView.tsx` 去重（左酒馆 + 右篝火举杯）与 `art.ts` 消耗品/代币专属图标映射并完成复拍确认。
