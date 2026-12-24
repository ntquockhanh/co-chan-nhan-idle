from PIL import ImageFilter
import sys,json; sys.path.insert(0,'.')
import numpy as np; from PIL import Image, ImageDraw; from clay import splat
A='../../art-inbox/'
d=np.load('weld.npz'); P,N,T,D=d['P'].astype(float),d['N'].astype(float),d['T'].astype(int),d['D'].astype(float); names=list(d['names']); col={n:i for i,n in enumerate(names)}
pr=np.load('align.npy'); nv=len(P)
sym=lambda a:a
F=[(437,183,431,184),(432,212,431,222),(437,118,432,120),(420,108,421,104),(449,110,447,104),(406,152,397,148),(458,152,466,147),(406,175,399,176),(460,175,466,176),(432,78,432,68),(384,120,375,120),(482,120,488,120),(430,270,432,277),(387,280,380,285),(480,280,484,285),
 (322,255,311,268),(545,253,553,266),(152,470,141,483),(222,538,220,556),(711,470,723,483),(660,538,645,556),(335,360,330,375),(530,350,532,370),(115,583,105,600),(152,557,148,570),(753,583,760,600),(715,557,718,570),(160,500,155,510),(708,500,715,510),
 (347,415,345,447),(517,415,520,447),(352,488,344,503),(513,488,521,503),(350,432,345,458),(483,450,487,473),(430,415,430,445),(430,488,430,504),(392,575,387,585),(500,712,500,728),(520,700,518,715),(555,705,568,722),(530,600,530,610),(487,600,488,605),
 (220,870,219,875),(282,940,283,950),(645,870,645,875),(583,940,580,950),(500,870,487,880),(570,845,572,860),(325,750,325,750),(452,750,450,750),(430,892,430,891),(350,893,347,900),(317,925,310,928),(389,925,388,928),(475,925,466,928),(550,925,546,928),
 (305,1085,298,1088),(368,1088,367,1075),(498,1088,496,1075),(558,1085,566,1088),(325,1000,322,1005),(372,1000,370,1005),(497,1000,493,1005),(538,1000,540,1005),(290,700,283,700),(575,700,578,700),(320,880,305,872)]
K=[(322,257,311,266),(545,257,553,266),(152,475,141,483),(222,543,218,556),(713,475,723,483),(645,543,645,556),(118,585,107,600),(748,585,756,600),(155,560,148,572),(712,560,718,570),(352,490,344,505),(515,490,521,505),(347,418,345,445),(517,418,520,445),(430,490,430,505),(337,460,335,480),(527,460,530,485),(215,880,219,878),(652,880,645,877),(430,920,430,916),(285,933,283,935),(583,933,577,935),
 (308,1085,300,1075),(368,1095,367,1092),(498,1095,496,1092),(560,1085,566,1075),(316,930,308,935),(390,930,388,935),(473,930,466,935),(548,930,545,935),(325,1000,322,1005),(372,1000,370,1005),(497,1000,493,1005),(538,1000,540,1005),(290,700,283,700),(577,700,578,700),(432,78,432,70),(384,120,375,120),(482,120,488,120),(335,360,330,375),(530,360,532,370)]
def tps(m,lam=8):
    m=np.array(m,float); a,b=m[:,:2]/500,m[:,2:]; U=lambda r2:r2*np.log(r2+1e-9); n=len(a); k=U(((a[:,None]-a[None])**2).sum(2))+np.eye(n)*lam*1e-3; Pn=np.c_[np.ones(n),a]; L=np.block([[k,Pn],[Pn.T,np.zeros((3,3))]]); w=np.linalg.solve(L,np.r_[b,np.zeros((3,2))])
    return lambda X,Y:(lambda q:(U(((q[:,None]-a[None])**2).sum(2))@w[:n]+np.c_[np.ones(len(q)),q]@w[n:]))(np.c_[X,Y]/500)
