// Cold Front: the drawing. Chart, barometer, leaders and icons, all made here from simple shapes.
const CHART=(()=>{
const E=ENGINE,svg=document.getElementById('map'),W='#0b46c9',R='#d8261c',INK='#101820',VIO='#5b2aa8',RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const WORLD=[14,216,972,772],EUROPE=[398,556,394,313],EURO=['gb','fr','wg','it','gr','dd','pl','cs','hu','ro','bg','yu','fi','tr'];
const SHORT={wg:'W. Germany',dd:'E. Germany',kp:'N. Korea'},SIDEOF={fi:'r',gb:'t',fr:'l',wg:'l',it:'l',gr:'r',tr:'r',dd:'t',pl:'r',cs:'r',hu:'l',ro:'r',bg:'b',yu:'l',ca:'t',cu:'r',jp:'r',kp:'r',eg:'r',ir:'r',af:'l',in:'b',vn:'l'};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>{const A=rgb(a),B=rgb(b);t=Math.max(0,Math.min(1,t));return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
let vb=[...WORLD],zoomed=false,S=null,L={},sel='',alive=null,anim=0,winter=0;
const at=id=>MAP.at[id]||MAP.at.pole,ppu=()=>{const m=svg.getScreenCTM();return m&&m.a?m.a:.4},home=f=>at(f==='us'?'wash':'mosc');
const tint=id=>{
 let c;const l=L[id]||0;
 if(id==='us')c=W;else if(id==='su')c=R;else if(id==='xw')c='#c3d2fb';else if(id==='xe')c='#fbccc6';else if(id==='zz')c='#efece3';
 else if(l>=35)c=mix('#bccdfb','#5682ef',(l-35)/60);else if(l<=-35)c=mix('#fbc6c0','#ea6a5e',(-l-35)/60);else c=mix('#e2ddd0',l>0?'#d3ddf8':'#f7d9d4',Math.abs(l)/40);
 if(alive&&alive[id]!==undefined)c=mix(c,'#2a3036',1-alive[id]/100);return c};

/* the stationary front that ran through Europe: blue teeth pushing east, red domes pushing west */
function front(u){
 const P=MAP.curtain,seg=[];let len=0;for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);seg.push([len,d,P[i-1],P[i]]);len+=d}
 const s=6.500*u,gap=19*u;let a='',b='';
 for(let k=0,x=gap*.6;x<len-s;x+=gap,k++){const g=seg.find(q=>x>=q[0]&&x<=q[0]+q[1])||seg[seg.length-1],t=(x-g[0])/g[1],dx=(g[3][0]-g[2][0])/g[1],dy=(g[3][1]-g[2][1])/g[1],X=g[2][0]+dx*t*g[1],Y=g[2][1]+dy*t*g[1],nx=dy,ny=-dx;
  if(k%2)a+=`M${X-dx*s} ${Y-dy*s}L${X+dx*s} ${Y+dy*s}L${X+nx*s*1.500} ${Y+ny*s*1.500}Z`;else b+=`M${X-dx*s} ${Y-dy*s}A${s} ${s} 0 0 1 ${X+dx*s} ${Y+dy*s}Z`}
 return `<polyline points="${P.map(p=>p.join()).join(' ')}" fill="none" stroke="${INK}" stroke-width="${2.200*u}" stroke-linejoin="round"/><path d="${a}" fill="${W}"/><path d="${b}" fill="${R}"/>`;
}
/* rings of pressure around tonight's crisis */
function rings(u){
 if(!S||!S.cr||S.stage==='end')return '';const [x,y]=at(S.cr.at==='dd'?'berlin':S.cr.at),n=2+Math.round(S.p/24),h=E.hpa(S);let o='';
 for(let i=0;i<n;i++){const r=(24+21*i)*u,pts=[];for(let k=0;k<30;k++){const a=k/30*Math.PI*2,q=r*(1+.13*Math.sin(2*a+i*.35+S.t)+.07*Math.sin(3*a-i*.5));pts.push([x+Math.cos(a)*q*1.120,y+Math.sin(a)*q*.94])}
  o+=`<path d="M${pts.map((p,k)=>{const m=pts[(k+1)%30];return `${k?'':`${(p[0]+pts[29][0])/2} ${(p[1]+pts[29][1])/2}`}Q${p[0]} ${p[1]} ${(p[0]+m[0])/2} ${(p[1]+m[1])/2}`}).join('')}Z" fill="${i?'none':VIO}" fill-opacity=".13" stroke="${VIO}" stroke-width="${1.700*u}"/>`;
  if(i>1&&i%2===0){const p=pts[22];o+=`<text x="${p[0]}" y="${p[1]+4*u}" font-size="${12.500*u}" text-anchor="middle" fill="${VIO}" stroke-width="${4*u}">${h+4*i}</text>`}}
 return `<g>${o}</g><text class="big" x="${x}" y="${y-13*u}" font-size="${33*u}" text-anchor="middle" fill="${VIO}" stroke-width="${5*u}">L</text>`;
}
const pie=(x,y,r,f)=>{if(f>=.985)return `<circle cx="${x}" cy="${y}" r="${r}"/>`;const a=f*Math.PI*2;return `<path d="M${x} ${y}V${y-r}A${r} ${r} 0 ${f>.5?1:0} 1 ${x+Math.sin(a)*r} ${y-Math.cos(a)*r}Z"/>`};
function stations(u){
 const wide=1/u>=.8;let o='';
 for(const id of E.IDS){
  const eu=EURO.includes(id);if(!wide&&!zoomed&&eu&&id!=='tr')continue;
  const [x,y]=at(id),l=L[id]||0,b=l>=35?W:l<=-35?R:VIO,r=(sel===id?10:7.500)*u,big=14*u,s=SIDEOF[id],g=r+4.500*u;
  o+=`<g data-id="${id}">${sel===id?`<circle cx="${x}" cy="${y}" r="${r+5*u}" fill="#ffd60a"/>`:''}<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${b}" stroke-width="${2.200*u}"/><g fill="${b}">${pie(x,y,r*.8,Math.min(1,Math.abs(l)/88))}</g>`;
  if(S&&S.base[id])o+=`<path d="M${x+r*.9} ${y-r*.4}v${-r*1.250}l${r*.55} ${-r*1.050}l${r*.55} ${r*1.050}v${r*1.250}l${r*.45} ${r*.55}h${-r*2}z" fill="${INK}" stroke="#fff" stroke-width="${1.200*u}"/>`;
  const t=SHORT[id]||E.name(id),[tx,ty,an]=s==='r'?[x+g+(S&&S.base[id]?r*2:0),y+big*.34,'start']:s==='l'?[x-g,y+big*.34,'end']:s==='t'?[x,y-g-1*u,'middle']:[x,y+g+big*.72,'middle'];
  o+=`<text x="${tx}" y="${ty}" font-size="${big}" text-anchor="${an}" fill="${INK}" stroke-width="${3.500*u}">${t}</text></g>`;
 }
 for(const f of ['us','su']){const [x,y]=home(f),[cx,cy]=at(f),q=7*u;
  o+=`<path d="${Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,r=i%2?q*.45:q*1.150;return `${i?'L':'M'}${x+Math.sin(a)*r} ${y-Math.cos(a)*r}`}).join('')}Z" fill="#fff" stroke="${INK}" stroke-width="${1.300*u}"/>`;
  if(!zoomed)o+=`<text class="big" x="${cx}" y="${cy+(f==='us'?17*u:0)}" font-size="${20*u}" text-anchor="middle" fill="#fff" style="stroke:${f==='us'?W:R}" stroke-width="${4*u}">${E.SIDE[f].n}</text>`;else if(f==='su')o+=`<text class="big" x="${716}" y="${606}" font-size="${20*u}" text-anchor="middle" fill="#fff" style="stroke:${R}" stroke-width="${4*u}">Soviet Union</text>`}
 return o;
}
function base(){
 svg.innerHTML=`<defs><clipPath id="disc"><circle cx="500" cy="500" r="${MAP.r}"/></clipPath></defs><circle cx="500" cy="500" r="${MAP.r}" fill="#fff" stroke="${INK}" stroke-width="2" vector-effect="non-scaling-stroke"/>
 <path d="${MAP.grid}" fill="none" stroke="#b7c4cd" stroke-width=".8" vector-effect="non-scaling-stroke" stroke-dasharray="3 4"/>
 <g fill="none" stroke="#93a5b1" stroke-width="1.100" clip-path="url(#disc)"><path vector-effect="non-scaling-stroke" d="M60 740C200 640 330 690 380 790S470 960 560 940"/><path vector-effect="non-scaling-stroke" d="M90 800C210 710 290 740 335 820S420 960 500 975"/><path vector-effect="non-scaling-stroke" d="M150 860C220 780 262 800 290 860S330 930 380 950"/><path vector-effect="non-scaling-stroke" d="M300 90C420 230 560 260 720 200S900 160 980 240"/><path vector-effect="non-scaling-stroke" d="M230 130C360 300 540 330 690 260S880 210 960 330"/></g>
 <g id="lands" stroke="${INK}" stroke-opacity=".62" stroke-linejoin="round">${Object.keys(MAP.land).map(k=>`<path class="land" ${k==='zz'||k==='xw'||k==='xe'?'':`data-id="${k}"`} d="${MAP.land[k]}" stroke-width=".7" vector-effect="non-scaling-stroke"/>`).join('')}</g>
 <path d="${MAP.mesh}" fill="none" stroke="${INK}" stroke-opacity=".28" stroke-width=".6" vector-effect="non-scaling-stroke"/><g id="fr"></g><g id="iso" pointer-events="none"></g><g id="st"></g><g id="fx" pointer-events="none"></g><g id="snow" pointer-events="none"></g>`;
}
function fills(){const ks=Object.keys(MAP.land);svg.querySelectorAll('#lands path').forEach((p,i)=>p.style.fill=tint(ks[i]))}
function draw(){const u=1/ppu(),q=s=>svg.querySelector(s);q('#fr').innerHTML=front(u);q('#iso').innerHTML=winter?'':rings(u);q('#st').innerHTML=winter?'':stations(u);
 q('#snow').innerHTML=winter?`<circle cx="500" cy="500" r="${MAP.r}" fill="#fff" fill-opacity="${winter*.9}"/>`+Array.from({length:46},(_,i)=>{const a=i*2.400,r=Math.sqrt(i/46)*440,x=500+Math.cos(a)*r,y=500+Math.sin(a)*r,z=7*u;return `<path d="M${x-z} ${y}H${x+z}M${x-z/2} ${y-z*.87}L${x+z/2} ${y+z*.87}M${x+z/2} ${y-z*.87}L${x-z/2} ${y+z*.87}" stroke="#7f95a3" stroke-width="${1.500*u}" stroke-opacity="${winter}"/>`}).join(''):''}
function setView(v){vb=v;svg.setAttribute('viewBox',v.join(' '))}
function zoom(on,quick){
 zoomed=on;const from=[...vb],to=on?EUROPE:WORLD,t0=performance.now(),me=++anim;document.getElementById('zoom').textContent=on?'Whole chart':'Zoom to Europe';
 if(RM||quick){setView(to);return draw()}
 const step=t=>{if(me!==anim)return;const p=Math.min(1,(t-t0)/520),e=p<.5?2*p*p:1-(2-2*p)**2/2;setView(from.map((v,i)=>v+(to[i]-v)*e));draw();if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step);
}
function update(state,o={}){S=state;if(o.L)L=o.L;else if(S)L={...S.L};else L=Object.fromEntries(E.IDS.map(i=>[i,E.LAND[i][2]]));if(o.sel!==undefined)sel=o.sel;alive=S&&S.war?S.war.alive:null;fills();draw()}
/* arrows for orders and, in the worst case, for missiles */
function arrow(a,b,c,{bend=.18,width=5,life=1700,delay=0}={}){
 const A=typeof a==='string'?home(a):a,B=typeof b==='string'?(b==='us'||b==='su'?at(b):at(b)):b,u=1/ppu(),dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy);if(d<8)return;
 const cx=(A[0]+B[0])/2-dy*bend,cy=(A[1]+B[1])/2+dx*bend,ang=Math.atan2(B[1]-cy,B[0]-cx),h=11*u,ex=B[0]-Math.cos(ang)*h,ey=B[1]-Math.sin(ang)*h,g=document.createElementNS('http://www.w3.org/2000/svg','g');
 g.innerHTML=`<path d="M${A[0]} ${A[1]}Q${cx} ${cy} ${ex} ${ey}" fill="none" stroke="#fff" stroke-width="${(width+3)*u}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/><path d="M${A[0]} ${A[1]}Q${cx} ${cy} ${ex} ${ey}" fill="none" stroke="${c}" stroke-width="${width*u}" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/><path d="M0 0L${-h*1.500} ${-h*.85}L${-h*1.500} ${h*.85}Z" transform="translate(${B[0]} ${B[1]}) rotate(${ang*180/Math.PI})" fill="${c}" stroke="#fff" stroke-width="${1.200*u}" opacity="0"/>`;
 svg.querySelector('#fx').append(g);const [w,l,t]=g.children;
 if(RM){w.setAttribute('stroke-dashoffset',0);l.setAttribute('stroke-dashoffset',0);t.setAttribute('opacity',1)}
 else{const k={duration:life*.5,delay,easing:'ease-in-out',fill:'forwards'};for(const p of [w,l])p.animate([{strokeDashoffset:100},{strokeDashoffset:0}],k);t.animate([{opacity:0},{opacity:1}],{duration:90,delay:delay+life*.46,fill:'forwards'})}
 setTimeout(()=>{if(RM)return g.remove();const x=g.animate([{opacity:1},{opacity:0}],{duration:420,fill:'forwards'});x.onfinish=()=>g.remove()},delay+life);
}
function pulse(id,c){const [x,y]=id==='us'||id==='su'?home(id):at(id),u=1/ppu(),e=document.createElementNS('http://www.w3.org/2000/svg','circle');for(const [k,v] of Object.entries({cx:x,cy:y,r:9*u,fill:'none',stroke:c,'stroke-width':4*u}))e.setAttribute(k,v);svg.querySelector('#fx').append(e);if(RM)return setTimeout(()=>e.remove(),900);e.animate([{r:9*u+'px',opacity:1},{r:44*u+'px',opacity:0}],{duration:1000,easing:'ease-out'}).onfinish=()=>e.remove()}
/* the chart symbol for a thunderstorm */
function storm(id){const [x,y]=at(id),u=1/ppu(),j=()=>(Math.random()-.5)*46,g=document.createElementNS('http://www.w3.org/2000/svg','g'),X=x+j()*(id==='us'||id==='su'?2.200:.3),Y=y+j()*(id==='us'||id==='su'?1.800:.3);g.setAttribute('class','bolt');g.innerHTML=`<circle cx="${X}" cy="${Y}" r="${13*u}" fill="${INK}"/><path d="M${X+3*u} ${Y-9*u}L${X-5*u} ${Y+1*u}H${X+1*u}L${X-3*u} ${Y+9*u}L${X+6*u} ${Y-2*u}H${X}Z" fill="#ffd60a"/>`;svg.querySelector('#fx').append(g)}
const calm=()=>{svg.querySelector('#fx').innerHTML=''};
function pickAt(ev){
 const hit=ev.target.closest('[data-id]'),r=svg.getScreenCTM().inverse(),x=ev.clientX*r.a+r.e,y=ev.clientY*r.d+r.f,k=ppu(),inEu=x>EUROPE[0]+20&&x<EUROPE[0]+330&&y>EUROPE[1]+20&&y<EUROPE[1]+270;
 if(!zoomed&&k<.8&&inEu)return {zoom:true};
 let best='',bd=zoomed||k>=.8?22:30;for(const id of E.IDS){if(!zoomed&&k<.8&&EURO.includes(id))continue;const [a,b]=at(id),d=Math.hypot(a-x,b-y)*k;if(d<bd){bd=d;best=id}}
 return {id:best||(hit&&hit.dataset.id)||''};
}

