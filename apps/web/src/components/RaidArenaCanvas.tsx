import { useEffect, useRef, useState } from 'react';
import { RAID_COMMAND_SPECS, type RaidEncounterState } from '@wow-rl/core';
import {
  getArenaMapUrl,
  getBossArtUrl,
  getMemberPortraitById,
} from '../data/art';

interface RaidArenaCanvasProps {
  encounter: RaidEncounterState;
  onDropBeacon: (x: number, y: number) => void;
  onMarkSkull: (x: number, y: number) => void;
  onRescueUnit: (memberId: string) => void;
}

interface VisualUnit {
  x: number;
  y: number;
}

interface Projectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number;
  speed: number;
  color: string;
  kind: 'bolt' | 'arrow' | 'heal' | 'snowball' | 'slash';
}

interface ImpactRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface DamageNumber {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  crit: boolean;
  alpha: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

// 核心模拟坐标空间为 480×240，画布采用 16:9 (480×270) 完美呈现 5 张手绘俯视副本地图
const ENGINE_W = 480;
const ENGINE_H = 240;
const LOGICAL_W = 480;
const LOGICAL_H = 270;
const SCALE_Y = LOGICAL_H / ENGINE_H;

const imageCache = new Map<string, HTMLImageElement>();
function getCachedImage(url: string): HTMLImageElement | null {
  let img = imageCache.get(url);
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.src = url;
    imageCache.set(url, img);
  }
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * 60FPS HTML5 Canvas 2D 绘卷级实时动画团本战场：
 * - 5 张定制手绘俯视副本地图作真实地表（深穴冰窟 / 图腾密林 / 暗影牢狱 / 荆棘议会 / 荒野峰顶）
 * - 17 位独立手绘角色立绘圆章 + 9 职业立绘平滑跑位、飞弹、绿色治疗弧光与爆裂受击波纹
 * - 连续动态伤害暴击跳字 + Boss 读条立绘切入（Cut-In）横幅
 * - 直接点击手绘战场任意位置插 ★ 世界光柱指引走位，微震屏打击反馈拉满
 */
export function RaidArenaCanvas({
  encounter,
  onDropBeacon,
  onMarkSkull,
  onRescueUnit,
}: RaidArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const encRef = useRef<RaidEncounterState>(encounter);
  const [tapTool, setTapTool] = useState<'smart' | 'beacon' | 'skull'>('smart');
  encRef.current = encounter;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const unitPos = new Map<string, VisualUnit>();
    const projectiles: Projectile[] = [];
    const impacts: ImpactRing[] = [];
    const dmgNumbers: DamageNumber[] = [];
    const ambients: AmbientParticle[] = Array.from({ length: 36 }, (_, i) => ({
      x: (i * 73) % LOGICAL_W,
      y: (i * 43) % LOGICAL_H,
      vx: ((i % 5) - 2) * 5,
      vy: 9 + (i % 4) * 7,
      r: 1.2 + (i % 3) * 0.9,
      alpha: 0.28 + (i % 4) * 0.14,
    }));

    let rafId = 0;
    let lastTs = performance.now();
    let fxClock = 0;
    let projCooldown = 0;
    let dmgPopCooldown = 0;

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      fxClock += dt;

      const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
      if (canvas.width !== LOGICAL_W * dpr || canvas.height !== LOGICAL_H * dpr) {
        canvas.width = LOGICAL_W * dpr;
        canvas.height = LOGICAL_H * dpr;
      }

      const enc = encRef.current;
      const arena = enc.arenaStyle;
      const activeCast = enc.mechanics.find((m) => m.castingRemainingSec > 0 && !m.countered);

      ctx.save();
      ctx.scale(dpr, dpr);

      // 微震屏打击反馈
      if (enc.screenShakeSec > 0) {
        const mag = Math.min(4.8, enc.screenShakeSec * 9.5);
        ctx.translate(Math.sin(fxClock * 72) * mag, Math.cos(fxClock * 88) * mag);
      }

      const palette =
        arena === 'frost_cave'
          ? { c0: '#162d47', c1: '#070e17', accent: '#38bdf8', part: '#e0f2fe' }
          : arena === 'totem_grove'
            ? { c0: '#2d2111', c1: '#0d0905', accent: '#f59e0b', part: '#fed7aa' }
            : arena === 'shadow_prison'
              ? { c0: '#28123b', c1: '#09050f', accent: '#c084fc', part: '#e9d5ff' }
              : arena === 'wild_summit'
                ? { c0: '#31230c', c1: '#0c0904', accent: '#fbbf24', part: '#fef08a' }
                : { c0: '#102f22', c1: '#06110c', accent: '#34d399', part: '#a7f3d0' };

      // 1. 手绘俯视副本地图底图（16:9 全铺）+ 战术对比度暗角
      const mapImg = getCachedImage(getArenaMapUrl(arena));
      if (mapImg) {
        ctx.drawImage(mapImg, 0, 0, LOGICAL_W, LOGICAL_H);
        const vig = ctx.createRadialGradient(
          LOGICAL_W / 2,
          LOGICAL_H / 2,
          75,
          LOGICAL_W / 2,
          LOGICAL_H / 2,
          290,
        );
        vig.addColorStop(0, 'rgba(6, 10, 18, 0.16)');
        vig.addColorStop(1, 'rgba(4, 7, 14, 0.56)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else {
        const grad = ctx.createRadialGradient(240, 130, 14, 240, 135, 260);
        grad.addColorStop(0, palette.c0);
        grad.addColorStop(1, palette.c1);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // 2. 环境氛围粒子（飘雪 / 火星 / 暗影雾 / 翡翠落叶 / 金色风暴 + 特定首领专属场地视觉特效）
      for (const p of ambients) {
        p.x = (p.x + p.vx * dt + LOGICAL_W) % LOGICAL_W;
        p.y = (p.y + (arena === 'shadow_prison' ? -p.vy : p.vy) * dt + LOGICAL_H) % LOGICAL_H;
        ctx.fillStyle = palette.part;
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 首领专属环境地标特效：阿梅斯拉克斯紫水晶簇 / 歌木四隅奥术镜像 / 追踪者静风悬崖狂风
      if (enc.bossId === 'boss_barrow_amethrax') {
        const crystals = [
          [78, 70],
          [402, 70],
          [62, 162],
          [418, 162],
          [148, 224],
          [332, 224],
        ] as const;
        for (const [cx, cy] of crystals) {
          const glow = 0.5 + Math.sin(fxClock * 4 + cx) * 0.25;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = `rgba(192, 132, 252, ${glow})`;
          ctx.strokeStyle = '#e9d5ff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(8, 0);
          ctx.lineTo(0, 11);
          ctx.lineTo(-8, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      } else if (enc.bossId === 'boss_barrow_songwood') {
        const mirages = [
          [82, 72],
          [398, 72],
          [82, 206],
          [398, 206],
        ] as const;
        for (const [mx, my] of mirages) {
          const blink = 0.32 + Math.sin(fxClock * 5 + mx) * 0.18;
          ctx.save();
          ctx.strokeStyle = `rgba(125, 211, 252, ${blink + 0.3})`;
          ctx.fillStyle = `rgba(56, 189, 248, ${blink})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(mx, my, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.font = 'bold 8.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('镜像', mx, my + 3);
          ctx.restore();
        }
      } else if (enc.bossId === 'boss_hyjal_stillwind') {
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.25)';
        ctx.lineWidth = 1.5;
        for (let w = 0; w < 6; w++) {
          const wy = 34 + w * 42;
          const wx = ((fxClock * 110 + w * 77) % (LOGICAL_W + 90)) - 90;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 68, wy - 6);
          ctx.stroke();
        }
        ctx.restore();
      } else if (enc.bossId === 'boss_hyjal_decay_ancient') {
        // 腐朽古树：翠绿迷宫外缘永久红蘑菇圈
        const shrooms = [
          [76, 80],
          [406, 86],
          [64, 182],
          [416, 178],
          [144, 232],
          [338, 230],
        ] as const;
        for (const [sx, sy] of shrooms) {
          ctx.save();
          ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy, 8.5, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(sx - 2.5, sy, 5, 5);
          ctx.restore();
        }
      }

      const bossX = 240;
      const bossY = 108 * SCALE_Y;

      // 3. 全团减伤金色圣光护盾穹顶 & 嗜血狂暴烈焰全屏边光
      if (enc.bloodlustSec > 0) {
        const lustGlow = 0.25 + Math.sin(fxClock * 10) * 0.14;
        ctx.save();
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.55 + lustGlow})`;
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, LOGICAL_W - 8, LOGICAL_H - 8);
        ctx.restore();
      }
      if (enc.defensiveBuffSec > 0) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.ellipse(240, 135, 206, 98, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Boss 动态技能区域预警光效
      if (activeCast) {
        const pulse = 0.55 + Math.sin(fxClock * 11) * 0.35;
        if (activeCast.zoneType === 'tank_cone') {
          ctx.save();
          ctx.fillStyle = `rgba(239, 68, 68, ${0.24 + pulse * 0.18})`;
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(bossX, bossY);
          ctx.arc(bossX, bossY, 96, -Math.PI * 0.78, -Math.PI * 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (activeCast.zoneType === 'raid_aoe') {
          const r =
            46 +
            (1 - activeCast.castingRemainingSec / Math.max(0.1, activeCast.castDurationSec)) * 96;
          ctx.save();
          ctx.strokeStyle = '#7dd3fc';
          ctx.fillStyle = `rgba(56, 189, 248, ${0.14 + pulse * 0.14})`;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(bossX, bossY, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (activeCast.zoneType === 'cyclone_zone') {
          ctx.save();
          ctx.translate(240, 186 * SCALE_Y);
          ctx.rotate(fxClock * 3.8);
          ctx.strokeStyle = '#6ee7b7';
          ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 62, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let a = 0; a < 4; a++) {
            ctx.beginPath();
            ctx.arc(0, 0, 18 + a * 12, a * 1.4, a * 1.4 + 2.1);
            ctx.stroke();
          }
          ctx.restore();
        } else if (activeCast.zoneType === 'totem_spawn') {
          const drawTotem = (tx: number, ty: number, color: string, label: string) => {
            ctx.save();
            ctx.fillStyle = `${color}55`;
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(tx, ty, 20 + pulse * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(label, tx, ty + 4);
            ctx.restore();
          };
          drawTotem(116, 128, '#fb923c', '🔥火图腾');
          drawTotem(364, 128, '#38bdf8', '💧水牢');
        } else if (activeCast.zoneType === 'heal_channel') {
          ctx.save();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 4.5 + pulse * 2;
          ctx.setLineDash([8, 4]);
          ctx.beginPath();
          ctx.moveTo(312, bossY);
          ctx.lineTo(bossX, bossY);
          ctx.stroke();
          ctx.restore();
        } else if (activeCast.zoneType === 'deep_breath') {
          // 奥妮克希亚深呼吸：横扫全场的熔岩龙息火廊！
          const sweep = 1 - activeCast.castingRemainingSec / Math.max(0.1, activeCast.castDurationSec);
          const bx1 = 40 + sweep * 400;
          ctx.save();
          const fireGrad = ctx.createLinearGradient(0, bossY - 40, 0, bossY + 50);
          fireGrad.addColorStop(0, 'rgba(249, 115, 22, 0.08)');
          fireGrad.addColorStop(0.5, `rgba(239, 68, 68, ${0.35 + pulse * 0.22})`);
          fireGrad.addColorStop(1, 'rgba(250, 204, 21, 0.12)');
          ctx.fillStyle = fireGrad;
          ctx.fillRect(20, bossY - 32, Math.max(80, bx1), 64);
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(20, bossY - 32, Math.max(80, bx1), 64);
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🔥 深呼吸龙息火廊（快横向贴边！）', 240, bossY + 4);
          ctx.restore();
        } else if (activeCast.zoneType === 'dream_window') {
          ctx.save();
          ctx.strokeStyle = '#34d399';
          ctx.fillStyle = `rgba(16, 185, 129, ${0.14 + pulse * 0.16})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(bossX, bossY, 58 + pulse * 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (activeCast.zoneType === 'add_spawn') {
          for (const ax of [78, 402]) {
            ctx.save();
            ctx.fillStyle = 'rgba(185, 28, 28, 0.6)';
            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(ax, 114, 15 + pulse * 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fee2e2';
            ctx.font = 'bold 9.5px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('小怪', ax, 118);
            ctx.restore();
          }
        }
      }

      // 5. 玩家点击插入的世界光柱（★ 黄金光柱 + 顶部防遮挡胶囊）
      if (enc.beaconSec > 0) {
        const bx = enc.beaconX;
        const by = enc.beaconY * SCALE_Y;
        ctx.save();
        const beamGrad = ctx.createLinearGradient(bx, by - 108, bx, by + 12);
        beamGrad.addColorStop(0, 'rgba(250, 204, 21, 0)');
        beamGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.28)');
        beamGrad.addColorStop(1, 'rgba(250, 204, 21, 0.72)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(bx - 12, by - 108, 24, 115);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(bx, by, 19 + Math.sin(fxClock * 7) * 2.5, 9.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        const label = '★ 世界光柱';
        ctx.font = 'bold 9.5px sans-serif';
        const lw = ctx.measureText(label).width + 12;
        const ly = Math.max(18, by - 36);
        ctx.fillStyle = 'rgba(20, 15, 6, 0.9)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(bx - lw / 2, ly - 10, lw, 16, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(label, bx, ly + 1.5);
        ctx.restore();
      }

      // 5B. 玩家点击图腾/小怪/危急目标挂上的 💀 骷髅集火标！
      if (enc.skullMarkSec > 0) {
        const sx = enc.skullMarkX;
        const sy = enc.skullMarkY * SCALE_Y;
        const ringR = 16 + Math.sin(fxClock * 12) * 3;
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(sx - 28, sy - 34, 56, 16, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💀 集火目标', sx, sy - 23);
        ctx.restore();
      }

      // 6. 持续生成战斗弹道、斩击弧光、绿色治疗光束与视觉伤害暴击跳字
      if (enc.status === 'running') {
        projCooldown -= dt;
        dmgPopCooldown -= dt;
        const alive = enc.members.filter((u) => u.alive && !u.offline);

        if (projCooldown <= 0 && alive.length > 0) {
          projCooldown = enc.bloodlustSec > 0 ? 0.065 : 0.12;
          const actor = alive[Math.floor(Math.random() * alive.length)]!;
          const pos = unitPos.get(actor.memberId) ?? {
            x: actor.posX,
            y: actor.posY * SCALE_Y,
          };
          if (actor.role === 'healer') {
            const hurt = [...alive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            if (hurt) {
              const hpPos = unitPos.get(hurt.memberId) ?? {
                x: hurt.posX,
                y: hurt.posY * SCALE_Y,
              };
              projectiles.push({
                x: pos.x,
                y: pos.y,
                tx: hpPos.x,
                ty: hpPos.y,
                progress: 0,
                speed: 2.8,
                color: '#4ade80',
                kind: 'heal',
              });
            }
          } else if (actor.role === 'ranged') {
            projectiles.push({
              x: pos.x,
              y: pos.y,
              tx: bossX + (Math.random() - 0.5) * 20,
              ty: bossY + (Math.random() - 0.5) * 16,
              progress: 0,
              speed: 2.7,
              color: actor.colorHex,
              kind: actor.classId === 'hunter' ? 'arrow' : 'bolt',
            });
          } else {
            projectiles.push({
              x: pos.x,
              y: pos.y,
              tx: bossX,
              ty: bossY,
              progress: 0,
              speed: 4.5,
              color: actor.colorHex,
              kind: 'slash',
            });
          }

          if (activeCast && activeCast.zoneType === 'ranged_circles' && Math.random() < 0.45) {
            const rangedTarget = alive.find((u) => u.role === 'ranged' || u.role === 'healer');
            if (rangedTarget) {
              const rPos = unitPos.get(rangedTarget.memberId) ?? {
                x: rangedTarget.posX,
                y: rangedTarget.posY * SCALE_Y,
              };
              projectiles.push({
                x: bossX,
                y: bossY,
                tx: rPos.x,
                ty: rPos.y,
                progress: 0,
                speed: 1.4,
                color: '#bae6fd',
                kind: 'snowball',
              });
            }
          }
        }

        // 魔兽经典跳动伤害/暴击视觉数字
        if (dmgPopCooldown <= 0 && alive.length > 0) {
          dmgPopCooldown = 0.26;
          const dpsUnit = alive.find((u) => u.role !== 'healer') ?? alive[0]!;
          const crit = Math.random() < 0.32;
          const val = Math.round(
            Math.max(420, dpsUnit.currentDps * (crit ? 2.4 : 1.15) * (0.85 + Math.random() * 0.3)),
          );
          dmgNumbers.push({
            x: bossX + (Math.random() - 0.5) * 46,
            y: bossY - 14 + (Math.random() - 0.5) * 18,
            vy: crit ? -34 : -24,
            text: crit ? `${val}!` : `${val}`,
            color: crit ? '#fde047' : '#ffffff',
            crit,
            alpha: 1,
          });
        }
      }

      // 推进并渲染弹道与受击波纹
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i]!;
        pr.progress += dt * pr.speed;
        if (pr.progress >= 1) {
          if (pr.kind !== 'heal') {
            impacts.push({
              x: pr.tx,
              y: pr.ty,
              r: 4,
              maxR: pr.kind === 'snowball' ? 22 : 16,
              alpha: 0.85,
              color: pr.color,
            });
          }
          projectiles.splice(i, 1);
          continue;
        }
        const cx = pr.x + (pr.tx - pr.x) * pr.progress;
        const cy = pr.y + (pr.ty - pr.y) * pr.progress;

        ctx.save();
        if (pr.kind === 'heal') {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(pr.x, pr.y);
          ctx.quadraticCurveTo((pr.x + pr.tx) / 2, Math.min(pr.y, pr.ty) - 24, cx, cy);
          ctx.stroke();
        } else if (pr.kind === 'slash') {
          ctx.strokeStyle = pr.color;
          ctx.globalAlpha = 1 - pr.progress;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(pr.tx, pr.ty, 28, pr.progress * 2.2, pr.progress * 2.2 + 1.2);
          ctx.stroke();
        } else if (pr.kind === 'snowball') {
          ctx.fillStyle = '#e0f2fe';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = pr.color;
          ctx.shadowColor = pr.color;
          ctx.shadowBlur = 9;
          ctx.beginPath();
          ctx.arc(cx, cy, pr.kind === 'arrow' ? 2.8 : 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = impacts.length - 1; i >= 0; i--) {
        const im = impacts[i]!;
        im.r += dt * 48;
        im.alpha -= dt * 2.6;
        if (im.alpha <= 0 || im.r >= im.maxR) {
          impacts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = im.color;
        ctx.globalAlpha = Math.max(0, im.alpha);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(im.x, im.y, im.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Boss 实体与手绘头像大徽章（呼吸脉冲 + 读条进度环）
      const bossImg = getCachedImage(getBossArtUrl(enc.bossId));
      const breath = 1 + Math.sin(fxClock * 3.2) * 0.04;
      const drawBossMedallion = (bx: number, by: number, radius: number, label: string) => {
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(breath, breath);

        // 底座暗影
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath();
        ctx.ellipse(0, radius - 1, radius * 0.95, radius * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        if (bossImg) {
          ctx.drawImage(bossImg, -radius, -radius, radius * 2, radius * 2);
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
        }
        ctx.restore();

        ctx.strokeStyle = activeCast ? '#f87171' : palette.accent;
        ctx.lineWidth = activeCast ? 3.5 : 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();

        if (activeCast && activeCast.castDurationSec > 0) {
          const pct = 1 - activeCast.castingRemainingSec / activeCast.castDurationSec;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.arc(0, 0, radius + 5.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
          ctx.stroke();
        }

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.8;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText(label, 0, radius + 13);
        ctx.fillText(label, 0, radius + 13);
        ctx.restore();
      };

      if (enc.bossId === 'boss_hyjal_thorns_council') {
        drawBossMedallion(240, 96 * SCALE_Y, 24, '森达里尔');
        drawBossMedallion(168, 112 * SCALE_Y, 15, '树人王');
        drawBossMedallion(312, 112 * SCALE_Y, 15, '梅芙');
        drawBossMedallion(240, 186 * SCALE_Y, 16, '贝林·灰叶');
      } else if (enc.bossId === 'boss_barrow_spiders') {
        // 深穴 3 号蜘蛛双子：大蜘蛛阿拉克斯 + 绕圈追猎小蜘蛛卡利斯
        ctx.save();
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(192, bossY);
        ctx.lineTo(298, bossY + 6);
        ctx.stroke();
        ctx.restore();
        drawBossMedallion(192, bossY, 25, '阿拉克斯');
        drawBossMedallion(298, bossY + 6, 20, '卡利斯');
      } else if (enc.bossId === 'boss_barrow_ravus_darlissa') {
        // 深穴 7 号萨亚德双子：30 码安全隔离双王（拉弗斯 + 达莉莎）
        ctx.save();
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(240, bossY - 40);
        ctx.lineTo(240, bossY + 42);
        ctx.stroke();
        ctx.fillStyle = '#f5d0fe';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('30码隔离线', 240, bossY - 44);
        ctx.restore();
        drawBossMedallion(146, bossY, 24, '拉弗斯');
        drawBossMedallion(334, bossY, 24, '达莉莎');
      } else if (enc.bossId === 'boss_hyjal_timelost') {
        // 海加尔峰 6 号迷时军团：瓦洛里安 / 巴萨图斯 / 阿斯特莱亚 三指挥官接力同屏！
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(138, bossY + 12);
        ctx.lineTo(240, bossY - 10);
        ctx.lineTo(342, bossY + 12);
        ctx.stroke();
        ctx.restore();
        drawBossMedallion(138, bossY + 12, 20, '瓦洛里安');
        drawBossMedallion(240, bossY - 10, 24, '巴萨图斯');
        drawBossMedallion(342, bossY + 12, 20, '阿斯特莱亚');
      } else if (enc.bossId === 'boss_hyjal_sylvestris') {
        // 海加尔峰 7 号：希尔维斯翠丝 + 风暴怨灵 人兽永恒羁绊双王同屏！
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(176, bossY);
        ctx.lineTo(304, bossY - 6);
        ctx.stroke();
        ctx.restore();
        drawBossMedallion(176, bossY, 24, '希尔维斯翠丝');
        drawBossMedallion(304, bossY - 6, 22, '风暴怨灵');
      } else if (enc.bossId === 'boss_hyjal_minderel') {
        // 海加尔峰 9 号：长者敏德雷尔 + 友善白熊阿拉罗（绿色守护愈合光环）
        drawBossMedallion(212, bossY, 27, '长者敏德雷尔');
        ctx.save();
        const bearX = 330;
        const bearY = bossY + 14;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bearX, bearY, 19 + Math.sin(fxClock * 5) * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🐻', bearX, bearY + 5);
        ctx.fillStyle = '#a7f3d0';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.6;
        ctx.font = 'bold 10px sans-serif';
        ctx.strokeText('白熊阿拉罗', bearX, bearY + 31);
        ctx.fillText('白熊阿拉罗', bearX, bearY + 31);
        ctx.restore();
      } else {
        drawBossMedallion(bossX, bossY, 30, enc.bossName);
      }

      // 8. 10–20 名团员独立手绘立绘圆章与平滑走位
      for (const u of enc.members) {
        const cur = unitPos.get(u.memberId) ?? {
          x: u.posX,
          y: u.posY * SCALE_Y,
        };
        const targetX = u.isTargetTank ? bossX : u.posX;
        const targetY = u.isTargetTank ? bossY - 50 : u.posY * SCALE_Y;
        const wobbleX =
          u.alive && !u.offline && enc.status === 'running'
            ? Math.sin(fxClock * 3 + u.posX) * 2.2
            : 0;
        const wobbleY =
          u.alive && !u.offline && enc.status === 'running'
            ? Math.cos(fxClock * 2.6 + u.posY) * 1.8
            : 0;
        cur.x += (targetX + wobbleX - cur.x) * Math.min(1, dt * 6);
        cur.y += (targetY + wobbleY - cur.y) * Math.min(1, dt * 6);
        unitPos.set(u.memberId, cur);

        const r = (u.isTargetTank ? 12.5 : 10) * (enc.bloodlustSec > 0 ? 1.12 : 1);

        // 传说橙杖《塔德拉米尔》佩戴者：三颗翡翠金色小精灵光球环绕！
        if (u.alive && enc.legendaryHolderId === u.memberId) {
          for (let w = 0; w < 3; w++) {
            const ang = fxClock * 3.4 + (w * Math.PI * 2) / 3;
            const wx = cur.x + Math.cos(ang) * (r + 7);
            const wy = cur.y + Math.sin(ang) * (r + 7);
            ctx.save();
            ctx.fillStyle = '#fde047';
            ctx.shadowColor = '#4ade80';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(wx, wy, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // 嗜血狂暴烈焰光圈
        if (u.alive && enc.bloodlustSec > 0) {
          ctx.save();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cur.x, cur.y, r + 3.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 点名救场金绿圣光环
        if (u.alive && enc.rescueHaloSec > 0 && enc.rescueHaloMemberId === u.memberId) {
          ctx.save();
          ctx.strokeStyle = '#4ade80';
          ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(cur.x, cur.y, r + 9 + Math.sin(fxClock * 12) * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        if (u.alive && u.dangerAlertSec > 0) {
          ctx.save();
          ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 2]);
          ctx.beginPath();
          ctx.arc(cur.x, cur.y, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        const portraitUrl = getMemberPortraitById(u.memberId, u.classId);
        const pImg = getCachedImage(portraitUrl);
        ctx.save();
        ctx.globalAlpha = u.alive ? (u.offline ? 0.45 : 1) : 0.35;

        // 脚底圆影增强立体悬浮感
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.ellipse(cur.x, cur.y + r, r * 0.9, r * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cur.x, cur.y, r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.save();
        ctx.clip();
        if (pImg) {
          ctx.drawImage(pImg, cur.x - r, cur.y - r, r * 2, r * 2);
        } else {
          ctx.fillStyle = u.colorHex;
          ctx.fillRect(cur.x - r, cur.y - r, r * 2, r * 2);
        }
        ctx.restore();

        ctx.strokeStyle = u.isTargetTank ? '#ffffff' : u.colorHex;
        ctx.lineWidth = u.isTargetTank ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(cur.x, cur.y, r, 0, Math.PI * 2);
        ctx.stroke();

        if (u.alive) {
          const hpPct = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillRect(cur.x - 11, cur.y + r + 2, 22, 3.2);
          ctx.fillStyle = hpPct < 0.35 ? '#ef4444' : '#4ade80';
          ctx.fillRect(cur.x - 11, cur.y + r + 2, 22 * hpPct, 3.2);
        } else {
          ctx.fillStyle = '#f87171';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('✕', cur.x, cur.y + 4);
        }

        if (u.isTargetTank && u.alive) {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2.4;
          ctx.font = 'bold 9.5px sans-serif';
          ctx.textAlign = 'center';
          const tag = `${u.name.slice(0, 4)}${u.tankStacks > 0 ? `×${u.tankStacks}` : ''}`;
          ctx.strokeText(tag, cur.x, cur.y - r - 4);
          ctx.fillText(tag, cur.x, cur.y - r - 4);
        }
        ctx.restore();
      }

      // 9. 魔兽经典暴击伤害跳字
      for (let i = dmgNumbers.length - 1; i >= 0; i--) {
        const dn = dmgNumbers[i]!;
        dn.y += dn.vy * dt;
        dn.alpha -= dt * 1.15;
        if (dn.alpha <= 0) {
          dmgNumbers.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, dn.alpha);
        ctx.font = dn.crit ? '900 12.5px monospace' : '700 9.5px monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2.8;
        ctx.fillStyle = dn.color;
        ctx.strokeText(dn.text, dn.x, dn.y);
        ctx.fillText(dn.text, dn.x, dn.y);
        ctx.restore();
      }

      // 10. 角色头顶吐槽气泡（智能裁切确保绝不超出金色圆角边框）
      for (const bubble of enc.unitBubbles) {
        const pos = unitPos.get(bubble.memberId);
        if (!pos) continue;
        ctx.save();
        ctx.font = 'bold 9.5px sans-serif';
        const shortText =
          bubble.text.length > 14 ? `${bubble.text.slice(0, 13)}…` : bubble.text;
        const textW = Math.min(168, ctx.measureText(shortText).width + 14);
        const bx = Math.max(textW / 2 + 6, Math.min(LOGICAL_W - textW / 2 - 6, pos.x));
        const by = Math.max(24, pos.y - 24);
        ctx.fillStyle = 'rgba(13, 17, 26, 0.92)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(bx - textW / 2, by - 12, textW, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'center';
        ctx.fillText(shortText, bx, by + 1);
        ctx.restore();
      }

      // 11. 战术指令飘字（抬高一点避免和光柱胶囊重叠）
      for (const ft of enc.floatingTexts) {
        const rise = (1.9 - ft.ttlSec) * 18;
        ctx.save();
        ctx.globalAlpha = Math.max(0.2, Math.min(1, ft.ttlSec));
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.fillStyle =
          ft.tone === 'good'
            ? '#4ade80'
            : ft.tone === 'heal'
              ? '#38bdf8'
              : ft.tone === 'boss'
                ? '#fbbf24'
                : '#f87171';
        const fy = Math.max(20, ft.y * SCALE_Y - 12 - rise);
        ctx.strokeText(ft.text, ft.x, fy);
        ctx.fillText(ft.text, ft.x, fy);
        ctx.restore();
      }

      // 11B. 狗团完美指挥连击徽章（右上角浮动）& 公会战旗/难度词缀徽章（左下/左上）
      if (enc.equippedBannerLabel) {
        const flagText = `🚩 ${enc.equippedBannerLabel}`;
        ctx.save();
        ctx.font = 'bold 9.5px sans-serif';
        const fw = ctx.measureText(flagText).width + 14;
        ctx.fillStyle = 'rgba(13, 17, 26, 0.86)';
        ctx.strokeStyle = enc.equippedBannerColor ?? '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(8, LOGICAL_H - 26, fw, 18, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.textAlign = 'left';
        ctx.fillText(flagText, 15, LOGICAL_H - 14);
        ctx.restore();
      }
      if (enc.raidDifficulty !== 'standard' && !activeCast) {
        const diffLabel =
          enc.raidDifficulty === 'launch_day_hell' ? '🔥 12/10开服地狱' : '⚡ 极限竞速冲榜';
        ctx.save();
        ctx.font = 'bold 9.5px sans-serif';
        const dw = ctx.measureText(diffLabel).width + 14;
        ctx.fillStyle =
          enc.raidDifficulty === 'launch_day_hell'
            ? 'rgba(127, 29, 29, 0.88)'
            : 'rgba(12, 74, 110, 0.88)';
        ctx.strokeStyle =
          enc.raidDifficulty === 'launch_day_hell' ? '#f87171' : '#38bdf8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(8, 8, dw, 19, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(diffLabel, 15, 20.5);
        ctx.restore();
      }
      if (enc.status === 'running' && enc.metrics.commandsMatched >= 2 && !activeCast) {
        const badgeText = `⚡ 完美指挥 ×${enc.metrics.commandsMatched}`;
        ctx.save();
        ctx.font = 'bold 10px sans-serif';
        const bw = ctx.measureText(badgeText).width + 16;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(LOGICAL_W - bw - 8, 8, bw, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, LOGICAL_W - bw / 2 - 8, 21.5);
        ctx.restore();
      }

      // 12. Boss 放技能时的暴雪风立绘特写切入横幅（Boss Cast Cut-In!）
      if (activeCast && enc.status === 'running') {
        const cmdSpec = RAID_COMMAND_SPECS[activeCast.recommendedCommand];
        ctx.save();
        const barH = 34;
        const barGrad = ctx.createLinearGradient(0, 0, LOGICAL_W, 0);
        barGrad.addColorStop(0, 'rgba(127, 29, 29, 0.92)');
        barGrad.addColorStop(0.65, 'rgba(69, 10, 10, 0.85)');
        barGrad.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
        ctx.fillStyle = barGrad;
        ctx.fillRect(0, 0, LOGICAL_W, barH);
        ctx.fillStyle = '#f87171';
        ctx.fillRect(0, barH - 2, LOGICAL_W, 2);

        if (bossImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(20, barH / 2, 13, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(bossImg, 7, barH / 2 - 13, 26, 26);
          ctx.restore();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(20, barH / 2, 13, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          `⚠️ ${activeCast.name} (${activeCast.castingRemainingSec.toFixed(1)}s)`,
          40,
          21,
        );

        const cta = `按 [${cmdSpec.keyHint}] ${cmdSpec.shortLabel}!`;
        ctx.font = 'bold 10.5px sans-serif';
        const cw = ctx.measureText(cta).width + 14;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.roundRect(LOGICAL_W - cw - 8, 7, cw, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#1c1917';
        ctx.textAlign = 'center';
        ctx.fillText(cta, LOGICAL_W - cw / 2 - 8, 20.5);
        ctx.restore();
      }

      // 13. /dbm pull 3 倒数大字
      if (enc.status === 'countdown') {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(140, 92, 200, 76, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('/dbm pull 倒数开怪', 240, 118);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px monospace';
        ctx.fillText(String(Math.ceil(enc.countdownSec)), 240, 154);
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ENGINE_W;
    const y = ((e.clientY - rect.top) / rect.height) * ENGINE_H;
    const enc = encRef.current;

    if (tapTool === 'beacon') {
      onDropBeacon(x, y);
      return;
    }
    if (tapTool === 'skull') {
      onMarkSkull(x, y);
      return;
    }

    // 1. 若点击在危急召唤物（火图腾/水牢/小怪）或正在读条的集火目标附近 -> 挂 💀 骷髅集火标！
    const activeCast = enc.mechanics.find((m) => m.castingRemainingSec > 0 && !m.countered);
    const focusHotspots: Array<{ x: number; y: number }> = [];
    if (activeCast?.zoneType === 'totem_spawn') {
      focusHotspots.push({ x: 116, y: 114 }, { x: 364, y: 114 });
    } else if (activeCast?.zoneType === 'add_spawn') {
      focusHotspots.push({ x: 78, y: 102 }, { x: 402, y: 102 });
    } else if (activeCast?.recommendedCommand === 'CALL_INTERRUPT_FOCUS') {
      focusHotspots.push({ x: 240, y: 108 }, { x: 312, y: 108 });
    }
    if (focusHotspots.some((pt) => Math.hypot(pt.x - x, pt.y - y) <= 38)) {
      onMarkSkull(x, y);
      return;
    }

    // 2. 若点击在受伤或红温队友头像上且救场就绪 -> 触发点名圣疗救场！
    if (enc.spotRescueCdSec <= 0.05) {
      const clickedAlly = enc.members.find((u) => {
        if (!u.alive) return false;
        const ux = u.isTargetTank ? 240 : u.posX;
        const uy = u.isTargetTank ? 64 : u.posY;
        return Math.hypot(ux - x, uy - y) <= 24 && (u.hp / u.maxHp < 0.92 || u.tilt >= 35);
      });
      if (clickedAlly) {
        onRescueUnit(clickedAlly.memberId);
        return;
      }
    }

    // 3. 点击空地 -> 插 ★ 世界光柱指引走位！
    onDropBeacon(x, y);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-amber-500/50 bg-[#070b12] shadow-[0_0_28px_rgba(0,0,0,0.6)]">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-amber-500/20 bg-black/65 px-2.5 py-1.5 text-[10.5px] sm:px-3 sm:text-[11px]">
        <span className="truncate font-bold text-amber-300">
          ⚔️ 60FPS 战场 · {encounter.raidName}
        </span>
        <div className="flex items-center gap-1">
          <span className="hidden text-amber-200/80 xl:inline">
            点空地★光柱 · 点怪💀骷髅 · 点队友✨救场
          </span>
          <div className="flex rounded border border-amber-500/35 bg-black/75 p-0.5 text-[10px]">
            {(
              [
                ['smart', '⚡智能'],
                ['beacon', '★光柱'],
                ['skull', '💀骷髅'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTapTool(mode)}
                className={`rounded px-1.5 py-0.5 font-bold transition ${
                  tapTool === mode
                    ? 'bg-amber-500/35 text-amber-100'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="block aspect-[16/9] w-full cursor-crosshair touch-none select-none"
        title="点击战场插世界光柱（★）、挂骷髅标（💀）或点队友圣疗救场！"
      />
    </div>
  );
}
