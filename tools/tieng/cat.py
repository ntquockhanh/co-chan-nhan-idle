"""Cắt 84 bản thu người chơi chọn 2026-12-30 (art-inbox/tieng-chieu, nguồn ở CREDITS.md) thành src/assets/audio/sfx/*.m4a: lấy đoạn hay, lọc ù nền, khử rè, chỉnh cùng độ to.
Chạy trên macOS (cần afconvert, numpy)."""
import json, subprocess, tempfile, wave
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[2]; IN = R / "art-inbox/tieng-chieu"; OUT = R / "src/assets/audio/sfx"; SR = 44100
# tên: (từ giây, tới giây, vào dần, tắt dần, bỏ trầm dưới Hz). Tệp nguồn cùng tên, trừ các tên trong NGUON
CLIPS = {
    # gió, đất đá
    "loc": (33.6, 38.2, .35, 1.6, 40), "gust": (.43, 3.1, .06, 1.2, 60), "giobuot": (14.2, 18.4, .4, 1.4, 40), "hut": (2, 5, 1.5, .3, 80), "khino": (.62, 2.7, .015, 1.2, 45),
    "cat": (5.82, 8.6, .06, .9, 120), "danut": (.19, 1.5, .001, .6, 35), "daroi": (12.3, 16.2, .15, 1.6, 35), "datrung": (.1, 3.9, .08, 1.5, 28), "nen": (4.89, 5.75, .003, .35, 40),
    # nước, băng
    "song": (3.35, 7.6, .25, 1.6, 40), "xiet": (3, 6, .25, 1, 60), "tung": (18.62, 22, .001, 1.7, 35), "nuocrut": (.33, 3.3, .03, 1, 60), "bongnuoc": (1.32, 4.2, .06, .8, 60),
    "bangvo": (5.535, 6.3, .001, .25, 120), "banglo": (.5, 4.4, .05, 1.4, 35), "bangnut": (.61, 2.12, .003, .2, 500),
    # lửa, sét
    "luabung": (5.78, 8.4, .005, 1.3, 40), "luachay": (1, 4.6, .25, 1.2, 60), "nolon": (.02, 4.2, .001, 2, 30), "nogan": (.03, 1.9, .001, .9, 35), "dungnham": (8, 11.4, .2, 1.2, 60),
    "set": (.1, 3.6, .002, 1.7, 32), "sam": (.3, 4.6, .3, 2, 30), "dien": (.1, 2.4, .01, .5, 120), "giat": (.04, 3, .001, 1.6, 35),
    # ánh sáng, sao
    "vut": (2.42, 4.4, .05, .9, 60), "saoroi": (8.1, 11.9, .3, 1.2, 45), "chuong": (.14, 3.5, .001, 2, 120), "leng": (.1, 3, .01, .5, 400), "gong": (.07, 4.1, .002, 2.4, 35),
    # binh khí
    "chemgio": (0, .38, .004, .08, 90), "vungnang": (5.9, 6.46, .005, .12, 60), "rutkiem": (3.86, 4.74, .01, .14, 200), "kimloai": (.735, 1.75, .001, .4, 150), "khien": (16.92, 17.62, .001, .22, 150),
    "giap": (3.2, 4.75, .002, .35, 120), "xich": (17.5, 19.65, .02, .35, 200), "camgo": (.15, 1, .002, .3, 60), "cung": (.08, 2, .02, .5, 80), "catthit": (.93, 1.24, .002, .08, 80), "roi": (9.96, 10.78, .005, .2, 90),
    # quyền cước, hồn quỷ
    "dam": (.01, .65, .002, .2, 45), "xuong": (2.08, 2.55, .001, .15, 120), "vai": (.08, .52, .01, .1, 70), "trong": (5.2, 6.6, .004, .7, 28), "tim": (.68, 2.8, .01, .2, 30),
    "thet": (4.44, 6, .005, .15, 150), "quyrit": (38.78, 41.4, .005, .9, 250), "khoc": (4.42, 8.05, .01, .4, 150), "ren": (1, 4.8, .15, 1.2, 90), "thitham": (1.95, 5, .15, .8, 200), "hu": (26, 30.2, .5, 1.6, 90), "hathoi": (.38, 3, .01, .9, 90),
    # thú, chim, côn trùng
    "hogam": (.08, 2.3, .01, .4, 45), "gau": (.28, 1.9, .01, .2, 45), "soi": (1.6, 5.1, .3, 1.2, 150), "cho": (2.38, 3.95, .02, .25, 70), "heo": (2.1, 3.95, .02, .15, 200), "trau": (19.48, 21.7, .02, .4, 70), "voi": (3.55, 6.2, .01, .4, 90),
    "ngua": (10.68, 12.28, .003, .1, 250), "casau": (15, 17.8, .1, .6, 30), "coc": (.68, 1.32, .005, .12, 90), "khi": (.65, 2.78, .02, .25, 250), "doi": (8.25, 9.56, .01, .12, 900), "ran": (11.12, 13.2, .01, .12, 500), "rong": (100.8, 104.95, .06, .5, 45),
    "ung": (7.55, 9.25, .003, .35, 500), "hac": (.05, 2.6, .03, .6, 250), "qua": (3.72, 4.78, .005, .08, 250), "canh": (3.25, 5.12, .01, .15, 90), "ong": (.1, 2.6, .15, .6, 110),
    # cây, độc, ăn nuốt
    "go": (13.45, 15.98, .05, .15, 45), "gogay": (6.33, 7.08, .003, .3, 70), "la": (0, 2.2, .2, .6, 250), "xi": (.4, 2.6, .02, .7, 300), "soibun": (2.2, 5.2, .08, .5, 60), "thoigian": (.05, 2.72, .002, .1, 200),
    "ngoam": (4.15, 5.2, .01, .25, 100), "nhai": (9, 11.6, .06, .4, 60), "nuot": (.96, 1.33, .003, .06, 60), "nhot": (5.15, 6.2, .01, .2, 90),
}
NGUON = {"nuocrut": "rut", "hogam": "ho"}  # tên cũ "rut" là rút kiếm, "ho" là hộ thể: đổi để khỏi lẫn
RE = {"bangnut": (3, 3.35), "nen": (5.8, 6.5), "roi": (11.3, 12.8), "kimloai": (2.6, 3.4), "rutkiem": (5.2, 6.4), "xuong": (3.6, 3.95), "gogay": (7.4, 8.3), "tim": (1.4, 1.7), "coc": (.1, .6), "ung": (5, 7), "ran": (13.4, 14.4), "doi": (7, 8), "vungnang": (4.6, 5.7)}  # giây nào trong tệp chỉ có tiếng rè
TREN = {"tim": 420}  # bỏ cao trên ngần này Hz
TRAM = {"tim", "sam", "gong", "trong", "datrung", "chuong", "casau"}  # tiếng trầm: đo độ to từ 60 Hz thay vì 180 Hz
PUSH = {"bangvo": 1.9, "bangnut": 1.6, "catthit": 1.5, "xuong": 1.5, "chemgio": 1.4, "camgo": 1.3, "coc": 1.2, "nuot": 1.2, "ngoam": 1.2, "vai": 1.1}  # tiếng rất ngắn: nén lại cho nghe đủ to
NHAN = {"cung": 1.02}  # tự đặt giây nhấn: tên bay to gần bằng lúc cắm
LOUD, DAI = .175, .22  # độ to phần to nhất trong 0,1 giây · tiếng kéo dài nghe to hơn tiếng ngắn: dài gấp đôi thì hạ chừng 1,3 dB