/* barometer: stormy on the left, very dry on the right, like the one in the hall */
const DIAL=[['#5b2aa8',20],['#a18fd6',20],['#cfd4d8',20],['#ffe88a',20],['#ffd60a',20]];
function dial(el,p,h){
 if(!el.firstChild){let a=-115,o='';const pt=(d,r)=>[60+Math.sin(d*Math.PI/180)*r,60-Math.cos(d*Math.PI/180)*r].map(v=>v.toFixed(1)).join(' ');
  for(const [c,n] of DIAL){const b=a+n*2.300;o+=`<path d="M${pt(a,47)}A47 47 0 0 1 ${pt(b,47)}L${pt(b,33)}A33 33 0 0 0 ${pt(a,33)}Z" fill="${c}"/>`;a=b}
  for(let i=0;i<=20;i++){const d=-115+i*11.500;o+=`<path d="M${pt(d,50)}L${pt(d,i%4?46:42)}" stroke="${INK}" stroke-width="${i%4?1:2}"/>`}
  el.innerHTML=`<svg viewBox="0 0 120 124" role="img"><circle cx="60" cy="60" r="57" fill="#fff" stroke="${INK}" stroke-width="4"/>${o}<text x="60" y="88" text-anchor="middle" font-family="Cond,sans-serif" font-weight="700" font-size="23" fill="${INK}" class="num"></text><text x="60" y="104" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="600" font-size="13.500" fill="${INK}" class="sky"></text><g class="hand" style="transform-origin:60px 60px"><path d="M60 14L64 62H56Z" fill="${R}"/><path d="M57 60h6v14h-6z" fill="${INK}"/></g><circle cx="60" cy="60" r="5" fill="${INK}"/></svg>`}
 el.querySelector('.hand').style.transform=`rotate(${115-p*2.300}deg)`;el.querySelector('.num').textContent=h;el.querySelector('.sky').textContent=E.sky(p);el.firstChild.setAttribute('aria-label',`Barometer: ${h}, ${E.sky(p)}`);
}

