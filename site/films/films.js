/* client story films. Any button with data-film opens that film full screen, with sound, because the visitor asked for it.
   Nothing moves on the page itself. The film list is written in by add.py. */
{
const FILMS={"dent": {"name": "Dent Experts", "secs": 48, "page": "case-studies/dent-experts-storm-ops-flow.html", "ask": "What does your office keep asking?", "v": "c4ef5193"}, "drive": {"name": "DriveSavers", "secs": 59, "page": "case-studies/drivesavers-seo-overhaul.html", "ask": "Where do people lose you?", "v": "cdb15b05"}, "owl": {"name": "UX Owl", "secs": 52, "page": "case-studies/ux-owl-sonoma-attorneys.html", "ask": "Which ad made the phone ring?", "v": "a0a8d304"}, "hfc": {"name": "Health for California", "secs": 54, "page": "case-studies/health-for-california-review-engine.html", "ask": "What happens after a good call?", "v": "8d3f315a"}};
const ROOT=document.currentScript.src.replace(/site\/films\/films\.js.*$/,''),HOME=document.body.dataset.page==='home';
const track=(n,d={})=>window.why57Analytics?.track(n,d);
/* home.js draws the play mark only on discs that have a voice clip, so the film discs get theirs here */
document.querySelectorAll('.disc[data-film]').forEach(d=>{if(!d.querySelector('.pp')){const p=document.createElement('span');p.className='pp';d.append(p)}});
const dlg=document.createElement('dialog');dlg.id='fm';dlg.tabIndex=-1;
dlg.innerHTML=`<button class="x" data-close aria-label="Close the film"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.4"/></svg></button>
<div class="fm-box"><div class="fm-vid"><video playsinline preload="none"></video><p class="fm-msg" role="status"></p>
<div class="fm-end" hidden><h3></h3><p>Free 30-minute call with Gera.</p><button class="b" data-call="films" data-close><span>Book a call</span><i></i></button><a class="more fm-read">Read this story</a><button class="more fm-next"></button><button class="more fm-again">Watch it again</button></div></div>
<div class="fm-ctl"><button class="fm-time" aria-label="Pause"><svg viewBox="0 0 400 400" aria-hidden="true"></svg><span aria-hidden="true"></span></button><input type="range" min="0" max="100" step="0.1" value="0" aria-label="Position in the film"><button class="fm-snd" aria-label="Sound" aria-pressed="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="on" d="M15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg></button></div></div>`;
document.body.append(dlg);
const q=s=>dlg.querySelector(s),v=q('video'),time=q('.fm-time'),face=time.querySelector('span'),bar=q('input'),snd=q('.fm-snd'),end=q('.fm-end'),msg=q('.fm-msg'),next=q('.fm-next'),read=q('.fm-read');
let ring='';/* rings: closed, same slant as the rest */for(let i=0;i<57;i++){const a=(i*360/57-90)*Math.PI/180,b=a+.157,c=(R,t)=>[(200+R*Math.cos(t)).toFixed(1),(200+R*Math.sin(t)).toFixed(1)],[x,y]=c(155,a),[u,w]=c(196,b);ring+=`<line x1="${x}" y1="${y}" x2="${u}" y2="${w}" stroke-width="8" stroke-linecap="round"/>`}
time.querySelector('svg').innerHTML=ring;const ticks=[...time.querySelectorAll('line')];
let id='',from=null,raf=0,half=false,back=false,leaving=false,whole=false,shown=-1;
const label=()=>{time.classList.toggle('off',v.paused);time.setAttribute('aria-label',v.paused?'Play':'Pause')};
function draw(){const d=v.duration||FILMS[id].secs,u=Math.min(1,v.currentTime/d),n=Math.round(u*57),left=Math.ceil(d-v.currentTime);
  if(n!==shown){shown=n;ticks.forEach((t,i)=>t.setAttribute('stroke',i<n?'#FF7940':'#3A3A45'))}
  face.textContent=left;bar.value=u*100;bar.style.setProperty('--p',u*100+'%');bar.setAttribute('aria-valuetext',Math.floor(v.currentTime)+' of '+Math.round(d)+' seconds');
  if(!half&&u>.5){half=true;track('film_half',{film_id:id})}}
function loop(){raf=0;if(!dlg.open)return;draw();if(!v.paused)raf=requestAnimationFrame(loop)}
/* a host that can't send part of a file can't skip either, so fetch it all and play that */
async function fetchAll(){if(whole)return;whole=true;const me=id;msg.textContent='Loading';try{const r=await fetch(src(me));if(!r.ok)throw 0;const b=await r.blob();if(me!==id||!dlg.open)return;v.src=URL.createObjectURL(new Blob([b],{type:'video/mp4'}));msg.textContent='';play()}catch{if(me===id&&dlg.open){clearTimeout(slow);msg.textContent='The film didn’t load. Close it and try again.'}}}
const src=k=>`${ROOT}site/films/${k}.mp4?v=${FILMS[k].v}`;
const play=()=>{end.hidden=true;v.play()?.catch(()=>label())};
function load(k){id=k;half=whole=false;shown=-1;end.hidden=true;msg.textContent='';const f=FILMS[k];dlg.setAttribute('aria-label',f.name+', the film');v.poster=`${ROOT}site/films/${k}.jpg`;v.src=src(k);
  const keys=Object.keys(FILMS),n=keys[(keys.indexOf(k)+1)%keys.length];next.textContent='Next: '+FILMS[n].name;next.onclick=()=>load(n);
  const here=location.pathname.replace(/\.html$/,'').endsWith(f.page.replace(/\.html$/,''));read.hidden=here;end.querySelector('h3').textContent=f.ask;read.href=ROOT+f.page;draw();play();track('film_opened',{film_id:k})}
function openFilm(k,b){from=b;
  const dock=document.getElementById('dx');if(dock?.offsetParent)dock.click(); // stop Gera's voice clip first
  dlg.showModal();if(location.hash)history.replaceState(null,'',location.pathname+location.search);if(!back)history.pushState({film:1},'');history.scrollRestoration='manual';back=true;load(k)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-film]');if(b){e.preventDefault();openFilm(b.dataset.film,b)}});
v.addEventListener('loadedmetadata',()=>{if(!whole&&!(v.seekable.length&&v.seekable.end(0)>0))fetchAll()});
v.addEventListener('play',()=>{label();if(!raf)raf=requestAnimationFrame(loop)});v.addEventListener('pause',label);v.addEventListener('seeked',()=>id&&draw());
let slow=0;v.addEventListener('waiting',()=>{clearTimeout(slow);slow=setTimeout(()=>msg.textContent='Loading',500)});v.addEventListener('playing',()=>{clearTimeout(slow);msg.textContent=''});
v.addEventListener('error',()=>{if(dlg.open&&v.getAttribute('src'))fetchAll()});
v.addEventListener('ended',()=>{draw();end.hidden=false;track('film_finished',{film_id:id})});
const toggle=()=>v.paused?play():v.pause();time.onclick=toggle;v.onclick=toggle;
bar.oninput=()=>{if(v.duration){end.hidden=true;v.currentTime=bar.value/100*v.duration}};
snd.onclick=()=>{v.muted=!v.muted;snd.setAttribute('aria-pressed',!v.muted)};
q('.fm-again').onclick=()=>{half=false;v.currentTime=0;play()};
/* leaving through "Read this story": drop the extra Back step first */
read.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();back=false;location.replace(read.href)};
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
/* this event can come late, after the next film is already open: then there is nothing to clean up */
dlg.addEventListener('close',()=>{if(dlg.open)return;v.pause();clearTimeout(slow);if(back){back=false;leaving=true;history.back()}from?.focus({preventScroll:true})});
/* closing a film steps Back a moment later; if another film is open by then, that step isn't the visitor's */
addEventListener('popstate',()=>{const ours=leaving;leaving=false;if(ours&&dlg.open){history.pushState({film:1},'');return}if(dlg.open){back=false;dlg.close()}setTimeout(()=>{if(!dlg.open)history.scrollRestoration='auto'},300)});
}
