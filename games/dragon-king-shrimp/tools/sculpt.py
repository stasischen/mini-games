# 用「距離場」捏模型：龍頭、下巴、爪子、尾巴扇、釣蝦的人。輸出 js/meshes.js。
# python3 tools/sculpt.py
import numpy as np, base64, sys, os
F=np.float32
def hexc(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],F)**2.2
class S:
    def __init__(s,lo,hi,h):
        s.h=h; s.lo=np.array(lo,F); n=np.ceil((np.array(hi)-np.array(lo))/h).astype(int)+1; s.n=n
        ax=[lo[i]+h*np.arange(n[i],dtype=F) for i in range(3)]; s.ax=ax; s.d=np.full(n,9,F); s.c=np.zeros((*n,3),F); s.m=np.zeros(n,F)
    def box(s,lo,hi,pad):
        r=[]
        for i in range(3):
            a=int(np.clip((lo[i]-pad-s.lo[i])/s.h,0,s.n[i])); b=int(np.clip((hi[i]+pad-s.lo[i])/s.h+2,0,s.n[i])); r.append(slice(a,b))
        return tuple(r)
    def grid(s,q): return np.meshgrid(s.ax[0][q[0]],s.ax[1][q[1]],s.ax[2][q[2]],indexing='ij')
    def put(s,q,d,c,k,m):
        D=s.d[q]; h=np.clip(.5+.5*(D-d)/max(k,1e-4),0,1); s.d[q]=D*(1-h)+d*h-k*h*(1-h); hc=np.clip((h-.5)*2.6+.5,0,1)[...,None] if k>0 else h[...,None]
        s.c[q]=s.c[q]*(1-hc)+(c if np.ndim(c)>1 else np.asarray(c,F))*hc; s.m[q]=s.m[q]*(1-hc[...,0])+m*hc[...,0]
    def ell(s,p,r,c,k=.1,m=0,rot=0):
        R=max(r) if np.ndim(r) else r; r=np.ones(3,F)*r; q=s.box([p[i]-R for i in range(3)],[p[i]+R for i in range(3)],k+.12)
        if min(s.d[q].shape)==0: return s
        x,y,z=s.grid(q); x=x-p[0]; y=y-p[1]; z=z-p[2]
        if rot: x,y=x*np.cos(rot)+y*np.sin(rot),-x*np.sin(rot)+y*np.cos(rot)
        a=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); b=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2); s.put(q,a*(a-1)/np.maximum(b,1e-5),hexc(c) if isinstance(c,str) else c,k,m); return s
    # 一條會變細的管子；pts 會先順成曲線
    def tube(s,pts,r,c,k=.05,m=0,n=5,c2=None,flat=1,wave=0):
        P=np.array(pts,F); R=np.array(r if np.ndim(r) else [r]*len(P),F)
        if n>1 and len(P)>2:
            Q=[];W=[];L=len(P)
            for i in range(L-1):
                a,b,cc,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,L-1)]
                for j in range(n):
                    t=j/n; Q.append(.5*((2*b)+(-a+cc)*t+(2*a-5*b+4*cc-d)*t*t+(-a+3*b-3*cc+d)*t**3)); W.append(R[i]+(R[i+1]-R[i])*t)
            Q.append(P[-1]);W.append(R[-1]);P=np.array(Q,F);R=np.array(W,F)
        q=s.box(P.min(0)-R.max(),P.max(0)+R.max(),k+.1)
        if min(s.d[q].shape)==0: return s
        x,y,z=s.grid(q); best=np.full(x.shape,9,F); T=np.zeros(x.shape,F); N=len(P)-1
        for i in range(N):
            a=P[i]; ba=P[i+1]-a; l=float(ba@ba)+1e-9; t=np.clip(((x-a[0])*ba[0]+(y-a[1])*ba[1]+(z-a[2])*ba[2])/l,0,1); d=np.sqrt(((x-a[0]-ba[0]*t)*flat)**2+(y-a[1]-ba[1]*t)**2+(z-a[2]-ba[2]*t)**2)-(R[i]+(R[i+1]-R[i])*t); w=d<best; best=np.where(w,d,best); T=np.where(w,(i+t)/N,T)
        if wave: best+=np.sin(T*wave)*.014
        col=hexc(c) if isinstance(c,str) else c
        if c2 is not None: u=np.clip(T,0,1)[...,None]; col=(col*(1-u)+hexc(c2)*u).astype(F)
        s.put(q,best,col,k,m); return s
    # 繞著身體轉一圈的薄片，pts 是（半徑、高度）
    def ring(s,pts,t,c,k=.02,m=0):
        x,y,z=s.grid((slice(None),)*3); r=np.sqrt(x*x+z*z); best=9
        for a,b in zip(pts,pts[1:]):
            ax,ay=b[0]-a[0],b[1]-a[1]; u=np.clip(((r-a[0])*ax+(y-a[1])*ay)/(ax*ax+ay*ay),0,1); best=np.minimum(best,np.sqrt((r-a[0]-ax*u)**2+(y-a[1]-ay*u)**2))
        s.put((slice(None),)*3,(best-t).astype(F),hexc(c),k,m); return s
    # 挖掉，挖出來的面塗上顏色
    def cut(s,p,r,c,k=.05,m=0):
        r=np.ones(3,F)*r; R=r.max(); q=s.box([p[i]-R for i in range(3)],[p[i]+R for i in range(3)],k+.1); x,y,z=s.grid(q); x=(x-p[0]);y=(y-p[1]);z=(z-p[2]); a=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); b=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2); d=-(a*(a-1)/np.maximum(b,1e-5)); D=s.d[q]; h=np.clip(.5+.5*(d-D)/k,0,1); s.d[q]=D*(1-h)+d*h+k*h*(1-h); w=np.clip((d-D)/s.h+1.2,0,1)[...,None]; s.c[q]=s.c[q]*(1-w)+hexc(c)*w; s.m[q]=s.m[q]*(1-w[...,0])+m*w[...,0]; return s
    def paint(s,fn): x,y,z=s.grid((slice(None),)*3); s.c,s.m=fn(x,y,z,s.c,s.m,s.d); return s
    def bump(s,fn): x,y,z=s.grid((slice(None),)*3); s.d=s.d+fn(x,y,z,s.c,s.m).astype(F); return s
    def samp(s,A,p):
        g=(p-s.lo)/s.h; g=np.clip(g,0,np.array(s.n)-1.001); i=g.astype(int); f=(g-i).astype(F); o=0
        for a in (0,1):
            for b in (0,1):
                for c in (0,1):
                    w=(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2]); v=A[i[:,0]+a,i[:,1]+b,i[:,2]+c]; o=o+(v*w if v.ndim==1 else v*w[:,None])
        return o
    def mesh(s,mir=True):
        d=s.d; ins=d<0; n=s.n; e=[]
        cs=np.zeros(n-1,np.int32); acc=np.zeros((*(n-1),3),F); cnt=np.zeros(n-1,F)
        for ax in range(3):
            sl0=[slice(None)]*3; sl1=[slice(None)]*3; sl0[ax]=slice(0,-1); sl1[ax]=slice(1,None); a=d[tuple(sl0)]; b=d[tuple(sl1)]; cr=(a<0)!=(b<0); t=np.where(cr,a/np.where(a==b,1,a-b),0)
            o=[i for i in range(3) if i!=ax]
            for u in (0,1):
                for v in (0,1):
                    q=[slice(None)]*3; q[o[0]]=slice(u,u+n[o[0]]-1); q[o[1]]=slice(v,v+n[o[1]]-1); w=cr[tuple(q)]; cnt+=w; acc[...,ax]+=np.where(w,t[tuple(q)],0); acc[...,o[0]]+=w*u; acc[...,o[1]]+=w*v
        act=cnt>0; idx=np.full(n-1,-1,np.int64); idx[act]=np.arange(act.sum()); c=np.argwhere(act); V=(c+acc[act]/cnt[act][:,None])*s.h+s.lo; T=[]
        for ax in range(3):
            o=[(ax+1)%3,(ax+2)%3]; q0=[slice(None)]*3; q1=[slice(None)]*3; q0[ax]=slice(0,-1); q1[ax]=slice(1,None)
            for w in o: q0[w]=slice(1,-1); q1[w]=slice(1,-1)
            a=d[tuple(q0)]<0; b=d[tuple(q1)]<0; f=np.argwhere(a!=b)
            if len(f)==0: continue
            s0=a[tuple(f.T)]; base=f.copy(); base[:,o[0]]+=1; base[:,o[1]]+=1
            def at(u,v): g=base.copy(); g[:,o[0]]-=u; g[:,o[1]]-=v; return idx[tuple(g.T)]
            p00,p10,p11,p01=at(1,1),at(0,1),at(0,0),at(1,0); t1=np.stack([p00,p10,p11],1); t2=np.stack([p00,p11,p01],1); fl=~s0
            for t in (t1,t2): t[fl]=t[fl][:,[0,2,1]]; T.append(t)
        T=np.concatenate(T); T=T[(T>=0).all(1)]
        G=np.stack([s.samp(d,V+np.eye(3)[i]*s.h)-s.samp(d,V-np.eye(3)[i]*s.h) for i in range(3)],1); G/=np.linalg.norm(G,axis=1)[:,None]+1e-9
        V=V-G*np.clip(s.samp(d,V),-s.h,s.h)[:,None]*.7
        ao=np.zeros(len(V))
        for r,w in ((.06,1.),(.14,.9),(.28,.7),(.5,.5)): ao+=w*np.clip(r-s.samp(d,V+G*r),0,r)/r
        ao=np.clip(1-ao*.42,.16,1); C=np.clip(s.samp(s.c,V+G*s.h*-.3),0,1); M=np.clip(s.samp(s.m,V),0,1)
        if mir:
            V[:,0]=np.where(V[:,0]<s.h*.75,0,V[:,0]); on=V[:,0]<=0; G[on,0]=0; keep=~(on[T].all(1)); T=T[keep]
        return V,G,C,ao,M,T
