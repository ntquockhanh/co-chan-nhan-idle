# Tranh Nam Cương (U Ám, 8K, 2:1) → src/assets/art/maps/nam-cuong.jpg 3072×2048: cảnh ở dải giữa, dải mây trên/dưới như khung 1536×1024 cũ.
# Tranh giữ nguyên bản; toạ độ địa danh / thế lực / khu đã dời theo bảng P (chỗ trên tranh cũ → chỗ trên tranh mới, khung 1536×1024).
# Dùng: python tools/nam-cuong-warp.py <ảnh gốc> <ảnh ra>      |  python tools/nam-cuong-warp.py --move x y  (dời một toạ độ cũ)
import sys, numpy as np
P = [
 ((415,385),(330,370)), ((345,255),(290,255)), ((450,560),(320,530)), ((530,555),(440,505)),
 ((610,615),(520,615)), ((525,700),(425,715)), ((210,720),(130,700)), ((270,800),(185,755)),
 ((770,520),(740,520)), ((600,355),(510,395)), ((150,470),(115,440)), ((230,360),(150,375)),
 ((640,890),(560,890)),
 ((965,232),(975,223)), ((833,455),(838,443)), ((858,330),(828,333)), ((1130,320),(1128,358)),
 ((1215,450),(1218,463)), ((1383,430),(1438,440)), ((1263,750),(1298,748)), ((1258,830),(1298,818)),
 ((1263,240),(1243,253)), ((1418,300),(1448,308)), ((1380,680),(1383,663)),
]
for x in range(0,1537,256): P += [((x,128),(x,128)), ((x,896),(x,896))]
for y in (320,512,704): P += [((0,y),(0,y)), ((1536,y),(1536,y))]
if sys.argv[1] == "--move":
    from scipy.interpolate import RBFInterpolator
    old = np.array([a for a,_ in P],float); new = np.array([b for _,b in P],float)
    f = RBFInterpolator(old, new-old, kernel='thin_plate_spline', smoothing=2.0)
    q = np.array([[float(sys.argv[2]), float(sys.argv[3])]]); print(np.round(q + f(q))[0]); sys.exit()
from PIL import Image, ImageFilter, ImageOps
W=3072; SH=W//2; H=W*2//3; band=(H-SH)//2
S = Image.open(sys.argv[1]).convert('RGB').resize((W,SH), Image.LANCZOS)
out=Image.new('RGB',(W,H)); out.paste(S,(0,band))
top=ImageOps.flip(S.crop((0,0,W,band))).filter(ImageFilter.GaussianBlur(18))
bot=ImageOps.flip(S.crop((0,SH-band,W,SH))).filter(ImageFilter.GaussianBlur(18))
g=np.linspace(0.35,1.0,band)[:,None,None]
sh=lambda im,gr: Image.fromarray((np.asarray(im).astype(np.float32)*gr).clip(0,255).astype(np.uint8))
out.paste(sh(top,g),(0,0)); out.paste(sh(bot,g[::-1]),(0,band+SH))
out.save(sys.argv[2],quality=82,progressive=True)
# Game: phủ tuyết lên đỉnh núi Tuyết Lôi (tranh không có núi tuyết trên đường thương đội), người chơi chốt 2026-12-22
import cv2
im=cv2.imread(sys.argv[2]); S=2
X0,Y0,X1,Y1=930,545,1030,600
c=im[Y0*S:Y1*S,X0*S:X1*S].astype(np.float32); h,w=c.shape[:2]
P=lambda X,Y:[(X-X0)*S,(Y-Y0)*S]
poly=np.array([P(973,555),P(985,560),P(1004,578),P(1012,590),P(945,592),P(955,572),P(963,560)],np.int32)
m=np.zeros((h,w),np.float32); cv2.fillPoly(m,[poly],1); m=cv2.GaussianBlur(m,(0,0),3)
yy=np.arange(h)[:,None].astype(np.float32)
grad=np.clip(1-(yy-P(0,555)[1])/(P(0,588)[1]-P(0,555)[1]),0,1)**0.7
g=cv2.cvtColor(c.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
ridge=np.clip((g-25)/50,0,1)
a=(m*grad*(0.3+0.7*ridge))[...,None]
snow=np.stack([g*0.5+175,g*0.5+170,g*0.5+160],-1)
im[Y0*S:Y1*S,X0*S:X1*S]=(c*(1-a)+snow*a).clip(0,255).astype(np.uint8)
cv2.imwrite(sys.argv[2],im,[cv2.IMWRITE_JPEG_QUALITY,82,cv2.IMWRITE_JPEG_PROGRESSIVE,1])
