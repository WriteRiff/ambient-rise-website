// The Dracula clip: plays once by itself when it comes into view, then becomes a still picture of him asleep.
// The video stays invisible until it is really playing, so a phone that won't start it shows the picture and never a play button.
const v=document.getElementById('clip'),still=document.getElementById('clip-still');
if(matchMedia('(prefers-reduced-motion:reduce)').matches)v.remove();
else{
  v.muted=true;
  const end=new Image();
  v.addEventListener('playing',()=>{v.classList.add('on');end.src=still.dataset.src},{once:true});
  v.addEventListener('ended',async()=>{try{await end.decode();still.src=end.src;await still.decode();v.remove()}catch{/* the video's last picture stays */}});
  v.addEventListener('error',()=>v.remove());
  new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();v.play().catch(()=>{})}},{threshold:.6}).observe(still);
}
