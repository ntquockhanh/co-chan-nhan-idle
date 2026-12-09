/**
 * Biển hoa nguyệt lan ở lễ khai khiếu (KK-03): code trồng hoa theo phối cảnh trên nền hang (ảnh KK-03a),
 * mỗi bông là một trong 6 ảnh hoa rời (KK-03b). Toạ độ là phần của bề ngang / chiều cao ảnh nền.
 * Nguyên tác (ch. 4): cánh lam pha hồng hình trăng khuyết, thân như ngọc, nhụy sáng như ngọc trai; người lội giữa biển hoa.
 */
import hoa1 from "../assets/art/nguyet-lan/hoa-1.webp";
import hoa2 from "../assets/art/nguyet-lan/hoa-2.webp";
import hoa3 from "../assets/art/nguyet-lan/hoa-3.webp";
import hoa4 from "../assets/art/nguyet-lan/hoa-4.webp";
import hoa5 from "../assets/art/nguyet-lan/hoa-5.webp";
import hoa6 from "../assets/art/nguyet-lan/hoa-6.webp";

/** 6 dáng hoa: ảnh, chỗ gốc thân (phần bề ngang ảnh), tỉ lệ ngang / cao, tần suất (nở nhiều, nụ và hoa rủ ít) */
export const FLOWER_SPRITES = [
  { src: hoa1, root: 0.477, aspect: 304 / 300, weight: 3 },
  { src: hoa2, root: 0.633, aspect: 266 / 300, weight: 3 },
  { src: hoa3, root: 0.355, aspect: 252 / 300, weight: 3 },
  { src: hoa4, root: 0.464, aspect: 179 / 300, weight: 2 },
  { src: hoa5, root: 0.582, aspect: 79 / 300, weight: 1 },
  { src: hoa6, root: 0.74, aspect: 288 / 300, weight: 1 },
];

/** Hằng số tự đặt (Game:) cho cách trồng hoa */
export const SEA = {
  /** cao hoa so với người đứng cùng chỗ (hoa ngang đùi) */
  heightOfPerson: 0.3,
  /** khoảng cách hai bông cạnh nhau, tính theo bề ngang bông (< 1 là chồng lên nhau) */
  spacing: 0.7,
  /** cỡ mỗi bông dao động trong khoảng này (nhân với cỡ chuẩn ở độ sâu đó) */
  size: [0.6, 1.3] as [number, number],
  /** mỗi hàng xa hơn hàng trước bao nhiêu lần (theo độ sâu) */
  rowStep: 1.12,
  /** bông thấp hơn ngần này (phần chiều cao ảnh) thì thôi trồng: sương ở cuối hang lo phần còn lại */
  minHeight: 0.0035,
  /** nghiêng ngẫu nhiên tối đa (rad) */
  tilt: 0.22,
  /** dải nhạt dần ở mép xa (phần chiều cao ảnh) và ở hai bên (phần bề ngang ảnh) */
  fadeFar: 0.07,
  fadeSide: 0.09,
};

export interface Flower {
  x: number; y: number; h: number; // gốc thân (x, y) và chiều cao, theo phần ảnh
  v: number; flip: boolean; tilt: number; phase: number;
  a: number; // độ đậm: mép xa và hai bên nhạt dần, tan vào sương
  tone: number; // sắc: 0 gốc, 1 lam hơn, 2 hồng hơn (xem FLOWER_TONES)
  /** lay trong gió / ngả khi người đi qua: vẽ lại mỗi khung hình (còn lại vẽ một lần) */
  live: boolean;
}

export interface SeaShape {
  ratio: number;      // ngang / cao của ảnh nền
  horizon: number;    // y chân trời
  nearY: number;      // y hàng hoa gần nhất
  personAt: (y: number) => number; // chiều cao người đứng ở y (phần chiều cao ảnh)
  farX: [number, number];  // biển hoa rộng bao nhiêu ở chân trời (giữa hai vách hang)
  nearX: [number, number]; // và ở hàng gần nhất
  pathX: (y: number) => number; // đường người đi (để hoa dọc đường được vẽ lại khi người lội qua)
  pathFarY: number;   // người đi xa nhất tới y này (xa hơn nữa hoa luôn nằm sau người)
  liveDepth: number;  // hàng gần hơn độ sâu này luôn lay
}