# ── chiếu hai hình lên lưới ──
CROP=(90,55,775,1110); SC=.75; AW,AH=1028,792; views=[]
for (n,s),p,mk in zip((('NV-3D-DUNG',1),('NV-3D-LUNG',-1)),pr,(F,K)):
    f,dist,h,cx,cy,kx=p; z=1-s*P[:,2]/dist; X=cx+s*f*kx*P[:,0]/z; Y=cy-f*(P[:,1]-h)/z
    zb,tr=splat(P,T,N,X/2,Y/2,s*P[:,2],432,576,n=40); xi,yi=np.clip((X/2).astype(int),1,430),np.clip((Y/2).astype(int),1,574)
    zmax=np.max([zb[yi+a,xi+b] for a in (-1,0,1) for b in (-1,0,1)],0); zown=zb[yi,xi]; vis=(s*P[:,2]>zown-.012)&(s*N[:,2]>.12)
    im=np.asarray(Image.open(A+n+'.png').convert('RGB')).astype(int); bg=im[5:40,5:40].reshape(-1,3).mean(0); m0=Image.fromarray(np.where(np.abs(im-bg).sum(2)>70,0,255).astype('u1')).copy(); [ImageDraw.floodfill(m0,q,128) for q in ((3,3),(860,3),(432,1000),(432,1148))]; fg=np.asarray(m0)!=128; pocket=(np.abs(im-bg).sum(2)<75)&(np.ptp(im,2)<12); pocket[:,370:494]&=n!='NV-3D-DUNG'; pocket[520:]=False; pocket=np.asarray(Image.fromarray((pocket*255).astype('u1')).filter(ImageFilter.MaxFilter(5)))>0; print('hốc nền',n,(pocket&fg).sum()); fg&=~pocket; fg[int(1152*.85):int(1152*.93),int(864*.8):int(864*.92)]=False
    for _ in range(3): q=fg.copy(); q[1:-1,1:-1]=fg[1:-1,1:-1]&fg[:-2,1:-1]&fg[2:,1:-1]&fg[1:-1,:-2]&fg[1:-1,2:]; fg=q
    o=im.astype(float)*fg[...,None]; w=fg.astype(float)   # loang màu ra ngoài viền
    for _ in range(40):
        ww=w.copy(); oo=o.copy()
        for ax,sh in ((0,1),(0,-1),(1,1),(1,-1)): ww+=np.roll(w,sh,ax); oo+=np.roll(o,sh,ax)
        e=(w==0)&(ww>0); o[e]=oo[e]/ww[e][:,None]; w[e]=1
    uv=np.concatenate([tps(mk)(X[i:i+8000],Y[i:i+8000]) for i in range(0,nv,8000)])
    views.append(dict(s=s,uv=uv,vis=vis,img=o,zb=zb))
atlas=np.zeros((AH,AW,3),'u1')
for i,v in enumerate(views): c=Image.fromarray(v['img'].clip(0,255).astype('u1')).crop(CROP).resize((514,792),Image.LANCZOS); atlas[:,514*i:514*(i+1)]=np.asarray(c)
Image.fromarray(atlas).save('atlas.png')
def tex(v): x=(v['uv'][:,0]-CROP[0])/(CROP[2]-CROP[0]); y=(v['uv'][:,1]-CROP[1])/(CROP[3]-CROP[1]); return np.c_[x.clip(.004,.996),y.clip(.002,.998)]
side=np.where(N[:,2]>=0,0,1); vis=np.where(side==0,views[0]['vis'],views[1]['vis']); UV=np.where((side==0)[:,None],tex(views[0]),tex(views[1]))
# ── chỗ khuất: lấy màu của điểm thấy được gần nhất đi theo mặt lưới ──
E=np.unique(np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),axis=0); el=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)
dist=np.where(vis,0,1e9); src=np.arange(nv)
for it in range(400):
    ch=0
    for a,b in ((0,1),(1,0)):
        nd=dist[E[:,a]]+el; o=np.argsort(-nd,kind='stable'); t=E[o,b]; best=np.full(nv,1e9); bs=np.zeros(nv,int); best[t]=nd[o]; bs[t]=src[E[o,a]]; m=best<dist-1e-9; dist[m]=best[m]; src[m]=bs[m]; ch+=m.sum()
    if ch==0: break
