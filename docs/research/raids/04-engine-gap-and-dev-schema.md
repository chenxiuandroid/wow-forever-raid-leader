# 面向本项目引擎的 100% 战斗复原架构升级规格（Gap Analysis & Target Schema）

> **关联代码**：`packages/shared/src/schema.ts`、`packages/core/src/raid-engine.ts`、`data/bosses.json`、`apps/web/src/components/DynamicTacticalCanvas.tsx`  
> **目标**：把本目录经多源核验的 **23 个真实首领战斗流程**（见 [README.md](README.md)），无损映射为数据驱动、确定性可单测、零硬编码分支的 **Raid Engine v2** 架构，真正实现“100% 完整复原战斗流程”。

---

## 1. 现状引擎与真实战斗流程的差距审计（Gap Analysis）

### 1.1 现行 `data/bosses.json`（5 首领）真实度逐项体检

| 现有首领 ID | 当前实现（v1 简化模型） | 与无限服真实战斗流程的关键差距 | 复原必须补齐的机制 |
| :--- | :--- | :--- | :--- |
| `boss_barrow_chillhowl`<br>（BD-01 寒嚎） | 4 个独立定周期技能；**存在伪造技能「冰窟咆哮（小怪读条）」** | ① 寒嚎**无任何小怪**；<br>② 白霜严寒应为 **永久不可清除**（+2%/层，换 T 是轮流摊层而非清零）；<br>③ 寒冷风暴为 **10 秒拉人引导 → 第 11 秒 20 码秒杀重击 → 留永久冰面并沿墙拖走 30–50 码** | 删除假小怪；实现**永久坦克叠层**、**持续拉扯位移 + 20 码距离判定**、**永久冰面 + 坦克带位** |
| `boss_barrow_tangleclaw`<br>（BD-02 长者纠爪） | 把四系图腾拆成了 3 个定周期事件，无独立血条图腾实体，无 30% 阶段 | ① 0:15 起每 45s 随机召唤 **4 选 2 图腾（每根 ~19.5k 血）**且**免疫 AOE、DoT 与流血，必须纯直伤单体转火**；<br>② **打水图腾不破水牢**，必须单点打破 ~3.5k 血水牢气泡救人；<br>③ **30% 血量「图腾复苏」**同时招 4 图腾且回满旧图腾血量 | 实现**独立可攻击召唤实体（`aoeAndDotImmune` 标记）**、**被困单位实体（水牢）**、**30% 血量阈值阶段与残余实体回满** |
| `boss_barrow_sonia`<br>（BD-08 索尼娅） | 4 个定周期技能循环，无白天/黑夜切换，无本体 99% 减伤与法反机制 | ① 本体约 **~64 万血**（非 100 万），**75% / 50% / 25% 血量触发 22 秒黑夜**（第 1 轮 1 道激光、第 2 轮起 2 道激光 + 6 秒定身紫陷阱）；<br>② 白天每 ~20s 暗影飞刀降 **95% 护甲 14 秒**且可由**萨满根基图腾直接吸收**；<br>③ **20% P3 复仇化身（~18.4 万血）**让本体获 **99% 减伤** + 化身周期开 **3 秒「法术斗篷（Spell Mantle）」法反** + 每 5 秒刷无敌小影 + 击杀化身昏迷本体 10 秒 | 实现 **HP% 多阶段状态机**、**根基图腾反制标签**、**本体 99% 减伤锁**、**3 秒法术斗篷法反（停法系输出指令）**、**击杀召唤物触发 Boss 10s 易伤昏迷** |
| `boss_hyjal_thorns_council`<br>（HS-11 荆棘议会） | 单 Boss 血条 + 4 个周期技能；**把贝林与森达里尔的技能写反了** | ① 真实为 **4 个独立实体共享血条**且须**4T 隔离 >20 码**；<br>② **贝林·灰叶**才是野德（猫/熊 30s 切换、猛虎之怒宁神、熊结束 10s 易伤）；**长者森达里尔**才是 40 码飓风 + 树皮(-75%) + 树人；<br>③ 梅芙除了必断宁静，还有**回春术（需进攻驱散）**与群体虫群（-25% 命中） | 修正技能归属；实现**多首领共享血条**、**实体间距距离惩罚（<20 码光环狂暴）**、**单目标 75% 树皮切目标**、**进攻驱散 / 宁神** |
| `boss_hyjal_wild_king`<br>（HS-13 荒野之王） | 4 个泛化定周期技能（含非真实的“远古复苏回血咆哮”） | 真实为全游最华丽的多阶段 Boss：**P1 每 30 秒切换渡鸦/雷霆蜥蜴/蜘蛛三形态** + **85% 永久梦境陨落** + **65% 每 8 秒出触碰即炸荒野之灵** + **45% 15 秒转阶段进入野性形态 + 每 10 秒刷 3 滩踩中回 Boss 血的「同化」绿池** | 完全按真实状态机重构：形态轮换计时器、双血量永久光环激活、移动追踪自爆球、踩池回血机制、主 T 孤岛位防闪电链 |