/** Trồng hoa (hàm thuần): trả danh sách xếp từ xa tới gần để vẽ đè đúng thứ tự */
export function plantFlowers(shape: SeaShape, rand: () => number = Math.random): Flower[] {
  const out: Flower[] = [];
  const total = FLOWER_SPRITES.reduce((s, f) => s + f.weight, 0);
  const pick = () => {
    let r = rand() * total;
    for (let i = 0; i < FLOWER_SPRITES.length; i++) if ((r -= FLOWER_SPRITES[i].weight) < 0) return i;
    return FLOWER_SPRITES.length - 1;
  };
  for (let z = 1; ; z *= SEA.rowStep) {
    const y0 = shape.horizon + (shape.nearY - shape.horizon) / z;
    const h0 = shape.personAt(y0) * SEA.heightOfPerson;
    if (h0 < SEA.minHeight) break;
    const t = (y0 - shape.horizon) / (shape.nearY - shape.horizon);
    // mép hai bên lượn ngẫu nhiên từng hàng, không thành đường thẳng
    const left = shape.farX[0] + (shape.nearX[0] - shape.farX[0]) * t + (rand() - 0.5) * 0.05;
    const right = shape.farX[1] + (shape.nearX[1] - shape.farX[1]) * t + (rand() - 0.5) * 0.05;
    const gap = (h0 * 0.85 * SEA.spacing) / shape.ratio; // bề ngang trung bình một bông, đổi sang phần bề ngang ảnh
    for (let x = left + rand() * gap; x < right; x += gap * (0.6 + rand() * 0.8)) {
      const y = y0 + (rand() - 0.5) * (shape.nearY - shape.horizon) * (1 / z - 1 / (z * SEA.rowStep));
      const h = shape.personAt(y) * SEA.heightOfPerson * (SEA.size[0] + rand() * (SEA.size[1] - SEA.size[0]));
      // dọc đường đi: trong bề ngang thân người (~nửa chiều cao người) cộng bề ngang bông
      const near = y > shape.pathFarY - 0.01 && Math.abs(x - shape.pathX(y)) < (shape.personAt(y) * 0.35 + h * 0.5) / shape.ratio;
      const side = Math.min(1, (x - left) / SEA.fadeSide, (right - x) / SEA.fadeSide);
      const far = Math.min(1, Math.max(0, (y - shape.horizon) / SEA.fadeFar));
      const a = Math.max(0, side) * far * far * (3 - 2 * far) * (0.85 + rand() * 0.15);
      if (a < 0.03) continue;
      const tr = rand();
      out.push({ x, y, h, a, tone: tr < 0.5 ? 0 : tr < 0.75 ? 1 : 2, v: pick(), flip: rand() < 0.5, tilt: (rand() - 0.5) * 2 * SEA.tilt, phase: rand() * Math.PI * 2, live: z < shape.liveDepth || near });
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Sắc phủ lên ảnh hoa gốc (màu, độ đậm) để mỗi bông một vẻ: lam hơn, hồng hơn (Game: tự đặt) */
export const FLOWER_TONES: ([string, number] | null)[] = [null, ["#7fa6d8", 0.22], ["#e0a0b8", 0.2]];

/** Ảnh hoa đã phủ sắc: [dáng][sắc] (chạy trên trình duyệt, gọi sau khi ảnh gốc tải xong) */
export function toneSprites(imgs: HTMLImageElement[]): CanvasImageSource[][] {
  return imgs.map((img) => FLOWER_TONES.map((tone) => {
    if (!tone) return img;
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext("2d")!;
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = "source-atop"; x.globalAlpha = tone[1]; x.fillStyle = tone[0];
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }));
}

/** Sương lam của linh tuyền phủ lên hoa xa (chỉ phủ lên chỗ đã có hoa): đậm ở chân trời, hết hẳn ở `toY` */
export function hazeOver(ctx: CanvasRenderingContext2D, W: number, H: number, horizon: number, toY: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, horizon * H, 0, toY * H);
  g.addColorStop(0, "rgba(160,200,220,.7)"); g.addColorStop(1, "rgba(160,200,220,0)");
  ctx.globalCompositeOperation = "source-atop"; ctx.globalAlpha = 1; ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
}

/** Vẽ một bông lên canvas (đơn vị px); `lean` là góc ngả thêm (gió, người đi qua) */
export function drawFlower(ctx: CanvasRenderingContext2D, imgs: CanvasImageSource[][], f: Flower, W: number, H: number, lean: number) {
  const s = FLOWER_SPRITES[f.v], img = imgs[f.v][f.tone];
  const h = f.h * H, w = h * s.aspect;
  ctx.globalAlpha = f.a;
  ctx.setTransform(f.flip ? -1 : 1, 0, 0, 1, f.x * W, f.y * H);
  ctx.rotate((f.flip ? -1 : 1) * (f.tilt + lean));
  ctx.drawImage(img, -s.root * w, -h, w, h);
}
