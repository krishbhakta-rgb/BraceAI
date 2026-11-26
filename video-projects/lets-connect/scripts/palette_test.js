// Renders key frames in several palettes and composites them into a mock X dark-mode feed.
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const ROOT=path.resolve(__dirname,'..'); const OUT=path.join(ROOT,'creative-direction/palette-test');
const P={
 A_cobalt_orange:{bg:'#13204A',lift:'#22377A',deep:'#0B1433',fg:'#F4EDE1',fg2:'#B9C0DA',acc:'#FF6A1A',accD:'#812D03',real:'#2E8B57',ppl:'#FFD23F'},
 B_graphite_yellow:{bg:'#141416',lift:'#26262B',deep:'#0A0A0B',fg:'#F5F5F0',fg2:'#A3A3AB',acc:'#FFD60A',accD:'#8A7300',real:'#1E9E5A',ppl:'#FFD60A'},
 C_charcoal_red:{bg:'#141416',lift:'#26262B',deep:'#0A0A0B',fg:'#FFFFFF',fg2:'#A3A3AB',acc:'#FF3B30',accD:'#8E140D',real:'#1E9E5A',ppl:'#FFFFFF'},
 D_plum_coral:{bg:'#1A0F22',lift:'#2E1A3B',deep:'#0E0713',fg:'#F7EDE2',fg2:'#BBA9C2',acc:'#FF6B5B',accD:'#8F2A20',real:'#1E9E5A',ppl:'#F7EDE2'},
 E_forest_lime:{bg:'#0D1A14',lift:'#1A3326',deep:'#07100B',fg:'#EEF5EA',fg2:'#9DB3A4',acc:'#C6FF3D',accD:'#5E7F00',real:'#2B6CB0',ppl:'#C6FF3D'},
};
const css=(c)=>{ const sh=[...Array(10)].map((_,i)=>`${i+1}px ${i+1}px 0 color-mix(in srgb, ${c.acc} ${100-i*7}%, ${c.accD})`).join(',');
 return `:root{--bg:${c.bg};--bgDeep:${c.deep};--fg:${c.fg};--fg2:${c.fg2};--red:${c.acc};--real:${c.real};--sage:${c.ppl}}
 #stage{background:radial-gradient(110% 95% at 32% 22%, ${c.lift} 0%, ${c.bg} 48%, ${c.deep} 100%)!important}
 .extrude{text-shadow:${sh},18px 28px 34px rgba(0,0,0,.55),40px 64px 90px rgba(0,0,0,.45)!important}`; };
(async()=>{
 const T=JSON.parse(fs.readFileSync(path.join(ROOT,'assets/audio/timing_final.json')));
 const L=T.lines, times={hook:1.9, post:L[1].start+4.5, proof:L[4].start+L[4].duration-0.3, people:L[6].start+L[6].duration+1.2};
 const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1920,height:1080}});
 await pg.goto('file://'+path.join(ROOT,'src/index.html')); await pg.waitForFunction(()=>window.__ready);
 await pg.evaluate(j=>setTiming(j),T);
 for(const [k,c] of Object.entries(P)){
  await pg.evaluate(s=>{let e=document.getElementById('pt');if(!e){e=document.createElement('style');e.id='pt';document.head.appendChild(e)}e.textContent=s},css(c));
  for(const [n,t] of Object.entries(times)){ await pg.evaluate(t=>renderFrame(t),t); await pg.screenshot({path:`${OUT}/${k}_${n}.jpg`,type:'jpeg',quality:85}); }
 }
 // mock X dark-mode feed: each palette as a post between two other posts
 const post=(img)=>`<div class=p><div class=h><div class=av></div><b>Krish</b> <span>@you · 1m</span></div><div class=t>Let's Connect posts are destroying Twitter. Here's why.</div><img src="${img}"></div>`;
 const filler=(t)=>`<div class=p><div class=h><div class=av style="background:#555"></div><b>Someone</b> <span>@user · 3h</span></div><div class=t>${t}</div></div>`;
 let html=`<html><body style="margin:0;background:#000;font-family:Inter,system-ui;color:#E7E9EA;display:flex;gap:28px;padding:28px">
 <style>.col{width:560px}.p{border-bottom:1px solid #2F3336;padding:14px 16px}.h{display:flex;gap:8px;align-items:center;font-size:15px}.h span{color:#71767B}.av{width:36px;height:36px;border-radius:50%;background:#1D9BF0}.t{font-size:15px;margin:6px 0 10px 44px}img{width:500px;margin-left:44px;border-radius:16px;border:1px solid #2F3336;display:block}.lab{font:700 18px Inter;color:#fff;margin:0 0 8px 16px}</style>`;
 for(const k of Object.keys(P)) html+=`<div class=col><div class=lab>${k}</div>${filler('just shipped a new feature 🚀 check it out')}${post(`${k}_hook.jpg`)}${post(`${k}_proof.jpg`)}${post(`${k}_people.jpg`)}</div>`;
 fs.writeFileSync(`${OUT}/feed.html`,html+'</body></html>');
 const f=await b.newPage({viewport:{width:3060,height:1300}}); await f.goto('file://'+OUT+'/feed.html'); await f.waitForTimeout(500);
 await f.screenshot({path:`${OUT}/feed_dark.png`}); await b.close();
 // contrast metrics
 const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(c=>c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 const cr=(a,b)=>{const x=lum(a),y=lum(b);return ((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
 for(const [k,c] of Object.entries(P)) console.log(k.padEnd(20),'accent/bg',cr(c.acc,c.bg),' text/bg',cr(c.fg,c.bg),' bg-vs-X-black',cr(c.bg,'#000000'),' bgLum',lum(c.bg).toFixed(4));
})();
