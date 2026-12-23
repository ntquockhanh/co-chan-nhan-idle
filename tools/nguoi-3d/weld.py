import sys; sys.path.insert(0,'.')
from glb import *; g=Glb('../../art-inbox/NV-3D.glb')
p=g.j['meshes'][0]['primitives'][0]; P=g.acc(p['attributes']['POSITION']); N=g.acc(p['attributes']['NORMAL']); J=g.acc(p['attributes']['JOINTS_0']); W=g.acc(p['attributes']['WEIGHTS_0']); I=g.acc(p['indices']).reshape(-1,3)
names=[g.N[j]['name'].replace('mixamorig:','') for j in g.j['skins'][0]['joints']]
u,first,inv=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
D=np.zeros((len(P),len(names)),'f4'); 
for k in range(4): D[np.arange(len(P)),J[:,k]]+=W[:,k]
D=D[first]; T=inv[I]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
fn=np.cross(u[T[:,1]]-u[T[:,0]],u[T[:,2]]-u[T[:,0]]); n=np.zeros_like(u)
for k in range(3): np.add.at(n,T[:,k],fn)
n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
np.savez('weld.npz',P=u.astype('f4'),N=n.astype('f4'),T=T.astype('u4'),D=D,names=names); u.astype('f4').tofile('p.bin'); n.astype('f4').tofile('n.bin'); T.astype('u4').tofile('t.bin'); print(len(u),len(T))
