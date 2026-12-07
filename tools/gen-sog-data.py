# -*- coding: utf-8 -*-
"""
Sinh dữ liệu Cổ phổ / Sát chiêu phổ từ docs/ref (chạy: python tools/gen-sog-data.py).

Đầu ra:
  src/data/guSog.ts      — dữ kiện infobox Saga of Gu cho Cổ trong Cổ phổ + tên Hán tự (wiki Cổ Tiên Lộ)
  src/data/moveCodex.ts  — Sát chiêu phổ: sát chiêu Saga of Gu (không ghi bậc tiên) + sát chiêu wiki Cổ Tiên Lộ

Chỉ lấy dữ kiện (tên, bậc, lưu phái, Cổ thành phần, người dùng, chương). Không lấy văn xuôi.
Với wiki Cổ Tiên Lộ không lấy chỉ số / hồi chiêu / cách nhận (thiết kế riêng của game đó).
Tên Hán Việt của tên riêng và sát chiêu ít gặp là bản dịch tạm của game.
"""
import json, re, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
REF = os.path.join(ROOT, "docs", "ref")
SRC = os.path.join(ROOT, "src", "data")


def tsv(path):
    lines = [l for l in open(os.path.join(REF, path), encoding="utf8").read().split("\n") if l and not l.startswith("#")]
    head = lines[0].split("\t")
    return [dict(zip(head, l.split("\t"))) for l in lines[1:]]


# ── Tên người (Hán Việt quen dùng; tên chưa chắc giữ phiên âm) ──
PEOPLE = {
    "Fang Yuan": "Phương Nguyên", "Fang Zheng": "Phương Chính", "Bai Ning Bing": "Bạch Ngưng Băng",
    "Bai Clan of Bai Gu Mountain": "Bạch gia núi Bạch Cốt", "Blood Sea Ancestor": "Huyết Hải Lão Tổ",
    "Chang Shan Yin": "Thường Sơn Âm", "Chou Jiu": "Thù Cửu", "Dong Fang Yu Liang": "Đông Phương Dư Lượng",
    "Feng Jiu Ge": "Phong Cửu Ca", "First gen Gu Yue": "Cổ Nguyệt đời thứ nhất", "Flower Wine Monk": "Hoa Tửu Hành Giả",
    "Ge Yao": "Cát Dao", "Genesis Lotus Immortal Venerable": "Nguyên Liên Tiên Tôn", "Gu Yue Bo": "Cổ Nguyệt Bác",
    "Gu Yue Chi Cheng": "Cổ Nguyệt Xích Thành", "Gu Yue Chi Lian": "Cổ Nguyệt Xích Luyện", "Gu Yue Chi Shan": "Cổ Nguyệt Xích Sơn",
    "Gu Yue Clan Secret Hall Elder (holder)": "Trưởng lão mật đường Cổ Nguyệt",
    "Gu Yue Fourth Generation Clan Leader (user)": "Tộc trưởng Cổ Nguyệt đời thứ tư",
    "Gu Yue Man Shi": "Cổ Nguyệt Man Thạch", "Gu Yue Mo Bei": "Cổ Nguyệt Mạc Bắc", "Gu Yue Qing Shu": "Cổ Nguyệt Thanh Thư",
    "Gu Yue Yao Ji": "Cổ Nguyệt Dược Cơ", "Hao Ji Liu": "Hạo Kích Lưu", "Hei Lou Lan": "Hắc Lâu Lan",
    "Jade Eye Stone Monkey King": "Ngọc Nhãn Thạch Hầu Vương", "Jia Fu": "Giả Phú", "Jia Jin Sheng": "Giả Kim Sinh",
    "Lang Ya Land Spirit": "Địa linh Lang Gia", "Li Xiao Bai": "Lý Tiểu Bạch", "Little Hu Immortal": "Tiểu Hồ Tiên",
    "Long Hair Ancestor": "Trường Mao Lão Tổ", "Lord Sky Crane": "Thiên Hạc Thượng Nhân", "Ma Hong Yun": "Mã Hồng Vận",
    "Night Wolf King": "Dạ Lang Vương", "Ouyang Bi Sang": "Âu Dương Bích Tang", "Pan Ping": "Phan Bình",
    "Pei Yan Fei": "Bùi Yến Phi", "Shang Xin Ci": "Thương Tâm Từ", "Shang Yan Fei": "Thương Yến Phi",
    "Star Lord Wan Xiang": "Tinh Chủ Vạn Tượng", "Tai Bai Yun Sheng": "Thái Bạch Vân Sinh",
    "Thieving Heaven Demon Venerable": "Đạo Thiên Ma Tôn", "Tie Clan": "Thiết gia", "Tie Dao Ku": "Thiết Đao Khổ",
    "Tie Mu Bai": "Thiết Mộ Bạch", "Tie Ruo Nan": "Thiết Nhược Nam", "Tie Xue Leng": "Thiết Huyết Lãnh",
    "Xiao Mang": "Tiêu Mang", "Xiong Jiao Man": "Hùng Giao Man", "Xiong Li": "Hùng Lực", "Xiong Lin": "Hùng Lâm",
    "Ye Fan": "Diệp Phàm", "Zhang San San": "Trương Tam Tam", "Chen Cui Hua": "Trần Thúy Hoa", "Gao Yang": "Cao Dương",
    "Blade Demon": "Đao Ma", "Grey Bone Scholar": "Hôi Cốt Thư Sinh",
    # người dùng sát chiêu
    "Hei Cheng": "Hắc Thành", "Yu Fei": "Vũ Phi", "Xue Song Zi": "Tuyết Tùng Tử", "Ma Ying Jie": "Mã Anh Kiệt",
    "Ma Zun": "Mã Tôn", "Wu Shuai": "Ngô Soái", "Fairy Li Shan": "Lệ Sơn tiên tử", "Mo Li": "Mặc Lệ",
    "Mo Yao": "Mặc Dao", "Nu Er Tu": "Nô Nhĩ Đồ", "Jiang Bao Ya": "Giang Bảo Nha", "Liu Wen Wu": "Lưu Văn Vũ",
    "Mo Shi Kuang": "Mặc Sư Cuồng", "Giant Sun Immortal Venerable": "Cự Dương Tiên Tôn",
    "Spectral Soul Demon Venerable": "U Hồn Ma Tôn", "Star Constellation Immortal Venerable": "Tinh Túc Tiên Tôn",
    "Paradise Earth Immortal Venerable": "Lạc Thổ Tiên Tôn", "Ge Tribe Leader": "Tộc trưởng Cát bộ",
    "Ye Lui Sang": "Gia Luật Tang", "Duke Long": "Long Công", "Qi Sea Ancestor": "Khí Hải Lão Tổ",
    "Bo Qing": "Bạc Thanh", "Fairy Yu Xiu": "Vũ Tú tiên tử", "Wan Gu Chou": "Vạn Cổ Sầu",
}


