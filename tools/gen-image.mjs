#!/usr/bin/env node
/**
 * Tạo ảnh bằng Gemini API (Google AI Studio) cho prompt trong docs/collab.
 *
 * Key: biến môi trường GEMINI_API_KEY, hoặc file `.env.local` ở gốc repo (dòng `GEMINI_API_KEY=...`, đã gitignore).
 * Không in key ra màn hình, không ghi key vào file nào.
 *
 * Dùng:
 *   node tools/gen-image.mjs --list                         # liệt kê model tạo ảnh (không tốn tiền)
 *   node tools/gen-image.mjs --prompt-file p.txt --out out/ten.png [--ref anh.jpg ...] [--aspect 16:9] [--model ...]
 *   node tools/gen-image.mjs --prompt "..." --out out/ten.png
 * Mặc định model: GEMINI_IMAGE_MODEL hoặc DEFAULT_MODEL bên dưới; `--list` để xem tên đang có.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";

/** model tạo ảnh mặc định — đổi theo `--list` nếu Google đổi tên */
const DEFAULT_MODEL = "gemini-3-pro-image"; // Nano Banana Pro (người chơi chọn)
const API = "https://generativelanguage.googleapis.com/v1beta";
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

function args() {
  const a = process.argv.slice(2), o = { ref: [] };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === "--list") o.list = true;
    else if (k === "--ref") o.ref.push(a[++i]);
    else if (k.startsWith("--")) o[k.slice(2)] = a[++i];
  }
  return o;
}

function apiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const f = resolve(import.meta.dirname, "../.env.local");
  if (existsSync(f)) {
    const m = readFileSync(f, "utf8").match(/^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\s]+)/m);
    if (m) return m[1];
  }
  console.error("Thiếu GEMINI_API_KEY (biến môi trường hoặc .env.local ở gốc repo).");
  process.exit(2);
}

async function call(path, init = {}) {
  const r = await fetch(`${API}/${path}`, { ...init, headers: { "x-goog-api-key": apiKey(), "content-type": "application/json" } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error(`Lỗi API ${r.status}: ${j.error?.message ?? r.statusText}`);
    process.exit(1);
  }
  return j;
}

const o = args();

if (o.list) {
  const j = await call("models?pageSize=1000");
  for (const m of j.models ?? []) {
    if (/image|imagen/i.test(m.name) && m.supportedGenerationMethods?.some((x) => /generateContent|predict/.test(x)))
      console.log(`${m.name.replace("models/", "")}  —  ${m.displayName ?? ""}`);
  }
  process.exit(0);
}

const prompt = o["prompt-file"] ? readFileSync(o["prompt-file"], "utf8") : o.prompt;
if (!prompt || !o.out) {
  console.error("Cần --prompt hoặc --prompt-file, và --out.");
  process.exit(2);
}
const parts = [{ text: prompt }];
for (const f of o.ref) {
  const mime = MIME[extname(f).toLowerCase()];
  if (!mime) { console.error(`Ảnh tham chiếu không hỗ trợ: ${f}`); process.exit(2); }
  parts.push({ inline_data: { mime_type: mime, data: readFileSync(f).toString("base64") } });
}
const model = o.model ?? process.env.GEMINI_IMAGE_MODEL ?? DEFAULT_MODEL;
const body = {
  contents: [{ parts }],
  generationConfig: { responseModalities: ["IMAGE"], ...(o.aspect ? { imageConfig: { aspectRatio: o.aspect } } : {}) },
};
const j = await call(`models/${model}:generateContent`, { method: "POST", body: JSON.stringify(body) });
const img = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
if (!img) {
  const why = j.candidates?.[0]?.finishReason ?? j.promptFeedback?.blockReason ?? "không rõ";
  const text = j.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text;
  console.error(`Không có ảnh trả về (lý do: ${why})${text ? `\n${text}` : ""}`);
  process.exit(1);
}
const data = (img.inlineData ?? img.inline_data).data;
mkdirSync(dirname(resolve(o.out)), { recursive: true });
writeFileSync(o.out, Buffer.from(data, "base64"));
console.log(`Đã lưu ${o.out} (model ${model})`);