### 1.2 现有引擎（v1）结构性上限清单
当前 `packages/shared/src/schema.ts` 与 `packages/core/src/raid-engine.ts` 仅支持：
- 单一 Boss 血条、单阶段（无 HP%/蓝量%/计时器转阶段）；
- 仅 `intervalSec` 固定周期触发的 4 个技能；
- 仅 `10 | 20` 人规模（不支持 40 人奥妮克希亚，若后续需模拟 40 人需扩展或支持 20 人弹性视图/分队抽象）；
- 仅 5 个团长命令（缺少**驱散/先跑再驱、进攻驱散/宁神、减速风筝、轮流分摊、法系停手、治疗友方目标**等核心团本指令）；
- 无动态地面池（永久水晶/蘑菇/绿水/黑洞）、无独立实体（图腾/茧/荆棘/小怪/多王）、无特殊胜利条件（10% 逃跑/清醒、40% 鬼魂过关）。

---

## 2. 覆盖全部 23 首领的 14 类通用战斗引擎原语（Combat Primitives）

只要在 `packages/core/src/raid-engine.ts` 中以**纯数据驱动方式**落地以下 **14 个正交原语**，即可 **100% 复原全部 23 个首领（深穴 9 + 海加尔峰 13 + 黑龙 1）的完整战斗流程**，无需为任何 Boss 写散落的 `if (bossId === ...)` 硬编码：

