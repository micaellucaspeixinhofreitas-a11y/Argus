# Rotina temporária: grava o vídeo e a capa de cada componente, avançando o relógio quadro a quadro.
import asyncio,re,sys,os,json,math,subprocess,base64
from playwright.async_api import async_playwright
OUT='public/videos/'; os.makedirs(OUT,exist_ok=True); FPS=24
M=json.load(open('/tmp/meta.json')); M=[m for m in M if len(sys.argv)<2 or m['slug'] in sys.argv[1:]]; T=open('dist/previa.html').read()
c=lambda *p:[['c',x,y] for x,y in p]
C={
"drag-elements":[[[.25,.42],[.6,.65]],[[.25,.42],[.75,.3]],[[.25,.42],[.45,.25]]],"card-stack":[[[.5,.45],[.15,.45]],[[.5,.45],[.85,.42]],[[.5,.45],[.15,.45]]],
"carousel-cards":[[[.75,.5],[.35,.5]],[[.75,.5],[.35,.5]]],"detent-dial":[[[.5,.38],[.59,.42],[.62,.52],[.57,.62]]],"liquid-slider":[[[.5,.62],[.5,.45]],[[.5,.45],[.5,.72]]],
"location-picker":[[[.45,.35],[.56,.45]],[[.55,.5],[.42,.4]]],"page-flip":[[[.66,.72],[.35,.72]],[[.8,.72],[.25,.72]]],"patch-cable":[[[.385,.56],[.65,.33]],[[.385,.72],[.65,.72]]],
"pull-cord":[[[.555,.57],[.555,.72]],[[.555,.57],[.555,.72]]],"signature-pad":[[[.36,.55],[.4,.36],[.43,.56],[.47,.42],[.5,.55],[.54,.42],[.57,.54],[.64,.44]]],"slide-to-confirm":[[[.22,.5],[.8,.5]]],
"timezone-planner":[[[.31,.33],[.4,.42],[.4,.58],[.3,.66]]],"tip-selector":[[[.5,.42],[.38,.42]],[[.45,.42],[.6,.42]]],"wheel-picker":[[[.42,.55],[.42,.35]],[[.54,.45],[.54,.68]]],
"drag-items":[[[.74,.24],[.74,.7]],[[.74,.24],[.74,.5]]],"swapy-dashboard":[[[.3,.22],[.8,.22]],[[.3,.55],[.75,.55]]],"swapy-list":[[[.5,.22],[.5,.5]],[[.5,.78],[.5,.35]]],
"multi-carousel":c((.955,.5),(.955,.5),(.955,.5)),"thumbnail-carousel":c((.81,.46),(.81,.46),(.45,.88)),"image-tabs":c((.2,.58),(.2,.68),(.2,.3)),"ai-chat":c((.78,.87)),"ai-memory":c((.16,.735),(.58,.8)),
"ai-schedule":c((.5,.6),(.5,.74),(.74,.87)),"ai-checkout":c((.775,.45),(.74,.86)),"dock":c((.28,.62),(.75,.62),(.3,.62)),"kinetic-text":c((.25,.5),(.75,.5),(.3,.5)),"letter-3d-swap":c((.15,.5),(.85,.5),(.2,.5)),
"text-3d-flip":c((.1,.5),(.85,.5),(.2,.5)),"hover-footer":c((.6,.6),(.87,.35),(.87,.62),(.5,.5)),"letter-swap":c((.35,.38),(.6,.46),(.4,.52),(.6,.6)),"random-letter-swap":c((.35,.35),(.6,.45),(.4,.55),(.6,.65)),
"lens":c((.35,.25),(.65,.45),(.4,.45),(.6,.25)),"image-reveal":c((.25,.36),(.5,.47),(.3,.6),(.55,.7)),"spending-ring":c((.5,.26),(.58,.45),(.5,.56),(.42,.45)),"gooey-filter":c((.38,.2),(.55,.2),(.7,.2),(.24,.2)),"file-tree":c((.27,.26),(.27,.35),(.27,.26))}
COVER={"clip-path-shapes":.93,"ink-background":.28,"text-reveal":.75,"sticky-scroll":.42,"stacking-cards":.62,"scroll-animation":.45,"horizontal-scroll":.4,"sticky-hero":.5,"photo-grid":.3,"text-loop":.1,"word-rotate":.1,"text-rotate":.15,"terminal":.9,"ai-sketch":.9,"ai-vision":.325,"ai-plan":.7,"confetti":.2,"dialog":.7,"lightbox-grid":.05,"split-flap-text":.1,"dia-text-reveal":.12,"text-scramble":.06,"vertical-cut-reveal":.9,"scramble-in":.95,"gallery-modal":.05,"expand-card":.5,"animated-list":.6,"terminal-ui":.9,"interactive-hover-button":.02,"activity-rings":.9,"ai-chat":.9,"ai-terminal":.65,"sticky-footer":.9,"text-highlighter":.2,"typewriter":.3,"glare-hover":.16,"pull-cord":.05,"image-trail":.4,"mouse-trail":.66,"signature-pad":.95,"drag-elements":.95,"warp-background":.6,"status-island":.4,"profile-dropdown":.6,"morphing-popover":.6,"gooey-menu":.45,"image-reveal":.4,"hover-card":.02,"icon-cloud":.25,"gravity":.2,"hyper-text":.02}
CUR='''()=>{const c=document.createElement('div');c.id='__cur';c.style.cssText='position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;opacity:0;width:0;height:0';c.innerHTML='<svg width="SZ" height="SZ" viewBox="0 0 24 24" style="position:absolute;left:0;top:0;max-width:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))"><path d="M3 2l7.2 18 2.6-7.4L20 10z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';document.documentElement.append(c)}'''
STEP='''t=>{const S=window.__s??=new Map();for(const a of document.getAnimations()){if(a.timeline!==document.timeline)continue;if(!S.has(a)){const c=+a.currentTime||0;S.set(a,t-(c<0||c>1500?0:c));a.pause()}const k=t-S.get(a),e=a.effect.getComputedTiming().endTime;try{if(k>=e)a.finish();else a.currentTime=k}catch{}}}'''
SC='''()=>{let b=document.scrollingElement;if(b.scrollHeight-innerHeight<60)for(const e of document.querySelectorAll('*')){const o=getComputedStyle(e).overflowY;if((o=='auto'||o=='scroll')&&e.scrollHeight-e.clientHeight>60&&e.clientHeight>innerHeight*.5){b=e;break}}window.__b=b;return b.scrollHeight-b.clientHeight}'''
BT='''()=>[...document.querySelectorAll('button,[role=button],[role=tab],a[href],[role=switch]')].filter(e=>{const r=e.getBoundingClientRect();return !e.disabled&&r.width>8&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth}).map(e=>{const r=e.getBoundingClientRect();return[(r.left+r.width/2)/innerWidth,(r.top+r.height/2)/innerHeight]})'''
MM='const mm=window.matchMedia.bind(window);window.matchMedia=q=>{const r=mm(q);return /pointer: *fine|hover: *hover/.test(q)?new Proxy(r,{get:(t,k)=>k=="matches"?true:typeof t[k]=="function"?t[k].bind(t):t[k]}):r}'
def path(pts,t):
  if t<=pts[0][0]: return pts[0][1:3]
  for a,b in zip(pts,pts[1:]):
    if t<=b[0]: k=(t-a[0])/(b[0]-a[0]); k=k*k*(3-2*k); return a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k
  return pts[-1][1:3]