def person(n):
    n = n.strip()
    return PEOPLE.get(n, n)


ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6, "VII": 7, "VIII": 8, "IX": 9}
RANK_VN = ["", "Nhất", "Nhị", "Tam", "Tứ", "Ngũ", "Lục", "Thất", "Bát", "Cửu"]


def rank_note(s):
    """'III as of ch. 230 V as of ch. 2300' → 'Tam chuyển (chương 230) · Ngũ chuyển (chương 2300)'; chỉ khi có ≥2 mức"""
    parts = re.findall(r"\b(IX|VIII|VII|VI|IV|V|III|II|I)\b(?: as of ch\. (\d+))?", s or "")
    if len(parts) < 2:
        return None
    return " · ".join(f"{RANK_VN[ROMAN[r]]} chuyển" + (f" (chương {c})" if c else "") for r, c in parts)


def split_aka(s):
    """Saga of Gu dính liền các tên khác: tách ở chỗ chữ thường liền chữ hoa / sau 'Gu' liền chữ thường"""
    if not s:
        return []
    s = re.sub(r"([a-z])([A-Z])", r"\1|\2", s)
    s = re.sub(r"\bGu(?=[a-z])", "Gu|", s)
    s = s.replace("Lotusportable", "Lotus|portable").replace("springmovable", "spring|movable")
    return [x.strip() for x in s.split("|") if x.strip()]


