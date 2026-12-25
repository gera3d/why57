/* shorts: opens a video full screen. The 57 ticks go out as Arsen talks; after 57 they count the overtime.
   Each card carries data-video (wide), data-video-tall (for upright screens), data-id and data-clock (the second Arsen starts talking).
   The frame takes the video's own shape. */
{
const root=document.getElementById('shorts'),dlg=document.getElementById('short'),q=s=>dlg.querySelector(s);
const box=q('.sh-box'),v=q('video'),time=q('.sh-time'),face=time.querySelector('span'),bar=q('input'),snd=q('.sh-snd'),end=q('.sh-end'),msg=q('.sh-msg'),late=q('.sh-late'),cta=q('.sh-cta');
const track=(n,d={})=>window.why57Analytics?.track(n,d);
const ring=svg=>{let s='';/* rings: closed, same slant as the rest */for(let i=0;i<57;i++){const a=(i*360/57-90)*Math.PI/180,b=a+.157,c=(R,t)=>[(200+R*Math.cos(t)).toFixed(1),(200+R*Math.sin(t)).toFixed(1)],[x,y]=c(155,a),[u,w]=c(196,b);s+=`<line x1="${x}" y1="${y}" x2="${u}" y2="${w}" stroke-width="8" stroke-linecap="round"/>`}svg.innerHTML=s;return[...svg.children]};
const paint=(ticks,n,on='#FF7940')=>ticks.forEach((t,i)=>t.setAttribute('stroke',i<n?on:'#3A3A45'));
root.querySelectorAll('[data-sh-ring]').forEach(s=>paint(ring(s),+s.dataset.shRing));
const ticks=ring(time.querySelector('svg'));let want='',whole=false,card=null,shown=null,raf=0,half=false,back=false,resume=null;
const label=()=>{time.classList.toggle('off',v.paused);time.setAttribute('aria-label',v.paused?'Play':'Pause')};
function draw(){const t=v.currentTime,left=57-Math.floor(Math.max(0,t-card.dataset.clock));
  if(left!==shown){shown=left;paint(ticks,left<0?Math.min(57,-left):left,left<0?'#EDEDEF':undefined);face.textContent=left<0?'+'+-left:left}
  cta.hidden=!(want===card.dataset.videoTall&&t>=card.dataset.tallCta);
  if(v.duration){const p=t/v.duration*100;bar.value=p;bar.style.setProperty('--p',p+'%');bar.setAttribute('aria-valuetext',Math.floor(t)+' of '+Math.round(v.duration)+' seconds');if(!half&&p>50){half=true;track('short_half',{short_id:card.dataset.id})}}}
function loop(){raf=0;if(!dlg.open)return;draw();if(!v.paused)raf=requestAnimationFrame(loop)}
/* a host that can't send part of a file can't skip either, so fetch it all and play that */
async function fetchAll(){if(whole)return;whole=true;const src=want;try{const r=await fetch(src);if(!r.ok)throw 0;const rd=r.body.getReader(),parts=[];let got=0;msg.textContent='Loading';
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(src===want)msg.textContent='Loading, '+Math.round(got/1e6)+' MB'}
  if(src!==want)return;v.src=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));msg.textContent='';if(dlg.open&&!resume)play()}catch{want='';msg.textContent='The video didn’t load. Close it and try again.'}}
const play=()=>{end.hidden=true;msg.textContent='';v.play()?.catch(()=>label())};
const pick=()=>innerHeight>innerWidth&&card.dataset.videoTall||card.dataset.video;
function load(src){want=src;whole=false;v.src=src}
function open(c){card=c;shown=null;half=false;
  const dock=document.getElementById('dx');if(dock?.offsetParent)dock.click();
  resume=null;if(want!==pick())load(pick());else v.currentTime=0;
  end.hidden=true;dlg.showModal();if(location.hash)history.replaceState(null,'',location.pathname+location.search);history.scrollRestoration='manual';history.pushState({short:1},'');back=true;draw();play();track('short_opened',{short_id:c.dataset.id})}
root.querySelector('.sh-row').addEventListener('click',e=>{const c=e.target.closest('.sh-card');if(!c)return;if(c.dataset.video)return open(c);
  c.classList.remove('no');void c.offsetWidth;c.classList.add('no');c.querySelector('[role=status] b').textContent=c.dataset.try});
/* turning the phone swaps to the cut that fits, at the same second */
addEventListener('resize',()=>{if(!dlg.open||!end.hidden||want===pick())return;resume=resume||[v.currentTime,!v.paused];load(pick());v.load()});
v.addEventListener('loadedmetadata',()=>{if(v.videoWidth)box.style.setProperty('--ar',v.videoWidth/v.videoHeight);if(!whole&&!(v.seekable.length&&v.seekable.end(0)>0))return fetchAll();if(resume){const[t,on]=resume;resume=null;v.currentTime=t;if(on)play()}});
v.addEventListener('play',()=>{label();if(!raf)raf=requestAnimationFrame(loop)});v.addEventListener('pause',label);v.addEventListener('seeked',()=>card&&draw());
let slow=0;v.addEventListener('waiting',()=>{clearTimeout(slow);slow=setTimeout(()=>msg.textContent='Loading',500)});v.addEventListener('playing',()=>{clearTimeout(slow);msg.textContent=''});
v.addEventListener('error',()=>{if(want)fetchAll()});
v.addEventListener('ended',()=>{draw();const over=Math.round(v.duration-card.dataset.clock)-57;late.textContent=over>0?`${over} second${over>1?'s':''} over. Arsen owes us one.`:over<0?`Done with ${-over} to spare.`:'57 on the dot.';end.hidden=false;track('short_finished',{short_id:card.dataset.id})});
const toggle=()=>v.paused?play():v.pause();time.onclick=toggle;v.onclick=toggle;
bar.oninput=()=>{if(v.duration){end.hidden=true;v.currentTime=bar.value/100*v.duration}};
snd.onclick=()=>{v.muted=!v.muted;snd.setAttribute('aria-pressed',!v.muted)};
document.getElementById('shAgain').onclick=()=>{half=false;if(want!==pick())load(pick());else v.currentTime=0;play()};
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',()=>{v.pause();if(back){back=false;history.back()}});
/* Back closes the video. open() drops any #section from the address, or going back would scroll there */
addEventListener('popstate',()=>{if(dlg.open){back=false;dlg.close()}setTimeout(()=>{if(!dlg.open)history.scrollRestoration='auto'},300)});
}