const SKIN={haskell:['#e8b893','#cf9771'],castellane:['#c88c65','#a96f4b'],tolliver:['#f0b89b','#d8957a'],orlenko:['#e9bf9e','#cf9d79'],kurakh:['#e6b794','#c99570'],taranov:['#dca583','#bd8361']};
function face(id){
 const l=CONTENT.LEADERS[id],k=l.look,[a,b]=SKIN[id],us=l.side==='us',c=k.c,suit=us?'#22304a':'#434a3a',dark=us?'#18233a':'#33392c';
 const HB={bob:`<path d="M23 64c-5-36 4-54 27-54s32 18 27 54c-6 4-11 2-12 0V38H35v26c-1 2-6 4-12 0z" fill="${c}"/>`,bun:`<circle cx="50" cy="8" r="9" fill="${c}"/>`}[k.hair]||'';
 const HF={side:'M28 40c-3-20 9-30 24-30 13 0 22 9 20 28-3-7-6-11-9-13-9 5-21 4-27 0-4 4-6 9-8 15z',flat:'M29 36c-3-15 1-25 6-25h30c5 0 9 10 6 25-2-6-4-10-6-12H35c-3 2-5 6-6 12z',back:'M29 38c-2-20 9-29 21-29s23 9 21 29c-4-11-9-17-21-17s-17 6-21 17z',bun:'M29 38c-2-20 9-28 21-28s23 8 21 28c-5-12-13-15-21-15s-16 3-21 15z',bob:'M29 40c0-16 9-26 21-26s21 10 21 26c-9-2-15-7-19-13-5 7-13 11-23 13z',bald:'M28 47c-2-8-1-15 2-18l3 15zM72 47c2-8 1-15-2-18l-3 15z'}[k.hair];
 const mouth={steady:'M43 60.500h14',sly:'M43 61q9 4 14-2',hot:'M42 62q8-5 16 0'}[l.temper],brow=k.brow?'M35 34l10 4M65 34l-10 4':'M36 36q5-3 9 0M55 36q5-3 9 0';
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="${us?'#a9c0fb':'#f7aca4'}"/><circle cx="64" cy="40" r="42" fill="${us?'#c6d5fd':'#fbcac4'}"/>${HB}<path d="M2 100c1-20 18-28 48-28s47 8 48 28z" fill="${suit}"/><path d="M50 72c30 0 47 8 48 28H58z" fill="${dark}"/><path d="M41 58h18v18q-9 9-18 0z" fill="${b}"/>${us&&k.tie?`<path d="M38 73l12 13 12-13 5 5-11 22H44L33 78z" fill="#fff"/><path d="M50 84l5 5-2 11h-6l-2-11z" fill="#d8261c"/>`:us?`<path d="M36 74l14 16 14-16 3 4-14 22h-6L33 78z" fill="#e9eefc"/>`:`<path d="M37 71q13 13 26 0l4 9q-17 14-34 0z" fill="${dark}"/><path d="M50 82v18" stroke="#c9b27a" stroke-width="1.600" stroke-dasharray="2 5" stroke-linecap="round"/>`}
 <g transform="translate(50 0) scale(${k.jaw} 1) translate(-50 0)"><ellipse cx="28.500" cy="43" rx="4" ry="6.500" fill="${b}"/><ellipse cx="71.500" cy="43" rx="4" ry="6.500" fill="${b}"/><path d="M29 38c0-17 9-26 21-26s21 9 21 26c0 19-9 33-21 33S29 57 29 38z" fill="${a}"/><path d="M52 12c11 1 19 10 19 26 0 19-9 33-21 33 9-8 13-18 13-32S59 19 52 12z" fill="${b}" opacity=".75"/><path d="${HF}" fill="${c}"/>
 <circle cx="41" cy="43" r="2.300" fill="${INK}"/><circle cx="59" cy="43" r="2.300" fill="${INK}"/><path d="${brow}" stroke="${k.hair==='bald'?'#4a3a32':c}" stroke-width="${k.brow?3.200:2.200}" fill="none" stroke-linecap="round"/><path d="M50 44l3.500 9h-5" stroke="${b}" stroke-width="2.200" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${k.tache?`<path d="M38 58q5-6 12-2 7-4 12 2-6 3-12 0-6 3-12 0z" fill="${k.hair==='bald'?'#4a3a32':c}"/><path d="M45 64h10" stroke="#8f4a3a" stroke-width="2" stroke-linecap="round"/>`:`<path d="${mouth}" stroke="#8f4a3a" stroke-width="2.400" fill="none" stroke-linecap="round"/>`}${k.specs?`<g fill="#ffffff55" stroke="${INK}" stroke-width="2"><circle cx="41" cy="43.500" r="7.500"/><circle cx="59" cy="43.500" r="7.500"/><path d="M48.500 42q1.500-1.500 3 0" fill="none"/></g>`:''}</g>
 ${k.pearls?Array.from({length:9},(_,i)=>`<circle cx="${36+i*3.500}" cy="${76+Math.sin((i+.5)/9*Math.PI)*7}" r="2.200" fill="#fff"/>`).join(''):''}${Array.from({length:k.medal||0},(_,i)=>`<path d="M${74+i*9} 84h6v5h-6z" fill="#d8261c"/><circle cx="${77+i*9}" cy="93" r="3.600" fill="#ffd60a"/>`).join('')}</svg>`;
}
const rocket='M18 3c4 4 5 9 5 14v7H13v-7c0-5 1-10 5-14z',fins='M13 19l-5 8h5zM23 19l5 8h-5z';
const IC={aid:`<path d="M6 14h24v17H6z"/><path d="M6 14l4-6h16l4 6z" opacity=".6"/><path d="M16 17h4v4h4v4h-4v4h-4v-4h-4v-4h4z" fill="#fff"/>`,covert:'<path d="M18 5c9 0 14 6 15 13-3-2-6-2-8 0-2-2-5-2-7 0-2-2-5-2-7 0-2-2-5-2-8 0C4 11 9 5 18 5z"/><path d="M18 17v11q0 4-4 4t-4-4" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
 base:`<path d="${rocket}"/><path d="${fins}" opacity=".6"/><path d="M5 30h26v3H5z"/>`,unbase:`<g transform="translate(-5 0)"><path d="${rocket}"/><path d="${fins}" opacity=".6"/></g><path d="M29 6v18M24 19l5 6 5-6" fill="none" stroke="currentColor" stroke-width="2.800"/>`,arm:`<path d="${rocket}"/><g transform="translate(-10 7) scale(.9)"><path d="${rocket}" opacity=".6"/></g><g transform="translate(14 7) scale(.9)"><path d="${rocket}" opacity=".6"/></g><path d="M3 31h30v2H3z"/>`,
 cut:'<path d="M7 5l14 17-3 3zM29 5L15 22l3 3z"/><g fill="none" stroke="currentColor" stroke-width="3"><circle cx="11" cy="28" r="4"/><circle cx="25" cy="28" r="4"/></g>',tour:'<path d="M13 6l16-3v20a5 4 0 1 1-3-3.600V10l-10 2v15a5 4 0 1 1-3-3.600z"/>',fleet:'<path d="M3 22h30l-4 8H8z"/><path d="M11 13h11v8H11zM15 6h3v7h-3zM24 16h4v5h-4z"/>',
 strike:'<path d="M21 2L8 20h8l-3 14 15-19h-9z" fill="#ffd60a"/>',call:'<path d="M8 4c3 0 4 5 3.500 8L9 14.500C10 19 16 25 21 27l3-2.500c3-.5 8 .5 8 3.500 0 4-4 6-8 5C13 30 5 21 3.500 11 3 7 5 4 8 4z"/>'};
const icon=k=>`<svg viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">${IC[k]}</svg>`;
base();setView(WORLD);
return {svg,update,zoom,arrow,pulse,storm,calm,pickAt,dial,face,icon,draw,get zoomed(){return zoomed},W,R,VIO,RM,winter(v){winter=v;draw()},select(id){sel=id;draw()}};
})();