EFFECT_VN = {"Movement": "Di chuyển", "Support": "Hỗ trợ", "Investigative": "Trinh sát", "Defensive": "Phòng ngự",
             "Expenditure": "Tiêu hao", "Healing": "Trị liệu", "Transformation": "Biến hóa", "Cultivation": "Tu luyện",
             "Offensive": "Tấn công", "Storage": "Trữ vật", "Assistance": "Phụ trợ"}

PATH_EN = {"Strength Path": "luc", "Wind Path": "phong", "Water Path": "thuy", "Fire Path": "viem", "Flame Path": "viem",
           "Ice Path": "bang", "Ice Snow Path": "bang", "Metal Path": "kim", "Earth Path": "tho", "Wood Path": "moc",
           "Moon Path": "nguyet", "Wisdom Path": "tri", "Soul Path": "hon", "Enslavement Path": "no",
           "Refinement Path": "luyen", "Information Path": "tin", "Light Path": "quang", "Sound Path": "am",
           "Dream Path": "mong", "Cloud Path": "van", "Time Path": "tru", "Blood Path": "huyet", "Bone Path": "cot",
           "Star Path": "tinh", "Space Path": "vu", "Human Path": "nhan", "Lightning Path": "loi", "Qi Path": "khi",
           "Sword Path": "kiem", "Transformation Path": "bien", "Poison Path": "doc", "Luck Path": "vandao",
           "Shadow Path": "anh", "Theft Path": "thau", "Soldier Path": "binh", "Blade Path": "dao", "Food Path": "thuc"}

# Cổ thành phần không có trong Cổ phổ (tên tạm dịch)
GU_EXTRA_VN = {
    "Wind Overlord Gu": "Phong Bá Cổ", "Starlight Gu": "Tinh Quang Cổ", "Lightning Spear Gu": "Lôi Thương Cổ",
    "Star Thought Gu": "Tinh Niệm Cổ", "Five String Zither Gu": "Ngũ Huyền Cầm Cổ", "Learning Gu": "Học Cổ",
    "Ant Nest": "Nghĩ Sào", "Flying Sword Gu": "Phi Kiếm Cổ", "Self Strength": "Tự Lực", "Cleanse Soul": "Tẩy Hồn",
    "Pulling Mountain": "Bạt Sơn", "Clear Water Gu": "Thanh Thủy Cổ", "Landscape as Before Gu": "Cảnh Như Cố Cổ",
    "Star Shoot Immortal Gu": "Tinh Xạ Tiên Cổ",
}

