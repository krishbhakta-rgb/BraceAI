"""Cut the creator's voice memo into L1..L10 using ENERGY (real silences), not ASR times alone.
Boundary k = midpoint of the longest silence (env < peak-32 dB, >= 0.12 s) within +-0.9 s of the ASR boundary.
Word times: ASR relative spacing, re-anchored so word 0 = energy onset of the line. L3 gets a 0.25 s breath
inserted between "you." and "So". Per-line -18 LUFS. Writes assets/audio/vo/L*.wav + timing.json."""
import json,os,numpy as np,soundfile as sf,pyloudnorm as pyln
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=lambda *p:os.path.join(R,'assets','audio',*p)
W=json.load(open(A('myvoice','words.json'))); x,sr=sf.read(A('myvoice','clean.wav'))
LINES=['Someone just unfollowed you.','Who?',"X won't tell you. So you scroll, and you guess.",'What if X just told you?','Introducing Unfollow Alerts.',"The second someone leaves, you'll know.",'Who it was. How long they followed you. And the post they left right after.','Plus a weekly recap of who came, and who went.','Not to chase anyone. To learn what actually lands.','Unfollow Alerts. Would you turn it on?']
hop=int(.01*sr); env=np.sqrt(np.convolve(x**2,np.ones(hop)/hop,'same')); PK=env.max()
sil=env<PK*10**(-32/20)
def silences(a,b):
    i,j=int(max(0,a)*sr),int(min(len(x)/sr,b)*sr); out=[]; k=i
    while k<j:
        if sil[k]:
            s=k
            while k<j and sil[k]: k+=1
            if (k-s)/sr>=0.12: out.append((s/sr,k/sr))
        k+=hop//4 if not sil[k-1 if k>0 else 0] else 1
    return out
idx=[]; k=0
for L in LINES: n=len(L.split()); idx.append((k,k+n-1)); k+=n
bnd=[]
for li in range(1,len(idx)):
    a=idx[li][0]; guess=(W[a-1]['end']+W[a]['start'])/2
    cand=silences(guess-0.9,guess+0.9)
    if not cand:  # no clean silence: use the quietest 120 ms window near the guess
        i,j=int((guess-0.6)*sr),int((guess+0.6)*sr); w=int(.12*sr)
        m=np.convolve(env[i:j],np.ones(w)/w,'valid'); c=(i+int(np.argmin(m))+w/2)/sr
        print(f'  L{li}/L{li+1}: no silence, quietest point {c:.2f} ({20*np.log10(m.min()/PK):.0f} dB re peak)'); bnd.append((c,c-.06,c+.06)); continue
    s,e=max(cand,key=lambda c:(c[1]-c[0])-0.3*abs((c[0]+c[1])/2-guess))
    bnd.append(((s+e)/2,s,e))
first=np.argmax(~sil); last=len(sil)-np.argmax(~sil[::-1])
edges=[max(first/sr-0.06,W[0]['start']-0.45)]+[b[0] for b in bnd]+[min(last/sr+0.08,W[-1]['end']+0.45)]
meter=pyln.Meter(sr); out={'lines':[]}; os.makedirs(A('vo'),exist_ok=True)
for li,(a,b) in enumerate(idx):
    cs,ce=max(0,edges[li]),edges[li+1]
    seg=x[int(cs*sr):int(ce*sr)].copy()
    on=np.argmax(~sil[int(cs*sr):int(ce*sr)]); offn=len(seg)-np.argmax(~sil[int(cs*sr):int(ce*sr)][::-1])
    i0=max(0,on-int(.06*sr)); i1=min(len(seg),offn+int(.10*sr)); seg=seg[i0:i1]
    onset_abs=cs+on/sr; segstart=cs+i0/sr
    sh=onset_abs-W[a]['start']   # re-anchor ASR times to the true onset
    words=[{'w':LINES[li].split()[j],'start':round(W[a+j]['start']+sh-segstart,3),'end':round(W[a+j]['end']+sh-segstart,3)} for j in range(b-a+1)]
    words[0]['start']=round(onset_abs-segstart,3)
    if li==2:   # breath between "you." and "So"
        q=int(((words[3]['end']+words[4]['start'])/2)*sr); w5=int(.05*sr)
        q=q-w5+int(np.argmin(np.abs(seg[q-w5:q+w5]))); f=480
        seg=np.concatenate([seg[:q]*np.r_[np.ones(q-f),np.linspace(1,0,f)],np.zeros(int(.25*sr)),seg[q:]*np.r_[np.linspace(0,1,f),np.ones(len(seg)-q-f)]])
        for w in words[4:]: w['start']=round(w['start']+.25,3); w['end']=round(w['end']+.25,3)
    seg*=10**((-18-meter.integrated_loudness(seg))/20)
    if np.max(np.abs(seg))>0.89: seg=np.tanh(seg/0.89)*0.89
    f=int(.012*sr); seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    sf.write(A('vo',f'L{li+1}.wav'),seg.astype(np.float32),sr,subtype='PCM_24')
    for w in words: w['end']=min(w['end'],round(len(seg)/sr,3))
    out['lines'].append({'id':f'L{li+1}','text':LINES[li],'duration':round(len(seg)/sr,3),'words':words})
    e=np.sqrt(np.convolve(seg**2,np.ones(hop)/hop,'same')); db=lambda v:20*np.log10(v+1e-9)
    print(f'L{li+1} {len(seg)/sr:5.2f}s head {db(e[:int(.05*sr)].max()):6.1f} tail {db(e[-int(.05*sr):].max()):6.1f} dB  w0 {words[0]["start"]:.2f}')
json.dump(out,open(A('vo','timing.json'),'w'),indent=1)
