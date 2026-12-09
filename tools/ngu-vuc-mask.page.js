// Chạy TRONG trình duyệt (tools/ngu-vuc-mask.mjs gọi qua DevTools). Không import gì.
// Tách 5 vực trên tranh Ngũ Vực theo màu, trả về: đường viền từng vực (SVG path, toạ độ ảnh gốc),
// lớp tô mép loang từng vực (webp trắng + độ trong), ảnh xem trước.
// Tham số: { url, polys: {id: [[x,y],...]} } — polys là ranh giới dò tay, dùng làm khung chia vực ban đầu.
async ({ url, polys }) => {
  const S = 2; // xử lý ở nửa độ phân giải
  const bmp = await createImageBitmap(await (await fetch(url)).blob());
  const W = bmp.width / S, H = bmp.height / S, N = W * H;
  const cv = new OffscreenCanvas(W, H), cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(bmp, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const ids = Object.keys(polys);
  /** Mảng byte → base64 (cắt khúc để không tràn ngăn xếp) */
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };

  /** Làm mờ hộp tách hai chiều, lặp 2 lần (gần Gauss) */
  const blur = (src, r) => {
    let a = Float32Array.from(src), b = new Float32Array(N);
    for (let it = 0; it < 2; it++) {
      for (let y = 0; y < H; y++) { // ngang
        let s = 0; const o = y * W;
        for (let x = -r; x <= r; x++) s += a[o + Math.min(W - 1, Math.max(0, x))];
        for (let x = 0; x < W; x++) {
          b[o + x] = s / (2 * r + 1);
          s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < W; x++) { // dọc
        let s = 0;
        for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x];
        for (let y = 0; y < H; y++) {
          a[y * W + x] = s / (2 * r + 1);
          s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x];
        }
      }
    }
    return a;
  };

  // ── 1. màu giấy: trung bình dải trên cùng ──
  let pr = 0, pg = 0, pb = 0, pc = 0;
  for (let y = 2; y < 25; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; pr += px[i]; pg += px[i + 1]; pb += px[i + 2]; pc++; }
  pr /= pc; pg /= pc; pb /= pc;

  // ── 2. đặc trưng từng điểm ──
  const paint = new Float32Array(N), sand = new Uint8Array(N), sea = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
    let hue = 0;
    if (mx !== mn) {
      if (mx === r) hue = 60 * (((g - b) / (mx - mn)) % 6);
      else if (mx === g) hue = 60 * ((b - r) / (mx - mn) + 2);
      else hue = 60 * ((r - g) / (mx - mn) + 4);
      if (hue < 0) hue += 360;
    }
    paint[i] = Math.hypot(r - pr, g - pg, b - pb) > 26 ? 1 : 0;
    sand[i] = hue >= 22 && hue <= 50 && sat > 0.22 && r > 170 ? 1 : 0;
    sea[i] = hue >= 165 && hue <= 230 && sat > 0.12 && b > r + 8 ? 1 : 0;
  }

  // nét mực: chỗ sáng tối đổi gắt so với xung quanh (núi tuyết nhạt màu nhưng có nét vẽ; giấy thì trơn)
  const lum = new Float32Array(N);
  for (let i = 0; i < N; i++) lum[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
  const lumB = blur(lum, 2);
  for (let i = 0; i < N; i++) if (Math.abs(lum[i] - lumB[i]) > 7) paint[i] = 1;

  // ── 3. thân bản đồ: vùng có vẽ, làm liền, lấp lỗ ──
  const dens = blur(paint, 10);
  const body = new Uint8Array(N);
  for (let i = 0; i < N; i++) body[i] = dens[i] > 0.42 ? 1 : 0;
  { // lấp lỗ: giấy không nối với mép khung thì thuộc thân
    const seen = new Uint8Array(N), q = [];
    for (let x = 0; x < W; x++) { q.push(x, (H - 1) * W + x); }
    for (let y = 0; y < H; y++) { q.push(y * W, y * W + W - 1); }
    for (const i of q) seen[i] = 1;
    for (let k = 0; k < q.length; k++) {
      const i = q[k]; if (body[i]) continue;
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (!seen[j] && !body[j]) { seen[j] = 1; q.push(j); }
      }
    }
    for (let i = 0; i < N; i++) if (!body[i] && !seen[i]) body[i] = 1;
  }

  // ── 4. nhãn ban đầu theo ranh giới dò tay; điểm ngoài mọi đa giác lấy nhãn gần nhất ──
  const inside = (p, x, y) => {
    let ok = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
    }
    return ok;
  };
  const label = new Int8Array(N).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    for (let k = 0; k < ids.length; k++) if (inside(polys[ids[k]], (x + 0.5) * S, (y + 0.5) * S)) { label[y * W + x] = k; break; }
  /** BFS từ các điểm có nhãn: trả khoảng cách (bước) và lan nhãn cho điểm chưa có */
  const spread = (lab) => {
    const dist = new Int32Array(N).fill(-1), q = [];
    for (let i = 0; i < N; i++) if (lab[i] >= 0) { dist[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++) {
      const i = q[k], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (dist[j] < 0) { dist[j] = dist[i] + 1; lab[j] = lab[i]; q.push(j); }
      }
    }
    return dist;
  };
  // vành tối thiểu: phần lõi của ranh giới dò tay luôn tính là thân (cánh đồng tuyết trắng gần như không có nét vẽ)
  const inPoly = new Float32Array(N);
  for (let i = 0; i < N; i++) inPoly[i] = label[i] >= 0 ? 1 : 0;
  const core = blur(inPoly, 8);
  for (let i = 0; i < N; i++) if (core[i] > 0.85) body[i] = 1;
  spread(label);

  // ── 5. sửa theo màu ở dải gần vực bích: cát về Tây Mạc, nước biển về Đông Hải ──
  const near = (k, maxD) => { // khoảng cách tới vực k
    const lab = new Int8Array(N).fill(-1);
    for (let i = 0; i < N; i++) if (label[i] === k) lab[i] = 0;
    const d = spread(lab);
    return (i) => d[i] >= 0 && d[i] <= maxD;
  };
  const kTM = ids.indexOf("tay-mac"), kDH = ids.indexOf("dong-hai");
  const nearTM = near(kTM, 20), nearDH = near(kDH, 20);
  const sandS = blur(sand, 6), seaS = blur(sea, 6);
  for (let i = 0; i < N; i++) {
    if (label[i] !== kTM && sandS[i] > 0.6 && nearTM(i)) label[i] = kTM;
    if (label[i] !== kDH && seaS[i] > 0.6 && nearDH(i)) label[i] = kDH;
  }

  // ── 6. mặt nạ từng vực: làm mượt, giữ mảng lớn nhất, lấp lỗ ──
  const masks = ids.map((_, k) => {
    const m = new Float32Array(N);
    for (let i = 0; i < N; i++) m[i] = label[i] === k && body[i] ? 1 : 0;
    const s = blur(m, 6), out = new Uint8Array(N);
    for (let i = 0; i < N; i++) out[i] = s[i] > 0.5 ? 1 : 0;
    // mảng lớn nhất
    const comp = new Int32Array(N).fill(-1); let best = -1, bestN = 0, c = 0;
    for (let i = 0; i < N; i++) if (out[i] && comp[i] < 0) {
      const q = [i]; comp[i] = c;
      for (let t = 0; t < q.length; t++) {
        const j = q[t], x = j % W, y = (j / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const u = ny * W + nx; if (out[u] && comp[u] < 0) { comp[u] = c; q.push(u); }
        }
      }
      if (q.length > bestN) { bestN = q.length; best = c; }
      c++;
    }
    for (let i = 0; i < N; i++) out[i] = comp[i] === best ? 1 : 0;
    // lấp lỗ
    const seen = new Uint8Array(N), q = [];
    for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
    const q2 = q.filter((i) => !out[i]); for (const i of q2) seen[i] = 1;
    for (let t = 0; t < q2.length; t++) {
      const j = q2[t], x = j % W, y = (j / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const u = ny * W + nx; if (!out[u] && !seen[u]) { seen[u] = 1; q2.push(u); }
      }
    }
    for (let i = 0; i < N; i++) if (!out[i] && !seen[i]) out[i] = 1;
    return out;
  });

  // ── 7. dò đường viền (Moore), rút gọn (Douglas–Peucker) ──
  const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const trace = (m) => {
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 1;
    let s = 0; while (!m[s]) s++;
    const sx = s % W, sy = (s / W) | 0;
    const pts = [[sx, sy]];
    let cx0 = sx, cy0 = sy, b = 4; // đi vào từ phía tây
    for (let guard = 0; guard < N * 2; guard++) {
      let found = -1;
      for (let k = 1; k <= 8; k++) { const d = (b + k) % 8; if (at(cx0 + D8[d][0], cy0 + D8[d][1])) { found = d; break; } }
      if (found < 0) break;
      const nx = cx0 + D8[found][0], ny = cy0 + D8[found][1];
      // ô đã xét ngay trước ô tìm thấy, tính theo hướng từ ô mới
      const px0 = cx0 + D8[(found + 7) % 8][0], py0 = cy0 + D8[(found + 7) % 8][1];
      b = D8.findIndex(([dx, dy]) => dx === px0 - nx && dy === py0 - ny);
      cx0 = nx; cy0 = ny;
      if (cx0 === sx && cy0 === sy) break;
      pts.push([cx0, cy0]);
    }
    return pts;
  };
  const dp = (pts, tol) => {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const st = [[0, pts.length - 1]];
    while (st.length) {
      const [a, z] = st.pop(); let md = 0, mi = -1;
      const [ax, ay] = pts[a], [zx, zy] = pts[z], len = Math.hypot(zx - ax, zy - ay) || 1;
      for (let i = a + 1; i < z; i++) {
        const d = Math.abs((zx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (zy - ay)) / len;
        if (d > md) { md = d; mi = i; }
      }
      if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, z]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  const paths = {};
  ids.forEach((id, k) => {
    const pts = dp(trace(masks[k]), 1.2).map(([x, y]) => [Math.round((x + 0.5) * S), Math.round((y + 0.5) * S)]);
    paths[id] = `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;
  });

  // ── 8. lớp tô mép loang: đậm kín tới ranh giới (không chừa kẽ hở), tan dần ra ngoài vào dải vực bích ──
  const overlays = {};
  for (const [k, id] of ids.entries()) {
    const a = blur(masks[k], 10);
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    const al = new Uint8ClampedArray(N);
    for (let i = 0; i < N; i++) {
      const t = Math.min(1, Math.max(0, (a[i] - 0.04) / 0.5)), v = t * t * (3 - 2 * t);
      al[i] = Math.round(v * 255);
      if (al[i] > 2) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const oc = new OffscreenCanvas(w, h), ox = oc.getContext("2d"), img = ox.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = al[(y + y0) * W + x + x0];
    }
    ox.putImageData(img, 0, 0);
    const blob = await oc.convertToBlob({ type: "image/webp", quality: 0.9 });
    overlays[id] = { x: x0 * S, y: y0 * S, w: w * S, h: h * S, webp: b64(new Uint8Array(await blob.arrayBuffer())) };
  }

  // ── 9. ảnh xem trước: tranh + màu từng vực + viền ──
  const cols = ["#ffd400", "#3ddc5a", "#a040ff", "#2090ff", "#ff7a00"];
  const pv = new OffscreenCanvas(W * S, H * S), pc2 = pv.getContext("2d");
  pc2.drawImage(bmp, 0, 0);
  ids.forEach((id, k) => {
    const p = new Path2D(paths[id]);
    pc2.fillStyle = cols[k] + "55"; pc2.fill(p);
    pc2.strokeStyle = cols[k]; pc2.lineWidth = 3; pc2.stroke(p);
  });
  const pblob = await pv.convertToBlob({ type: "image/jpeg", quality: 0.85 });
  return JSON.stringify({ paths, overlays, preview: b64(new Uint8Array(await pblob.arrayBuffer())) });
}
