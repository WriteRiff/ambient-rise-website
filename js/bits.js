// Small shared pieces: the bed screen colors and the seven looks.
export const LOOKS=[['moon','Moonlit Coast'],['woods','Still Woods'],['glass','Winter Lake'],['rain','Rainy Night'],['cloud','Above the Clouds'],['gold','Golden Hour'],['ever','Evergreen']];
const COLORS=[['Ember','#3d1a0c','#a88474'],['Red','#4a0c10','#b98084'],['Rose','#4b1c2c','#bb8d9b'],['Deep blue','#0b2350','#7f97c4'],['Soft white','#cfc9bf','#5d5952'],['Off','#000000','#757575']];
export function bed(el,fixed){
 const clock=el.querySelector('time'),row=el.querySelector('.sw');
 if(!fixed){const tick=()=>{const d=new Date();clock.textContent=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});clock.dateTime=d.toTimeString().slice(0,5)};tick();setInterval(tick,5000)}
 row.innerHTML=COLORS.map(([n,c],i)=>`<button type="button" aria-label="${n}" aria-pressed="${!i}" style="--c:${c}"></button>`).join('');
 const set=i=>{el.style.setProperty('--bed',COLORS[i][1]);el.style.setProperty('--ink',COLORS[i][2]);el.classList.toggle('light',i===4);[...row.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))};
 row.onclick=e=>{const i=[...row.children].indexOf(e.target);if(i>=0)set(i)};set(0);
}
export function looks(ul){ul.innerHTML=LOOKS.map(([id,n])=>`<li><div class="phone"><img src="/img/app-look-${id}.webp" width="640" height="1385" loading="lazy" alt=""></div><h3>${n}</h3></li>`).join('')}
