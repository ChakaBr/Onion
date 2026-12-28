import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from arte import *
import time
S=float(sys.argv[1]) if len(sys.argv)>1 else 15.5
ob=[(f,o,M[en(f)]) for f,o in obs if M.get(en(f)) in arts]
D=5;L=14+2*D  # arte numa tela 24x24 centrada; obs 14x14 em deslocamento
yy2,xx2=np.mgrid[0:L,0:L];c0=(L-1)/2;R2=np.hypot(xx2-c0,yy2-c0)
def tela(a,s=S):
    h=a.shape[0];k=h/s;A=np.float32([[k,0,(h-1)/2-c0*k],[0,k,(h-1)/2-c0*k]]);b=cv2.GaussianBlur(a,(0,0),max(.1,k*.42));return cv2.warpAffine(b,A,(L,L),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
T={k:tela(a) for k,a in arts.items()}
disc=R2<=6.4
def casa(o,t,g=None,ad=None):  # melhor deslocamento de o sobre t (tela 24); so dentro do disco da gema
    x=t if g is None else t*g[...,None]+ad[...,None]
    best=(9,0,0)
    for dy in range(-4,5):
        for dx in range(-4,5):
            y0,x0=D+dy,D+dx;m=disc[y0:y0+14,x0:x0+14]
            if m.sum()<80: continue
            p=o[m].ravel();q=x[y0:y0+14,x0:x0+14][m].ravel();p=p-p.mean();q=q-q.mean();v=1-float(p@q)/(np.linalg.norm(p)*np.linalg.norm(q)+1e-6)
            if v<best[0]: best=(v,dx,dy)
    return best
def ajusta(lista,voltas=4):
    g=np.ones((L,L),np.float32);ad=np.zeros((L,L),np.float32)
    # base polinomial suave: 1,x,y,x2,xy,y2,x3.. sobre o disco
    X=(xx2-c0)/7;Y=(yy2-c0)/7;P=np.stack([X**i*Y**j for i in range(5) for j in range(5-i)],-1).astype(np.float32)
    for _ in range(voltas):
        A=[];B=[]
        for f,o,p in lista:
            v,dx,dy=casa(o,T[p],g,ad);y0,x0=D+dy,D+dx;m=disc[y0:y0+14,x0:x0+14];Pq=P[y0:y0+14,x0:x0+14][m];t=T[p][y0:y0+14,x0:x0+14][m];q=o[m]
            for c in range(3): A.append(np.concatenate([Pq*t[:,c:c+1]/128,Pq],1));B.append(q[:,c]/128)
        A=np.concatenate(A);B=np.concatenate(B);n=P.shape[-1];w=np.linalg.solve(A.T@A+np.eye(2*n)*3,A.T@B);g=(P@w[:n]);ad=(P@w[n:])*128
    return g.astype(np.float32),ad.astype(np.float32)
if __name__=='__main__':
    t0=time.time();g,ad=ajusta(ob);print('treino',[round(casa(o,T[p],g,ad)[0],2) for f,o,p in ob],round(time.time()-t0,1),'s')
    fams=sorted({f for f,_,_ in ob});ok=0;tot=0
    for fam in fams:
        g,ad=ajusta([x for x in ob if x[0]!=fam],3)
        for f,o,p in [x for x in ob if x[0]==fam]:
            r=sorted((casa(o,T[k],g,ad)[0],k.split('/')[-1][:-11]) for k in T);cert=[i for i,x in enumerate(r) if x[1]==p.split('/')[-1][:-11]][0];tot+=1;ok+=cert==0;print(f.ljust(22),'posicao',cert+1,' '.join(f'{v:.3f} {n}' for v,n in r[:3]))
    print('certas',ok,'de',tot)
