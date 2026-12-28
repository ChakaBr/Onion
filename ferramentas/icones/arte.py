# Desenho oficial das gemas de reforço, reduzido e com o efeito de vidro do encaixe.
# Uso: REPOE=<pasta com os ícones do RePoE> MAPA=<json nome da gema -> arquivo> APRENDIDOS=<onion.json com ícones já aprendidos> python3 ferramentas/icones/gera.py
import os
RAIZ=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'))
import json,base64,numpy as np,cv2,itertools
R=os.environ['REPOE']+'/';M=json.load(open(os.environ['MAPA']))
pt={i[0]:i[1] for i in json.load(open(RAIZ+'/src/jogos/poe2/dados/itens.json')) if i[2]=='GEM'}
def en(f): return pt.get(f+' I') or pt.get(f)
d=json.load(open(os.environ['APRENDIDOS']))['icones'];B=json.load(open(RAIZ+'/src/jogos/poe2/dados/icones.json'))
obs=[(i['fam'],np.frombuffer(base64.b64decode(i['g']),np.uint8).reshape(14,14,3).astype(np.float32)) for i in d+B]
arts={}
for n,p in M.items():
    if '/Support/' not in p: continue
    if p not in arts:
        im=cv2.imread(R+p,cv2.IMREAD_UNCHANGED)
        if im is None: continue
        im=im.astype(np.float32)
        if im.shape[2]==4: a=im[...,3:]/255; im=im[...,:3]*a
        arts[p]=im[...,::-1].copy()
keys=list(arts);print(len(keys),arts[keys[0]].shape)
yy,xx=np.mgrid[0:14,0:14];mask=np.hypot(xx-6.5,yy-6.5)<=5.6
def small(a,s): # arte com lado s celulas, centrada numa tela 32x32
    sz=max(4,int(round(s*4)));t=cv2.resize(a,(sz,sz),interpolation=cv2.INTER_AREA);return t
def amostra(a,s,dx,dy):
    h=a.shape[0];k=h/s;A=np.float32([[k,0,h/2-(6.5+dx)*k],[0,k,h/2-(6.5+dy)*k]])
    b=cv2.GaussianBlur(a,(0,0),max(.1,k*.42));return cv2.warpAffine(b,A,(14,14),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_CONSTANT)
def ncc(o,t,m):
    p=o[m].ravel();q=t[m].ravel();p=p-p.mean();q=q-q.mean();return 1-float(p@q)/(np.linalg.norm(p)*np.linalg.norm(q)+1e-6)
if __name__=='__main__':
    for s in (14,15,16,17,18,19,20,22,24):
        ds=[]
        for f,o in obs:
            if M.get(en(f)) not in arts: continue
            a=arts[M[en(f)]];best=min((ncc(o,amostra(a,s,dx,dy),mask),dx,dy) for dx in range(-4,5) for dy in range(-4,5));ds.append(best)
        print(s,round(np.mean([x[0] for x in ds]),3),[round(x[0],2) for x in ds])
