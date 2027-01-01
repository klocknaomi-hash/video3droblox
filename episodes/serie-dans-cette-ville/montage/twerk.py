import json,subprocess as sp,sys,os,numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d
sys.path.insert(0,'/home/user/video3droblox/tools'); import sous_titres
SR=48000; B=60/148; PH=.16; g=lambda n:PH+n*B; db=lambda x:10**(x/20)
def lire(f): return np.frombuffer(sp.run(["ffmpeg","-v","error","-i",f,"-vn","-ar",str(SR),"-ac","2","-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
rms=lambda x:np.sqrt((x**2).mean()+1e-12)
C={i:lire(f"c{i}.mp4") for i in range(1,6)}; AYA=lire("aya.mp3")
def bas(t,p0,bpm):                                   # premier point bas de la danse après t
    P=60/bpm; return p0+np.ceil((t-p0)/P)*P
# nom, clip, début source, vitesse, durée sortie, début dans Aya (None = la chanson mène, sans coupure, à la danse suivante), fin des paroles (source), parole off ?
seg=[("A",1,0,1,6.458,None,6.1),
 ("B",1,bas(6.48,.064,136.2),148/136.2,16*B,g(145),None),
 ("C",2,0,1,6.083,None,6.0),
 ("D",2,bas(6.10,.032,140.5),148/140.5,20*B,g(299),8.45),
 ("E",3,0,1,11.583,None,11.3),
 ("F",3,bas(11.60,.077,255.8),296/255.8,7*B,g(126),None),
 ("G",4,0,1,12*B,None,4.75),
 ("H",4,bas(4.93,.019,135.8),148/135.8,22*B,g(131),9.9),
 ("I",5,.072,111/108,36*B,g(118),10.95)]
avance={"B":.040,"D":.045,"F":.075,"H":.035}               # mesuré sur le rendu : pour tomber pile sur la basse
seg=[(n,c,a-avance.get(n,0)*v,v,d,y,f) for n,c,a,v,d,y,f in seg]
T=sum(s[4] for s in seg); N=int(T*SR)+1; par=np.zeros((N,2),np.float32); mus=np.zeros((N,2),np.float32); F=[]; ST=[]; t=0; plan={}; gain=np.full(N,db(-9)); phrases=[]
txt={1:[(0,1.05,"Dans cette ville,"),(1.1,2.64,"on ne paye pas avec de l'argent."),(2.64,3.9,"On paye en twerkant."),(4.06,5.45,"Toujours sur la même chanson :"),(5.5,6.35,"Sexy Nana.")],
 2:[(0,1.5,"Au marché, c'est un spectacle."),(1.6,2.55,"Le boucher twerke."),(3.62,5.75,"La dame des fruits twerke pour ses pommes."),(6.16,7.25,"Personne ne se trompe."),(7.42,8.6,"Tout le monde connaît les pas.")],
 3:[(0,1.6,"Hier, un touriste est arrivé au café."),(1.66,3.35,"Il voulait payer sa boisson avec une valse."),(3.48,4.5,"Tout le monde s'est arrêté."),(4.54,5.3,"Plus un bruit."),(8.36,10.2,"Ici, c'est Sexy Nana."),(10.5,11.45,"On twerke.")],
 4:[(0,2.1,"Le touriste a pris une grande respiration."),(2.4,3.5,"Il a posé son manteau."),(4.0,4.85,"Et il a twerké."),(5.14,6.45,"Il avait deux jambes gauches,"),(6.5,8.1,"mais il twerkait Sexy Nana."),(8.38,10.0,"Alors toute la ville a applaudi.")],
 5:[(.86,5.6,"Et toi, tu aurais aimé vivre dans une ville où on paye en twerkant sur Sexy Nana ?"),(5.92,6.95,"Dis-le-moi en commentaire."),(7.05,8.5,"Et si tu as aimé,"),(8.7,11.1,"mets un like et abonne-toi pour la suite.")]}
mots={i:json.load(open(f"c{i}.json")) for i in C}
for nom,c,a,v,d,ay,fin in seg:
    i=int(t*SR); n=int(d*SR); plan[nom]=(t,d,a,v)
    # son du clip : vitesse normale, sauf le clip 5 (image et voix ensemble, hauteur gardée)
    if c==5: sp.run(["ffmpeg","-v","error","-y","-i","c5.mp4","-vn","-af",f"atempo={v}","-ar",str(SR),"-ac","2","c5v.wav"],check=True); src=lire("c5v.wav"); sv=v; a0=a
    else: src=C[c]; sv=1; a0={"D":6.083,"H":12*B}.get(nom,a)
    x=src[int(a0/sv*SR):int(a0/sv*SR)+n].copy(); x=np.pad(x,((0,n-len(x)),(0,0)))
    v0=np.concatenate([C[c][int(p*SR):int(q*SR)] for _,p,q in mots[c] if q<11.5]) if c!=1 else C[1][:int(6.1*SR)]
    x*=db(-17)/rms(v0)
    env=np.ones(n)
    if fin is None: env[:]=0                         # danse pure : seulement la chanson
    elif nom=="D": env[int((fin+.15-a0)*SR):]=db(-12)
    e=uniform_filter1d(env,int(.1*SR)); fo=int(.02*SR); e[:fo]*=np.linspace(0,1,fo); e[-fo:]*=np.linspace(1,0,fo); par[i:i+n]+=x*e[:,None]
    # sous-titres
    parle=np.zeros(n)
    for p,q,w in txt[c]:
        p2,q2=(p-a0)/sv,(q-a0)/sv
        if p2>=-.05 and p2<d-.1 : ST.append((t+max(p2,0),t+min(q2,d),w,"P" if (c==3 and p>8) else "N")); parle[max(0,int((p2-.15)*SR)):int((q2+.15)*SR)]=1
    if nom=="C": parle[int(1.45*SR):int(3.2*SR)]=1        # fin de phrase non sous-titrée
    gain[i:i+n]=np.where(parle>0,db(-16),db(-8) if ay is None else 1.)
    if nom=="E": phrases.append((t,g(112),4.55,.12,0))    # puis silence jusqu'à la danse du touriste
    elif ay is None: z=[q for q in seg if q[0]==chr(ord(nom)+1)][0]; phrases.append((t,z[5]-d,d+z[4],.02 if t else .3,.03))
    elif nom=="F": phrases.append((t-.35,ay-.35,d+.35,.35,.03))
    elif nom=="I": phrases.append((t,ay,d,.02,1.6))
    plans=[(a,min(a+d*v+.1,15.07),v,d)]
    if nom=="C": plans=[(0,1.44,1,1.458),(1.758,3.235,148/170,1.752),(3.265,4.61,148/158,1.435),(4.64,6.07,1,d-4.645)]
    for a_,f_,v_,d_ in plans: F.append(f"[{c-1}:v]trim=start={a_:.4f}:end={f_:.4f},setpts=(PTS-STARTPTS)/{v_:.6f},fps=30,tpad=stop_mode=clone:stop_duration=0.3,trim=duration={d_:.4f},setpts=PTS-STARTPTS[v{len(F)}]")
    t+=d
ref=rms(AYA[int(50*SR):int(66*SR)])
for p,z,d,fi,fo in phrases:
    m=AYA[int(round(z*SR)):int(round((z+d)*SR))].copy(); n=len(m); e=np.ones(n); k=int(fi*SR); e[:k]*=np.linspace(0,1,k)
    if fo: k=int(fo*SR); e[-k:]*=np.linspace(1,0,k)
    else:                                            # « Tout le monde s'est arrêté » : la chanson ralentit et s'arrête
        k=int(4.0*SR); D=n-k; u=np.arange(D)/D; m[k:]=m[k+((u-u**2/2)*D).astype(int)]*(1+(1-u)*.8*np.minimum(1,u*8))[:,None]; e[k:]*=1-u**3
    j=int(round(p*SR)); q=min(N,j+n); mus[j:q]+=(m*e[:,None]*db(-14.5)/ref)[:q-j]
mus*=uniform_filter1d(gain,int(.25*SR))[:,None]
wavfile.write("mix.wav",SR,(par+mus).astype(np.float32)); wavfile.write("par.wav",SR,par); wavfile.write("mus.wav",SR,mus.astype(np.float32)); json.dump(plan,open("plan.json","w"))
for k,(p,q,r,s_,*_) in plan.items(): print(k,f"sortie {p:.2f}-{p+q:.2f}  source {r:.3f}-{r+q*s_:.2f}  vitesse {s_:.3f}")
os.makedirs("w",exist_ok=True); sous_titres.ecrire(sous_titres.decouper(ST),"w",{})
if len(sys.argv)>1:
    fc=";".join(F)+";"+"".join(f"[v{k}]" for k in range(len(F)))+f"concat=n={len(F)}:v=1:a=0,ass=w/s.ass:fontsdir=w/police[v]"
    sp.run(["ffmpeg","-v","error","-y"]+sum([["-i",f"c{k}.mp4"] for k in range(1,6)],[])+["-i","mix.wav","-filter_complex",fc,"-map","[v]","-map","5:a","-af","alimiter=limit=0.72:level=false,aresample=48000","-c:v","libx264","-preset","veryfast","-crf","20","-maxrate","8M","-bufsize","16M","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart",sys.argv[1]],check=True)