far=dist>.03; sideS=np.where(far,side[src],side); UVs=np.where(far[:,None],UV[src],UV)
px=lambda s,uv:np.array([atlas[min(AH-1,int(b*AH)),int((a+k)*514)] for k,(a,b) in zip(s,uv)]).astype(float)
C=px(sideS,UVs); print('nhìn thấy',vis.mean(),'vòng',it)
# ── chia da: vải, quần, tóc ──
y,x,zz=P[:,1],P[:,0],P[:,2]; lum=C.mean(1); cream=(lum>74)&(C[:,0]-C[:,2]<60)
def seg(a,b): a,b=np.array(a),np.array(b); t=(((P-a)@(b-a))/((b-a)@(b-a))).clip(0,1); return np.linalg.norm(P-a-t[:,None]*(b-a),axis=1)
leg=np.minimum(np.minimum(seg((.126,.549,0),(.156,.05,-.03)),seg((-.126,.549,0),(-.156,.05,-.03))),1)
# ống quần: mặt ngoài quanh trục chân. Áo: phần còn lại từ hông xuống. Chỗ thấy được thì tin màu
near=np.full(nv,9.); outw=np.zeros(nv)
for sg in (1,-1):
    for a,b in (((sg*.089,.98,.037),(sg*.126,.549,0)),((sg*.126,.549,0),(sg*.156,.05,-.03))):
        a,b=np.array(a),np.array(b); t_=(((P-a)@(b-a))/((b-a)@(b-a))).clip(0,1); v_=P-a-t_[:,None]*(b-a); q=np.linalg.norm(v_,axis=1); m=q<near; near[m]=q[m]; outw[m]=((v_*N).sum(1)/(q+1e-6))[m]
seen=views[0]['vis']|views[1]['vis']; pants=(near<np.interp(y,[.4,.5,.75,.8],[.125,.118,.105,0]))&(outw>.1)
robe=np.where(seen&(y>.42),~cream,~pants)&(y<1.0)&~((y<.395)&(near<.12))&~(np.abs(x)>.40)&(y>.2)
for _ in range(6): # lọc nhiễu: theo số đông láng giềng
    c=np.zeros(nv); k=np.zeros(nv)
    for a,b in ((0,1),(1,0)): np.add.at(c,E[:,a],robe[E[:,b]]); np.add.at(k,E[:,a],1)
    robe=np.where(c/k>.6,True,np.where(c/k<.4,False,robe))
def islands(flag): # các mảng liền nhau cùng nhãn
    e=E[flag[E[:,0]]==flag[E[:,1]]]; lab=np.arange(nv)
    for _ in range(3000):
        m=np.minimum(lab[e[:,0]],lab[e[:,1]]); n=lab.copy(); np.minimum.at(n,e[:,0],m); np.minimum.at(n,e[:,1],m); n=n[n]
        if (n==lab).all(): break
        lab=n
    return lab
for _ in range(2): # mảng vụn thì theo mảng lớn bao quanh
    lab=islands(robe); cnt=np.bincount(lab,minlength=nv); small=cnt[lab]<1500; robe=np.where(small&(y<1.0)&(y>.2),~robe,robe)
# màu chỗ khuất: lan lại trong từng lớp, quần chỉ lấy màu quần, áo chỉ lấy màu áo
layer=np.where(robe,1,np.where((y<.96)&(y>.4)&(np.abs(x)<.42),2,0)); base=seen&(((layer==1)&(lum<74))|((layer==2)&(lum>100))); e=E[(layer[E[:,0]]==layer[E[:,1]])&(layer[E[:,0]]>0)]; ll=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)
d2=np.where(base,0,1e9); s2=np.arange(nv)
for it in range(400):
    ch=0
    for a,b in ((0,1),(1,0)):
        nd=d2[e[:,a]]+ll; o=np.argsort(-nd,kind='stable'); t=e[o,b]; best=np.full(nv,1e9); bs=np.zeros(nv,int); best[t]=nd[o]; bs[t]=s2[e[o,a]]; m=best<d2-1e-9; d2[m]=best[m]; s2[m]=bs[m]; ch+=m.sum()
    if ch==0: break
