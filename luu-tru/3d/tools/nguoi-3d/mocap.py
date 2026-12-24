import sys,json; sys.path.insert(0,'.')
from glb import *; g=Glb('../../art-inbox/NV-3D.glb'); r=np.load('rig.npz'); RB,par,nm,mes=r['RB'],r['par'],list(r['nm']),list(r['mes'])
use=[i for i,n in enumerate(nm) if not (n[:3] in('vat','gau','lau','toc','mai') or n in('beT','beP') or n[:3] in ('ngo','dot','cai'))]
node={i:g.id[mes[i]] if mes[i] in g.id else g.id['mixamorig:'+mes[i]] for i in use}
def slerp(a,b,t):
    d=(a*b).sum(-1,keepdims=True); b=np.where(d<0,-b,b); d=abs(d).clip(0,1); th=np.arccos(d); s=np.sin(th); q=np.where(s<1e-4,a+(b-a)*t[:,None],(np.sin((1-t[:,None])*th)*a+np.sin(t[:,None]*th)*b)/np.where(s<1e-4,1,s)); return q/np.linalg.norm(q,axis=-1,keepdims=True)
def quat(m):
    w=np.sqrt(max(0,1+m[0,0]+m[1,1]+m[2,2]))/2
    if w>.05: return np.array([(m[2,1]-m[1,2])/(4*w),(m[0,2]-m[2,0])/(4*w),(m[1,0]-m[0,1])/(4*w),w])
    i=int(np.argmax(np.diag(m))); j,k=(i+1)%3,(i+2)%3; s=np.sqrt(1+m[i,i]-m[j,j]-m[k,k])*2; q=np.zeros(4); q[i]=s/4; q[j]=(m[j,i]+m[i,j])/s; q[k]=(m[k,i]+m[i,k])/s; q[3]=(m[k,j]-m[j,k])/s; return q
def world(rot,tr,i,memo):
    if i in memo: return memo[i]
    R=Q(rot[i]); t=tr[i]
    if i in g.par and 'mixamo' in (g.N[g.par[i]].get('name')or''): pR,pt=world(rot,tr,g.par[i],memo); R,t=pR@R,pR@t+pt
    memo[i]=(R,t); return memo[i]
rest=[np.array(n.get('rotation',[0,0,0,1]),float) for n in g.N]; rtr=[np.array(n.get('translation',[0,0,0]),float) for n in g.N]
memo={}; G0={i:world(rest,rtr,node[i],memo)[0] for i in use}
FPS=20; out={}
for a in g.j['animations']:
    dur=max(g.acc(s['input']).max() for s in a['samplers']); T=np.arange(0,dur+1e-6,1/FPS); tr={};ro={}
    for c in a['channels']:
        s=a['samplers'][c['sampler']]; n=c['target']['node']; t=g.acc(s['input'])[:,0].astype(float); v=g.acc(s['output']).astype(float); k=np.clip(np.searchsorted(t,T,'right')-1,0,max(0,len(t)-2)); k2=np.minimum(k+1,len(t)-1); f=((T-t[k])/np.where(t[k2]>t[k],t[k2]-t[k],1)).clip(0,1)
        if c['target']['path']=='rotation': ro[n]=slerp(v[k],v[k2],f)
        elif c['target']['path']=='translation': tr[n]=v[k]+(v[k2]-v[k])*f[:,None]
    fr=[]; prev={}
    for i in range(len(T)):
        rot=[ro[n][i] if n in ro else rest[n] for n in range(len(g.N))]; tt=[tr[n][i] if n in tr else rtr[n] for n in range(len(g.N))]; memo={}; W={}; q=[]
        for b in use: W[b]=world(rot,tt,node[b],memo)[0]@G0[b].T@RB[b]
        for b in use:
            m=W[par[b]].T@W[b] if par[b]>=0 else W[b]; x=quat(m)
            if b in prev and prev[b]@x<0: x=-x
            prev[b]=x; q.append(np.round(x,3).tolist())
        h=tt[node[0]]/1.9; fr.append([np.round(h,4).tolist(),q])
    out[a['name']]=fr; H=np.array([f[0] for f in fr]); print(a['name'],len(fr),'hông',H.min(0),H.max(0))
json.dump(dict(fps=FPS,bones=[nm[i] for i in use],clips=out),open('clips.json','w'),separators=(',',':'))
