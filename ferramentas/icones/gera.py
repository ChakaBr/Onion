import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import vidro as V
from vidro import *
S=15.5;V.T.update({k:tela(a,S) for k,a in arts.items()});ob=[x for x in V.ob if x[0]!='Profusão de Cargas'];g,ad=ajusta(ob,5)
import re
gr=re.compile(r'\s+(I{1,3}|IV|V)$');inv={}
for i in json.load(open(RAIZ+'/src/jogos/poe2/dados/itens.json')):
    if i[2]=='GEM': inv.setdefault(i[1],i[0])
fam={}
for n,p in M.items():
    if p in arts and n in inv: fam.setdefault(p,set()).add(gr.sub('',inv[n]))
out=[];dup=0
for p,fs in sorted(fam.items()):
    if len(fs)>1: dup+=1;continue
    t=np.clip(V.T[p]*g[...,None]+ad[...,None],0,255)[5:19,5:19].astype(np.uint8);out.append({'fam':list(fs)[0],'g':base64.b64encode(t.tobytes()).decode()})
json.dump(out,open(RAIZ+'/src/jogos/poe2/dados/icones-oficiais.json','w'),ensure_ascii=False,separators=(',',':'));print(len(out),'familias, desenho repetido em',dup)
# base: junta os 11 desenhos novos que o PC aprendeu, com o recorte mais centrado
B=json.load(open(RAIZ+'/src/jogos/poe2/dados/icones.json'));tem={b['fam'] for b in B};best={}
for i in d:
    if i['fam'] in tem or gr.search(i['fam']): continue
    a=np.frombuffer(base64.b64decode(i['g']),np.uint8).reshape(14,14,3).astype(np.float32);e=M.get(en(i['fam']));desv=99
    if e in arts: _,dx,dy=casa(a,V.T[e],g,ad);desv=abs(dx)+abs(dy)
    if i['fam'] not in best or desv<best[i['fam']][0]: best[i['fam']]=(desv,i['g'])
B+= [{'fam':k,'g':v[1]} for k,v in best.items()];print(len(B),{k:v[0] for k,v in best.items()});json.dump(B,open(RAIZ+'/src/jogos/poe2/dados/icones.json','w'),ensure_ascii=False)