fix=(layer>0)&(d2>.02)&(d2<1e8); far[layer>0]=False; far|=fix; sideS=np.where(fix,side[s2],np.where(layer>0,side,sideS)); UVs=np.where(fix[:,None],UV[s2],np.where((layer>0)[:,None],UV,UVs))
BONES=[('hong','','Hips'),('lung','hong','Spine'),('nguc','lung','Spine1'),('co','nguc','Neck'),('dau','co','Head')]
for k,S in (('T','Left'),('P','Right')): BONES+=[('xuong'+k,'nguc',S+'Shoulder'),('vai'+k,'xuong'+k,S+'Arm'),('tay'+k,'vai'+k,S+'ForeArm'),('ban'+k,'tay'+k,S+'Hand'),('ngon'+k,'ban'+k,S+'HandMiddle1'),('dot'+k,'ngon'+k,S+'HandMiddle2'),('cai'+k,'ban'+k,S+'HandThumb2'),('dui'+k,'hong',S+'UpLeg'),('ong'+k,'dui'+k,S+'Leg'),('chan'+k,'ong'+k,S+'Foot'),('mui'+k,'chan'+k,S+'ToeBase')]
BONES+=[('vatT','hong','Bone_023'),('gauT','vatT','Bone_022'),('vatP','hong','Bone_020'),('gauP','vatP','Bone_019'),('beT','hong','Bone_017'),('lauT','beT','Bone_016'),('beP','hong','Bone_014'),('lauP','beP','Bone_013'),('vatS','hong','Bone_026'),('gauS','vatS','Bone_025'),
 ('toc1','dau','Bone_039'),('toc2','toc1','Bone_038'),('toc3','toc2','Bone_037'),('maiT','dau','Bone_043'),('maiP','dau','Bone_047')]
own={b[2]:i for i,b in enumerate(BONES)}; bid={b[0]:i for i,b in enumerate(BONES)}
own.update({'Spine2':bid['nguc'],'Bone_040':bid['dau'],'Bone_044':bid['dau'],'Bone_048':bid['dau'],'Bone_042':bid['maiT'],'Bone_041':bid['maiT'],'Bone_046':bid['maiP'],'Bone_045':bid['maiP'],'Bone_050':bid['dau'],'Bone_049':bid['dau'],'Bone_052':bid['dau'],'Bone_051':bid['dau'],'Bone_054':bid['dau'],'Bone_056':bid['dau'],'Bone_053':bid['toc1'],'Bone_055':bid['toc1'],'Bone_021':bid['gauT'],'Bone_018':bid['gauP'],'Bone_015':bid['lauT'],'Bone_012':bid['lauP'],'Bone_024':bid['gauS']})
for k,S in (('T','Left'),('P','Right')):
    own[S+'HandThumb1']=bid['ban'+k]; own[S+'HandThumb3']=bid['cai'+k]
    for q in ('Index','Middle','Ring','Pinky'): own[S+'Hand'+q+'1']=bid['ngon'+k]; own[S+'Hand'+q+'2']=own[S+'Hand'+q+'3']=bid['dot'+k]