def khu_re(x, nen, day=.16):
    """Bớt tiếng rè nền: đo phổ ở đoạn chỉ có rè, dải nào không vượt hẳn mức đó thì hạ xuống còn `day` lần"""
    n, h = 1024, 256; w = np.sin(np.pi * (np.arange(n) + .5) / n)
    def cat(y): y = np.pad(y, (n, n + h)); return np.lib.stride_tricks.sliding_window_view(y, n)[::h] * w
    N = np.sqrt((abs(np.fft.rfft(cat(nen)[4:-5], axis=1)) ** 2).mean(0)); S = np.fft.rfft(cat(x), axis=1); g = np.clip((abs(S) / (N * 2.2 + 1e-9) - 1) / 1.2, 0, 1)
    k = np.ones(3) / 3; g = np.apply_along_axis(np.convolve, 1, g, k, "same"); g = np.maximum(g, .6 * np.vstack([g[:1], g[:-1]])); y = np.fft.irfft(S * (day + (1 - day) * g), n, axis=1) * w  # nhả từ từ để đuôi tiếng không cụt
    o = np.zeros(h * (len(y) - 1) + n)
    for i, f in enumerate(y): o[i * h:i * h + n] += f
    return o[n:n + len(x)] / 2

def main():
    OUT.mkdir(parents=True, exist_ok=True); meta = {}
    with tempfile.TemporaryDirectory() as t:
        for name, (a, b, fi, fo, hp) in CLIPS.items():
            s = NGUON.get(name, name); f = next(p for p in (IN / f"{s}.mp3", IN / f"{s}.wav") if p.exists()); subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", str(f), f"{t}/s.wav"], check=True)
            w = wave.open(f"{t}/s.wav"); src = (np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, w.getnchannels()) / 32768).mean(1); lay = lambda p, q: src[int(p * SR):int(q * SR)].copy()
            x = lay(a, b)
            if name in RE: x = khu_re(x, lay(*RE[name]))
            n = len(x); q = np.fft.rfftfreq(2 * n, 1 / SR); X = np.fft.rfft(x, 2 * n) * (1 / (1 + (hp / np.maximum(q, 1)) ** 6)) ** .5
            if name in TREN: X *= (1 / (1 + (q / TREN[name]) ** 6)) ** .5
            x = np.fft.irfft(X)[:n]; k = max(1, int(fi * SR)); x[:k] *= np.linspace(0, 1, k); k = int(fo * SR); x[-k:] *= np.cos(np.linspace(0, np.pi, k)) / 2 + .5
            M = np.fft.rfft(x); M[np.fft.rfftfreq(n, 1 / SR) < (60 if name in TRAM else 180)] = 0; h = np.fft.irfft(M, n); win = SR // 10; top = max(np.sqrt((h[i:i + win] ** 2).mean()) for i in range(0, max(1, n - win), win // 2))  # độ to phần tai nghe rõ
            lau = sum(np.sqrt((h[i:i + win] ** 2).mean()) > top / 2 for i in range(0, max(1, n - win), win // 2)) * .05; x *= LOUD / top * PUSH.get(name, 1) * max(1, lau / .3) ** -DAI; pk = abs(x).max(); x = np.tanh(x) if name in PUSH else x * min(1, .95 / pk)  # nén đỉnh thì méo, chỉ dùng cho tiếng gãy, vỡ, cắm
            w = wave.open(f"{t}/o.wav", "w"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()); w.close()
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000" if n > 1.5 * SR else "64000", "-q", "127", "--no-filler", f"{t}/o.wav", str(OUT / f"{name}.m4a")], check=True)
            env = np.array([np.sqrt((h[i:i + 441] ** 2).mean()) for i in range(0, n - 441, 441)]); meta[name] = [round(n / SR, 2), NHAN.get(name, round(int(np.argmax(env > env.max() * .62)) * .01, 2))]; print(name.ljust(9), f"{n / SR:.2f}s đỉnh {pk:.2f} nhấn {meta[name][1]}")
        (OUT / "sfx.json").write_text(json.dumps(meta))  # [dài mấy giây, bật to lên ở giây thứ mấy]
    print(sum(p.stat().st_size for p in OUT.glob("*.m4a")) // 1024, "kB")
main()