def simp(V,G,C,ao,M,T,cell,keepfn=None):
    # 平的地方併點，省三角形
    key=np.floor(V/cell).astype(np.int64); nk=np.round(G*1.35).astype(np.int64)+2; ck=(C*3).astype(np.int64); k=np.concatenate([key,nk,ck,(V[:,:1]<=0).astype(np.int64)],1); u,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel(); n=len(u); w=np.bincount(inv,minlength=n).astype(float)
    av=lambda A:np.stack([np.bincount(inv,A[:,i],n)/w for i in range(A.shape[1])],1)
    V2,G2,C2=av(V),av(G),av(C); G2/=np.linalg.norm(G2,axis=1)[:,None]+1e-9; a2=np.bincount(inv,ao,n)/w; m2=np.bincount(inv,M,n)/w; T2=inv[T]; T2=T2[(T2[:,0]!=T2[:,1])&(T2[:,1]!=T2[:,2])&(T2[:,0]!=T2[:,2])]; return V2,G2,C2,a2,m2,T2
OUT={}
def save(name,s,mir=True,cell=0):
    V,G,C,ao,M,T=s.mesh(mir)
    if cell: V,G,C,ao,M,T=simp(V,G,C,ao,M,T,cell)
    used=np.unique(T); re=np.full(len(V),-1); re[used]=np.arange(len(used)); T=re[T]; V,G,C,ao,M=V[used],G[used],C[used],ao[used],M[used]
    lo,hi=V.min(0),V.max(0); q=np.round((V-lo)/(hi-lo)*65535).astype('<u2'); b=lambda a:base64.b64encode(a.tobytes()).decode()
    big=len(V)>65535; at=np.concatenate([np.round(G*127).astype(np.int8).view(np.uint8),np.round(C**(1/2.2)*255).astype(np.uint8),np.round(ao*255).astype(np.uint8)[:,None],np.round(M*255).astype(np.uint8)[:,None]],1)
    OUT[name]='{mir:%s,lo:%s,hi:%s,n:%d,big:%s,p:"%s",a:"%s",i:"%s"}'%('true' if mir else 'false',np.round(lo,4).tolist(),np.round(hi,4).tolist(),len(V),'true' if big else 'false',b(q),b(at),b(T.astype('<u4' if big else '<u2')))
    print(name,len(V),'點',len(T),'面',len(OUT[name])//1024,'KB')
TEAL,TEAL2,GRN,BEL,LIP,GOLD,RED,PINK,IV,DK='#0fa58c','#0a6f78','#2fc07a','#ffa56b','#f0603c','#ffc02a','#e8262c','#ff7a6a','#fff3d2','#5a0a14'
def head():
    s=S([-.06,-1.5,-2.2],[2.55,3.05,2.25],.04)
    s.ell((0,.3,-.45),(1.0,.82,1.0),TEAL); s.tube([(0,.28,-2.3),(0,.28,-1.1)],[.80,.84],TEAL,.2)
    s.ell((0,.32,.75),(.68,.44,.95),TEAL,.22); s.ell((.0,.30,1.42),(.74,.36,.46),TEAL,.16)
    s.ell((.86,.08,-.22),(.34,.44,.56),GRN,.2)
    # 鼻樑一節一節
    for i in range(5): s.tube([(0,.80-.05*i,.42+.2*i),(.22,.74-.05*i,.40+.2*i),(.42,.60-.04*i,.34+.2*i)],[.085,.07,.03],GOLD if i%2 else GRN,.04,1)
    # 鼻子
    s.ell((0,.62,1.58),(.26,.24,.26),LIP,.1); s.ell((.36,.58,1.58),(.29,.27,.30),LIP,.1); s.tube([(.60,.42,1.45),(.70,.62,1.42),(.58,.84,1.48),(.40,.80,1.62)],[.07,.10,.10,.05],GOLD,.05,1); s.cut((.40,.56,1.86),(.15,.13,.2),DK,.04)
    # 上唇，捲起來的一圈
    s.tube([(.98,.02,-.35),(.86,-.10,.15),(.74,-.02,.7),(.80,.02,1.2),(.56,.06,1.72),(0,.12,1.92)],[.08,.15,.15,.17,.17,.15],LIP,.08); s.tube([(.92,.05,.1),(1.02,.22,.32),(.95,.36,.5)],[.12,.09,.03],LIP,.06)
    s.cut((0,-.36,.75),(.62,.42,1.12),'#8c1220',.05)
    # 牙
    s.tube([(.55,.0,1.52),(.60,-.26,1.60),(.50,-.52,1.56)],[.13,.10,.02],IV,.02,1)
    for i,(x,z) in enumerate([(.16,1.78),(.34,1.70),(.70,1.18),(.68,.94),(.68,.70),(.72,.46),(.76,.24)]): s.tube([(x,.0,z),(x*.97,-.17-(.05 if i>1 else 0),z)],[.085,.025],IV,.02,1,1)
    # 眼眶、眼珠在別的網格
    s.ell((.55,.86,.40),(.53,.50,.42),GOLD,.1,1); s.cut((.57,.88,.55),.455,DK,.03)
    s.tube([(.12,.72,.92),(.45,.44,.98),(.88,.50,.78),(1.08,.80,.42)],[.05,.09,.09,.05],LIP,.05)
    # 眉毛：一叢火
    s.tube([(.10,1.16,.86),(.42,1.38,.86),(.88,1.46,.66),(1.30,1.62,.28),(1.62,2.02,.05)],[.09,.17,.19,.14,.02],GOLD,.04,1,c2='#ff6a1a')
    for a,b,c in [((.36,1.42,.80),(.40,1.72,.66),(.30,2.0,.62)),((.66,1.48,.72),(.78,1.84,.52),(.74,2.16,.50)),((.98,1.52,.55),(1.20,1.86,.32),(1.24,2.2,.30))]: s.tube([a,b,c],[.15,.10,.01],GOLD,.05,1,c2='#ff7a1a')
    s.ell((0,1.10,.62),(.17,.19,.13),RED,.04,1); s.tube([(0,1.22,.5),(0,1.52,.3),(0,1.74,.32)],[.12,.09,.01],GOLD,.05,1,c2='#ff7a1a')
    # 角
    s.tube([(.40,1.0,-.40),(.56,1.50,-.80),(.76,2.05,-1.12),(1.02,2.60,-1.16),(1.0,2.95,-1.0)],[.20,.17,.14,.10,.02],IV,.06,1,8,c2='#ffb648',wave=95)
    s.tube([(.70,1.86,-1.04),(1.10,2.05,-1.0),(1.40,2.42,-.86)],[.12,.09,.015],IV,.05,1,c2='#ffb648'); s.tube([(.56,1.52,-.8),(.44,1.86,-.56),(.52,2.14,-.42)],[.11,.08,.015],IV,.05,1,c2='#ffb648')
    # 耳朵
    s.tube([(.95,.72,-.42),(1.34,.92,-.66),(1.74,1.12,-.76)],[.15,.20,.02],GRN,.06,0,flat=1); s.tube([(1.08,.80,-.40),(1.34,.93,-.52)],[.07,.09],PINK,.03)
    # 鬃毛：一圈火舌，紅綠黃輪流
    cs=[(RED,'#ff8a1e'),(GOLD,'#fff0a0'),(GRN,'#c8f06a')]
    for j,(rr,zz,ln) in enumerate([(.80,-1.0,1.0),(.86,-1.5,1.15)]):
        for i in range(9):
            a=-1.25+i*.33+j*.16; x,y=np.cos(a)*rr,np.sin(a)*rr*.92+.2
            if x<.12: x=.12
            sw=.28*np.sin(i*2.1+j); c=cs[(i+j)%3]; e=ln*(.86+.2*np.sin(i*1.7)); s.tube([(x*.8,y*.85+.03,zz+.25),(x+np.cos(a)*.42*e,y+np.sin(a)*.42*e,zz-.12),(x+np.cos(a+sw)*.80*e,y+np.sin(a+sw)*.80*e+.1,zz-.30),(x+np.cos(a+sw)*1.02*e,y+np.sin(a+sw)*1.02*e+.30,zz-.2)],[.16,.19,.11,.012],c[0],.04,1,c2=c[1])
    # 臉頰的鱗，和皮膚上細細的起伏
    def bump(x,y,z,c,m):
        sk=(m<.3)&(c[...,1]>c[...,0]*1.1); u=x*7.5; v=(y+z*.55)*7.5; row=np.floor(v); fu=(u+.5*(row%2))%1-.5; fv=v-row; r=np.sqrt(fu**2+(fv-.1)**2*.7); return np.where(sk,(np.clip(r,0,.62)-.4)*.075,0)
    s.bump(bump)
    def pt(x,y,z,c,m,d):
        w=np.clip((-.1-y+.25*np.clip(z,0,1))*3,0,1)*np.clip(-z*2-.3,0,1)*(m<.3); b=hexc(BEL); c=c*(1-w[...,None])+b*w[...,None]
        k=((m<.3)&(c[...,1]>c[...,0]*1.1))[...,None]; t=np.clip((y-.2)*.9,0,1)[...,None]; return np.where(k,c*(1-t*.45)+hexc(TEAL2)*t*.45,c).astype(F),m
    s.paint(pt); save('head',s,True,.052)
def jaw():
    s=S([-.06,-2.0,-.95],[1.35,.45,2.05],.04)
    s.tube([(.74,-.18,-.35),(.70,-.42,.2),(.62,-.46,.95),(.40,-.44,1.44),(0,-.44,1.60)],[.20,.20,.19,.19,.18],BEL,.1); s.ell((0,-.56,.5),(.60,.17,1.0),BEL,.14); s.ell((0,-.42,-.2),(.7,.3,.5),BEL,.14)
    s.tube([(.70,-.24,.1),(.63,-.28,.9),(.42,-.28,1.42),(0,-.28,1.60)],[.09,.10,.10,.10],LIP,.05); s.ell((0,-.36,.6),(.50,.07,.95),'#8c1220',.03)
    s.tube([(0,-.36,-.1),(0,-.22,.5),(0,-.24,1.0),(0,-.12,1.36)],[.2,.22,.21,.13],'#ff5a6e',.05); s.tube([(.0,-.02,.45),(0,-.045,.95),(0,-.0,1.3)],[.02,.02,.01],'#c2263e',.04)
    s.tube([(.42,-.28,1.40),(.46,-.02,1.46),(.40,.16,1.44)],[.11,.08,.02],IV,.02,1)
    for x,z in [(.14,1.62),(.60,1.05),(.64,.8),(.66,.55),(.68,.3)]: s.tube([(x,-.24,z),(x,-.04,z)],[.075,.022],IV,.02,1,1)
    cs=[(GOLD,'#fff0a0'),(RED,'#ff8a1e')]
    for i,(x,z,l,o) in enumerate([(0.03,1.55,1.25,.02),(.24,1.42,1.05,.12),(.44,1.12,.95,.2),(.58,.7,.85,.28),(.68,.25,.8,.34),(.72,-.2,.8,.4)]): c=cs[i%2]; s.tube([(x,-.5,z),(x+o*.6,-.5-l*.4,z+.10),(x+o,-.5-l*.75,z-.02),(x+o*.7,-.5-l,z+.16)],[.15,.17,.10,.012],c[0],.05,1,c2=c[1])
    s.bump(lambda x,y,z,c,m: np.where((m<.3)&(c[...,1]>.25)&(y<-.42),np.sin(z*21)*.012,0)); save('jaw',s,True,.05)
def claw():
    s=S([-1.1,-.75,-1.3],[1.1,3.0,1.5],.05)
    s.tube([(0,2.95,-.75),(0,1.9,-.85),(0,1.0,-.45),(0,.40,-.1)],[.50,.44,.36,.34],TEAL,.1); s.ell((0,.22,.12),(.52,.30,.46),TEAL,.14)
    for i,(x,z) in enumerate([(-.62,.62),(-.22,.92),(.24,.92),(.64,.60)]): s.tube([(x*.45,.22,.25),(x*.9,.36,z*.72),(x,.05,z)],[.20,.18,.15],GRN,.08); s.tube([(x,.06,z),(x*1.03,.10,z+.24),(x*1.05,-.16,z+.42),(x*1.0,-.42,z+.40)],[.13,.12,.08,.01],IV,.03,1,c2=GOLD)
    s.tube([(-.2,.2,-.2),(-.5,.1,-.55),(-.6,-.1,-.8)],[.18,.14,.1],GRN,.06); s.tube([(-.6,-.1,-.8),(-.66,-.2,-1.0),(-.62,-.44,-1.1)],[.1,.08,.01],IV,.03,1)
    for i in range(4): s.tube([(.0,1.0+i*.5,-.95-.1*(i==0)),(0,1.3+i*.5,-1.18),(0,1.6+i*.5,-1.2)],[.14,.10,.01],RED if i%2 else GOLD,.05,1)
    s.bump(lambda x,y,z,c,m: np.where((m<.3)&(c[...,1]>c[...,0]*1.1),(np.clip(np.sqrt((((np.arctan2(z+.6,x)*2.4+.5*(np.floor(y*5)%2))%1)-.5)**2+((y*5)%1-.1)**2*.7),0,.62)-.4)*.075,0)); save('claw',s,False,.07)
def tail():
    s=S([-.06,-1.2,-3.1],[2.3,1.2,.7],.055)
    s.tube([(0,0,.8),(0,0,-.3)],[.34,.26],TEAL,.1)
    # 蝦尾巴一樣的扇子
    for i,(a,l) in enumerate([(0.05,2.5),(.42,2.45),(.82,2.1),(1.2,1.6)]):
        x,z=np.sin(a),-np.cos(a); c=[('#ff5a3c','#ffd06a'),('#ff7a5a','#ffe6a8'),('#f0402c','#ffc04a'),('#ff7a5a','#ffe6a8')][i]; s.tube([(x*.1,0,-.15),(x*l*.45,.10,z*l*.45),(x*l*.8,.04,z*l*.8),(x*l,.14,z*l)],[.18,.36,.32,.08],c[0],.05,1,c2=c[1])
    x,y,z=s.grid((slice(None),)*3); s.d=np.maximum(s.d,(np.abs(y-.05)-.34)*.8); save('tail',s,True,.08)
SK,WH,YL='#e8a878','#fbf6ea','#c6f02a'
def torso():
    s=S([-.06,-.25,-.62],[.86,1.75,.72],.02)
    s.ell((0,.32,0),(.36,.46,.26),WH,.05); s.ell((0,.05,.02),(.34,.22,.27),WH,.08); s.ell((.0,.18,.14),(.30,.26,.22),WH,.08); s.ell((.28,.60,0),(.17,.15,.16),SK,.08); s.tube([(0,.6,0),(0,.86,.02)],[.15,.12],SK,.06)
    s.ell((0,1.08,.03),(.33,.32,.32),SK,.04); s.ell((0,1.10,-.05),(.345,.33,.31),'#1c1410',.02); s.ell((.33,1.04,.03),(.07,.10,.05),SK,.02); s.ell((0,1.02,.35),(.06,.05,.05),'#f09a72',.03)
    # 漁夫帽
    s.ring([(.0,1.575),(.26,1.565),(.355,1.29)],.028,YL,.03); s.ring([(.355,1.29),(.62,1.12)],.024,YL,.03)
    def pt(x,y,z,c,m,d):
        sk=hexc(SK); nk=(y>.50+.55*np.abs(x)**1.0)&(y<.8)&(x<.16)|((y>.36+.0*x)&(x>.27)&(y<.75)); c=np.where(nk[...,None]&(y<.85)[...,None],sk,c); rr=np.sqrt(x*x+z*z); hat=(y>1.08)&(c[...,1]>.5)&(c[...,2]<.2); bd=hat&((np.abs(rr-.47)<.012)|(np.abs(rr-.56)<.012)|(np.abs(y-1.30)<.014)); c=np.where(bd[...,None],hexc('#5f9a0a'),c); return c.astype(F),m
    s.paint(pt); s.bump(lambda x,y,z,c,m: np.where((y<.45)&(c.min(-1)>.6),np.sin(y*46+np.sin(x*9+z*5)*1.6)*.006,0)+np.where((y>1.15)&(c[...,0]>.8)&(c[...,2]<.1),np.sin(np.arctan2(z,x)*22)*.002,0)); save('torso',s,True,.02)
def legs():
    s=S([-.06,-.98,-.62],[.92,.30,.72],.02)
    s.ell((0,.02,0),(.37,.24,.28),'#1f7fd6',.05); s.tube([(.17,-.02,0),(.33,-.26,.05),(.40,-.42,.05)],[.23,.235,.25],'#1f7fd6',.05); s.cut((.42,-.62,.05),(.215,.2,.215),'#0c3f80',.02)
    s.tube([(.36,-.36,.05),(.43,-.60,.07),(.47,-.86,.0)],[.125,.12,.075],SK,.02); s.ell((.50,-.89,.10),(.105,.065,.19),SK,.03)
    s.ell((.50,-.945,.09),(.145,.036,.24),WH,.01); s.tube([(.38,-.92,.10),(.42,-.82,.14),(.52,-.80,.15),(.61,-.92,.10)],[.04,.045,.045,.04],'#2a63d8',.01)
    s.tube([(0,.16,.22),(.2,.16,.2),(.34,.17,.06)],.035,WH,.02)
    def pt(x,y,z,c,m,d):
        blue=(c[...,2]>c[...,0]*2)&(y>-.62)&(y<.16); o=c.copy(); FL=[(-1.5,.02),(-.75,-.08),(.1,-.0),(.85,-.06),(1.5,.03),(-1.15,-.26),(-.35,-.30),(.45,-.26),(1.2,-.28),(-1.7,-.46),(-.85,-.48),(0,-.50),(.8,-.47),(2.2,-.4),(2.6,-.1)]
        for i,(a,h) in enumerate(FL): w=.30+(.1-h)*.32; px,pz=(w*np.cos(a)*.95+.16+(.1-h)*.22,w*np.sin(a)*.86+.03); r=np.sqrt((x-px)**2+(y-h)**2+(z-pz)**2); an=np.arctan2(y-h,(x-px)*np.sin(a)-(z-pz)*np.cos(a)); pet=.085+.03*np.cos(an*5); col=hexc(['#ff4a6e','#ffd23c','#fff6ee','#ff8a2a'][i%4]); o=np.where((blue&(r<pet))[...,None],col,o); o=np.where((blue&(r<.032))[...,None],hexc('#ffe14a' if i%4!=1 else '#e8262c'),o)
        return o.astype(F),m
    s.paint(pt); save('legs',s,True,.017)
if __name__=='__main__':
    w=sys.argv[1:] or ['head','jaw','claw','tail','torso','legs']; p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','meshes.js'); import re
    if os.path.exists(p):
        for m in re.finditer(r'^  (\w+): (\{.*\}),$',open(p).read(),re.M): OUT[m[1]]=m[2]
    for k in w: globals()[k]()
    open(p,'w').write('// 由 tools/sculpt.py 產生，不要手改\n(globalThis.G = globalThis.G || {}).MESH = {\n'+''.join(f'  {k}: {v},\n' for k,v in OUT.items())+'};\n'); print(os.path.getsize(p)//1024,'KB')
