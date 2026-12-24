from PIL import Image, ImageDraw; import numpy as np
A='../../art-inbox/'
def splat(P,T,N,X,Y,D,W,H,n=40,seed=0):
    """vẽ lưới bằng rải điểm: trả về độ sâu và tam giác thấy được"""
    rng=np.random.default_rng(seed); z=np.full(W*H,-1e9,'f4'); tri=np.full(W*H,-1,'i4')
    for w in rng.dirichlet([1,1,1],n):
        x=(X[T]*w).sum(1).astype(int); y=(Y[T]*w).sum(1).astype(int); d=(D[T]*w).sum(1); ok=np.where((x>=0)&(y>=0)&(x<W)&(y<H))[0]; ok=ok[np.argsort(d[ok])]; k=y[ok]*W+x[ok]; k,i=np.unique(k[::-1],return_index=True); o=ok[::-1][i]; b=d[o]>z[k]; z[k[b]]=d[o[b]]; tri[k[b]]=o[b]
    return z.reshape(H,W),tri.reshape(H,W)
if __name__=='__main__':
    d=np.load('weld.npz'); P,T,N=d['P'],d['T'],d['N']; pr=np.load('align.npy')
    fr=[]
    for (n,s),p in zip((('NV-3D-DUNG',1),('NV-3D-LUNG',-1)),pr):
        f,dist,h,cx,cy,kx=p; z=1-s*P[:,2]/dist; X=cx+s*f*kx*P[:,0]/z; Y=cy-f*(P[:,1]-h)/z
        Z,tr=splat(P,T,N,X,Y,s*P[:,2],864,1152); L=np.array([-.4*s,.5,.75*s]); L/=np.linalg.norm(L); sh=np.clip((N[T].mean(1)@L),0,1)*200+40; o=np.where(tr>=0,sh[tr],0).astype('u1'); fr.append(Image.fromarray(o).convert('RGB')); fr.append(Image.open(A+n+'.png').convert('RGB'))
    for i in (0,2):
        for nm,box in (('dau',(330,50,540,350)),('than',(90,230,780,620)),('duoi',(200,500,670,1110))):
            a,b=fr[i].crop(box),fr[i+1].crop(box); k={'dau':3,'than':1.3,'duoi':1.7}[nm]; sz=(int(a.width*k),int(a.height*k)); vert=nm=='than'
            s=Image.new('RGB',(sz[0]*(1 if vert else 2),sz[1]*(2 if vert else 1)))
            for q,im in enumerate((a,b)):
                im=im.resize(sz); dr=ImageDraw.Draw(im); st=20 if nm=='dau' else 50
                for x in range((box[0]//st+1)*st,box[2],st): dr.line([((x-box[0])*k,0),((x-box[0])*k,sz[1])],fill=(0,160,90)); dr.text(((x-box[0])*k+1,0),str(x),fill=(255,0,0))
                for y in range((box[1]//st+1)*st,box[3],st): dr.line([(0,(y-box[1])*k),(sz[0],(y-box[1])*k)],fill=(0,160,90)); dr.text((0,(y-box[1])*k),str(y),fill=(255,0,0))
                s.paste(im,(0,sz[1]*q) if vert else (sz[0]*q,0))
            s.save(f'c{i}-{nm}.png')