# ── Tên sát chiêu (Hán Việt tạm dịch) ──
MOVE_VN = {
    "Asura Transformation": "Tu La Biến", "Aurora Bird": "Cực Quang Điểu", "Beast Phantom Retract": "Thú Ảnh Hồi Thu",
    "Bitter Taste": "Khổ Vị", "Black Wind Break": "Hắc Phong Phá", "Blade Wind Strong Slash": "Đao Phong Cường Trảm",
    "Blood Refinement Snake": "Huyết Luyện Xà", "Blood Trace Travel": "Huyết Ngân Hành",
    "Blue Phoenix Totem": "Thanh Loan Đồ Đằng", "Blurred Grey Eyes": "Hôi Mông Nhãn",
    "Breath Concealment Ice Pearl": "Liễm Tức Băng Châu", "Brush Stroke": "Bút Họa",
    "Burial Dragon Sand Coffin": "Táng Long Sa Quan", "Chaotic Intent Dispels Dream": "Loạn Ý Phá Mộng",
    "Chaotic Shooting Blades": "Loạn Xạ Phi Đao", "Cloud Light Butterfly": "Vân Quang Điệp",
    "Cloud Whirlpool": "Vân Toàn Qua", "Coiling Tree Vines": "Bàn Thụ Đằng",
    "Congregated Human Talent": "Tụ Nhân Tài", "Cracked Soil Shattering Life": "Liệt Thổ Toái Sinh",
    "Crane Crossing Neck": "Hạc Giao Cảnh", "Dark Capital Strength Tiger": "Ám Đô Lực Hổ", "Dark Fire": "Ám Hỏa",
    "Dark Vortex": "Ám Toàn Qua", "Dazzling Star Armor": "Huyễn Tinh Giáp",
    "Despicable Penetrating Blade": "Đê Tiện Xuyên Đao", "Devour Heaven and Earth": "Thôn Thiên Phệ Địa",
    "Divine Bean Soldier": "Thần Đậu Binh", "Divine Flick": "Thần Đạn Chỉ", "Djinn Transformation": "Thần Đăng Biến",
    "Do Not Care": "Bất Quản", "Dragon Flow Escape": "Long Lưu Độn", "Dragon Head Drill": "Long Đầu Toản",
    "Dragon Horse Spirit": "Long Mã Tinh Hồn", "Dream Within Dream": "Mộng Trung Mộng", "Drifting Snow": "Phiêu Tuyết",
    "Eight Beast Phantoms": "Bát Thú Ảnh", "Eight Sided Ambush": "Bát Diện Mai Phục",
    "Endless Learning": "Học Vô Chỉ Cảnh", "Everlasting Sorrow": "Vạn Cổ Sầu",
    "Fading Heavenly Flower": "Thiên Hoa Điêu Tàn", "Fallen Grey Cloak": "Lạc Hôi Phi Phong",
    "Fire Sea Twin Dragon Kill": "Hỏa Hải Song Long Sát", "Five Fingers Blazing Chains": "Ngũ Chỉ Viêm Tỏa",
    "Flame Demon": "Viêm Ma", "Formation Like Water": "Trận Như Thủy", "Four Arm Earth King": "Tứ Tý Địa Vương",
    "Four Arm Wind King": "Tứ Tý Phong Vương",
    "Fragrant Sorcerer Yin Statue Wolf Transformation": "Hương Vu Âm Tượng Lang Biến",
    "Gold and Silver Lightning Dragon": "Kim Ngân Lôi Long", "Golden Heavenly Saint": "Kim Thiên Thánh",
    "Golden Rainbow Strike": "Kim Hồng Nhất Kích", "Golden-Red Armor": "Kim Xích Giáp",
    "Great Qi Hand Explosion": "Đại Khí Thủ Bạo", "Green City Rampage": "Thanh Thành Tàn Phá",
    "Green Crystal Hero's Path": "Lục Tinh Anh Hùng Lộ", "Grey Meltdown": "Hôi Dung", "Hair Armor": "Mao Giáp",
    "Harboring Malicious Heart": "Bao Tàng Họa Tâm", "Heartache Crying Blood": "Tâm Thống Khấp Huyết",
    "Heaven Envies Heroic Geniuses": "Thiên Đố Anh Tài", "Heaven and Earth Combined Strength": "Thiên Địa Hợp Lực",
    "Heaven and Earth Travel": "Thiên Địa Du", "Heaven-Human Sensation": "Thiên Nhân Cảm Ứng",
    "Heavenly Light Ring": "Thiên Quang Hoàn", "Heavenly Summary Earthly Norm": "Thiên Cương Địa Kỷ",
    "Heavenly Web Protection Veil": "Thiên Võng Hộ Sa", "Hidden Dragon Qi Explosion": "Tiềm Long Khí Bạo",
    "Horse Barrage": "Mã Triều", "Human Executing Heaven’s Work": "Nhân Hành Thiên Sự",
    "Human Revival Sea": "Nhân Hồi Hải", "Humanly Flame Smoke": "Nhân Gian Yên Hỏa",
    "Hundred Disintegrations": "Bách Giải", "Hundred Li Eye": "Bách Lý Nhãn", "Ice Blade Storm": "Băng Nhận Phong Bạo",
    "Ice Mountain Awl": "Băng Sơn Chùy", "Icy Drill Stardust": "Băng Toản Tinh Trần", "Icy Stardust": "Băng Tinh Trần",
    "Icy Wind Blade Wheel": "Băng Phong Nhận Luân", "Icy Yarn": "Băng Ti",
    "Illusory Sand Shifting Shadow": "Huyễn Sa Di Ảnh", "Immemorial Light Fist": "Thái Cổ Quang Quyền",
    "Immemorial Year Monkey Transformation": "Thái Cổ Niên Hầu Biến",
    "Incomplete Freedom Transformation": "Bất Toàn Tự Do Biến", "Inextinguishable Star Target": "Bất Diệt Tinh Tiêu",
    "Infinite Search and Lock": "Vô Cực Sưu Tỏa", "Inflated Balloon": "Khí Cầu Trướng",
    "Ink Slicing Thread": "Mặc Thiết Tuyến", "Ink Transformation": "Mặc Hóa", "Iron Mask Equipment": "Thiết Diện Trang",
    "Joy in Helping People": "Trợ Nhân Vi Lạc", "Killer Bee Stab": "Sát Phong Thứ", "Kong Sheng Tian": "Không Thăng Thiên",
    "Landscape as Before": "Cảnh Như Cố", "Leopard Dash": "Báo Xung", "Life-Saving Recovery Pill": "Cứu Mệnh Hồi Phục Đan",
    "Light Illusion Bat Wings": "Quang Huyễn Bức Dực", "Light Sand Escape": "Quang Sa Độn",
    "Lingering Poisonous Ant Plague": "Triền Độc Nghĩ Ôn", "Lion Fur Armor": "Sư Mao Giáp",
    "Luck Changing Golden Light Path": "Cải Vận Kim Quang Lộ", "Luck Plan Strategy": "Vận Trù Sách",
    "Mad Deity's Blazing Flames": "Cuồng Thần Viêm", "Man as Before": "Nhân Như Cố", "Martial Sand Armor": "Võ Sa Giáp",
    "Micro Sense": "Vi Cảm", "Moon Rise": "Nguyệt Thăng", "My Glorious Spear": "Ngã Vinh Thương",
    "Myriad Army Ant Nest": "Vạn Quân Nghĩ Sào", "Myriad Disintegrations": "Vạn Giải", "Myriad Self": "Vạn Ngã",
    "Nether Ghost Claw": "U Quỷ Trảo", "Nine Cloud Ring": "Cửu Vân Hoàn", "Obscured Heavenly Secret": "Già Thiên Cơ",
    "Phoenix Chirping Divine Flame": "Phượng Minh Thần Viêm", "Phoenix Feather Triple Wing Blade": "Phượng Vũ Tam Dực Đao",
    "Poison Breath": "Độc Tức", "Pot Tossing Cloud": "Đầu Hồ Vân", "Purple-Gold Dragon-Shaped Qi": "Tử Kim Long Hình Khí",
    "Pursuing Flying Sword": "Truy Phi Kiếm", "Qi Lockdown": "Khí Phong Tỏa", "Quick Battle Gale": "Tốc Chiến Phong",
    "Raging Emotion": "Cuồng Tình", "Rat Epidemic": "Thử Ôn", "Refine Self": "Luyện Kỷ",
    "Reverse Worm Dragon": "Nghịch Trùng Long", "Rolling Blade Meat": "Cổn Đao Nhục",
    "Rotting Smell Vicious Cloud": "Hủ Xú Ác Vân", "Scenic Portrait": "Phong Cảnh Họa",
    "Self Strength Phantom": "Tự Lực Hư Ảnh", "Sensory Injury": "Cảm Thương", "Seven Star Light": "Thất Tinh Quang",
    "Shatter Dream": "Toái Mộng", "Six Arm Heavenly Zombie King": "Lục Tý Thiên Cương Vương",
    "Six-Nine Stardust": "Lục Cửu Tinh Trần", "Six-nine Great Windmill": "Lục Cửu Đại Phong Xa",
    "Small Wishful Hand": "Tiểu Như Ý Thủ", "Snow Sparrow Crisis": "Tuyết Tước Nguy",
    "Snowy Wind of No Return": "Tuyết Phong Bất Quy", "Soft Gold Crashing Pillar": "Nhu Kim Chàng Trụ",
    "Soul Taker Battlefield": "Thu Hồn Chiến Trường", "Spinning Golden Bell": "Toàn Kim Chung",
    "Spiral Drill Star Spear": "Toàn Toản Tinh Thương", "Spring Star Rain": "Xuân Tinh Vũ", "State of Disunity": "Ly Tán",
    "Swallow Loss": "Thôn Tổn", "Sword Feather Bladewing": "Kiếm Vũ Đao Sí",
    "Thirty-Eight Sealing Arts": "Tam Thập Bát Phong Thuật", "Thousand Demon Rampage": "Thiên Ma Loạn",
    "Three Head Six Arms": "Tam Đầu Lục Tý", "Three Hearts Combination Soul": "Tam Tâm Hợp Hồn",
    "Through Branches and Leaves": "Xuyên Chi Đạt Diệp", "Thunder Bird": "Lôi Điểu", "Thunder Explosion": "Lôi Bạo",
    "Thunder Note Stream": "Lôi Âm Lưu", "Tiger Lick": "Hổ Thiểm", "Tornado Dragon Whip": "Long Quyển Tiên",
    "Torrential Light Stream": "Bôn Quang Lưu", "Tossing pearls in the dark": "Minh Châu Ám Đầu",
    "Transient White Cloud City Suppression": "Phù Vân Bạch Thành Trấn",
    "Twelve Zodiac Battle Formation": "Thập Nhị Sinh Tiếu Chiến Trận", "Twin Snake Attack": "Song Xà Kích",
    "Unfamiliar Face": "Mạch Sinh Diện", "Upper-Lower Breathless Qi": "Thượng Hạ Bất Tiếp Khí",
    "Verdant Sun Flame Cloak": "Thanh Dương Viêm Bào", "Virtuous Submission": "Dĩ Đức Phục Nhân",
    "Vortex Sweep": "Toàn Qua Tảo", "Water Spirit Transformation": "Thủy Linh Biến",
    "White Bone Battlefield": "Bạch Cốt Chiến Trường", "Willow Wind": "Liễu Phong",
    "Wind Suction Life Twister": "Hấp Phong Sinh Quyển", "World Devouring Qi": "Thôn Thế Khí", "Yama Child": "Diêm La Đồng Tử",
}

