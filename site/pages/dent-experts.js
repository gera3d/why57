start('dent-experts',(()=>{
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
/* scroll: starts where the picture starts moving and ends where it stops */
const csAlong=(w,k)=>()=>{const p=clamp1(csPin(w)());for(let i=1;i<k.length;i++)if(p<=k[i][0]){const[a,b]=k[i-1],[x,y]=k[i];return b+(y-b)*(p-a)/(x-a)}};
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
function csRing(x,cx,cy,R,on,{len=.13,w=2,lit='#FF7940',dim='#33333D',a=1,spin=0}={}){x.save();x.globalAlpha*=a;x.lineWidth=w;for(const c of[dim,lit]){x.strokeStyle=c;x.beginPath();for(let i=0;i<57;i++){if((i<on)!==(c===lit))continue;const t=(i*6-87)*Math.PI/180+spin,b=t+.157,r=R*(1-len);x.moveTo(cx+r*Math.cos(t),cy+r*Math.sin(t));x.lineTo(cx+R*Math.cos(b),cy+R*Math.sin(b))}x.stroke()}x.restore()}
/* page parts every story has */
const csHear=id=>{const s=STORIES[id];return s.a?`<button class="hear" data-a="${s.a}"><span class="o"><svg viewBox="0 0 400 400" data-ring>${ring(198,200,200,0,.16,8)}</svg><span class="pp"></span></span><span>Hear the story<small>${s.len} seconds, in Gera’s voice</small></span></button>`:''};
const csTop=(id,h,sub,label)=>`<section class="cs-top"><canvas role="img" aria-label="${label}"></canvas><div class="cs-w"><a class="more back" href="#stories">All stories</a><h1>${h}</h1><p class="sub">${sub}</p><div class="acts">${csHear(id)||'<button class="b" data-call><span>Book a call</span><i></i></button>'}</div></div></section>`;
const csFair=id=>`<p class="cs-fair r"><b>To be fair:</b> ${esc(STORIES[id].fair).replace('the client’s own figure','DriveSavers’ own figure')}</p>`;
const csQuote=(q,who,fair='')=>`<section class="cs-said"><blockquote class="r">${`“${q}”`.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</blockquote><div><cite class="r">${who}</cite>${fair}</div></section>`;
const csEnd=(K,id,h,p)=>{const n=STORIES[id].next;return K.close(h,p,'Book a call','<small>Free, 30 minutes.</small>',[n,STORIES[n].n,'Next story'])};
/* steps beside a pinned picture: one lit at a time, and each one can be clicked */
function csSteps(pinW,list,stops,k0=1){const li=$$('li',list);let cur=-1;li.forEach((l,i)=>l.querySelector('button')?.addEventListener('click',()=>{const r=pinW.getBoundingClientRect();glide(scrollY+r.top+(pinW.offsetHeight-innerHeight)*csMix(stops[i],stops[i+1]??1,.75)/k0,700)}));
  return p=>{let k=0;stops.forEach((s,i)=>{if(p>=s)k=i});if(k===cur)return k;cur=k;li.forEach((l,i)=>{l.classList.toggle('on',i===k);l.classList.toggle('past',i<k);l.querySelector('button')?.setAttribute('aria-current',i===k?'step':'false')});return k}}
/* ===== Dent Experts: a car drawn in light. Body shops find hail dents by watching light lines bend across the paint ===== */
const CAR=(()=>{ // one body shape: a section swept from nose to tail
  const key=K=>x=>{let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const p=K[Math.max(0,i-1)],a=K[i],b=K[i+1],q=K[Math.min(K.length-1,i+2)],u=clamp1((x-a[0])/(b[0]-a[0])),h=b[0]-a[0],m=(b[1]-p[1])/((b[0]-p[0])||1)*h,n=(q[1]-a[1])/((q[0]-a[0])||1)*h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a[1]+(u3-2*u2+u)*m+(-2*u3+3*u2)*b[1]+(u3-u2)*n};
  const top=key([[-2.25,.7],[-1.95,.81],[-1.5,.9],[-1,.985],[-.86,1.02],[-.4,1.27],[-.05,1.41],[.35,1.455],[.8,1.42],[1.25,1.27],[1.62,1.1],[1.85,1.06],[2.25,1.02]]),
    belt=key([[-2.25,.69],[-1.5,.86],[-.9,.94],[.3,.97],[1.5,1.02],[2.25,.98]]),wide=key([[-2.25,.8],[-1.6,.89],[0,.9],[1.5,.91],[2.25,.82]]),L=2.25,R=.34;
  const sec=x=>{const T=top(x),B=Math.min(belt(x),T-.015),g=clamp1((T-B)/.4),q=clamp1((Math.abs(x)-L+R)/R),e=Math.sqrt(Math.max(0,1-q*q)),W=wide(x)*(.72+.28*e),s=.24,c=[[0,T],[.36*W,T-.004],[csMix(.8,.66,g)*W,T-.02-.03*g],[csMix(.93,.8,g)*W,csMix(B-.02,B+.06,g)],[.975*W,B-.05],[W,B-.2],[1.0*W,.52],[.965*W,.33],[.9*W,s]];return c.map(([y,z])=>[y,.56+(z-.56)*e])};
  const at=(x,v)=>{const c=sec(x),n=c.length,a=Math.abs(v)*(n-1),i=Math.min(n-2,Math.floor(a)),u=a-i,P=k=>k<0?[-c[-k][0],c[-k][1]]:c[Math.min(n-1,k)],[p,q,r,s]=[P(i-1),P(i),P(i+1),P(i+2)],b=[(1-u)**3/6,(3*u**3-6*u*u+4)/6,(-3*u**3+3*u*u+3*u+1)/6,u**3/6],o=k=>p[k]*b[0]+q[k]*b[1]+r[k]*b[2]+s[k]*b[3];return[x,o(0)*Math.sign(v||1),o(1)]};
  return{at,top,belt}})();
const DENTS=[[-1.55,-.12,.15],[-1.3,-.24,.12],[-1.72,-.27,.11],[-1.18,.1,.13],[-1.48,.2,.1],[.2,-.1,.14],[.55,-.2,.12],[.02,.12,.11],[.72,.05,.13],[.38,.2,.1],[-1.05,-.56,.12],[-.2,-.6,.13],[.62,-.58,.12],[1.8,-.12,.12],[1.7,-.3,.1],[1.35,-.57,.11],[-1.86,-.05,.1],[1.95,.14,.1]];
function carGL(){const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl||!gl.getExtension('OES_standard_derivatives'))return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o};
  const N=DENTS.length,pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;attribute vec3 k;uniform mat4 M;varying vec3 P,Q,K;void main(){P=p;Q=n;K=k;gl_Position=M*vec4(p,1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#extension GL_OES_standard_derivatives:enable
precision highp float;varying vec3 P,Q,K;uniform vec3 E;uniform vec4 D[${N}];uniform float S[${N}];uniform float lit,sweep,NL;
float line(float s,float w){float f=fwidth(s);float d=abs(fract(s)-.5);float a=1.-smoothstep(w,w+f*1.3,d);return mix(a,w*1.6,smoothstep(.45,1.1,f));}
void main(){
 if(K.y>.5){ // wheels: the ring of 57 cut ticks
  vec2 q=vec2(P.x-(P.x<0.?-1.38:1.36),P.z-.335);float r=length(q);if(r>.33)discard;float a=atan(q.y,q.x);float t=fract((a+r*2.6)/6.28318*57.*.5+.5);float tick=smoothstep(.16,.3,t)*smoothstep(.84,.7,t)*smoothstep(.215,.225,r)*smoothstep(.32,.31,r);float hub=smoothstep(.012,.0,abs(r-.185))+smoothstep(.05,.04,r);
  gl_FragColor=vec4(vec3(.027,.027,.05)+vec3(1.,.42,.2)*(tick*.8+hub*.55)*lit,1.);return;}
 if(abs(P.y)>.55){float a=length(vec2(P.x+1.38,P.z-.335)),b=length(vec2(P.x-1.36,P.z-.335));float m=min(a,b);if(m<.4)discard;}
 vec3 n=normalize(Q),V=normalize(E-P);float s=K.x*NL,pin=0.;
 for(int i=0;i<${N};i++){vec3 d=P-D[i].xyz;float h=exp(-dot(d,d)/(D[i].w*D[i].w));s+=S[i]*h*1.9;pin+=S[i]*h;n-=d*S[i]*h*5.;}
 n=normalize(n);
 vec3 R=reflect(-V,n);float over=pow(max(0.,R.z),3.),side=pow(max(0.,dot(R,normalize(vec3(-.55,-.75,.25)))),7.),rim=pow(1.-max(0.,dot(n,V)),3.);
 float gls=smoothstep(.0,.02,K.z);
 float glow=.16+.5*over+.95*side+.75*rim;
 float ln=line(s,.1+.05*glow);
 vec3 c=mix(vec3(.45,.09,.04),vec3(1.,.42,.19),smoothstep(.1,.7,glow));c=mix(c,vec3(1.,.86,.7),smoothstep(.75,1.7,glow+pin*.55));
 vec3 o=vec3(.03,.026,.045)+vec3(.55,.1,.035)*(.10*over+.34*side+.22*rim)+c*ln*(.35+glow);
 if(gls>.0){float ed=1.-smoothstep(.02,.07,K.z);float gs=line(s*.5,.05);o=vec3(.02,.02,.035)+vec3(.8,.2,.08)*(.16*side+.12*over)+c*gs*.22+vec3(1.,.5,.25)*ed*.55;}
 float wh=min(length(vec2(P.x+1.38,P.z-.335)),length(vec2(P.x-1.36,P.z-.335)));if(abs(P.y)>.55)o+=vec3(1.,.45,.2)*smoothstep(.43,.405,wh)*.7;
 float hl=smoothstep(.075,.05,length((P.xz-vec2(-2.02,.69))*vec2(.42,1.35)))*step(.4,abs(P.y));float tl=smoothstep(.07,.05,length((P.xz-vec2(2.08,.86))*vec2(.5,1.3)))*step(.4,abs(P.y));o+=vec3(1.,.8,.62)*hl+vec3(1.,.25,.1)*tl*.9;
 float door=smoothstep(.006,.0,abs(P.x-(-.72+.12*(P.z-.4))))+smoothstep(.006,.0,abs(P.x-.32))+smoothstep(.006,.0,abs(P.x-(1.02-.25*(P.z-.4))));if(abs(P.y)>.6&&P.z>.34&&P.z<.95)o*=1.-.75*min(1.,door);
 float bar=smoothstep(.16,.0,abs(P.x-sweep));o+=vec3(1.,.62,.36)*ln*bar*1.1+vec3(.4,.1,.04)*bar*.35;
 float fl=smoothstep(.22,.4,P.z);gl_FragColor=vec4(o*lit*mix(.35,1.,fl),1.);}`));
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);
  const NU=190,NV=112,v=[],ix=[],X=i=>{const u=i/NU*2-1,q=Math.sin(Math.abs(u)*Math.PI/2);return Math.sign(u)*(Math.abs(u)*.55+q*.45)*2.2499};
  for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const x=X(i),w=j/NV*2-1,p=CAR.at(x,w),a=CAR.at(Math.min(2.2499,x+.004),w),b=CAR.at(Math.max(-2.2499,x-.004),w),c=CAR.at(x,Math.min(1,w+.004)),d=CAR.at(x,Math.max(-1,w-.004)),e=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],f=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);
    // glass: how far inside a window this point is
    const T=CAR.top(x),B=CAR.belt(x),av=Math.abs(w),h=T-B;let g=-1;if(h>.12){const fr=Math.min(p[2]-(B+.075),(T-.07)-p[2]);if(av>.27&&av<.47)g=Math.min(fr,(x+.8-(p[2]-1)*.9)*.6,(1.42-(p[2]-1)*.95-x)*.6,Math.abs(x-.32)-.03);const nx=Math.abs(n[0]);if(av<=.235)g=x<.2?Math.min((x+.88)*.55,(-.17-x)*.55,(.225-av)*.8):Math.min((x-.98)*.55,(1.56-x)*.55,(.22-av)*.8)}
    v.push(...p,...n,(w+1)/2*2.1,0,g)}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const a=i*(NV+1)+j,b=a+NV+1;ix.push(a,b,a+1,a+1,b,b+1)}
  for(const x of[-1.38,1.36])for(const y of[-.84,.84]){const a=v.length/9;for(const[dx,dz]of[[-.35,-.35],[.35,-.35],[.35,.35],[-.35,.35]])v.push(x+dx,y,.335+dz,0,-1,0,0,1,0);ix.push(a,a+1,a+2,a,a+2,a+3)}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
  ['p','n','k'].forEach((q,i)=>{const l=gl.getAttribLocation(pr,q);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,36,i*12)});
  const U=q=>gl.getUniformLocation(pr,q),D=DENTS.map(([x,w,r])=>[...CAR.at(x,w),r]);gl.uniform4fv(U('D'),D.flat());gl.enable(gl.DEPTH_TEST);const uM=U('M'),uE=U('E'),uS=U('S'),uL=U('lit'),uW=U('sweep'),uN=U('NL');
  let M=null;
  return{cv,D,gl, // yaw 0 looks at the near side; cx, cy place the car on the canvas (-1 to 1)
    draw(w,h,{yaw=0,pitch=.3,dist=7,cx=0,cy=0,S,lit=1,sweep=-9,lines=30,look=[0,0,.7]}){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const cp=Math.cos(pitch),E=[look[0]+dist*Math.sin(yaw)*cp,look[1]-dist*Math.cos(yaw)*cp,look[2]+dist*Math.sin(pitch)],f=[look[0]-E[0],look[1]-E[1],look[2]-E[2]].map(q=>q/dist),r0=Math.hypot(f[1],f[0]),r=[f[1]/r0,-f[0]/r0,0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],F=3.2,A=w/h,k=A>1?1:1,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],row=(a,s)=>[a[0]*s,a[1]*s,a[2]*s,-dot(a,E)*s];
      const X=row(r,F/A*k),Y=row(u,F*k),W=row(f,1),n=1,z=30,za=(z+n)/(z-n),zb=-2*z*n/(z-n);for(let i=0;i<4;i++){X[i]+=W[i]*cx;Y[i]+=W[i]*cy}const Z=W.map((q,i)=>q*za+(i===3?zb:0));
      M=[X,Y,Z,W];gl.uniformMatrix4fv(uM,false,[0,1,2,3].flatMap(i=>[X[i],Y[i],Z[i],W[i]]));gl.uniform3fv(uE,E);gl.uniform1fv(uS,S);gl.uniform1f(uL,lit);gl.uniform1f(uW,sweep);gl.uniform1f(uN,lines);gl.drawElements(gl.TRIANGLES,ix.length,gl.UNSIGNED_SHORT,0)},
    where(p,W,H){const q=M.map(m=>m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3]);return[(q[0]/q[3]+1)/2*W,(1-q[1]/q[3])/2*H]}}}
return{t:'Dent Experts',live:'case-studies/dent-experts-storm-ops-flow.html',
html:K=>`${csTop('dent-experts','Every dent,<br>on one record.','Dent Experts repairs hail damage on cars. We built the iPhone app their crews use beside the car, and the system the office runs on.','A car drawn in lines of light. Hail hits it, and the lines bend at every dent.')}
${K.quick(['<b>The job:</b> hail repair crews working on the lot, and an office that needed to know what they found.','<b>What we built:</b> an iPhone app for the crew, and one job record the office works from too.','<b>What they said:</b> it “rivals the major insurance platforms we use daily.”'])}
<section class="de-two"><h2 class="r">One car.<br>Two halves of the story.</h2><div class="de-cut"><div class="r"><h3>On the lot</h3><p>The technician had the car, the photos, and what really happened.</p></div><div class="r"><h3>In the office</h3><p>They had the claim, the schedule, and the customer on the phone.</p></div></div><p class="de-ask r">So every job turned into a question: <b>what happened out there?</b></p></section>
<section class="cs-pin de-pin"><div class="cs-stick"><canvas aria-hidden="true"></canvas><div class="de-h"><h2>Now follow one job.</h2></div>
<div class="de-rec" aria-label="Sample job record"><div class="de-bar"><b>Job 1042</b><span><i></i>Crew</span><span><i></i>Office</span></div><ol>${[['Sent out','Crew B, lot 4','Office'],['Inspected','<u>0</u> dents found','Crew'],['Photos','<em></em><em></em><em></em><em></em>','Crew'],['Claim','With the insurer','Office'],['Booked in','Thursday, 9:00','Office'],['Repaired','<u>0</u> of 18 dents out','Crew'],['Signed off','Ready for pickup','Office']].map(([a,b,c])=>`<li><button><span>${a}</span><b>${b}</b><small>${c}</small></button></li>`).join('')}</ol></div><p class="cs-tag">Sample job</p></div></section>
<section class="de-why"><h2 class="r">Built around the crew,<br>not the claim.</h2><div>${[['It starts at the car','The job list, the inspection and the photos are in the technician’s hand, right where the work happens.'],['Everyone moves the same job','Dispatch, paperwork, scheduling and sign-off all point at one record. Nobody rebuilds it from messages.'],['Insurers stay at the edge','Claims still get handed over. The company’s own record stays in the middle.']].map(([a,b])=>`<article><svg viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">${'<path/>'.repeat(6)}</svg><h3>${a}</h3><p>${b}</p></article>`).join('')}</div></section>
${csQuote(STORIES['dent-experts'].q,'Dent Experts',csFair('dent-experts'))}${csEnd(K,'dent-experts','Bring one real job.','We’ll follow it from the field to the office, and find every place it gets rebuilt.')}`,
on(v,K){csOpen(K);const N=DENTS.length;
 // the same lines of light: each row arrives dented, and is pulled flat as it comes up
 $$('.de-why article',v).forEach((a,k)=>{const L=$$('path',a),c=[330,760,540][k];K.scroll(a,p=>{const u=1-out(clamp1(p*1.05));L.forEach((e,i)=>{let d='';for(let x=0;x<=1200;x+=20){const q=(x-c)/95,h=Math.exp(-q*q);d+=(x?'L':'M')+x+' '+(12+i*15-h*u*(i-2.5)*22+h*u*9).toFixed(1)}e.setAttribute('d',d);e.style.stroke=`color-mix(in srgb,#FF7940 ${Math.round(100*(.25+.75*(1-u))*(1-i*.13))}%,#2a0d0b)`})},{from:.95,to:.5,rate:1.1})});
 {const el=v.querySelector('.cs-top'),cv=el.querySelector('canvas'),x=cv.getContext('2d'),car=carGL();let f,px=0,qx=0,left=1;el.addEventListener('pointermove',e=>{px=e.clientX/innerWidth-.5;csWake()});
  if(!car){el.classList.add('flat');cv.outerHTML='<img src="../site/media/dent.jpg" alt="">'}else{
  const hit=DENTS.map((_,i)=>1+i*.13+((i*7)%5)*.03),rn=csRnd(11),hail=Array.from({length:46},(_,i)=>({x:rn(),t:.7+rn()*2.6,z:.4+rn()*.6}));
  csScene(el,{hero:true,size(){f=csFit(cv,1.75)},paint(p,t){const{W,H,d}=f;if(!W)return;const T=tall(),S=hit.map(h=>{const u=t-h;return u<0?0:u>1.2?1:1+Math.exp(-u*6)*Math.sin(u*26)*.7}),on=ease(clamp1(t/1.1));qx+=(px-qx)*.06;
    const drift=calm?0:Math.min(1,t/9);car.draw(cv.width,cv.height,{yaw:-.62-.16*ease(clamp1(t/4))+qx*.3,pitch:.36+.03*drift,dist:T?Math.max(8,8.7*H/W):Math.max(8.2,10.4-W/H*1.0),cx:T?0:.44,cy:T?.02:-.1,lines:T?19:30,S,lit:on,sweep:calm?-9:csMix(-3,3.4,clamp1((t-3.6)/1.5))});
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.drawImage(car.cv,0,0);x.setTransform(d,0,0,d,0,0);x.lineCap='round';
    for(const h of hail){const u=(t-h.t)/.34;if(u<0||u>1)continue;const X=W*(T?0:.3)+h.x*W*(T?1:.75),Y=csMix(-60,H*.72,u);x.strokeStyle=`rgba(237,237,239,${.55*h.z})`;x.lineWidth=1.6*h.z;x.beginPath();x.moveTo(X+Y*-.12,Y);x.lineTo(X+(Y-46*h.z)*-.12,Y-46*h.z);x.stroke()}
    DENTS.forEach((q,i)=>{const u=t-hit[i];if(u<-.22||u>.5)return;const[X,Y]=car.where(car.D[i],W,H);if(u<0){const a=-u/.22;x.strokeStyle='#EDEDEF';x.lineWidth=2.2;x.beginPath();x.moveTo(X+a*H*.09,Y-a*H*.75);x.lineTo(X+(a+.09)*H*.09,Y-(a+.09)*H*.75);x.stroke()}else{const g=1-u/.5;x.strokeStyle=`rgba(255,217,184,${g})`;x.lineWidth=2*g;x.beginPath();x.arc(X,Y,4+u*46,0,csTau);x.stroke()}});
    csGlow(x,cv,.42);return t<5.4||Math.abs(px-qx)>.002}})}}
 {const w=v.querySelector('.de-pin'),cv=w.querySelector('canvas'),x=cv.getContext('2d'),car=carGL(),rec=w.querySelector('.de-rec'),stops=[0,.12,.3,.45,.56,.66,.88],step=csSteps(w,rec.querySelector('ol'),stops,.93),u=$$('u',rec),em=$$('em',rec),who=$$('.de-bar span',rec);let f,room=[0,1];
  if(!car){w.classList.add('flat')}
  const shots=[0,5,10,13];
  csScene(w,{raw:()=>.93*clamp1(csPin(w)()),rate:9,size(){f=csFit(cv,1.75);const y=cv.getBoundingClientRect().top,a=w.querySelector('.de-h').getBoundingClientRect().bottom-y,b=rec.getBoundingClientRect().top-y;room=[a,Math.max(70,b-a)]},paint(p,t){const{W,H,d}=f;if(!W)return;const T=tall(),k=step(p),scan=part(p,.12,.29),fix=part(p,.67,.86),S=DENTS.map((q,i)=>1-out(clamp1(fix*(N+3)-i)/1)),found=DENTS.filter(q=>q[0]<csMix(-2.3,2.3,scan)).length,done=S.filter(s=>s<.02).length;
    u[0].textContent=found;u[1].textContent=done;em.forEach((e,i)=>e.classList.toggle('in',p>.31+i*.032));who.forEach((e,i)=>e.classList.toggle('on',['Crew','Office'][i]===['Office','Crew','Crew','Office','Office','Crew','Office'][k]));
    if(!car)return;const y1=csMix(-.95,-.35,ease(part(p,0,.3))),yaw=csMix(y1,.55,ease(part(p,.42,.9)));
    car.draw(cv.width,cv.height,{yaw,pitch:.44-.1*ease(part(p,.6,.95)),dist:T?9*H/W*Math.max(1,.58*W/room[1]):Math.max(9.6,12-W/H),cx:T?0:-.37,cy:T?1-2*(room[0]+room[1]/2)/H:-.08,lines:T?19:30,S,lit:1,sweep:scan>0&&scan<1?csMix(-2.5,2.5,scan):-9});
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.drawImage(car.cv,0,0);csGlow(x,cv,.36);x.setTransform(d,0,0,d,0,0);
    // a ring around every dent the inspection has found, and a tighter one on each photo
    DENTS.forEach((q,i)=>{if(q[0]>csMix(-2.3,2.3,scan)||S[i]<.02&&p<.99&&fix>0)return;if(fix>=1)return;const[X,Y]=car.where(car.D[i],W,H),a=clamp1((csMix(-2.3,2.3,scan)-q[0])*3)*(fix>0?S[i]:1),big=shots.indexOf(i),sn=big>=0?part(p,.3+big*.032,.33+big*.032):0;if(big>=0){x.save();x.globalAlpha=a;csRing(x,X,Y,(T?13:19)+6*(1-a)+5*Math.sin(sn*Math.PI),57,{len:.24,w:1.3,lit:'#EDEDEF'});x.restore()}else{x.strokeStyle=`rgba(237,237,239,${.6*a})`;x.lineWidth=1.2;x.beginPath();x.arc(X,Y,(T?6:9)+5*(1-a),0,csTau);x.stroke()}});return false}})}}};
})());