| 编号 | 原语名称 | 核心引擎行为 | 覆盖首领实例（23 王全映射） |
| :---: | :--- | :--- | :--- |
| **P01** | **多阶段状态机** (`PhaseMachine`) | 支持按 `hp_below`、`mana_full`、`timer_sec`、`ally_hp_full`、`entity_dead` 触发阶段切换、过场倒计时（如 15s 变身）与循环形态切换（如 30s 换形态） | BD-02(30%)、BD-08(75/50/25/20%)、BD-09(80/60/40/20%)、HS-04(30/20/10%)、HS-06(50/35%接力)、HS-07(75/50%)、HS-08(月光/月蚀/2:15奇点)、HS-09(白熊满血)、HS-10(15%狂暴)、HS-12(满蓝梦境)、HS-13(30s形态+85/65/45%)、ONY-01(65/40%) |
| **P02** | **多目标首领群** (`MultiBossEntities`) | 支持 `shared_hp`（共享血量）与 `separate_hp_linked_enrage`（独立血量，一死另一只 N 秒狂暴）、目标间距离惩罚（`<minDistYd` 狂暴/光环叠加）、单目标 75%/99% 减伤盾强制切目标 | BD-03(独立血10s狂暴)、BD-07(共享血<30码+300%)、HS-06(三王进出)、HS-07(人兽共享血+99%盾)、HS-11(4德鲁伊共享血+<20码惩罚+75%树皮) |
| **P03** | **可攻击召唤实体** (`SpawnedAdds`) | 拥有独立 HP、移速、目标类型（追踪最近/追踪 Boss/凝视随机/站桩）、属性标签：`aoeAndDotImmune`（免疫顺劈/DoT/流血须直伤单点）、`explodeOnDeath`（死亡自爆）、`healOnHit`（攻击回血）、`stunImmune`（免疫昏迷）、`freePlayerOnDeath`（打死解救被困队友）、`despawnWhenParentDies`（土图腾死小怪灭）、`healNearBossPctPerSec`（30码内每秒回10%血） | BD-02(四图腾19.5k+水牢3.5k+土元素)、BD-03(蛛网)、BD-04(腐化之泪)、BD-08(复仇化身184k+无敌小影)、BD-09(小鬼/卫士/猎犬)、HS-01(树人35.1k)、HS-02(恐魔+浓雾潜伏者)、HS-04(破碎之魂)、HS-06(部队)、HS-09(哨兵/猛禽/熊/双女猎手)、HS-11(树人)、HS-12(碾压荆棘25k)、HS-13(丝茧+荒野之灵)、ONY-01(龙人守卫470k+雏龙) |
| **P04** | **特殊起始血量与胜利条件** (`StartAndVictoryCondition`) | 支持 `startHpPct`（如卡斯里斯开场直接 **40% 血量**承接加拉里斯剧情）与 `boss_hp_zero` / `boss_hp_below_pct`（如歌木/尼苏斯 10% 过关）/ `secondary_entity_hp_below_pct`（加拉里斯鬼魂压至 40%） | BD-06(10%时停逃跑)、HS-03(鬼魂压至40%)、HS-04(**40%开场**)、HS-12(10%清醒喊话转友善) |
| **P05** | **坦克叠层 / 破甲 / 减疗 / 清仇恨** (`TankPressure`) | 区分 `permanentStack`（严寒不可消）、`timedDebuff`（暗影打击 -95% 甲、刺穿 -75% 甲、重度撕裂 -50% 治疗）、`threatWipe`（水晶破坏者/悲哀之击/恶魔变身落地/充能射击/火球）、`mustFaceWall`（背墙防击飞） | BD-01、BD-03、BD-05、BD-07、BD-08、HS-02、HS-03、HS-04、HS-05、HS-06、HS-07、HS-08、HS-09、HS-10、HS-11、HS-12、HS-13、ONY-01 |
| **P06** | **地面持久池与场地压缩** (`GroundZones`) | 永久或限时区域（冰面/紫水晶/红蘑菇/邪能火/暗影池/冰冻陷阱/沸水/同化绿池/熔岩裂缝），支持效果：`damageTick`、`slow`、`reapplyDebuff`、`cleanseDebuffAndConsume`（踩绿水消力量过载）、`healBossForDamageDealt`（同化绿池回血）、`boilAfterUse`（洗瘴气变沸水）、`arenaFillSoftEnrage`（铺满率>85%全团崩盘） | BD-01、BD-04、BD-05、BD-06、BD-07、BD-08、BD-09、HS-03、HS-05、HS-06、HS-08、HS-10、HS-13、ONY-01 |
| **P07** | **驱散策略与延迟排边驱散** (`DispelRules`) | 区分 `magic | curse | disease | poison`；支持 **常规秒驱**（根须/受折磨心智/毁灭诅咒/邪能薪火/恐惧/恶毒/棱彩苦痛）与 **危险延迟驱散**（`dropHazardOnDispel` / `aoeExplodeOnDispel`：必须先执行“出人群/跑边”再驱散！） | BD-03、BD-09(厄运标记)、HS-01(根须+天堂之怒)、HS-04(12s不驱心控)、HS-05(真菌病驱散长蘑菇)、HS-06、HS-07(不驱即死)、HS-08(月之/幽影印记驱散留星/黑洞)、HS-09(四系全驱)、HS-11、HS-13 |
| **P08** | **进攻驱散 / 宁神 / 打断锁死** (`InterruptAndPurge`) | 区分 `interruptible`（漏断全团沉默 6s / 回血 10% / 扣友方血）与 `offensivePurge`（梅芙回春术）与 `tranquilizeEnrage`（贝林猛虎之怒 +30% 伤） | BD-09(小鬼打断)、HS-04(尖啸必断)、HS-09(猛禽衰弱必断)、HS-11(宁静必断 + 宁神猛虎 + 净化回春)、ONY-01(中龙冲击新星) |
| **P09** | **分组轮流分摊 / 挡球** (`SoakGroups`) | 轨道光球多充能穿透吸收 + 吃球叠 30s 500% 易伤（歌木），或 25 码正面顺劈分摊 + 叠 50% 易伤（翁布里诺斯），需要 A/B 两组严格轮换 | BD-06(4层奥术宝珠)、BD-09(地狱火斩) |
| **P10** | **位移推拉 / 悬崖即死 / 直线吐息** (`SpatialForces`) | 向心强拉 + 距离秒杀（寒嚎 20 码、阿娜拉奇点）、定向强风推向无墙悬崖即死（静风）、全场地横扫换边（歌木无情推进）、头至尾直线横穿吐息（奥妮克希亚深呼吸）、折返飞旋风（敏德雷尔） | BD-01、BD-06、HS-08、HS-09、HS-10、ONY-01 |
| **P11** | **凝视风筝与最远距离引诱** (`FixateAndBait`) | 不可嘲讽单位凝视随机人须挂减速画圈风筝（卡利斯、荒野之灵），或锁定**距离最远玩家**（拉弗斯魅惑、尼苏斯翡翠闪电）可用“指定沙包站远”逃课 | BD-03、BD-07、HS-12、HS-13 |
| **P12** | **友方治疗 / 友方控心 / 增伤窗口** (`SpecialTargets`) | ① 治疗友方 NPC 至 100% 转阶段 + 友方周期帮控 Boss 施加易伤（阿拉罗晶化 +25% 火伤）；<br>② 队友被魅惑须先控再用直伤压到 50% 解控且严禁 DoT（拉弗斯）；<br>③ 机制结束触发 Boss 昏迷易伤爆发窗（索尼娅 10s、贝林熊结束 10s +25%、尼苏斯无梦之醒 10s +100%） | BD-07、BD-08、HS-09、HS-11、HS-12 |
| **P13** | **职业专属反制与停手规则** (`ClassCountersAndStopCast`) | ① **法术反射**（化身开盾法系必停手）；<br>② **荆棘反伤**（残血近战必停刀）；<br>③ **萨满图腾神技**（根基图腾吞索尼娅飞刀 / 吞荒野之王闪电链；战栗图腾破渡鸦/黑龙恐惧；清毒图腾解毒雨/恶毒） | BD-08(根基+法反)、HS-01(荆棘停刀)、HS-13(根基+战栗+清毒)、ONY-01(战栗/防恐结界) |
| **P14** | **特殊资源狂欢与软惩罚** (`ResourceAndProximityRules`) | ① 玩家高收益高风险 Buff（悲伤之井无限蓝+3%/层急速、尼苏斯+1000%回蓝+15%急速）；<br>② 近战无人惩戒（悲伤之井狂暴涌浪）；<br>③ 视距迷雾限制（老暮暗 23–30 码） | BD-04、HS-02、HS-12 |

