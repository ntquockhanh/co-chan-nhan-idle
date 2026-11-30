import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = "/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf"
def font(sz, w="Bold"):
    f = ImageFont.truetype(F, sz)
    try: f.set_variation_by_name(w)
    except Exception: pass
    return f
CREAM = (246, 233, 200, 255)
def render(src, out, labels, compass):
    im = Image.open(src).convert("RGBA")
    W, H = im.size
    plates = Image.new("RGBA", im.size, (0,0,0,0)); pd = ImageDraw.Draw(plates)
    glow = Image.new("RGBA", im.size, (0,0,0,0)); gd = ImageDraw.Draw(glow)
    text = Image.new("RGBA", im.size, (0,0,0,0)); td = ImageDraw.Draw(text)
    items = []
    for L in labels:
        x, y = L["at"]; size = L.get("size", 22)
        lines = [(L["name"], font(size))]
        if L.get("sub"): lines.append((L["sub"], font(max(15, int(size*0.7)), "SemiBold")))
        boxes = [td.textbbox((0,0), t, font=f) for t,f in lines]
        ws = [b[2]-b[0] for b in boxes]; hs = [b[3]-b[1] for b in boxes]
        gap = 4; th = sum(hs) + gap*(len(lines)-1); tw = max(ws)
        px, py = 12, 8
        x0, y0 = x - tw/2 - px, y - th/2 - py
        if not L.get("bare"):
            pd.rounded_rectangle((x0, y0, x0+tw+2*px, y0+th+2*py), radius=8, fill=(18,16,14,165), outline=(200,170,110,90), width=1)
        cy = y - th/2
        for (t,f),w,h,b in zip(lines, ws, hs, boxes):
            tx, ty = x - w/2 - b[0], cy - b[1]
            for d in ((0,0),):
                gd.text((tx,ty), t, font=f, fill=(0,0,0,255), stroke_width=3, stroke_fill=(0,0,0,255))
            td.text((tx,ty), t, font=f, fill=CREAM)
            cy += h + gap
    plates = plates.filter(ImageFilter.GaussianBlur(0.8))
    glow = glow.filter(ImageFilter.GaussianBlur(3))
    # compass letters
    cx, cyy, r = compass
    for t,(dx,dy) in {"Bắc":(0,-1),"Nam":(0,1),"Tây":(-1,0),"Đông":(1,0)}.items():
        f = font(18); b = td.textbbox((0,0), t, font=f); w=b[2]-b[0]; h=b[3]-b[1]
        off = {"Bắc":(0,-r+4),"Nam":(0,r+6),"Tây":(-r-4,0),"Đông":(r+14,0)}[t]
        tx = cx + off[0] - w/2 - b[0]; ty = cyy + off[1] - h/2 - b[1]
        ty = max(3, ty)
        tx = max(4, tx)
        gd.text((tx,ty), t, font=f, fill=(0,0,0,255), stroke_width=3, stroke_fill=(0,0,0,255))
        td.text((tx,ty), t, font=f, fill=CREAM)
    glow2 = glow.filter(ImageFilter.GaussianBlur(1))
    out_im = Image.alpha_composite(im, plates)
    out_im = Image.alpha_composite(out_im, glow); out_im = Image.alpha_composite(out_im, glow2)
    out_im = Image.alpha_composite(out_im, text)
    out_im.convert("RGB").save(out, quality=93)
if __name__ == "__main__":
    spec = json.load(open(sys.argv[1]))
    render(spec["src"], spec["out"], spec["labels"], spec["compass"])