# Sát chiêu trùng giữa hai nguồn (cùng tên/cùng công dụng) → gộp làm một, tên Cổ Tiên Lộ thành tên khác
SAME_MOVE = {"Hair Armor": "Phát Giáp", "Golden Rainbow Strike": "Kim Hồng Nhất Kích", "Infinite Search and Lock": "Vô Cực Sưu Tỏa"}

# Sát chiêu có bản chơi được trong game (id KILLER_MOVES)
PLAYABLE = {
    "Hair Armor": "mao-giap", "Four Arm Earth King": "tu-ty-dia-vuong", "Spiral Drill Star Spear": "toan-toan-tinh-thuong",
    "Four Arm Wind King": "tu-ty-phong-vuong", "Lion Fur Armor": "su-mao-giap", "Seven Star Light": "that-tinh-quang",
    "Golden Rainbow Strike": "kim-hong-nhat-kich", "Blurred Grey Eyes": "hoi-mong-nhan",
    "Gold and Silver Lightning Dragon": "kim-ngan-loi-long",
}


def vn_slug(s):
    import unicodedata
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d").replace("Đ", "D").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def js(v):
    return json.dumps(v, ensure_ascii=False)


def main():
    gu_json = {x["name"]: x for x in json.load(open(os.path.join(REF, "sagaofgu/json/gu.json"), encoding="utf8"))}
    gu_ts = open(os.path.join(SRC, "gu.ts"), encoding="utf8").read()
    rows = re.findall(r'^  \["([^"]*)", "([^"]*)", (\d),', gu_ts, re.M)
    en2vn = {en: vn for en, vn, _ in rows}

    # ── guSog.ts ──
    out = []
    for en, _vn, _r in rows:
        x = gu_json.get(en)
        if not x:
            continue
        i = x["info"]
        owners = i.get("Known owners", [])
        if isinstance(owners, str):
            owners = [owners]
        seen = []
        for o in owners:
            o = person(o)
            if o and o not in seen:
                seen.append(o)
        rec = {}
        if seen:
            rec["owners"] = seen
        m = re.search(r"\d+", i.get("First chapter", ""))
        if m:
            rec["chapter"] = int(m.group())
        if i.get("Effect type") in EFFECT_VN:
            rec["effect"] = EFFECT_VN[i["Effect type"]]
        aka = split_aka(i.get("Also known as"))
        if aka:
            rec["aka"] = aka
        rn = rank_note(i.get("Rank"))
        if rn:
            rec["rankNote"] = rn
        out.append(f"  {js(en)}: {js(rec)},")

    han = []
    for g in tsv("cotienlo/co-chi-tiet.tsv"):
        if g.get("ten_han"):
            key = re.sub(r"\s+cổ$", "", g["ten"].lower().strip())
            han.append(f"  {js(key)}: {js(g['ten_han'])},")

    with open(os.path.join(SRC, "guSog.ts"), "w", encoding="utf8") as f:
        f.write("// Tệp sinh tự động bằng tools/gen-sog-data.py — đừng sửa tay.\n")
        f.write("/**\n * Dữ kiện infobox Saga of Gu cho Cổ trong Cổ phổ (khóa = tên tiếng Anh).\n"
                " * owners: người từng sở hữu (tên Hán Việt; tên chưa rõ giữ phiên âm) · chapter: chương xuất hiện đầu\n"
                " * effect: loại hiệu quả trang ghi · aka: tên gốc khác · rankNote: chuyển ở các thời điểm khác nhau\n */\n")
        f.write("export interface SogGuInfo { owners?: string[]; chapter?: number; effect?: string; aka?: string[]; rankNote?: string }\n\n")
        f.write("export const SOG_GU_INFO: Record<string, SogGuInfo> = {\n" + "\n".join(out) + "\n};\n\n")
        f.write("/** Tên Hán tự theo wiki Cổ Tiên Lộ (khóa = guNameKey của tên Hán Việt) */\n")
        f.write("export const GU_HAN: Record<string, string> = {\n" + "\n".join(han) + "\n};\n")

    # ── moveCodex.ts ──
    mv_json = {x["name"]: x for x in json.load(open(os.path.join(REF, "sagaofgu/json/moves.json"), encoding="utf8"))}
    mortal_vn = {r["ten_en"]: r for r in tsv("sagaofgu/moves-mortal.tsv")}
    ctl_moves = tsv("cotienlo/sat-chieu-day-du.tsv")
    path_vn = {"Lực đạo": "luc", "Phong đạo": "phong", "Thủy đạo": "thuy", "Viêm đạo": "viem", "Băng tuyết đạo": "bang",
               "Kim đạo": "kim", "Thổ đạo": "tho", "Mộc đạo": "moc", "Nguyệt đạo": "nguyet", "Trí đạo": "tri",
               "Hồn đạo": "hon", "Nô đạo": "no", "Tín đạo": "tin", "Quang đạo": "quang", "Âm đạo": "am",
               "Vân đạo": "van", "Trụ đạo": "tru", "Huyết đạo": "huyet", "Cốt đạo": "cot", "Tinh đạo": "tinh",
               "Nhân đạo": "nhan", "Lôi đạo": "loi", "Khí đạo": "khi", "Kiếm đạo": "kiem", "Biến hóa đạo": "bien",
               "Độc đạo": "doc", "Ảnh đạo": "anh", "Thâu đạo": "thau", "Binh đạo": "binh", "Đao đạo": "dao",
               "Thực đạo": "thuc"}
    ctl_by_name = {c["ten"]: c for c in ctl_moves}
    used_ctl = set()
    entries = []
    for r in tsv("sagaofgu/moves-pham-nhan.tsv"):
        en = r["ten"]
        i = mv_json[en]["info"]
        name = MOVE_VN.get(en)
        if not name:
            sys.exit(f"thiếu tên Hán Việt cho sát chiêu: {en}")
        e = {"id": vn_slug(name), "name": name, "en": en, "src": "sog",
             "tier": "pham" if i.get("Tier") == "Mortal" else "chua"}
        paths = [PATH_EN[p] for p in (i.get("Path") or []) if p in PATH_EN]
        e["paths"] = paths
        e["gu"] = [en2vn.get(g) or GU_EXTRA_VN.get(g) or g for g in (i.get("Constituent Gu") or [])]
        users = i.get("Known users") or []
        if isinstance(users, str):
            users = [users]
        us = []
        for u in users:
            u = person(u)
            if u not in us:
                us.append(u)
        if us:
            e["users"] = us
        if i.get("Derived from"):
            e["derived"] = [MOVE_VN.get(d, d) for d in i["Derived from"]]
        aka = split_aka(i.get("Also known as"))
        m = re.search(r"\d+", i.get("First chapter", ""))
        if m:
            e["chapter"] = int(m.group())
        mv = mortal_vn.get(en)
        if mv and mv.get("hieu_qua"):
            e["desc"] = mv["hieu_qua"][0].upper() + mv["hieu_qua"][1:] + "."
        ctl_name = SAME_MOVE.get(en)
        if ctl_name and ctl_name in ctl_by_name:
            c = ctl_by_name[ctl_name]
            used_ctl.add(ctl_name)
            if ctl_name != name:
                aka = [ctl_name + " (wiki Cổ Tiên Lộ)"] + aka
            e["ctlRank"] = int(c["bac"]) if c["bac"].isdigit() else None
            e["ctlGu"] = [x.strip() for x in c["co_thanh_phan"].split(",") if x.strip()]
        if aka:
            e["aka"] = aka
        if en in PLAYABLE:
            e["playable"] = PLAYABLE[en]
        entries.append(e)

    sog_names = {e["name"] for e in entries}
    for c in ctl_moves:
        if c["ten"] in used_ctl:
            continue
        name = c["ten"]
        if name in sog_names:  # trùng tên nhưng khác chiêu → đặt tên khác (game)
            name = name + " (Cổ Tiên Lộ)"
        e = {"id": "ctl-" + vn_slug(name), "name": name, "src": "ctl", "tier": "pham",
             "rank": int(c["bac"]) if c["bac"].isdigit() else None,
             "paths": [path_vn[p.strip()] for p in c["luu_phai"].split("·") if p.strip() in path_vn],
             "gu": [x.strip() for x in c["co_thanh_phan"].split(",") if x.strip()],
             "role": c["vai"]}
        entries.append({k: v for k, v in e.items() if v is not None})

    # id trùng → hậu tố
    seen_ids = set()
    for e in entries:
        base, n = e["id"], 2
        while e["id"] in seen_ids:
            e["id"] = f"{base}-{n}"; n += 1
        seen_ids.add(e["id"])

    with open(os.path.join(SRC, "moveCodex.ts"), "w", encoding="utf8") as f:
        f.write("// Tệp sinh tự động bằng tools/gen-sog-data.py — đừng sửa tay.\n")
        f.write("""/**
 * Sát chiêu phổ (bách khoa). Bản chơi được nằm ở killerMoves.ts (trường `playable` trỏ tới id).
 * src "sog": Saga of Gu — tên gốc, bậc (Mortal = phàm; trang không ghi = "chua"), lưu phái, Cổ thành phần,
 *   người dùng, gốc từ, chương đầu. desc: tóm tắt tự viết.
 * src "ctl": wiki Cổ Tiên Lộ (game khác) — chỉ lấy tên, bậc, lưu phái, vai, Cổ thành phần; không lấy chỉ số.
 * Chiêu có ở cả hai nguồn (cùng công dụng) chỉ giữ một mục, tên bên kia ghi ở `aka`.
 * Tên Hán Việt của chiêu ít gặp là bản dịch tạm của game.
 */
import type { PathId } from "./paths";

export interface MoveCodexEntry {
  id: string;
  name: string;
  en?: string;
  aka?: string[];
  src: "sog" | "ctl";
  /** pham = Saga of Gu ghi Mortal (hoặc wiki Cổ Tiên Lộ) · chua = trang không ghi bậc */
  tier: "pham" | "chua";
  /** bậc 1–4 theo wiki Cổ Tiên Lộ */
  rank?: number;
  paths: PathId[];
  /** Cổ thành phần */
  gu: string[];
  users?: string[];
  derived?: string[];
  chapter?: number;
  role?: string;
  desc?: string;
  /** mục gộp: bậc và Cổ thành phần theo wiki Cổ Tiên Lộ */
  ctlRank?: number;
  ctlGu?: string[];
  playable?: string;
}

export const MOVE_CODEX: MoveCodexEntry[] = [
""")
        for e in entries:
            f.write("  " + js(e) + ",\n")
        f.write("];\n")
    print(f"guSog: {len(out)} Cổ, {len(han)} tên Hán tự; moveCodex: {len(entries)} chiêu")


if __name__ == "__main__":
    main()
