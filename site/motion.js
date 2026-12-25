/* Some devices ask websites to hold still (Windows: "Show animations in Windows" off). The site respects that,
   says so, and lets the visitor turn motion on. The choice is remembered on that device. */
(()=>{
const KEY='why57-motion',asked=matchMedia('(prefers-reduced-motion:reduce)').matches;
let on=false;try{on=localStorage.getItem(KEY)==='on'}catch{}
window.why57Motion={calm:asked&&!on};
if(!asked)return;
const choose=v=>{try{v?localStorage.setItem(KEY,'on'):localStorage.removeItem(KEY)}catch{return}
  window.why57Analytics?.track(v?'motion_turned_on':'motion_turned_off',{conversion_stage:'micro'});location.reload()};
/* the stylesheets hold still by themselves, so switch those rules off too */
const free=()=>{for(const s of document.styleSheets){let R;try{R=s.cssRules}catch{continue}
  for(const r of R)if(r.media&&/prefers-reduced-motion/.test(r.media.mediaText))r.media.mediaText = /no-preference/.test(r.media.mediaText) ? r.media.mediaText.replace(/\s*and\s*\(prefers-reduced-motion:\s*no-preference\)/g, '') : 'not all'}};
if(on)free();
addEventListener('DOMContentLoaded',()=>{
  if(on){free();const f=document.querySelector('footer a[href$="privacy.html"]');if(!f)return;
    const b=document.createElement('button');b.type='button';b.className='mo-off';b.textContent='Turn motion off';b.onclick=()=>choose(false);f.after(b);return}
  try{if(sessionStorage.getItem(KEY)==='hide')return}catch{}
  const moved=()=>dispatchEvent(new Event('resize')); // the homepage lines its picture up again
  const p=document.createElement('div');p.id='motion';p.setAttribute('role','region');p.setAttribute('aria-label','Motion');
  p.innerHTML='<p>This device has animations off.</p><button type="button" class="mo-on">Turn them on</button><button type="button" class="mo-x" aria-label="Hide this message">×</button>';
  p.querySelector('.mo-on').onclick=()=>choose(true);
  p.querySelector('.mo-x').onclick=()=>{try{sessionStorage.setItem(KEY,'hide')}catch{}p.remove();moved()};
  document.body.append(p);moved()});
})();
