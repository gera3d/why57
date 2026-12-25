start('health-for-california',(()=>{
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
/* ===== Health for California: the state at night, one light for each review ===== */
const CAL_=[[-124.21,42],[-120,42],[-120,39],[-114.63,35],[-114.57,34.8],[-114.14,34.3],[-114.43,34.08],[-114.53,33.55],[-114.72,33.4],[-114.52,33.03],[-114.72,32.72],[-117.12,32.53],[-117.25,32.87],[-117.6,33.39],[-118.1,33.73],[-118.4,33.74],[-118.4,33.84],[-118.52,34.03],[-118.8,34],[-119.22,34.15],[-119.6,34.41],[-120.47,34.45],[-120.64,34.58],[-120.61,34.9],[-120.65,35.14],[-120.88,35.25],[-120.9,35.45],[-121.3,35.7],[-121.9,36.3],[-121.95,36.6],[-121.8,36.8],[-122.05,36.95],[-122.4,37.2],[-122.52,37.6],[-122.5,37.8],[-123,38],[-122.95,38.2],[-123.7,38.9],[-123.8,39.3],[-123.8,39.7],[-124.1,40.1],[-124.4,40.44],[-124.1,41],[-124.07,41.5]].map(([a,b])=>[(a+119.3)*.8,b-37.2]);
const TOWN=[[-118.25,34.05,.42,20],[-117.9,33.8,.35,10],[-117.3,34.0,.45,7],[-117.1,32.85,.3,9],[-122.3,37.75,.34,12],[-121.9,37.35,.28,8],[-121.45,38.6,.35,7],[-119.8,36.75,.4,4],[-119,35.35,.35,3],[-121.3,37.95,.3,3],[-122.7,38.45,.25,3],[-122.35,40.6,.3,1.5],[-120.65,37.3,.4,3],[-116.5,33.8,.3,2]];
const inCal=(x,y)=>{let c=false;for(let i=0,j=CAL_.length-1;i<CAL_.length;j=i++){const[a,b]=CAL_[i],[d,e]=CAL_[j];if(b>y!==e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const LIGHTS=(()=>{const r=csRnd(5757),g=()=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(csTau*r()),w=TOWN.reduce((s,t)=>s+t[3],0),L=[];while(L.length<9000){let x,y,c=0;if(r()<.4){x=-4.2+r()*8.4;y=-4.8+r()*9.8}else{let k=r()*w,t;for(t of TOWN)if((k-=t[3])<0)break;const q=.35+r()*1.1;x=(t[0]+119.3)*.8+g()*t[2]*q*.8;y=t[1]-37.2+g()*t[2]*q;c=1}if(inCal(x,y))L.push({x,y,z:.03+r()**5*(c?.62:.25),r:r(),c})}
  const o=[(-121.2+119.3)*.8,38.1-37.2];for(const l of L)l.d=Math.hypot(l.x-o[0],l.y-o[1])+l.r*2.4;L.sort((a,b)=>a.d-b.d);
  const ten=[[-121.45,38.6],[-122.3,37.75],[-118.25,34.05],[-117.1,32.85],[-119.8,36.75],[-122.35,40.6],[-119,35.35],[-120.4,39.2],[-120.65,35.6],[-116.6,34.9]];ten.forEach(([a,b],i)=>L[i]={x:(a+119.3)*.8,y:b-37.2,z:.75,r:.5,ten:1});return L})();
const FIRE=['#8E2A12','#C8441F','#FF7940','#FFB07A','#FFE3CC'];
return{t:'Health for California',live:'case-studies/health-for-california-review-engine.html',
html:K=>`${csTop('health-for-california','From about ten reviews to more than 9,000.','Health for California is an insurance marketplace. Their agents helped people every day, and almost none of it showed up on Google.','California at night. Ten lights at first, then thousands, one for each review.')}<p class="hf-key"><b>9,000+</b> <span>Google reviews across the agent network in four years. One light each, placed for the picture.</span></p>
${K.quick(['<b>The problem:</b> asking for a review depended on somebody remembering to.','<b>What we built:</b> a text after each conversation, linked to the page of the agent who helped.','<b>What came of it:</b> about ten Google reviews became more than 9,000 across the network, over four years.'])}
<section class="hf-gone"><p class="hf-thx" aria-label="Thank you. You made that so easy.">${'“Thank you. You made that so easy.”'.split(' ').map(w=>`<span aria-hidden="true">${w}</span>`).join(' ')}</p><div><h2 class="r">Then they hang up.</h2><p class="r">That was the best moment to ask for a review, and it disappeared every time. Asking depended on memory. A general company link was easier to send, but it lost the person who had actually helped.</p></div></section>
<section class="hf-try"><div class="hf-stick"><div class="hf-l"><h2 class="r">Now you be<br>the customer.</h2><ol>${[['The call ends','Your agent, Maria, just helped you pick a plan.'],['A text goes out','It arrives at the right moment, so nobody has to remember to ask.'],['It opens Maria’s page','Your review goes to the person who helped you, not to a faceless company page.'],['Her manager can see it','One simple view shows who is asking, and what comes back.']].map(([a,b],i)=>`<li class="r"><button data-s="${i}"><b>${a}</b><span>${b}</span></button></li>`).join('')}</ol></div>
<div class="hf-r"><div class="hf-ph" data-at="0"><div class="hf-call"><i>M<u></u></i><b>Maria</b><span>Your agent</span><em></em></div>
<div class="hf-msg"><small>Text message</small><p>Hi, it’s Maria. Glad we found you a plan! Would you tell others how it went?</p><button>Open Maria’s page</button></div>
<div class="hf-page"><i>M</i><b>How did Maria do?</b><div class="hf-st" role="group" aria-label="Rate Maria">${[1,2,3,4,5].map(n=>`<button aria-label="${n} star${n>1?'s':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z"/></svg></button>`).join('')}</div><p role="status">Tap a star</p></div></div>
<div class="hf-man"><div><b>This week</b><small>Sample data</small></div><ul>${[['Maria',11],['James',9],['Priya',7]].map(([n,c])=>`<li><span>${n}</span><i style="--n:${c}"></i><b>${c}</b></li>`).join('')}</ul></div></div></div></section>
${csQuote(STORIES['health-for-california'].q,'Health for California',csFair('health-for-california'))}${csEnd(K,'health-for-california','Where does your proof disappear?','Bring one moment when a customer is happy. We’ll map what should happen next.')}`,
on(v,K){csOpen(K);
 {const el=v.querySelector('.cs-top'),cv=el.querySelector('canvas'),x=cv.getContext('2d'),key=v.querySelector('.hf-key b');(tall()?el:el.querySelector('.cs-w')).append(v.querySelector('.hf-key'));let f,mx=-1e4,my=0,hot=0;
  if(matchMedia('(hover:hover)').matches)el.addEventListener('pointermove',e=>{const b=cv.getBoundingClientRect();mx=e.clientX-b.left;my=e.clientY-b.top;hot=1;csWake()});
  csScene(el,{hero:true,size(){f=csFit(cv,1.75)},paint(p,t,dt){const{W,H,d}=f;if(!W)return;const T=tall(),go=clamp1((t-1.1)/3.6),n=10+Math.round(8990*go**2.1),tilt=csMix(.1,.66,ease(clamp1((t-.6)/5.2))),turn=csMix(-.12,-.46,ease(clamp1((t-.6)/5.6))),c=Math.cos(tilt),s=Math.sin(tilt),a=Math.cos(turn),b=Math.sin(turn);
    const D=17,flat=(x,y,z)=>{const X=x*a-y*b,Y=x*b+y*a,q=D/(D+Y*s-z*c);return[X*q,-(Y*c+z*s)*q,q]};
    // scale and centre from the outline itself, so the whole state stays in view at every tilt
    let l=1e9,r=-1e9,u0=1e9,u1=-1e9;for(const[X,Y]of CAL_)for(const z of[-.22,.5]){const q=flat(X,Y,z);l=Math.min(l,q[0]);r=Math.max(r,q[0]);u0=Math.min(u0,q[1]);u1=Math.max(u1,q[1])}
    const X0=T?W*.05:W*.53,X1=W*(T?.95:.97),Y0=T?14:92,Y1=H-(T?14:34),k=Math.min((X1-X0)/(r-l),(Y1-Y0)/(u1-u0)),cx=(X0+X1)/2-(l+r)/2*k,cy=(Y0+Y1)/2-(u0+u1)/2*k,at=(x,y,z)=>{const q=flat(x,y,z);return[cx+q[0]*k,cy+q[1]*k,q[2]]};
    x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);x.lineJoin='round';
    // the coast and the border, a thin plate of dark glass
    const path=z=>{x.beginPath();for(const[X,Y]of CAL_){const q=at(X,Y,z);x.lineTo(q[0],q[1])}x.closePath()},on=ease(clamp1(t/.9));x.globalAlpha=on;path(-.22);x.fillStyle='#160806';x.fill();path(0);const gr=x.createLinearGradient(0,cy-4*k,0,cy+4*k);gr.addColorStop(0,'#120a10');gr.addColorStop(1,'#251009');x.fillStyle=gr;x.fill();x.strokeStyle='#A63A1C';x.lineWidth=1.2;x.stroke();x.globalAlpha=1;
    x.lineCap='butt';const w=Math.max(1.1,k*.017),B=FIRE.map(()=>new Path2D),R=70;
    for(let i=n-1;i>=10;i--){const l=LIGHTS[i],age=clamp1((n-i)/260),z=l.z*(go<1?age:1),p0=at(l.x,l.y,0),p1=at(l.x,l.y,z);let h=Math.min(4,Math.floor(l.r**1.9*3+l.z*2.4));if(go<1&&age<.5)h=4;if(hot>.01){const q=Math.hypot(p0[0]-mx,p0[1]-my);if(q<R&&l.r<hot*1.2)h=4}B[h].moveTo(p0[0],p0[1]+w*.6);B[h].lineTo(p1[0],p1[1]-w*.6)}
    FIRE.forEach((q,i)=>{x.globalAlpha=[.8,.85,.9,.95,1][i];x.strokeStyle=q;x.lineWidth=w*(i>2?1.15:1);x.stroke(B[i])});x.globalAlpha=1;
    // the first ten
    for(let i=0;i<10;i++){const u=ease(clamp1((t-.35-i*.09)/.5));if(!u)continue;const l=LIGHTS[i],p0=at(l.x,l.y,0),p1=at(l.x,l.y,l.z*u);x.strokeStyle='#fff';x.lineWidth=w*1.9;x.beginPath();x.moveTo(p0[0],p0[1]);x.lineTo(p1[0],p1[1]);x.stroke()}
    csGlow(x,cv,.26);const say=n>=9000?'9,000+':n<=10?'About 10':(Math.floor(n/10)*10).toLocaleString('en-US');if(key.textContent!==say)key.textContent=say;
    if(hot&&!calm)hot=Math.max(0,hot-dt*.8);return t<6.3||hot>0}})}
 {const w=$$('.hf-thx span',v);if(!calm)K.scroll(v.querySelector('.hf-gone'),p=>w.forEach((e,i)=>e.style.color=`color-mix(in srgb,#8b8b95 ${Math.round(100*part(p,i/w.length*.8,i/w.length*.8+.2))}%,#07070D)`),{from:.3,to:-.3,rate:.8})}
 {const box=v.querySelector('.hf-try'),ph=box.querySelector('.hf-ph'),li=$$('ol button',box),st=$$('.hf-st button',box),note=box.querySelector('[role=status]'),row=box.querySelector('.hf-man li'),panes=[...ph.children];let touched=false,done=false;
  const go=i=>{ph.dataset.at=i;li.forEach((b,j)=>b.setAttribute('aria-current',j===i?'step':'false'));panes.forEach((e,j)=>e.inert=j!==Math.min(i,2));box.classList.toggle('hf-seen',i===3)};
  const rate=n=>{st.forEach((b,j)=>b.classList.toggle('hf-lit',j<n));note.textContent='Thank you. That’s one more for Maria.';if(!done){done=true;row.querySelector('b').textContent='12';row.querySelector('i').style.setProperty('--n',12);row.classList.add('hf-new')}};
  li.forEach((b,i)=>b.onclick=()=>{touched=true;if(i===3)rate(5);go(i)});ph.querySelector('.hf-msg button').onclick=()=>{touched=true;go(2)};
  st.forEach((b,i)=>b.onclick=async()=>{touched=true;rate(i+1);try{await K.wait(1900);go(3)}catch{}});
  go(0);if(calm){go(3);rate(5)}else if(innerHeight>=640){ // held in place: scrolling walks through it, until they take over by touching it
   let at=-1;K.hold(box,box.querySelector('.hf-stick'),p=>{if(touched)return;const k=p<.14?0:p<.44?1:p<.58?2:p<.82?2.5:3;if(k===at)return;at=k;if(k>2)rate(5);else st.forEach(b=>b.classList.remove('hf-lit'));go(Math.floor(k))})}
  else{let begun=false;K.watch(ph,async s=>{if(!s||begun)return;begun=true;try{ // plays itself for anyone who only watches
   for(const[ms,f]of[[700,()=>go(1)],[3400,()=>go(2)],[1000,()=>rate(5)],[1300,()=>go(3)]]){await K.wait(ms);if(touched)return;f()}}catch{}},{threshold:.4})}}}};
})());
