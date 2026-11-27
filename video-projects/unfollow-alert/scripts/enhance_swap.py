"""Swap each cut VO line (assets/audio/vo/L*.wav, cut from myvoice/clean.wav) for the SAME span of the
DeepFilterNet3-enhanced recording (myvoice/dfn.wav), so durations/timing stay identical.
Span located by cross-correlation against clean.wav; -18 LUFS per line; same 12 ms fades."""
import os,numpy as np,soundfile as sf,pyloudnorm as pyln
from scipy.signal import correlate
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A=lambda *p:os.path.join(R,'assets','audio',*p)
C,sr=sf.read(A('myvoice','clean.wav')); D,_=sf.read(A('myvoice','dfn.wav')); M=pyln.Meter(sr); ds=8
for i in range(1,11):
    L,_=sf.read(A('vo_prev',f'L{i}.wav')); n=len(L)
    c=correlate(C[::ds],L[::ds],mode='valid',method='fft'); k=int(np.argmax(c))*ds
    lo,hi=max(0,k-ds*2),min(len(C)-n,k+ds*2)
    best=max(range(lo,hi+1),key=lambda o:float(np.dot(C[o:o+n],L)))
    r=np.corrcoef(C[best:best+n],L)[0,1]
    seg=D[best:best+n].copy(); seg*=10**((-18-M.integrated_loudness(seg))/20)
    if np.max(np.abs(seg))>0.89: seg=np.tanh(seg/0.89)*0.89
    f=int(.012*sr); seg[:f]*=np.linspace(0,1,f); seg[-f:]*=np.linspace(1,0,f)
    sf.write(A('vo',f'L{i}.wav'),seg.astype(np.float32),sr,subtype='PCM_24')
    print(f'L{i} offset {best/sr:6.3f}s corr {r:.3f} len {n/sr:.2f}s')
