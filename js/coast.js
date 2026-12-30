// Moonlit Coast, page 1. The page opens looking up at the stars; the first swipe tilts down to the shore while the moon rises.
// The buttons come up from below, their words light up, and the scene stays put for a while so nobody slides past it.
// Then every sound you add arrives in the photograph. Boxes are fractions of the tall photograph: left, top, width, height.
import {listen,level,loudness} from './mix.js';
const TAU=Math.PI*2,rnd=(s=>()=>(s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0,((s^s>>>13)>>>0)/4294967296))(42),many=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const clamp=t=>Math.min(1,Math.max(0,t)),ramp=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
const V='/coast/';
/** Come in once, then stay and move quietly. */
const STAY={
 cafe:[[0,.23594,.4,.1625],[0,.23594,.31111,.1625]],
 fan:[[.44167,.32812,.33333,.0875],[.53056,.32969,.15556,.075]],
 falls:[[.34167,.39531,.28889,.2125],[.36667,.39687,.28889,.2125]],
 fire:[[.06667,.63281,.55556,.25],[.06667,.63281,.55556,.25]],
 purr:[[.6,.54688,.4,.3125],[.61111,.55469,.37778,.3],'cat']};
/** Pass through, rest a while, pass again. Rest is in seconds. */
const PASS={felt:['stars',[0,0,1,.325],'screen',3,3],storm:['bolt',[.24444,.27187,.75556,.1375],'screen',4,8],grove:['birds',[0,.09062,1,.275],'multiply',5,6],train:['train',[.5,.38594,.31111,.05],'screen',7,6],forest:['flies',[0,.6625,1,.3375],'screen',.4,1]};
const place=(e,[x,y,w,h])=>{e.style.cssText=`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%`;return e};
const el=(c,p)=>p.appendChild(Object.assign(document.createElement('div'),{className:c}));
const side=matchMedia('(min-aspect-ratio: 1/1)');
// on a computer the tall photograph's edges are in the middle of the view, so pieces that touch them fade there
const FADE={'cat-in':'#000 80%,#0000','cafe-in':'#0000,#000 17%','cafe':'#0000,#000 22%'};
const mask=(e,n)=>{e.style.webkitMaskImage=e.style.maskImage=`url(${V}m-${n}.webp)`+(side.matches&&FADE[n]?`,linear-gradient(90deg,${FADE[n]})`:'')};
function film(p,n,{loop=false,poster=false}={}){const v=document.createElement('video');v.muted=v.playsInline=true;v.defaultMuted=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.disablePictureInPicture=true;v.tabIndex=-1;v.loop=loop;v.preload='auto';if(poster)v.poster=V+n+'.webp';v.src=V+n+'.mp4';return p.appendChild(v)}
const run=v=>v.play()?.catch(()=>{});
export function coast(hero){
 const $=q=>hero.querySelector(q),pin=$('.pin'),tall=$('.things'),waterBox=$('.water'),tray=$('.tray'),rest=$('.rest'),canvas=$('canvas'),c=canvas.getContext('2d');
 const root=document.documentElement,still=matchMedia('(prefers-reduced-motion: reduce)'),wide=side;
 let p=-1,seen=true,live=()=>seen&&!document.hidden&&!still.matches;
 // ---- the swipe itself is in the style sheet, moved by the browser's own scrolling. Older browsers get the same moves from here.
 const alone=CSS.supports('animation-timeline','scroll()');let moves=[],calm,tick=0;
 const gather=()=>{if(!alone&&!still.matches){moves=pin.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('s-'));move()}},move=()=>{for(const a of moves)a.currentTime=p*1000};
 function scroll(){const far=rest.offsetTop,q=far<2?1:clamp(scrollY/far);if(q===p)return;const was=p;p=q;move();
  if(p>.8!==was>.8)tray.classList.toggle('up',p>.8);if(p>.96&&was<=.96)tray.classList.add('shine');else if(p<.7&&was>=.7)tray.classList.remove('shine');if(p<.6&&(was>=.6||was<0))root.classList.add('catch');
  if(p>.97&&was<=.97){calmSea();setTimeout(ready,1500)}}
 // the sea is a still picture during the first swipe and starts to move once the scene has arrived
 const calmSea=()=>{water();if(sea&&live())run(sea)};
 const settled=()=>{if(p>.98)root.classList.remove('catch');const lift=p>.5?Math.max(0,pin.offsetHeight-innerHeight):0;tray.style.setProperty('--lift',lift+'px')};
 addEventListener('scroll',()=>{clearTimeout(calm);calm=setTimeout(settled,220);tick||=requestAnimationFrame(()=>{tick=0;scroll()})},{passive:true});
 addEventListener('resize',()=>{clearTimeout(calm);calm=setTimeout(settled,220)});
 const down=()=>scrollTo({top:rest.offsetTop,behavior:still.matches?'auto':'smooth'});
 $('.cue').onclick=down;tray.addEventListener('focusin',()=>{if(p<.9)down()});
 // ---- the words that light up
 const p1=$('.tray p'),say=document.createElement('span');say.className='invite';say.append(...p1.childNodes);p1.append(say);
 say.append(Object.assign(document.createElement('span'),{className:'glow',textContent:say.textContent,ariaHidden:'true'}));
 [[2,10,.15],[19,92,.5],[36,2,.8],[54,96,.35],[70,6,1],[86,90,.65],[99,20,1.2]].forEach(([x,y,d])=>{const i=document.createElement('i');i.style.cssText=`left:${x}%;top:${y}%;--d:${d}s`;say.append(i)});
 // ---- the sea, always moving once the moon is up; bigger surf while Rolling Waves plays
 let sea,surf;
 function water(){if(sea||still.matches)return;const w=wide.matches;mask(waterBox,w?'water-wide':'water');sea=film(waterBox,w?'wsea':'sea',{loop:true});sea.addEventListener('playing',()=>{waterBox.classList.add('on');requestAnimationFrame(()=>sea?.classList.add('in'))},{once:true});if(p>.97&&live())run(sea);waves()}
 function waves(){if(!sea)return;const on=level('coast')>0;if(on&&!surf){surf=film(waterBox,wide.matches?'wsurf':'surf',{loop:true});surf.addEventListener('playing',()=>surf.classList.toggle('in',level('coast')>0),{once:true})}
  if(surf){if(on&&live())run(surf);if(surf.readyState>2)surf.classList.toggle('in',on);if(!on)setTimeout(()=>{if(!level('coast'))surf.pause()},1600)}}
 wide.addEventListener('change',()=>{waterBox.replaceChildren();sea=surf=null;water();size()});
 // ---- things that stay
 const things={};
 function stay(id){const [a,b,n=id]=STAY[id],box=el('thing',tall);box.dataset.s=id;
  const quiet=place(el('part',box),b);mask(quiet,n);const loop=film(quiet,n,{loop:true,poster:true});
  if(still.matches){loop.preload='none';return {show(){box.classList.add('on');quiet.classList.add('in')},hide(){box.classList.remove('on')},go(){}}}
  const first=place(el('part first',box),a);mask(first,n+'-in');const come=film(first,n+'-in');let phase=0,t;
  const settle=()=>{if(phase!==1)return;phase=2;loop.currentTime=0;run(loop);quiet.classList.add('in');t=setTimeout(()=>first.classList.remove('in'),450)};
  come.addEventListener('playing',()=>{if(phase===1)first.classList.add('in')});come.addEventListener('ended',settle);come.addEventListener('error',settle);
  come.addEventListener('timeupdate',()=>{if(come.duration&&come.currentTime>come.duration-.3)settle()});
  return {show(){clearTimeout(t);box.classList.add('on');if(phase)return;phase=1;come.currentTime=0;if(live())come.play().catch(settle);t=setTimeout(()=>{if(phase===1&&!come.currentTime)settle()},4000)},
   hide(){clearTimeout(t);box.classList.remove('on');t=setTimeout(()=>{phase=0;come.pause();loop.pause();first.classList.remove('in');quiet.classList.remove('in')},1100)},
   go(on){if(!phase)return;if(!on){come.pause();loop.pause()}else run(phase===1?come:loop)}}}
 // ---- things that pass through
 function pass(id){const [n,b,blend,rest,more]=PASS[id],box=document.createElement('div');box.className='thing pass';b.forEach((v,i)=>box.style.setProperty(['--x','--y','--bw','--bh'][i],v));canvas.before(box);gather();box.style.mixBlendMode=blend;box.dataset.s=id;
  if(still.matches)return {show(){},hide(){},go(){}};
  const v=film(box,n);let on=false,t;const again=()=>{if(on&&live()){v.currentTime=0;run(v)}};
  v.addEventListener('ended',()=>{clearTimeout(t);t=setTimeout(again,(rest+Math.random()*more)*1000)});
  return {show(){box.classList.add('on');if(on)return;on=true;clearTimeout(t);again()},hide(){on=false;box.classList.remove('on');clearTimeout(t);t=setTimeout(()=>v.pause(),1100)},go(g){if(!on)return;g?(v.ended?again():run(v)):v.pause()}}}
 const get=id=>things[id]??=(STAY[id]?stay:pass)(id);
 /** Once the shore is in view, fetch the arrivals quietly so the first tap answers at once. */
 function ready(){if(still.matches||navigator.connection?.saveData)return;const go=()=>['purr','fire','falls','cafe','fan'].forEach((id,i)=>setTimeout(()=>get(id),i*350));'requestIdleCallback' in window?requestIdleCallback(go,{timeout:1500}):setTimeout(go,600)}
 // ---- rain and the soft twinkle, drawn over the photograph
 const drops=many(260,()=>[rnd(),rnd(),.6+rnd()*.7]),stars=many(34,()=>[rnd(),rnd()**1.3*.3,rnd()*TAU,.6+rnd()*1.3]);
 const e={storm:0,drizzle:0,felt:0};let W=0,H=0,t=0,last=0,frame=0,loud=0,box;
 function size(){const d=Math.min(devicePixelRatio||1,1.5);W=pin.clientWidth;H=pin.clientHeight;canvas.width=W*d;canvas.height=H*d;c.setTransform(d,0,0,d,0,0);p=-1;scroll();draw()}
 gather();
 function fall(v,speed,a,len){const n=Math.min(260,Math.round(W*.19+40)),k=Math.max(.8,H/900);c.strokeStyle=`rgba(196,216,232,${v*a})`;c.lineWidth=1.1;c.beginPath();for(let i=0;i<n;i++){const [x,b,s]=drops[i],q=(b+t*speed*s*1.15)%1,px=((x+q*.05)%1)*W,py=q*(H+60)-40;c.moveTo(px,py);c.lineTo(px-len*.09*s*k,py+len*s*k)}c.stroke()}
 function draw(){c.clearRect(0,0,W,H);if(!box)return;const l=ramp(p,.5,.95);if(e.storm>.004)fall(e.storm*l,1.05,.34,34);if(e.drizzle>.004)fall(e.drizzle*l,.6,.26,18);
  if(e.felt>.004){loud+=(loudness()-loud)*.12;for(const [x,y,f,r] of stars){const a=e.felt*l*(.35+loud*1.3)*(.5+.5*Math.sin(t*.9+f)),z=r*(.5+loud*.5),px=box.x+x*box.w,py=box.y+y*box.h;if(a<.03||Math.hypot(x-.6575,(y-.2266)*1.7778)<.19)continue;const g=c.createRadialGradient(px,py,0,px,py,z*6);g.addColorStop(0,`rgba(236,242,255,${Math.min(.7,a*.7)})`);g.addColorStop(1,'rgba(236,242,255,0)');c.fillStyle=g;c.fillRect(px-z*6,py-z*6,z*12,z*12);c.fillStyle=`rgba(250,252,255,${Math.min(1,a*1.4)})`;c.beginPath();c.arc(px,py,z*.8,0,TAU);c.fill()}}}
 function paint(now){canvas.style.visibility='visible';const dt=Math.min(.05,(now-last)/1000||0);last=now;t+=dt;const a=pin.getBoundingClientRect(),s=tall.getBoundingClientRect();box={x:s.left-a.left,y:s.top-a.top,w:s.width,h:s.height};let busy=false;for(const i in e){const want=Math.min(1,level(i)*1.3);e[i]+=(want-e[i])*Math.min(1,dt*2.2);if(!want&&e[i]<.004)e[i]=0;busy||=e[i]>0||want>0}draw();frame=busy&&live()?requestAnimationFrame(paint):0;if(!busy)canvas.style.visibility='hidden'}
 const now=new Set();
 function change(){for(const id of [...Object.keys(STAY),...Object.keys(PASS)]){const on=level(id)>0;if(on===now.has(id))continue;on?now.add(id):now.delete(id);on?get(id).show():things[id]?.hide()}
  pin.classList.toggle('stormy',level('storm')>0);waves();if(still.matches){for(const i in e)e[i]=0}else if(!frame&&live()){last=performance.now();frame=requestAnimationFrame(paint)}}
 // a phone saving power refuses to start films by itself, but a tap may
 addEventListener('pointerup',()=>{if(sea?.paused&&p>.9&&live())run(sea)});
 const wake=()=>{const g=live();if(sea)g&&p>.9?run(sea):sea.pause();if(surf&&!g)surf.pause();for(const id in things)things[id].go(g);change()};
 // after the page has loaded: get the pictures and the sea ready, so the first swipe is smooth
 const warm=()=>Promise.all([...hero.querySelectorAll('.stage img')].map(i=>i.decode().catch(()=>{}))).then(()=>{if(!navigator.connection?.saveData)water()});
 const soon=()=>'requestIdleCallback' in window?requestIdleCallback(warm,{timeout:1200}):setTimeout(warm,300);document.readyState==='complete'?soon():addEventListener('load',soon,{once:true});
 new ResizeObserver(size).observe(pin);listen(change);new IntersectionObserver(([x])=>{seen=x.isIntersecting;wake()}).observe(hero);document.addEventListener('visibilitychange',wake);
}
