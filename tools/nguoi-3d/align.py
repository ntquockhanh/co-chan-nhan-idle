from PIL import Image; import numpy as np
A='../../art-inbox/'; d=np.load('weld.npz'); P=d['P']; T=d['T']; out=[]
rng=np.random.default_rng(0); w=rng.dirichlet([1,1,1],12); S=np.concatenate([(P[T]*k[None,:,None]).sum(1) for k in w]); Q=S[::10]
def proj(S,s,p):
    f,dist,h,cx,cy,kx=p; z=1-s*S[:,2]/dist; return cx+s*f*kx*S[:,0]/z, cy-f*(S[:,1]-h)/z
for n,s in (('NV-3D-DUNG',1),('NV-3D-LUNG',-1)):
    im=np.asarray(Image.open(A+n+'.png').convert('RGB')).astype(int); bg=im[5:40,5:40].reshape(-1,3).mean(0); m=(np.abs(im-bg).sum(2)>60); H,W=m.shape; m[int(H*.85):int(H*.93),int(W*.8):int(W*.92)]=False
    mm=m[::3,::3]
    def cost(p):
        X,Y=proj(Q,s,p); X=X.astype(int)//3; Y=Y.astype(int)//3; r=np.zeros(mm.shape,bool); ok=(X>=0)&(Y>=0)&(X<mm.shape[1])&(Y<mm.shape[0]); r[Y[ok],X[ok]]=True; r[1:-1,1:-1]|=(r[:-2,1:-1]&r[2:,1:-1])|(r[1:-1,:-2]&r[1:-1,2:]); return (r&mm).sum()/(r|mm).sum()
    p=np.array([535.,6.,.95,434.,585.,1.]); st=np.array([12,1.5,.0,4,8,.015]); b=cost(p)
    for it in range(60):
        imp=False
        for i in range(6):
            for q in (1,-1):
                t=p.copy(); t[i]+=q*st[i]
                if t[1]<2: continue
                c=cost(t)
                if c>b: b,p,imp=c,t,True
        if not imp: st=st*.55
        if st[0]<.4: break
    print(n,round(b,4),np.round(p,3)); out.append(p)
    X,Y=proj(S,s,p); X=X.astype(int);Y=Y.astype(int); o=im.copy(); r=np.zeros((H,W),bool); r[np.clip(Y,0,H-1),np.clip(X,0,W-1)]=True; o[r&~m]=[255,0,0]; o[m&~r]=[0,0,255]; Image.fromarray(o.astype('u1')).save(n+'-al.png')
np.save('align.npy',np.array(out))
a=Image.open('NV-3D-DUNG-al.png');b=Image.open('NV-3D-LUNG-al.png').resize(a.size);s=Image.new('RGB',(a.width*2,a.height));s.paste(a,(0,0));s.paste(b,(a.width,0));s.save('al.png')
