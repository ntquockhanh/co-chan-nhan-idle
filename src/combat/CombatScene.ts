/**
 * Scene Phaser diễn lại một BattleResult theo phong cách thủy mặc.
 * Nhận module Phaser qua tham số để Phaser chỉ được tải khi vào màn combat.
 */
import type { BattleResult } from "./battle";
import { COMMON_ASSETS, beastActor, figureActor, type AssetEntry } from "../assets/manifest";
import { queueFileAssets, registerSvgTextures } from "../assets/loader";
import { createActor, playIdle, pose, type Actor } from "./rig";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export const GAME_W = 800;
export const GAME_H = 480;
const GROUND_Y = 410;
const INK = 0x17150f;
const SERIF = "'Noto Serif', 'Times New Roman', Georgia, serif";

export interface CombatSceneData {
  result: BattleResult;
  speed: number;
  onDone: () => void;
}

/** Danh sách asset cần cho một trận (dùng để vẽ SVG trước khi tạo game) */
export function assetsForBattle(r: BattleResult): AssetEntry[] {
  return [
    ...COMMON_ASSETS,
    ...figureActor(r.look.gender, r.look.accent).assets,
    ...beastActor(r.enemy.art.kind, r.enemy.art.tone).assets,
  ];
}

export function makeCombatScene(Phaser: Any) {
  return class CombatScene extends Phaser.Scene {
    [k: string]: Any;

    constructor() {
      super("combat");
    }

    init(data: CombatSceneData) {
      this.result = data.result;
      this.speed = data.speed ?? 1;
      this.onDone = data.onDone;
      this.assetList = assetsForBattle(data.result);
    }

    preload() {
      queueFileAssets(this, this.assetList);
    }

    create() {
      registerSvgTextures(this, this.assetList, Phaser.Textures?.FilterMode?.NEAREST ?? 1);
      const r = this.result as BattleResult;

      // nền sơn thủy (trôi rất chậm cho có hồn)
      if (this.textures.exists("bg-battle")) {
        const bg = this.add.image(GAME_W / 2, GAME_H / 2, "bg-battle");
        this.tweens.add({ targets: bg, x: GAME_W / 2 - 12, duration: 9000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      }

      const fig = figureActor(r.look.gender, r.look.accent);
      const beast = beastActor(r.enemy.art.kind, r.enemy.art.tone);
      this.player = createActor(this, fig.def, 220, GROUND_Y, 0.9);
      this.enemy = createActor(this, beast.def, 590, GROUND_Y, 0.95 * r.enemy.art.scale);
      [this.player, this.enemy].forEach((a: Actor) => {
        // bóng mực loang dưới chân — giúp nhân vật pixel "đứng trong" tranh thủy mặc
        if (a.sprite && this.textures.exists("fx-splash")) {
          this.add.image(a.homeX, GROUND_Y + 2, "fx-splash").setScale(1.1, 0.22).setAlpha(0.22).setDepth(-1);
        }
        this.add.ellipse(a.homeX, GROUND_Y + 4, 110, 14, INK, 0.16).setDepth(-1);
        playIdle(this, a);
      });

      this.pHp = this.makeHpBar(40, 26, r.player.name, r.player.hp, 0x4d6a5c, false);
      this.pHp.fill.scaleX = Math.max(0, r.startHp ?? r.player.hp) / r.player.hp; // vào trận với khí huyết hiện có
      this.eHp = this.makeHpBar(GAME_W - 40, 26, r.enemy.name, r.enemy.hp, 0xad4336, true);

      this.idx = 0;
      this.time.delayedCall(600 / this.speed, () => this.playNext());
    }

    /* ── giao diện trong trận ── */

    makeHpBar(x: number, y: number, name: string, max: number, color: number, alignRight: boolean) {
      const w = 260;
      const left = alignRight ? x - w : x;
      this.add.text(alignRight ? x : x, y, name, {
        fontFamily: SERIF, fontSize: "24px", fontStyle: "bold", color: "#17150f",
      }).setOrigin(alignRight ? 1 : 0, 0);
      this.add.rectangle(left, y + 40, w, 10, INK, 0.15).setOrigin(0, 0.5);
      const fill = this.add.rectangle(alignRight ? x : left, y + 40, w, 10, color).setOrigin(alignRight ? 1 : 0, 0.5);
      return { fill, max };
    }

    setHp(bar: Any, hp: number) {
      this.tweens.add({ targets: bar.fill, scaleX: Math.max(0, hp) / bar.max, duration: 300 / this.speed });
    }

    floatText(x: number, y: number, text: string, color = "#17150f", size = 34) {
      const t = this.add.text(x, y, text, {
        fontFamily: SERIF, fontSize: `${size}px`, fontStyle: "bold", color, stroke: "#f3ecdb", strokeThickness: 6,
      }).setOrigin(0.5).setDepth(10);
      this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 1000 / this.speed, ease: "Cubic.out", onComplete: () => t.destroy() });
    }

    splash(x: number, y: number) {
      if (!this.textures.exists("fx-splash")) return;
      const s = this.add.image(x, y, "fx-splash").setScale(0.3).setAlpha(0.85).setDepth(5)
        .setAngle(Math.random() * 360);
      this.tweens.add({ targets: s, scale: 0.9, alpha: 0, duration: 520 / this.speed, ease: "Cubic.out", onComplete: () => s.destroy() });
    }

    /** Xoay một bộ phận tạm thời (dừng đung đưa idle của nó trong lúc ra đòn) */
    swing(a: Actor, name: string, angle: number, dur: number, hold = 60) {
      const p = a.part(name);
      if (!p) return;
      this.tweens.killTweensOf(p);
      const base = 0;
      this.tweens.add({
        targets: p, angle, duration: dur / this.speed, hold: hold / this.speed, yoyo: true, ease: "Quad.out",
        onComplete: () => {
          p.angle = base;
          this.tweens.add({ targets: p, angle: name === "tail" ? -10 : 3, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.inOut" });
        },
      });
    }

    /* ── diễn sự kiện ── */

    playNext() {
      const r = this.result as BattleResult;
      const ev = r.events[this.idx++];
      if (!ev) return;
      const sp = this.speed;
      const P: Actor = this.player, E: Actor = this.enemy;

      if (ev.type === "escape") {
        this.floatText(P.homeX, P.homeY - P.height - 30, ev.success ? "Thoát thân!" : "Không thoát được!", ev.success ? "#4d6a5c" : "#ad4336", 30);
        this.time.delayedCall(700 / sp, () => this.playNext());
        return;
      }

      if (ev.type === "status" && ev.hp != null && ev.target !== "ally") this.setHp(ev.target === "enemy" ? this.eHp : this.pHp, ev.hp);
      if (ev.type === "attack" && (ev.actor === "ally" || ev.toAlly)) {
        // thú nô dịch đánh / bị đánh: chỉ hiện chữ, không diễn hình
        const onEnemy = ev.actor === "ally";
        const x = onEnemy ? E.homeX : P.homeX - 70, y = (onEnemy ? E.homeY - E.height * 0.5 : P.homeY - P.height * 0.4) - 40;
        const txt = ev.dodged ? `${ev.name} — né` : onEnemy ? `${ev.name}: −${ev.damage}` : `${ev.name} −${ev.damage}`;
        this.floatText(x, y, txt, onEnemy ? "#8a4a5f" : "#5a5248", 26);
        if (onEnemy && !ev.dodged) this.setHp(this.eHp, ev.targetHp);
        this.time.delayedCall(520 / sp, () => this.playNext());
        return;
      }

      if (ev.type === "move" || ev.type === "status") {
        const text = ev.type === "move" ? (ev.fail ? `${ev.name} — thất bại` : ev.name) : ev.text;
        const color = ev.type === "move" && !ev.fail ? "#7a1f12" : "#5a5248";
        this.floatText(GAME_W / 2, GAME_H * 0.24, text, color, ev.type === "move" ? 40 : 26);
        if (ev.type === "move" && !ev.fail) this.cameras.main.flash(120 / sp, 255, 240, 220);
        this.time.delayedCall((ev.type === "move" ? 900 : 600) / sp, () => this.playNext());
        return;
      }

      if (ev.type === "end") {
        const win = ev.winner === "player";
        const loser = win ? E : P;
        this.tweens.killTweensOf(loser.root);
        if (ev.outcome === "retreat" || ev.outcome === "draw") {
          // thua nhưng còn sống: lùi khỏi trận
          this.tweens.add({ targets: P.root, x: P.homeX - 260, alpha: 0.4, duration: 800 / sp, ease: "Quad.in" });
        } else {
          this.tweens.add({ targets: loser.root, alpha: 0.15, y: loser.homeY + 8, duration: 700 / sp });
        }
        const key = win ? "fx-seal-win" : "fx-seal-lose";
        if (this.textures.exists(key)) {
          const seal = this.add.image(GAME_W / 2, GAME_H * 0.42, key).setScale(3).setAlpha(0).setDepth(20).setAngle(-8);
          this.tweens.add({ targets: seal, scale: 1.3, alpha: 1, duration: 260 / sp, ease: "Back.out" });
          this.cameras.main.shake(140, 0.006);
        }
        this.time.delayedCall(1300 / sp, () => this.onDone?.());
        return;
      }

      const isP = ev.actor === "player";
      const att = isP ? P : E;
      const tgt = isP ? E : P;
      const isGu = ev.skill !== "Quyền cước" && ev.actor === "player";
      const SKILL_TINT: Record<string, number> = { "Khê Lưu": 0x2f5f9a, "Hùng Lực": 0x8a5a2a, "Cốt Thương": 0x9a8f78 };
      const hitY = tgt.homeY - tgt.height * 0.5;

      const hit = () => {
        if (ev.dodged) {
          // né: mục tiêu lách sang bên, không mất máu
          this.tweens.add({ targets: tgt.root, x: tgt.homeX + (isP ? 40 : -40), duration: 120 / sp, yoyo: true });
          this.floatText(tgt.homeX, hitY - 40, "Né!", "#4d6a5c", 30);
          this.time.delayedCall(520 / sp, () => this.playNext());
          return;
        }
        this.splash(tgt.root.x + (isP ? -10 : 10), hitY);
        this.tweens.add({ targets: tgt.root, x: tgt.homeX + (isP ? 16 : -16), duration: 70 / sp, yoyo: true, repeat: 1 });
        pose(this, tgt, "hit", 260 / sp);
        if (!tgt.sprite) {
          tgt.root.list?.forEach((img: Any) => img.setTint?.(0x8a8378));
          this.time.delayedCall(140 / sp, () => tgt.root.list?.forEach((img: Any) => img.clearTint?.()));
        }
        this.floatText(tgt.homeX, hitY - 40, `−${ev.damage}`, ev.crit ? "#ad4336" : "#17150f", ev.crit ? 46 : 34);
        if (ev.crit) { this.floatText(tgt.homeX, hitY - 92, "Bạo kích", "#ad4336", 24); this.cameras.main.shake(160, 0.01); }
        if (ev.status) this.floatText(tgt.homeX + 60, hitY - 70, ev.status, "#6a3a8a", 22);
        this.setHp(isP ? this.eHp : this.pHp, ev.targetHp);
        this.time.delayedCall(520 / sp, () => this.playNext());
      };

      if (isP && isGu) {
        // Cổ chiến đấu: giơ tay áo, phóng chiêu (nguyệt nhận; Cổ khác dùng cùng hiệu ứng, nhuộm màu)
        this.floatText(att.homeX, att.homeY - att.height - 20, ev.skill, "#3f4a8a", 26);
        if (pose(this, att, "cast0", 140 / sp)) this.time.delayedCall(140 / sp, () => pose(this, att, "cast1", 300 / sp));
        else this.swing(att, "armFront", -105, 200, 160);
        this.time.delayedCall(220 / sp, () => {
          if (!this.textures.exists("fx-moon")) return hit();
          const handY = att.sprite ? att.homeY - att.height * 0.8 : att.homeY - att.height * 0.62;
          const blade = this.add.image(att.homeX + 50, handY, "fx-moon").setScale(0.7).setDepth(6);
          if (SKILL_TINT[ev.skill]) blade.setTint(SKILL_TINT[ev.skill]);
          this.tweens.add({
            targets: blade, x: tgt.homeX - 30, y: hitY, angle: 540, scale: 1.2, duration: 420 / sp, ease: "Quad.in",
            onComplete: () => { blade.destroy(); hit(); },
          });
        });
      } else if (isP) {
        // quyền cước: lấy đà, lướt tới, vung tay, nét chém mực
        pose(this, att, "windup", 200 / sp);
        this.tweens.add({
          targets: att.root, x: tgt.homeX - 150, duration: 200 / sp, ease: "Quad.out", yoyo: true, hold: 160 / sp,
          onYoyo: () => {
            if (pose(this, att, "strike", 180 / sp)) this.time.delayedCall(180 / sp, () => pose(this, att, "recover", 160 / sp));
            if (this.textures.exists("fx-slash")) {
              const s = this.add.image(tgt.homeX - 10, hitY, "fx-slash").setAngle(-20).setAlpha(0.9).setDepth(6).setScale(0.6);
              this.tweens.add({ targets: s, scale: 1.1, alpha: 0, duration: 380 / sp, onComplete: () => s.destroy() });
            }
            hit();
          },
          onComplete: () => { att.root.x = att.homeX; },
        });
        if (!att.sprite) this.swing(att, "armFront", -70, 180, 120);
      } else {
        // yêu thú vồ cắn
        if (!pose(this, att, "lunge", 440 / sp)) {
          this.swing(att, "head", 18, 160, 80);
          this.swing(att, "legsFront", -25, 160, 80);
        }
        this.tweens.add({
          targets: att.root, x: tgt.homeX + 170, duration: 220 / sp, ease: "Quad.in", yoyo: true, hold: 120 / sp,
          onYoyo: hit,
          onComplete: () => { att.root.x = att.homeX; },
        });
      }
    }
  };
}
