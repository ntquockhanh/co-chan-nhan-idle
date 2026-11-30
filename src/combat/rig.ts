/**
 * Nhân vật trong combat. Hai kiểu, cùng một giao diện Actor:
 *  - rig   : thủy mặc cắt bộ phận, xoay quanh khớp bằng tween (src/art/ink.ts)
 *  - sprite: pixel art, đổi khung hình theo tư thế (src/assets/sprites/*.png)
 * CombatScene chỉ gọi pose()/swing qua Actor nên đổi kiểu không phải sửa scene.
 * Sau này thêm SpineActor theo cùng giao diện.
 */
import type { ActorDef, RigDef, SpriteDef } from "../assets/manifest";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface Actor {
  root: Any;                       // container chính
  homeX: number;
  homeY: number;
  height: number;                  // chiều cao hiển thị (để đặt chữ, hiệu ứng)
  part(name: string): Any | undefined;
  sprite?: Any;                    // chỉ có ở kiểu pixel
  sdef?: SpriteDef;
  poseTimer?: Any;
}

export function createActor(scene: Any, def: ActorDef, x: number, y: number, inkScale: number): Actor {
  return def.kind === "sprite" ? createSpriteActor(scene, def, x, y) : createRigActor(scene, def, x, y, inkScale);
}

export function createRigActor(scene: Any, rig: RigDef, x: number, y: number, scale: number): Actor {
  const root = scene.add.container(x, y);
  const parts = new Map<string, Any>();
  for (const p of rig.parts) {
    if (!scene.textures.exists(p.texture)) continue;
    const img = scene.add.image(p.pivot.x - rig.anchor.x, p.pivot.y - rig.anchor.y, p.texture);
    img.setOrigin(p.pivot.x / rig.frame.w, p.pivot.y / rig.frame.h);
    root.add(img);
    parts.set(p.name, img);
  }
  root.setScale(scale);
  return { root, homeX: x, homeY: y, part: (n) => parts.get(n), height: rig.frame.h * scale };
}

export function createSpriteActor(scene: Any, def: SpriteDef, x: number, y: number): Actor {
  const root = scene.add.container(x, y);
  const sprite = scene.add.sprite(0, 0, def.texture, def.idle[0]).setOrigin(0.5, 1).setScale(def.scale);
  root.add(sprite);
  return { root, homeX: x, homeY: y, part: () => undefined, sprite, sdef: def, height: def.frameH * def.scale };
}

/** Đứng yên: rig thì thở + đung đưa; sprite thì lật qua lại các khung idle */
export function playIdle(scene: Any, a: Actor) {
  if (a.sprite && a.sdef) {
    const key = `${a.sdef.texture}-idle`;
    if (!scene.anims.exists(key)) {
      scene.anims.create({
        key,
        frames: a.sdef.idle.map((frame) => ({ key: a.sdef!.texture, frame })),
        frameRate: 2,
        repeat: -1,
      });
    }
    a.sprite.play(key);
    return;
  }
  scene.tweens.add({ targets: a.root, y: a.homeY - 3, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  const sway = (name: string, deg: number, dur: number) => {
    const p = a.part(name);
    if (p) scene.tweens.add({ targets: p, angle: deg, duration: dur, yoyo: true, repeat: -1, ease: "Sine.inOut" });
  };
  sway("head", 2, 1600);
  sway("armFront", 4, 1300);
  sway("armBack", -3, 1500);
  sway("tail", -10, 700);
}

/** Sprite: giữ một tư thế trong `ms` rồi quay về idle. Trả về false nếu actor không phải sprite / thiếu tư thế. */
export function pose(scene: Any, a: Actor, name: string, ms: number): boolean {
  if (!a.sprite || !a.sdef || a.sdef.frames[name] === undefined) return false;
  a.sprite.stop();
  a.sprite.setFrame(a.sdef.frames[name]);
  if (a.poseTimer) a.poseTimer.remove(false);
  a.poseTimer = scene.time.delayedCall(ms, () => {
    a.poseTimer = null;
    if (a.root.alpha > 0.5) playIdle(scene, a);
  });
  return true;
}
