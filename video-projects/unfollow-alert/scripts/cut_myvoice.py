"""Cut the creator's own voice memo (assets/audio/myvoice/clean.wav + words.json from faster-whisper)
into L1..L10 at the quietest point between lines; per-line -18 LUFS; writes assets/audio/vo/ + timing.json."""
import json,os,numpy as np,soundfile as sf,pyloudnorm as pyln
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=lambda *p:os.path.join(R,'assets','audio',*p)
W=json.load(open(A('myvoice','words.json'))); x,sr=sf.read(A('myvoice','clean.wav'))
LINES=['Someone just unfollowed you.','Who?',"X won't tell you. So you scroll, and you guess.",'What if X just told you?','Introducing Unfollow Alerts.',"The second someone leaves, you'll know.",'Who it was. How long they followed you. And the post they left right after.','Plus a weekly recap of who came, and who went.','Not to chase anyone. To learn what actually lands.','Unfollow Alerts. Would you turn it on?']
hop=int(.01*sr); env=np.sqrt(np.convolve(x**2,np.ones(hop)/hop,'same'))
def quiet(a,b):
    i,j=int(max(0,a)*sr),int(min(len(x)/sr,b)*sr)
    return (a+b)/2 if j<=i+hop else (i+np.argmin(env[i:j]))/sr
meter=pyln.Meter(sr); out={'lines':[]}; idx=[]; k=0
for L in LINES: n=len(L.split()); idx.append((k,k+n-1)); k+=n
os.makedirs(A('vo'),exist_ok=True)
for li,(a,b) in enumerate(idx):
    s,e=W[a]['start'],W[b]['end']
    cs=quiet(max(W[a-1]['end'],s-0.35),s+0.02) if a>0 else max(0,s-0.12)
    ce=quiet(e-0.02,min(W[b+1]['start'],e+0.4)) if b+1<len(W) else min(len(x)/sr,e+0.25)
    seg=x[int(cs*sr):int(ce*sr)].copy()
    e2=np.sqrt(np.convolve(seg**2,np.ones(hop)/hop,'same')); nz=np.where(e2>10**(-42/20))[0]
    i0=max(0,nz[0]-int(.06*sr)); i1=min(len(seg),nz[-1]+int(.08*sr)); seg=seg[i0:i1]; off=cs+i0/sr
    seg*=10**((-18-meter.integrated_loudness(seg))/20)
    if np.max(np.abs(seg))>0.89: seg=np.tanh(seg/0.89)*0.89
    f=int(.012*sr); seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    sf.write(A('vo',f'L{li+1}.wav'),seg.astype(np.float32),sr,subtype='PCM_24')
    words=[{'w':LINES[li].split()[j],'start':round(max(0,W[a+j]['start']-off),3),'end':round(W[a+j]['end']-off,3)} for j in range(b-a+1)]
    out['lines'].append({'id':f'L{li+1}','text':LINES[li],'duration':round(len(seg)/sr,3),'words':words})
    print(f'L{li+1} {len(seg)/sr:5.2f}s')
json.dump(out,open(A('vo','timing.json'),'w'),indent=1)