W=np.zeros((nv,len(BONES)))
for n,i in col.items(): W[:,own[n]]+=D[:,i]
from glb import Glb; g=Glb('../../art-inbox/NV-3D.glb'); ib=g.acc(g.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); B=np.linalg.inv(ib); J=np.array([B[col[b[2]]][:3,3] for b in BONES])
c=lambda *n:[bid[q] for q in n]
legs=c('duiT','ongT','chanT','muiT','duiP','ongP','chanP','muiP'); skirt=c('vatT','gauT','vatP','gauP','beT','lauT','beP','lauP','vatS','gauS')
# vạt áo: chia theo góc quanh hông và theo độ cao, không ăn theo chân
ang=np.degrees(np.arctan2(x,zz-.0)); CH=[('S',-180),('beP',-100),('P',-38),('T',38),('beT',100),('S',180)]; pair={'S':('vatS','gauS'),'P':('vatP','gauP'),'T':('vatT','gauT'),'beT':('beT','lauT'),'beP':('beP','lauP')}
R=np.zeros_like(W); up=((1.0-y)/.12).clip(0,1); lo=((.80-y)/.18).clip(0,1); up,lo=up*up*(3-2*up),lo*lo*(3-2*lo); R[:,bid['hong']]=1-up
for (n0,a0),(n1,a1) in zip(CH,CH[1:]):
    m=(ang>=a0)&(ang<=a1); t=((ang-a0)/(a1-a0)).clip(0,1); t=t*t*(3-2*t)
    for n,q in ((n0,1-t),(n1,t)): R[m,bid[pair[n][0]]]+=(up*(1-lo)*q)[m]; R[m,bid[pair[n][1]]]+=(up*lo*q)[m]
W[robe]=R[robe]
low=(y<1.02)&~robe&(np.abs(x)<.42); mv=W[:,skirt].sum(1)*low; W[np.ix_(np.where(low)[0],skirt)]=0; W[:,bid['hong']]+=0
s=W.sum(1); bad=s<.05; W[bad&(x>0),bid['duiT']]=1; W[bad&(x<=0),bid['duiP']]=1; W/=W.sum(1,keepdims=True)
# tóc và thân không dính tay
for k,sg in (('T',1),('P',-1)):
    a,b,h=J[bid['vai'+k]],J[bid['tay'+k]],J[bid['ban'+k]]; dd=np.minimum(seg(a,b),seg(b,h)); r=.105+.05*((np.abs(x)-.25)/.25).clip(0,1); keep=1-((dd-r)/.04).clip(0,1); keep=np.where(np.abs(x)>.34,1,keep)
    arm=c('vai'+k,'tay'+k,'ban'+k); cut=(W[:,arm]*(1-keep)[:,None]); W[:,arm]-=cut; cut=cut.sum(1)
    for lo_,hi,n in ((1.55,9,'toc1'),(1.40,1.55,'toc2'),(0,1.40,'toc3')): m=(zz<-.06)&(y>=lo_)&(y<hi); W[m,bid[n]]+=cut[m]
    m=zz>=-.06; W[m,bid['nguc']]+=cut[m]
for _ in range(5): # làm mềm chỗ giáp; vải với vải, da với da
    S=W.copy(); k=np.ones(nv); same=robe[E[:,0]]==robe[E[:,1]]; e=E[same]
    for a,b in ((0,1),(1,0)):
        for j in range(W.shape[1]): S[:,j]+=np.bincount(e[:,a],W[e[:,b],j],nv)
        k+=np.bincount(e[:,a],minlength=nv)
    W=S/k[:,None]
