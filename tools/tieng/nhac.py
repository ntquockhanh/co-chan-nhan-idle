"""Cắt nhạc sân đấu thành bản lặp vòng: art-inbox/am-thanh/nhac/mountain-emperor.mp3 → src/assets/audio/tran.m4a
Chạy trên macOS (cần afconvert, numpy). Nhạc 120 nhịp/phút; ô nhịp ở giây 72 trùng ô nhịp ở giây 8, nên phát 0→72 rồi quay về 8."""
import pathlib, subprocess, tempfile, wave
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parents[2]; SR, A, B, X = 44100, 8, 72, .06  # đầu vòng, cuối vòng, đoạn hòa hai đầu (giây)
OUT = ROOT / "src/assets/audio/tran.m4a"
with tempfile.TemporaryDirectory() as t:
    subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", str(ROOT / "art-inbox/am-thanh/nhac/mountain-emperor.mp3"), f"{t}/a.wav"], check=True)
    w = wave.open(f"{t}/a.wav"); x = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2) / 32768; s = lambda v: int(round(v * SR))
    P = s(1); a = x[s(B) - P:s(B) + P].mean(1); lag = range(-s(.03), s(.03)); c = [float(a @ x[s(A) - P + k:s(A) + P + k].mean(1)) for k in lag]; k = lag[int(np.argmax(c))]; r = max(c) / (np.linalg.norm(a) * np.linalg.norm(x[s(A) - P + k:s(A) + P + k].mean(1)))
    y = x[:s(B + .5)].copy(); e = s(B - .15); f = s(X); u = np.linspace(0, np.pi / 2, f)[:, None]; shift = s(B) - s(A)
    y[e:e + f] = y[e:e + f] * np.cos(u) ** 2 + x[e - shift:e - shift + f] * np.sin(u) ** 2; y[e + f:] = x[e - shift + f:len(y) - shift]  # từ đây về sau chính là khúc quanh giây 8: trình giải mã lệch vài phần trăm giây vẫn liền
    y = np.clip(y * .97, -1, 1); w = wave.open(f"{t}/o.wav", "w"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype("<i2").tobytes()); w.close()
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "112000", "-q", "127", f"{t}/o.wav", str(OUT)], check=True)
print(f"lech {k} mau, giong {r:.2f}, {OUT.stat().st_size // 1024} kB, rms {np.sqrt((y ** 2).mean()):.3f}")
