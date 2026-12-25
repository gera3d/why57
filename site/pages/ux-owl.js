start('ux-owl',(()=>{
/* ===== client story pages: shared parts. Built into every story's page.js by make.py ===== */
/* hero:true = a page top that plays by itself. It hurries once the visitor scrolls, so nobody leaves before the point */
/* one loop for the page. A scene paints only while it is on screen, and rests once it says it has settled */
let csList=[],csRaf=0,csLast=0,csK=null;
function csScene(el,o){const s={el,at:0,want:0,t:0,on:false,rate:1.4,raw:()=>0,...o};csList.push(s);csK.watch(el,v=>{s.on=v;if(v)csWake()},{rootMargin:'60px 0px'});new ResizeObserver(()=>{s.dirty=true;csWake()}).observe(el);return s}
function csWake(){if(!csRaf&&csK){csLast=performance.now();csRaf=requestAnimationFrame(csStep)}}
function csStep(now){csRaf=0;if(!csK)return;const dt=Math.min(.05,Math.max(.001,(now-csLast)/1000));csLast=now;let more=false;
  for(const s of csList){if(s.dirty){s.dirty=false;s.size?.()}if(!s.on)continue;s.want=clamp1(s.raw());const gap=s.want-s.at;
    if(calm||Math.abs(gap)<.0004)s.at=s.want;else{const k=gap*(1-Math.exp(-dt*9));s.at+=Math.sign(k)*Math.min(Math.abs(k),s.rate*dt);more=true}
    s.t=calm?1e3:s.t+dt*(s.hero&&scrollY>30?5:1);if(s.paint(s.at,s.t,dt))more=true}
  if(more&&!calm)csRaf=requestAnimationFrame(csStep)}
function csOpen(K){csK=K;csList=[];csRaf=0;$$('[data-n]',view).forEach(e=>figure(e,e.dataset.n));{const b=view.querySelector('.cs-said blockquote'),w=b?$$('span',b):[];if(b)K.scroll(b,p=>w.forEach((e,i)=>{const u=part(p,i/w.length*.85,i/w.length*.85+.15);e.style.color=`rgb(${csMix(126,237,u)|0},${csMix(126,237,u)|0},${csMix(138,239,u)|0})`}),{from:.85,to:.5,rate:1.2})}K.on(window,'scroll',csWake,{passive:true});K.off(()=>{cancelAnimationFrame(csRaf);csRaf=0;csList=[];csK=null})}
/* how far through a pinned scene we are. k above 1 finishes the scene early, so the last picture holds still before it lets go */
const csPin=(w,k=1)=>()=>-k*w.getBoundingClientRect().top/Math.max(1,w.offsetHeight-innerHeight);
const csMix=(a,b,u)=>a+(b-a)*u,csTau=Math.PI*2;
const csRnd=s=>()=>(s=s*16807%2147483647)/2147483647;
/* a canvas matched to its box */
function csFit(cv,cap=2){const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(cap,devicePixelRatio||1),w=Math.round(W*d),h=Math.round(H*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}return{W,H,d}}
/* soft glow: the picture shrunk and laid back over itself. Works in every browser, unlike canvas filters */
const csG=[4,10,24].map(()=>document.createElement('canvas'));
function csGlow(x,cv,a=.5){let from=cv;x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='lighter';x.imageSmoothingQuality='high';
  [4,10,24].forEach((k,i)=>{const g=csG[i],w=Math.max(1,Math.round(cv.width/k)),h=Math.max(1,Math.round(cv.height/k));if(g.width!==w||g.height!==h){g.width=w;g.height=h}const q=g.getContext('2d');q.globalCompositeOperation='copy';q.imageSmoothingQuality='high';q.drawImage(from,0,0,w,h);from=g});
  csG.forEach((g,i)=>{x.globalAlpha=a*[.55,.6,.7][i];x.drawImage(g,0,0,cv.width,cv.height)});x.restore()}
/* the ring of 57 cut ticks, on canvas */
function csRing(x,cx,cy,R,on,{len=.13,w=2,lit='#FF7940',dim='#33333D',a=1,spin=0}={}){x.save();x.globalAlpha*=a;x.lineWidth=w;x.lineCap='round';for(const c of[dim,lit]){x.strokeStyle=c;x.beginPath();for(let i=0;i<57;i++){if((i<on)!==(c===lit))continue;/* rings: closed, same slant as the rest */const t=(i*360/57-90)*Math.PI/180+spin,b=t+len*.75,r=R*(1-len);x.moveTo(cx+r*Math.cos(t),cy+r*Math.sin(t));x.lineTo(cx+R*Math.cos(b),cy+R*Math.sin(b))}x.stroke()}x.restore()}
/* page parts every story has */
const csHear=id=>{const s=STORIES[id];return s.a?`<button class="hear" data-a="${s.a}"><span class="o"><svg viewBox="0 0 400 400" data-ring>${ring(198,200,200,0,.21,8)}</svg><span class="pp"></span></span><span>Hear the story<small>${s.len} seconds, in Gera’s voice</small></span></button>`:''};
const csTop=(id,h,sub,label)=>`<section class="cs-top"><canvas role="img" aria-label="${label}"></canvas><div class="cs-w"><a class="more back" href="#stories">All stories</a><h1>${h}</h1><p class="sub">${sub}</p><div class="acts">${csHear(id)||'<button class="b" data-call><span>Book a call</span><i></i></button>'}</div></div></section>`;
const csFair=id=>`<p class="cs-fair r"><b>To be fair:</b> ${esc(STORIES[id].fair).replace('the client’s own figure','DriveSavers’ own figure')}</p>`;
const csQuote=(q,who,fair='')=>`<section class="cs-said"><blockquote class="r">${`“${q}”`.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</blockquote><div><cite class="r">${who}</cite>${fair}</div></section>`;
const csEnd=(K,id,h,p)=>{const n=STORIES[id].next;return K.close(h,p,'Book a call','<small>Free, 30 minutes.</small>',[n,STORIES[n].n,'Next story'])};
/* steps beside a pinned picture: one lit at a time, and each one can be clicked */
function csSteps(pinW,list,stops,k0=1){const li=$$('li',list);let cur=-1;li.forEach((l,i)=>l.querySelector('button')?.addEventListener('click',()=>{const r=pinW.getBoundingClientRect();glide(scrollY+r.top+(pinW.offsetHeight-innerHeight)*csMix(stops[i],stops[i+1]??1,.75)/k0,700)}));
  return p=>{let k=0;stops.forEach((s,i)=>{if(p>=s)k=i});if(k===cur)return k;cur=k;li.forEach((l,i)=>{l.classList.toggle('on',i===k);l.classList.toggle('past',i<k);l.querySelector('button')?.setAttribute('aria-current',i===k?'step':'false')});return k}}
/* ===== UX Owl: a dark wall of ads. The phone rings, and the light finds the ad behind the call ===== */
const OW_=[ // the wall: kind, words. The first number names the caller it brings in
['dir','<small>Attorney directory</small><b>Page 4 of 31</b><p>248 more attorneys near you</p>'],
['pst','<b>Injured?</b><p>Call now!</p>'],
['map','<small>Map listing</small><b>Law office</b><p>Hours may differ</p>'],
['rad','<small>Radio, 7:40 AM</small><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>'],
['sea','<small>Search ad</small><b>Blended family? Get the will right.</b><p>Estate planning in plain English</p>',0],
['ema','<small>Newsletter</small><b>Our spring update</b><p>News from the firm</p>'],
['pra','<small>Practice page</small><b>Your business partner wants out. Now what?</b><p>Business disputes</p>',2],
['ban','<b>Free consult</b><p>Free! Free! Free!</p>'],
['lin','<small>LinkedIn message</small><b>Your clients ask you about trusts. Send them to me.</b><p>To a former colleague</p>',1],
['bus','<b>Attorneys<br>at law</b>'],
['pap','<small>Local paper</small><b>Justice since 1987</b><p>Quarter page, black and white</p>'],
['soc','<b>5 legal tips you won’t believe</b><p>Sponsored</p>']];
const OW_C=[['Dana needs a will. Second marriage, three kids.','It was the search ad.'],['Lee was sent by an accountant.','It was the message to a former colleague.'],['Sam’s partner wants to be bought out.','It was the practice page.']];
const OW_R=[['Directory listing',412,1],['General search ad',268,3],['Estate planning page',96,9],['LinkedIn outreach',41,6]];
return{t:'UX Owl',live:'case-studies/ux-owl-sonoma-attorneys.html',
html:K=>`<section class="ow-top"><div class="ow-wall" aria-hidden="true">${OW_.map(([k,h,c])=>`<div class="ow-ad ow-${k}"${c===undefined?'':` data-c="${c}"`}>${h}</div>`).join('')}<div class="ow-dark"></div></div><canvas class="ow-trail" aria-hidden="true"></canvas><div class="cs-w"><a class="more back" href="#stories">All stories</a><h1>Which ad made the phone ring?</h1><p class="sub">Law firms paid for all of it and could only guess. UX Owl, a venture Gera co-founded, traced each call back to what caused it.</p><div class="ow-ring"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 3.5 9.5 3l1.900 4.700-2.200 1.700a12 12 0 0 0 5.400 5.400l1.700-2.200 4.700 1.900-.5 3.300c-.2 1.500-1.500 2.600-3 2.500C10.500 19.900 4.100 13.500 3.700 6.500c0-1.500 1-2.800 2.500-3z"/></svg></i><p role="status"><b>The phone is quiet.</b><span>Move the light over the wall.</span></p></div><button class="b ow-again"><span>Ring the phone</span><i></i></button></div><p class="cs-tag">Sample ads and callers</p></section>
${K.quick(['<b>The problem:</b> firms could see clicks and visits, but not which ad, page or listing led to a client worth taking.','<b>What UX Owl did:</b> gave each campaign its own path, and tied calls and forms back to it.','<b>What it changed:</b> the owner could see what to do more of, and what to stop paying for.'])}
<section class="ow-rep"><div><h2 class="r">Same month.<br>Two different answers.</h2><p class="sub r">Count the clicks, and the directory looks like a star. Count the calls worth taking, and it’s the first thing to cut.</p><div class="ow-tog r" role="group" aria-label="What to count"><button aria-pressed="true">Count clicks</button><button aria-pressed="false">Count good calls</button></div></div><div class="ow-tab r"><ol>${OW_R.map(([n])=>`<li><b>${n}</b><span></span><i></i></li>`).join('')}</ol><p role="status"></p><small>Sample data</small></div></section>
<section class="ow-slip"><div class="ow-l"><h2 class="r">Every call came with its story.</h2>${[['It started with the right page','Pages for each kind of case helped people see at once if they were in the right place.'],['Each campaign had its own way in','Outreach led to a page made for it, so its calls could be told apart from the rest.'],['The report ended in a decision','Not a wall of charts. Do more of this, fix that, stop paying for the other.']].map(([a,b])=>`<article class="r"><h3>${a}</h3><p>${b}</p></article>`).join('')}${csFair('ux-owl')}</div><div class="ow-r"><div class="ow-card"><p><b>Call slip</b><small>Sample</small></p>${[['Looking for','A will, second marriage'],['Came from','Search ad'],['Landed on','Estate planning page'],['Then','Called, talked 6 minutes'],['Good fit?','Yes']].map(([a,b])=>`<dl><dt>${a}</dt><dd>${b}</dd></dl>`).join('')}<strong>Do more of this.</strong></div></div></section>
${csEnd(K,'ux-owl','Bring one recent campaign.','We’ll trace it from the ad to the conversation, and show you where the trail goes cold.')}`,
on(v,K){csOpen(K);
 {const el=v.querySelector('.ow-top'),wall=el.querySelector('.ow-wall'),dark=el.querySelector('.ow-dark'),tr=el.querySelector('.ow-trail'),tx=tr.getContext('2d'),say=el.querySelector('.ow-ring p'),ring_=el.querySelector('.ow-ring'),ads=$$('[data-c]',wall),all=$$('.ow-ad',wall),L={x:0,y:0,r:0,X:0,Y:0,R:0};let job=0,who=-1,held=false;
  const where=a=>{const b=a.getBoundingClientRect(),w=wall.getBoundingClientRect();return[b.left-w.left+b.width/2,b.top-w.top+b.height/2,Math.hypot(b.width,b.height)*.56]},aim=(X,Y,R)=>{L.X=X;L.Y=Y;L.R=R;csWake()},big=()=>Math.min(210,wall.clientWidth*.3);
  // the way back from the phone to the ad: a line of cut ticks that keeps to the gaps between the ads
  let trail=0,hop=0;const route=a=>{const o=el.getBoundingClientRect(),w=wall.getBoundingClientRect(),b=a.getBoundingClientRect(),i=ring_.querySelector('i').getBoundingClientRect(),g=document.createRange();g.selectNodeContents(say);const T=tall(),q=g.getBoundingClientRect(),y=(i.top+i.bottom)/2-o.top,x0=T?i.left-o.left-4:Math.max(...[...g.getClientRects()].map(r=>r.right),q.left)-o.left+18,vx=T?i.left-o.left-12:w.left-o.left-15,gy=T&&b.top-w.top<30?b.top-o.top-9:b.bottom-o.top+(T?4.5:7),cx=b.left-o.left+b.width/2;return[[x0,y],[vx,y],[vx,gy],[cx,gy]]};
  const along=(P,u)=>{const L=P.slice(1).map((p,i)=>Math.abs(p[0]-P[i][0])+Math.abs(p[1]-P[i][1]));let s=u*L.reduce((a,b)=>a+b,0),i=0;while(i<L.length-1&&s>L[i])s-=L[i++];const k=L[i]?Math.min(1,s/L[i]):1;return[csMix(P[i][0],P[i+1][0],k),csMix(P[i][1],P[i+1][1],k),P[i][1]===P[i+1][1]]};
  const lay=()=>{const{W,H,d}=csFit(tr,2);if(!W)return;tx.setTransform(d,0,0,d,0,0);tx.clearRect(0,0,W,H);if(who<0||!trail)return;const P=route(ads.find(a=>+a.dataset.c===who)),len=P.slice(1).reduce((s,p,i)=>s+Math.abs(p[0]-P[i][0])+Math.abs(p[1]-P[i][1]),0),n=Math.floor(len/(tall()?7:9));const z=tall()?1:1.35;tx.lineWidth=2.4*z;for(let i=0;i<=n*trail;i++){const[x,y,h]=along(P,i/n),late=trail<1&&n*trail-i<9;tx.strokeStyle=late?'#FFE3CC':'#FF7940';tx.beginPath();const a=1.7*z,b=3.4*z;if(h){tx.moveTo(x-a,y+b);tx.lineTo(x+a,y-b)}else{tx.moveTo(x-b,y+a);tx.lineTo(x+b,y-a)}tx.stroke()}};
  const S=csScene(el,{warm:90,size:lay,paint(){const k=calm?1:hop?.3:.13;L.x+=(L.X-L.x)*k;L.y+=(L.Y-L.y)*k;L.r+=(L.R-L.r)*k;dark.style.setProperty('--mx',L.x.toFixed(1)+'px');dark.style.setProperty('--my',L.y.toFixed(1)+'px');dark.style.setProperty('--r',L.r.toFixed(1)+'px');lay();return Math.abs(L.X-L.x)+Math.abs(L.Y-L.y)+Math.abs(L.R-L.r)>.4}});
  const tell=(a,b)=>{say.innerHTML=`<b>${a}</b><span>${b}</span>`},found=()=>{const a=ads.find(a=>+a.dataset.c===who);all.forEach(e=>e.classList.toggle('ow-hit',e===a));aim(...where(a));ring_.classList.remove('ow-on');tell(OW_C[who][0],OW_C[who][1])};
  async function call(next){const me=++job;held=true;who=next;all.forEach(e=>e.classList.remove('ow-hit'));ring_.classList.add('ow-on');tell('Someone’s calling.','Which one of these worked?');trail=0;if(calm){trail=1;return found()}
   try{const order=[(who*5+3)%12,(who*7+8)%12,(who*3+4)%12].filter(i=>all[i].offsetParent&&!('c'in all[i].dataset));for(const i of order){aim(...where(all[i]));await K.wait(480);if(me!==job)return}
    // follow the trail with the light
    const w=wall.getBoundingClientRect(),o=el.getBoundingClientRect(),P=route(ads.find(a=>+a.dataset.c===who));hop=1;await K.tween(1150,u=>{if(me!==job)return;trail=ease(u);const h=along(P,trail);aim(h[0]+o.left-w.left,h[1]+o.top-w.top,big()*.62)});if(me!==job)return;hop=0;trail=1;found()}catch{}}
  aim(wall.clientWidth*.86,wall.clientHeight*.34,big());L.x=L.X;L.y=L.Y;
  const move=e=>{if(e.pointerType==='mouse'&&e.target.closest('button,a'))return;const w=wall.getBoundingClientRect(),x=e.clientX-w.left,y=e.clientY-w.top;if(ring_.classList.contains('ow-on')||x<0||y<0||x>w.width||y>w.height)return;if(e.pointerType==='mouse'&&x<w.width*.0)return;aim(x,y,big())};
  el.addEventListener('pointermove',move);wall.addEventListener('pointerdown',move);
  el.querySelector('.ow-again').onclick=()=>call((who+1)%3);new ResizeObserver(()=>{if(who>=0&&!ring_.classList.contains('ow-on'))aim(...where(ads.find(a=>+a.dataset.c===who)))}).observe(wall);
  if(calm)call(0);else(async()=>{try{await K.wait(1300);if(!held)call(0)}catch{}})()}
 {const box=v.querySelector('.ow-rep'),b=$$('.ow-tog button',box),li=$$('li',box),o=box.querySelector('[role=status]');let mine=false;const set=k=>{b.forEach((e,i)=>e.setAttribute('aria-pressed',i===k));const top=Math.max(...OW_R.map(r=>r[k+1])),rank=[...OW_R].sort((x,y)=>y[k+1]-x[k+1]);li.forEach((e,i)=>{const r=OW_R[i],p=rank.indexOf(r);e.style.setProperty('--y',p);e.style.setProperty('--w',r[k+1]/top);e.classList.toggle('ow-best',p===0);e.querySelector('span').textContent=k?r[2]+(r[2]===1?' good call':' good calls'):r[1]+' clicks'});o.innerHTML=k?'<b>Stop the directory.</b> Put that money behind the estate planning page.':'<b>Keep paying the directory?</b> It’s the busiest thing you have.'};
  set(0);b.forEach((e,i)=>e.onclick=()=>{mine=true;set(i)});let shown=0;K.scroll(box.querySelector('.ow-tab'),p=>{const k=p>=1?1:0;if(!mine&&k!==shown)set(shown=k)},{from:.95,to:tall()?.6:.42,rate:2.4})}
 {const c=v.querySelector('.ow-card'),d=[...$$('dl',c),c.querySelector('strong')];K.scroll(c,p=>d.forEach((e,i)=>e.classList.toggle('ow-in',p>(i+.6)/7)),{from:1,to:.68,rate:2.6})}}};
})());
/* timing on pages */