---

## 3. 团长指挥指令系统升级设计（保持低门槛 + 支持全 23 王深度战术）

当前游戏底部有 5 个快捷键指令（`1` 换 T、`2` 分散标光柱、`3` 压大减伤、`4` 打断转火、`5` 安抚稳军心）。为既不让 UI 变臃肿、又能 **100% 精准对应全部 23 个首领的特殊机制**，推荐采用 **「5 常驻核心宏 + 3 上下文战术宏（按当前首领自动装配）」** 方案：

### 3.1 常驻 5 键（全首领通用，兼容现有一切手感与测试）
1. `[1] CALL_TAUNT_SWAP`：喊换 T / 嘲讽接怪 / 背墙带位
2. `[2] CALL_SPREAD_MARK`：标光柱 / 分散站位 / 集体平移换边（可按 Boss 机制切换为“中场集合”或“5/8/11码分散”）
3. `[3] CALL_DEFENSIVE`：喊压大减伤 / 盾墙 / 团减 / 战栗防恐
4. `[4] CALL_INTERRUPT_FOCUS`：喊打断链 / 单点秒图腾·破茧·破盾·转火小怪
5. `[5] CALL_RALLY_CALM`：安抚稳军心 / “过不了狗团包修”（清红温 + 唤回掉线 + 小幅回血）

