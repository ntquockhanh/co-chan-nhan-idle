"""Cắt các bản thu CC0 (art-inbox/am-thanh/*.mp3, nguồn ghi trong nguon.json và CREDITS.md) thành src/assets/audio/sfx/*.m4a: lấy đoạn hay, lọc ù nền, chỉnh cùng độ to.
Chạy trên macOS (cần afconvert, numpy). Hai tiếng trống, đất đá dựng bằng dung.ts vào cùng thư mục art-inbox/am-thanh."""
import json, subprocess, tempfile, wave
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[2]; IN = R / "art-inbox/am-thanh"; OUT = R / "src/assets/audio/sfx"; SR = 44100
# tên: (nguồn, từ giây, tới giây, vào dần, tắt dần, bỏ trầm dưới Hz)
CLIPS = {
    "sam": ("set1", .98, 5.6, .01, 2.2, 30), "set": ("set2", .19, 2.6, .003, 1.2, 40), "ren": ("set1", 2.6, 6.8, .6, 2.5, 30),
    "chem": ("chem1", 0, 1.05, .004, .5, 90), "rut": ("chem2", .18, 1.5, .01, .15, 400),
    "nuoc1": ("song1", 0, 2.15, .002, .8, 45), "nuoc2": ("song2", 0, 1.7, .001, .7, 45), "sui": ("doc1", .85, 3.35, .02, .3, 90), "sui2": ("doc2", 0, 3.2, .05, .5, 220),
    "lua": ("lua1", .1, 3.7, .03, 1.2, 40), "rong": ("rong1", 0, 3.5, .01, .6, 40),
    "bangran": ("bang1", .48, 1.62, .004, .1, 260), "bangvo": ("bang2", .11, .8, .001, .12, 90), "bangvun": ("bang1", 1, 2.38, .004, .25, 260),
    "gio": ("gio1", .06, 2.3, .02, .7, 40), "loc": ("gio2", .55, 5.6, .3, 1.6, 40),
    "gam": ("gam1", 0, .9, .002, .25, 60), "gu": ("gam2", .3, 3.6, .05, 1.1, 45),
    "hon": ("hon1", .45, 3.7, .2, .6, 120), "thi": ("hon2", 1.25, 6.4, .02, .6, 150),
    "tenrut": ("ten1", .1, .6, .03, .02, 200), "cung": ("ten2", 1.34, 2.35, .001, .4, 90), "cam": ("ten2", 2.46, 3.35, .001, .6, 90),
    "chuong": ("sang1", .02, 1.42, .01, .5, 330), "no": ("sang2", 0, 4.2, .002, 2.6, 35),
    "xich": ("xich1", .02, 2.5, .01, .3, 380), "khoa": ("xich2", 1.18, 2.05, .002, .3, 120),
    "ho": ("ho1", 0, 2.7, .004, .9, 60), "hoi": ("ho2", .1, 3.6, .01, 1, 60),
    "trong": ("trong", 0, 2.1, 0, .6, 30), "dat": ("datda", 0, 2.5, 0, .7, 30),
}
PUSH = {"bangran": 1.9, "bangvo": 1.9, "bangvun": 1.9, "khoa": 1.4}  # tiếng nứt vỡ rất ngắn: nén lại cho nghe đủ to
LOUD, MONO = .16, {"chem", "rut", "sui", "bangran", "bangvo", "bangvun", "tenrut", "cung", "cam", "chuong", "xich", "nuoc2", "sui2"}
def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        src, meta = {}, {}
        for name, (s, a, b, fi, fo, hp) in CLIPS.items():
            if s not in src:
                f = next(p for p in (IN / f"{s}.mp3", IN / f"{s}.wav") if p.exists()); subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", str(f), f"{t}/{s}.wav"], check=True)
                w = wave.open(f"{t}/{s}.wav"); x = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, w.getnchannels()) / 32768; src[s] = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
            x = src[s][int(a * SR):int(b * SR)].copy(); n = len(x)
            X = np.fft.rfft(x, 2 * n, axis=0); f = np.fft.rfftfreq(2 * n, 1 / SR)[:, None]; x = np.fft.irfft(X * (1 / (1 + (hp / np.maximum(f, 1)) ** 6)) ** .5, axis=0)[:n]
            if fi: k = int(fi * SR); x[:k] *= np.linspace(0, 1, k)[:, None]
            k = int(fo * SR); x[-k:] *= (np.cos(np.linspace(0, np.pi, k)) / 2 + .5)[:, None]
            m = x.mean(1); M = np.fft.rfft(m); M[np.fft.rfftfreq(n, 1 / SR) < 180] = 0; h = np.fft.irfft(M, n); win = SR // 10; top = max(np.sqrt((h[i:i + win] ** 2).mean()) for i in range(0, max(1, n - win), win // 2))  # độ to phần tai nghe rõ
            x *= LOUD / top * PUSH.get(name, 1); pk = abs(x).max(); x = np.tanh(x) if pk > .9 else x
            if name in MONO: x = x.mean(1, keepdims=True)
            w = wave.open(f"{t}/o.wav", "w"); w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()); w.close()
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "56000" if x.shape[1] == 1 else "88000", "-q", "127", f"{t}/o.wav", str(OUT / f"{name}.m4a")], check=True)
            env = [np.sqrt((h[i:i + 441] ** 2).mean()) for i in range(0, n - 441, 441)]; meta[name] = [round(n / SR, 2), round(int(np.argmax(np.array(env) > max(env) * .62)) * .01, 2)]; print(name.ljust(8), f"{n / SR:.2f}s dinh {pk:.2f} nhan@{np.argmax(env) * .01:.2f}s {(OUT / f'{name}.m4a').stat().st_size // 1024}kB")
        (OUT / "sfx.json").write_text(json.dumps(meta))  # [dài mấy giây, bật to lên ở giây thứ mấy]
    print(sum(p.stat().st_size for p in OUT.glob("*.m4a")) // 1024, "kB")
main()