np.savez('full.npz',W=W,UV=UVs,side=sideS,robe=robe,C=C)
# ── lưới đã giảm mặt ──
t=np.fromfile('s.bin','u4').reshape(-1,3).astype(int); fs=(np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]])[:,2]<0).astype(int)
# mặt nào có cả ba đỉnh khuất thì theo phía nguồn; còn lại theo hướng mặt
mix=robe[t].sum(1); keep=~((mix>0)&(mix<3)&(P[t][:,:,1].max(1)<.93)); print('cắt',(~keep).sum()); t,fs=t[keep],fs[keep]; f=far[t]; fs=np.where(f.all(1),np.round(sideS[t].mean(1)).astype(int),fs)
key=(t*2+fs[:,None]).ravel(); uq,inv=np.unique(key,return_inverse=True); vi,vs=uq//2,uq%2; tt=inv.reshape(-1,3)
own_uv=np.where((vs==0)[:,None],tex(views[0])[vi],tex(views[1])[vi]); use=np.where((far[vi]&(sideS[vi]==vs))[:,None],UVs[vi],own_uv); uv=np.c_[(use[:,0]+vs)/2,use[:,1]]
w=W[vi]; ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww/=ww.sum(1,keepdims=True); q=np.round(ww*255).astype(int); q[:,0]+=255-q.sum(1)
SZ=1.9; slim=P.copy()
for sg in (1,-1): # thu ống quần về trục chân, phai dần ở miệng ủng và hông
    m=(layer==2)&(np.sign(x)==sg); yy=P[m,1]; cx=np.interp(yy,[.05,.549,.98],[sg*.156,sg*.126,sg*.089]); cz=np.interp(yy,[.05,.549,.98],[-.03,0,.037]); k=1-.24*np.interp(yy,[.4,.5,.85,.96],[0,1,1,0])
    slim[m,0]=cx+(P[m,0]-cx)*k; slim[m,2]=cz+(P[m,2]-cz)*k
pos=slim[vi]/SZ
def rot(a,b): # quay a tới b
    a,b=a/np.linalg.norm(a),b/np.linalg.norm(b); v=np.cross(a,b); cc=a@b; K_=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K_+K_@K_/(1+cc)
RB=[np.eye(3) for _ in BONES]; dn=np.array([0,-1.,0])
for k in 'TP':
    for ch in (('vai','tay','ban','ngon','dot'),('dui','ong','chan')):
        r=np.eye(3)
        for a,b in zip(ch,ch[1:]): r=rot(r@dn,J[bid[b+k]]-J[bid[a+k]])@r; RB[bid[a+k]]=r
        if ch[0]=='vai': RB[bid['dot'+k]]=r; RB[bid['cai'+k]]=RB[bid['ban'+k]]
par=[bid.get(b[1],-1) for b in BONES]; off=[(RB[p].T@(J[i]-J[p]) if p>=0 else J[i])/SZ for i,p in enumerate(par)]
def quat(m): w_=np.sqrt(max(0,1+np.trace(m)))/2; return [(m[2,1]-m[1,2])/(4*w_),(m[0,2]-m[2,0])/(4*w_),(m[1,0]-m[0,1])/(4*w_),w_]
rig=dict(verts=len(vi),faces=len(tt),bones=[[b[0],b[1],*np.round(off[i],4).tolist()] for i,b in enumerate(BONES)],bind=[[*np.round(J[i]/SZ,4).tolist(),*np.round(quat(RB[i]),4).tolist()] for i in range(len(BONES))])
np.savez('rig.npz',J=J,RB=np.array(RB),mes=[b[2] for b in BONES],par=par,nm=[b[0] for b in BONES])
json.dump(rig,open('rig.json','w'),separators=(',',':'))
buf=b''.join([np.round((pos+[.5,0,.5])*65535).clip(0,65535).astype('<u2').tobytes(),np.round(uv*65535).clip(0,65535).astype('<u2').tobytes(),tt.astype('<u2').tobytes(),ix.astype('u1').tobytes(),q.astype('u1').tobytes()])
open('hero.bin','wb').write(buf); print(len(vi),len(tt),len(buf),'robe',robe.mean())
import base64; rig['data']=base64.b64encode(buf).decode(); r_=json.load(open('clips.json')); rig['chayBones']=r_['bones']; rig['chay']=[[h[1],[[round(c_,3) for c_ in q_] for q_ in qs]] for h,qs in r_['clips']['Running']]; json.dump(rig,open('nguoi.json','w'),separators=(',',':')); LIFT=.78; Image.fromarray((255*(atlas/255)**LIFT).round().astype('u1')).save('hero.webp',quality=88) # nâng vùng tối: sân nhìn từ xa, áo đen dễ thành một khối