async def rec(b,m):
  s=m['slug']; z=m['zoom']; mode=m['mode']; secs=m['secs']; n=int(secs*FPS); er=[]
  VW,VH=(1200,900) if mode=='s' and m['lib']=='ui-layouts' else (round(880/z),round(660/z))
  x=await b.new_context(viewport={'width':VW,'height':VH},device_scale_factor=880/VW if VW<880 else 1); g=await x.new_page()
  g.on('pageerror',lambda e:er.append(str(e)[:120])); g.on('requestfailed',lambda r:er.append('FOTO '+r.url[:80]))
  async def doc(r): await r.fulfill(body=T.replace('<html',f'<html data-slug="{s}"'),content_type='text/html')
  await g.route('**/previa.html',doc); await g.add_init_script(MM); W0=1790000000
  await g.clock.install(time=W0); await g.clock.pause_at(W0+1); await g.goto('http://localhost:4467/previa.html'); z0=None
  for q in range(300):
    ok=await g.evaluate('('+STEP+')(0),document.getElementById("root").childElementCount') if q else 0
    if ok and z0 is None: z0=q
    if z0 is not None and q>z0+14: break
    await asyncio.sleep(.02)
  for q in range(150):
    if await g.evaluate('('+STEP+')(0),[...document.images].filter(i=>i.loading!="lazy").every(i=>i.complete)'): break
    await asyncio.sleep(.1)
  for _ in range(6): await g.clock.run_for(40); await asyncio.sleep(.05)
  await g.add_style_tag(content='*::-webkit-scrollbar{display:none}*{cursor:none!important}')
  if mode in 'mhcd': await g.evaluate(CUR.replace('SZ',str(round(26*VW/880))))
  mx=await g.evaluate(SC) if mode=='s' else 0; pts=C.get(s); clicks=[]; downs=[]
  if mode=='c' and not pts:
    bs=await g.evaluate(BT); k=max(1,min(len(bs),int((secs-1)/1.6))); pick=[bs[round(i*(len(bs)-1)/max(k-1,1))] for i in range(k)] if bs else [[.5,.5]]
    if len(bs)==1: pick=bs*2 if secs>4 else bs
    pts=[['c',*p] for p in pick]
  if mode=='c':
    t=.8; q=[[0,.8,.92]]; g0=(secs-1.2)/len(pts)
    for p in pts: q+=[[t,p[1],p[2]],[t+g0*.45,p[1],p[2]]]; clicks.append(t+.12); t+=g0
    pts=q
  if mode=='d':
    t=.7; q=[[0,.8,.92]]; g0=(secs-1.0)/len(pts)
    for d in pts:
      a=t+.12; L=(g0*.72)/max(len(d)-1,1); q+=[[t,*d[0]],[a,*d[0]]]+[[a+L*(i+1),*p] for i,p in enumerate(d[1:])]
      downs.append((a,a+L*(len(d)-1)+.08)); t+=g0
    pts=q
  if mode=='m' and pts: pts=[[0,.85,.95]]+[[.7+i*(secs-.9)/max(len(pts)-1,1),q[1],q[2]] for i,q in enumerate(pts)]
  if mode=='h': pts=[[0,.85,.95],[.9,.5,.5],[secs*.78,.52,.51],[secs,.9,.95]]
  d='/tmp/fr/'+s; os.makedirs(d,exist_ok=True); cdp=await x.new_cdp_session(g); dn=False; tm=0.0
  for i in range(n):
    t=i/FPS
    if mode=='s': await g.evaluate('y=>__b.scrollTo({top:y,behavior:"instant"})',mx*min(max((t-.6)/(secs-1.1),0),1))
    elif mode in 'mhcd':
      a=2*math.pi*t/secs; px,py=path(pts,t) if pts else (.5+.3*math.sin(a+math.pi),.5+.22*math.sin(2*a)); X,Y=px*VW,py*VH; await g.mouse.move(X,Y)
      on=any(p<=t<q for p,q in downs)
      if on and not dn: await g.mouse.down(); dn=True
      elif dn and not on: await g.mouse.up(); dn=False
      if clicks and t>=clicks[0]: clicks.pop(0); await g.mouse.down(); await g.clock.run_for(20); await g.mouse.up()
      await g.evaluate('([x,y,p])=>{const c=document.getElementById("__cur");c.style.opacity=1;c.style.transform=`translate(${x}px,${y}px) scale(${p})`}',[X,Y,.85 if dn else 1])
    tm+=1000/FPS; await g.clock.run_for(round(1000/FPS)); await g.evaluate(STEP,tm)
    r=await asyncio.wait_for(cdp.send('Page.captureScreenshot',{'format':'jpeg','quality':85}),30); open(f'{d}/{i:04d}.jpg','wb').write(base64.b64decode(r['data']))
  ff=lambda *a:subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error',*a],check=True)
  ff('-framerate',str(FPS),'-i',d+'/%04d.jpg','-vf','scale=800:-2','-c:v','libx264','-crf','28','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart','-an',OUT+s+'.mp4')
  ff('-i',f'{d}/{int((n-1)*COVER.get(s,.5)):04d}.jpg','-vf','scale=800:-2','-quality','78',OUT+s+'.webp')
  subprocess.run(['rm','-rf',d]); await x.close()
  if er: print(s,sorted(set(er))[:3],flush=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); Q=list(M)
    async def w():
      while Q:
        m=Q.pop(0)
        try: await asyncio.wait_for(rec(b,m),500)
        except Exception as e:
          print('FALHOU',m['slug'],repr(e)[:150],flush=True); m['n']=m.get('n',0)+1
          if m['n']<3: Q.append(m)
    await asyncio.gather(*[w() for _ in range(int(os.environ.get('J','4')))])
asyncio.run(main())
F=[m['slug'] for m in M if not all(os.path.exists(OUT+m['slug']+e) and os.path.getsize(OUT+m['slug']+e)>500 for e in('.mp4','.webp'))]
print(len(M)-len(F),'gravados; faltando',F); sys.exit(bool(F))