### 3.2 新增 5 类战术子指令（按 Boss 自动点亮于 `Q / E / R` 三个情境战术槽）
- `CALL_DISPEL_CLEANSE`（`[Q]` 秒驱 / 排边驱散）：处理魔法/诅咒/疾病/中毒；面对「真菌病 / 厄运标记 / 月之印记」时变为 **「喊跑边后再驱散」**（早按反炸人群，跑到位再按完美排边！）。
- `CALL_SOAK_OR_BAIT`（`[E]` 分组分摊 / 挡球 / 踩池消层）：歌木 A/B 组轮挡奥术宝珠、翁布里诺斯轮吃地狱火斩、悲伤之井喊高层踩绿水、加拉里斯喊下非沸水洗瘴气。
- `CALL_KITE_CONTROL`（`[E]` 减速风筝 / 控杀魅惑）：卡利斯绕圈减速风筝、拉弗斯控住魅惑队友压至 50% 停手、老暮暗拉出 30 码外杀恐魔、荒野之灵风筝顺劈。
- `CALL_UTILITY_COUNTER`（`[R]` 职业绝活 / 停手转火）：萨满插根基吞飞刀或闪电链、猎人宁神猛虎之怒、萨牧进攻驱散回春、索尼娅化身法反喊法系停手、班达拉尔残血近战停刀。
- `CALL_BURST_OR_HEAL_ALLY`（`[R]` 全团爆发窗口 / 奶满友方）：敏德雷尔 P1 全力奶白熊阿拉罗 + P2 晶化爆发、尼苏斯 10 秒无梦之醒双倍爆发、索尼娅/贝林 10 秒昏迷易伤 RUSH、歌木/尼苏斯 10% 线前满血稳收。

---

## 4. 目标数据契约草案（`BossEncounterV2` Zod Schema）

未来升级 `packages/shared/src/schema.ts` 时，可直接采用如下向后兼容结构（保留 v1 `BossDef` 供旧测试迁移，新增 `BossEncounterV2`）：

