"""Re-measure word start/end times on the FINAL cut files (assets/audio/vo/L*.wav) with faster-whisper,
map 1:1 onto the script words, keep word 0 at the energy onset, update vo/timing.json.
Run with a python that has faster_whisper (scratchpad tts/senv)."""
import json,os,re,numpy as np,soundfile as sf,librosa
from faster_whisper import WhisperModel
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=lambda *p:os.path.join(R,'assets','audio',*p)
T=json.load(open(A('vo','timing.json'))); m=WhisperModel('small',device='cpu',compute_type='int8')
PAD=0.5
for L in T['lines']:
    x,sr=sf.read(A('vo',L['id']+'.wav')); a=librosa.resample(x.astype(np.float32),orig_sr=sr,target_sr=16000)
    a=np.concatenate([np.zeros(int(PAD*16000),np.float32),a,np.zeros(8000,np.float32)])
    segs,_=m.transcribe(a,language='en',word_timestamps=True,initial_prompt=L['text'])
    ws=[w for s in segs for w in s.words]
    mw=[]   # merge hyphen-split tokens ("Forty" "-seven")
    for w in ws:
        if mw and w.word.strip().startswith('-'): mw[-1]=type('W',(),{'start':mw[-1].start,'end':w.end,'word':mw[-1].word+w.word})
        else: mw.append(w)
    ws=mw
    n=len(L['words'])
    if len(ws)!=n: print(L['id'],'word count mismatch',len(ws),n,'- kept previous'); continue
    for j,(dst,w) in enumerate(zip(L['words'],ws)):
        if j>0: dst['start']=round(max(0,w.start-PAD),3)
        dst['end']=round(min(L['duration'],w.end-PAD),3)
    for j in range(n-1): L['words'][j]['end']=min(L['words'][j]['end'],L['words'][j+1]['start'])
    print(L['id'],' '.join(f"{w['w']}@{w['start']:.2f}" for w in L['words']))
json.dump(T,open(A('vo','timing.json'),'w'),indent=1)