```ts
export const RaidSizeV2Schema = z.union([z.literal(10), z.literal(20), z.literal(40)]);

export const VictoryConditionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('boss_hp_zero') }),
  z.object({ type: z.literal('boss_hp_below_pct'), pct: z.number().min(1).max(99), endQuote: z.string() }),
  z.object({ type: z.literal('secondary_entity_hp_below_pct'), entityId: z.string(), pct: z.number().min(1).max(99) }),
]);

export const PhaseTriggerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('hp_below_pct'), pct: z.number().min(1).max(100) }),
  z.object({ type: z.literal('timer_sec'), atSec: z.number().positive() }),
  z.object({ type: z.literal('mana_full') }),
  z.object({ type: z.literal('ally_hp_full'), entityId: z.string() }),
  z.object({ type: z.literal('entity_killed'), entityId: z.string() }),
  z.object({ type: z.literal('cycle_sec'), everySec: z.number().positive(), formOrder: z.array(z.string()).min(2) }),
]);

export const RaidCommandV2Schema = z.enum([
  'CALL_TAUNT_SWAP',
  'CALL_SPREAD_MARK',
  'CALL_DEFENSIVE',
  'CALL_INTERRUPT_FOCUS',
  'CALL_RALLY_CALM',
  'CALL_DISPEL_CLEANSE',
  'CALL_SOAK_OR_BAIT',
  'CALL_KITE_CONTROL',
  'CALL_UTILITY_COUNTER',
  'CALL_BURST_OR_HEAL_ALLY',
]);

export const AbilitySpecV2Schema = z.object({
  id: z.string().min(1),
  cnName: z.string().min(1),
  enName: z.string().min(1),
  phaseIds: z.array(z.string()).min(1),
  sourceEntityId: z.string().optional(),
  firstTriggerSec: z.number().nonnegative().optional(),
  intervalSec: z.number().positive().optional(),
  castSec: z.number().nonnegative().default(0),
  channelSec: z.number().nonnegative().default(0),
  school: z.enum(['physical', 'frost', 'fire', 'nature', 'shadow', 'arcane', 'mixed']),
  targetRule: z.enum([
    'active_tank', 'all_raid', 'random_players', 'ranged_players',
    'furthest_player', 'nearest_player', 'frontal_cone', 'self', 'ally_npc'
  ]),
  targetCount: z.number().int().positive().optional(),
  radiusYd: z.number().nonnegative().optional(),
  dispelType: z.enum(['none', 'magic', 'curse', 'disease', 'poison', 'enrage', 'offensive_magic']).default('none'),
  interruptible: z.boolean().default(false),
  leavesGroundZone: z.string().optional(),
  spawnsEntityId: z.string().optional(),
  recommendedCommand: RaidCommandV2Schema,
  mechanicsSummary: z.string().min(1),
});
```

---

## 5. 推荐分期开发落地路线（保持垂直切片与零回归）

1. **Sprint A（引擎原语奠基 + 修复现有 5 首领 100% 还原）**：
   - 在 `packages/core` 实现 `P01 多阶段状态机`、`P02 多首领实体`、`P03 独立召唤实体`、`P06 地面持久池`、`P13 职业反制/停手` 与 3 个情境指令槽；
   - 优先把已有 5 首领（寒嚎、长者纠爪、索尼娅、荆棘议会、荒野之王）100% 按真实规格重写，修复寒嚎假小怪与荆棘议会技能错位，并补齐蒙特卡洛测试。
2. **Sprint B（完整《深穴》9 首领全通 + 守望者胸针开门 + 隐藏老九）**：
   - 接入 BD-03 蜘蛛双子、BD-04 悲伤之井、BD-05 阿梅斯拉克斯、BD-06 歌木（10% 时停胜利）、BD-07 拉弗斯双子、BD-09 隐藏老九翁布里诺斯（复活索尼娅尸体触发）；
   - 周循环实装「前 5 王凑碎片 + 守望者声望尊敬做胸针 / 花天价找人代开门」真实玩法闭环。
3. **Sprint C（完整《海加尔峰》13 首领非线性三支路 + 橙杖史诗链）**：
   - 实装山脚门神班达拉尔 → 玩家自由规划左/中/右三支路开荒顺序（周 CD 分周推进！）→ 终局三王（含尼苏斯 10% 清醒与橙杖《塔德拉米尔》公会协作事件线）。
4. **Sprint D（《奥妮克希亚的巢穴》40 人盛典 + T1 六件套 5 人本净化）**：
   - 实装龙火护符查门票事件、P2 精英龙人守卫与直线深呼吸、P3 防恐链与熔岩裂缝，以及 T1 代币→5 人本净化（黑上/通灵/斯坦索姆/厄运/塑造者之台）成长闭环。
