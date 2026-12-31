// Cold Front: the game on screen.
(()=>{
const E=ENGINE,C=CONTENT,G=CHART,$=s=>document.querySelector(s),panel=$('#panel'),bar=$('#bar'),sheet=$('#sheet'),shade=$('#shade');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),wait=ms=>new Promise(r=>setTimeout(r,G.RM?Math.min(ms,30):ms));
let S=null,net=null,saved=null,setup={me:'us',scen:'long',leader:'orlenko'},busy=false,open='',thinking=null,skip=null,offer='',draft='',advice=null;
const foe=()=>E.SIDE[S.me].foe,who=()=>C.LEADERS[S.leader],temper=()=>who().temper,full=()=>`${who().r} ${who().n}`,cap=f=>E.SIDE[f]?.cap||'',when=()=>E.SCEN[S.scen].turns[S.t-1],col=f=>f==='us'?G.W:f==='su'?G.R:G.VIO;
const live=()=>net&&(net.hat.ok||net.cpu.ok),by=a=>a&&a.model?`${a.model} on the ${a.on}`:'';

/* ---------- talking to the Pi ---------- */
async function ask(task,d,o={}){
 const r=await fetch('api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task,d}),signal:o.signal||(o.ms?AbortSignal.timeout(o.ms):undefined)});
 if(!r.ok){let e='no answer';try{e=(await r.json()).error}catch{}throw Error(e)}
 if(/json/.test(r.headers.get('content-type')))return r.json();
 const a={model:r.headers.get('X-Model'),on:r.headers.get('X-Runs-On')},rd=r.body.getReader(),dec=new TextDecoder();let t='';
 for(;;){const {done,value}=await rd.read();if(done)break;t+=dec.decode(value,{stream:true});o.onText?.(t)}
 if(!t.trim())throw Error('empty answer');return {text:t,...a};
}
async function status(){try{net=await(await fetch('api/status')).json()}catch{net=null}document.querySelectorAll('.net').forEach(e=>e.textContent=netText())}
const netText=()=>!net?'The game server isn’t answering.':live()?[net.hat,net.cpu].filter(b=>b.ok).map(b=>`${b.model} on the ${b.label}`).join(', ')+'.':`No local model is reachable, so the game uses its own lines. AI HAT: ${net.hat.error}. Processor: ${net.cpu.error}.`;
let st=0;const save=()=>{clearTimeout(st);st=setTimeout(()=>fetch('api/save',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({app:'cold-front',setup,S,summary:S&&{chapter:`${S.t} of ${S.T}`,when:when(),playing:E.SIDE[S.me].n,against:full(),pressure:E.hpa(S),sky:E.sky(S.p),west:E.score(S,'us'),east:E.score(S,'su'),stage:S.stage}})}).catch(()=>{}),250)};

const tense=p=>p<30?'low':p<55?'moderate':p<78?'high':'extremely high, one step from war',crisis=()=>S.cr&&C.CRISES.find(c=>c.id===S.cr.id);
/* the situation as one side sees it, in words a small model can use */
function scene(f){
 const o=E.SIDE[f].foe,g=E.reach(S,f)-E.reach(S,o),c=crisis(),weak=E.IDS.filter(i=>E.bloc(S,i)===f).sort((a,b)=>E.loyal(S,a,f)-E.loyal(S,b,f))[0],heard=[...S.chat].reverse().find(m=>m.me);
 return `It is ${when()}. ${c?`Tonight's crisis: ${c.x}`:'It is a quiet night.'} Tension is ${tense(S.p)}. You have ${g>1?'more missiles than':g<-1?'fewer missiles than':'about as many missiles as'} ${cap(o)}. ${S.trust>=3?`You are starting to trust ${cap(o)}.`:S.trust<=-3?`You do not trust ${cap(o)} at all.`:''} ${weak?`Your shakiest ally is ${E.name(weak)}.`:''} ${f===foe()&&heard?`The ${E.SIDE[o].adj} leader told you: ${heard.t}`:''}`.replace(/\s+/g,' ').trim();
}
/* the other side chooses while you are still thinking */
function think(){
 const p=E.plans(S,foe(),temper()),o=p.list.map((x,i)=>({x,i})).sort(()=>Math.random()-.5);
 S.theirs={list:o.map(q=>q.x),def:o.findIndex(q=>q.i===p.def),pick:-1,why:'',by:''};decide();
}
function decide(){
 const T=S.theirs;thinking=null;if(!T||T.pick>=0||T.list.length<2)return;
 thinking=ask('rival',{who:full(),land:E.SIDE[foe()].the,trait:who().d,facts:scene(foe()),plans:T.list.map(x=>E.words(S,x))}).then(a=>{if(S&&S.theirs===T&&!T.shut){T.pick=a.pick;T.why=a.why;T.by=by(a);T.ms=a.ms;save()}}).catch(()=>{});
}

/* ---------- what happened, in words ---------- */
function line(x,third){
 const me=S.me,I=f=>!third&&f===me,N=f=>I(f)?'You':cap(f),n=x.n,o=x.f&&E.SIDE[x.f].foe,side=f=>third?`${cap(f)}’s side`:f===me?'your side':'their side',
 turn=x.flip&&x.k!=='left'?x.flip==='none'?` ${n} now stands on its own.`:` ${n} is now on ${side(x.flip)}.`:'';
 if(x.k==='crisis'){const w=x.who,l=w&&E.SIDE[w].foe;return ({
  blink:`Both sides pressed over ${n}, and ${I(l)?'you':cap(l)} blinked first.`,standoff:`Both sides pressed over ${n}, and nobody moved. It isn’t over.`,deal:`Both sides offered a trade over ${n}, and it held.`,fizzle:`Both sides stepped back and left ${n} to sort itself out.`,
  pushed:`${N(w)} pressed over ${n} while ${I(l)?'you':cap(l)} offered a trade, and came away with most of it.`,retreat:`${N(w)} pressed over ${n}, and ${I(l)?'you':cap(l)} stepped back.`,calm:`${N(w)} offered a trade over ${n}, and ${I(l)?'you':cap(l)} stepped back.`}[x.r])+turn}
 if(x.k==='broke')return I(x.f)?'You broke the promise you made on the hotline.':`${cap(x.f)} broke its promise on the hotline.`;
 if(x.k==='left')return `${n} has left ${side(x.f)}.`;
 return ({aid:`${N(x.f)} sent aid to ${n}.`,covert:x.r==='ok'?(I(x.f)?`Your operation in ${n} worked.`:third?`A secret operation by ${cap(x.f)} in ${n} worked.`:`Something shifted in ${n}, and nobody can prove who did it.`):`${I(x.f)?'Your':cap(x.f)+'’s'} operation in ${n} was found out.`,base:`${N(x.f)} stationed missiles in ${n}.`,unbase:`${N(x.f)} brought the missiles home from ${n}.`,arm:`${N(x.f)} built more missiles.`,cut:`${N(x.f)} cut the arsenal.`,tour:I(x.f)?'Your orchestra played abroad. People threw flowers.':`${cap(x.f)} sent a ballet abroad. It was very good.`,fleet:`${N(x.f)} held a naval exercise.`}[x.k])+turn;
}
const told=()=>S.out.map(x=>line(x,true)).join(' ');
function headline(){
 const x=S.out.find(q=>q.k==='crisis'),l=S.out.find(q=>q.k==='left'),f=(t,n)=>t.replace('{n}',n).replace(/^the /,'The ');
 if(x&&['blink','retreat','pushed'].includes(x.r)){const h=C.HEAD[x.r];return {west:f(h[x.who==='us'?'win':'lose'][0],x.n),east:f(h[x.who==='su'?'win':'lose'][1],x.n)}}
 const h=x?C.HEAD[x.r]:l?C.HEAD.left[l.f]:C.HEAD.none,n=x?x.n:l?l.n:'';return {west:f(h[0],n),east:f(h[1],n)};
}

/* ---------- panels ---------- */
const head=(t,x='')=>`<div class="head"><h2 tabindex="-1">${t}</h2><button class="x" data-a="close" aria-label="Close">&times;</button></div>${x}`;
const V={
 title(){
  const l=C.LEADERS[setup.leader],f=E.SIDE[setup.me].foe,sv=saved&&saved.S&&saved.S.stage!=='end';
  return `<div class="pad"><h2 tabindex="-1">Hold your half of the sky</h2><p>Lead the United States or the Soviet Union through the Cold War. Keep your allies, win over the undecided, and don’t let the barometer reach Stormy. The models on your Pi play the other side.</p>
  ${sv?`<button class="go" data-a="carry">Carry on: ${esc(E.SCEN[saved.S.scen].turns[saved.S.t-1])}, as ${cap(saved.S.me)}</button>`:''}
  <div class="sides" role="group" aria-label="Your side">${['us','su'].map(k=>`<button data-a="me:${k}" aria-pressed="${setup.me===k}">${E.SIDE[k].n}</button>`).join('')}</div>
  <p>${setup.me==='us'?'Your allies: Canada, Britain, France, West Germany, Italy, Greece, Turkey and Japan.':'Your allies: East Germany, Poland, Czechoslovakia, Hungary, Romania, Bulgaria, Cuba and North Korea.'}</p>
  <h3>Who is in ${cap(f)}?</h3><div class="faces">${Object.keys(C.LEADERS).filter(k=>C.LEADERS[k].side===f).map(k=>`<button data-a="lead:${k}" aria-pressed="${setup.leader===k}">${G.face(k)}${C.LEADERS[k].n}</button>`).join('')}</div><p>${l.d}</p>
  <h3>When?</h3><div class="scen">${Object.entries(E.SCEN).map(([k,s])=>`<button data-a="scen:${k}" aria-pressed="${setup.scen===k}"><b>${s.n}</b><i>${s.when}</i><span>${s.d}</span></button>`).join('')}</div>
  <button class="${sv?'dark':'go'}" data-a="begin">Start a new game</button>${how()}<p class="by">Playing against: <span class="net">${esc(netText())}</span></p><p class="by">The countries are real. The leaders, newspapers and crises are invented.</p></div>`;
 },
 orders(){
  const c=crisis(),m=S.mine,d=S.deal,note=!d?'':d.k==='calm'&&d.ok?`${who().n} has promised to trade tonight. So have you.`:d.k==='threat'?d.ok?`${cap(foe())} means to step back.`:`${cap(foe())} is angry about your warning.`:'';
  return `${c?`<div class="storm"><div class="pad"><h2 tabindex="-1">${c.t}</h2><p>${S.cr.fresh?c.x:`Neither side moved last time. ${c.x}`}</p><div class="three" role="group" aria-label="Your answer">${[['press','Press','Win more, risk more'],['trade','Trade','Best if they do too'],['back','Step back','Safe, and a little sad']].map(([k,t,x])=>`<button data-a="stance:${k}" aria-pressed="${m.stance===k}">${t}<small>${x}</small></button>`).join('')}</div>${note?`<p><b>${note}</b></p>`:''}</div></div>`:`<div class="storm"><div class="pad"><h2 tabindex="-1">A quiet night</h2></div></div>`}
  <div class="pad" style="--mine:${col(S.me)}"><h3>Your two orders</h3><ul class="slots">${[0,1].map(i=>{const o=m.orders[i];return o?`<li class="on"><span><b>${E.ORDER[o.k].t}</b>${E.name(o.id)}</span><button data-a="drop:${i}" aria-label="Remove ${E.ORDER[o.k].t}, ${E.name(o.id)}">&times;</button></li>`:`<li><span>Tap a country on the chart</span></li>`}).join('')}</ul>
  <details><summary>All countries, from shaky to solid</summary><ul style="list-style:none;padding:0">${[S.me,...E.IDS.slice().sort((a,b)=>rank(a)-rank(b))].map(id=>`<li><button class="link" data-a="land:${id}">${E.name(id)}</button> ${id===S.me?'your own arsenal':mood(id)}</li>`).join('')}</ul></details></div>`;
 },
 done(){
  const T=S.theirs,x=S.out.find(q=>q.k==='crisis'),t=x?{blink:x.who===S.me?'They blinked':'You blinked',standoff:'Nobody moved',deal:'A deal',fizzle:'It blew over',pushed:x.who===S.me?'You got your way':'They got their way',retreat:x.who===S.me?'They stepped back':'You stepped back',calm:'Settled quietly'}[x.r]:'A quiet night';
  return `<div class="pad"><h2 tabindex="-1">${t}</h2><ul class="steps">${S.out.map(x=>`<li style="--c:${stepCol(x)}">${line(x)}</li>`).join('')}</ul></div>
  ${T.why||T.by?`<div class="soft"><div class="pad"><div class="leader">${G.face(S.leader)}<div><h3>Intercepted in ${cap(foe())}</h3><p>${T.why?`“${esc(T.why)}”`:'The note is unreadable. The decision was clear enough.'}</p></div></div><p class="by">Decided by ${esc(T.by)}${T.ms?` in ${(T.ms/1000).toFixed(1)} seconds`:''}.</p></div></div>`:''}
  <div class="pad"><h3>In the papers</h3><div class="papers" id="papers">${paper()}</div><p class="by" id="paperby">${S.news&&S.news.by?`Written by ${esc(S.news.by)}.`:''}</p></div>`;
 },
 alarm(){
  const a=S.alarm,x=a.real?C.REAL:C.ALARMS.find(q=>q.id===a.id),n=s=>s.replaceAll('{n}',a.n),left=2-a.asked.length;
  const say={radar:x.radar,sky:x.sky,phone:C.NIGHTCALL[temper()][a.real?1:0]};
  return `<div class="ink"><div class="pad"><h2 tabindex="-1">Wake up. It’s 03:10.</h2><p>${n(x.x)}</p><p>${left===2?'There’s time for two questions.':left?'There’s time for one more.':'There’s no more time. Decide.'}</p>
  <div class="three ask">${[['radar','Ask the radar crew'],['sky','Ask the forecaster'],['phone',`Ring ${cap(foe())}`]].map(([k,t])=>`<button data-a="q:${k}" ${left&&!a.asked.includes(k)?'':'disabled'}>${t}</button>`).join('')}</div>${a.asked.map(k=>`<p class="say" style="color:#101820">${n(say[k])}</p>`).join('')}
  <div class="row"><button class="go" data-a="hold">Wait</button><button class="plain" data-a="launch">Launch</button></div></div></div>`;
 },
 reveal(){const x=C.ALARMS.find(q=>q.id===S.alarm.id);return `<div class="pad"><h2 tabindex="-1">${x.was}</h2><p>You waited. Almost nobody will ever know there was a decision to make.</p></div><div class="soft"><div class="pad"><h3>This really happened</h3><p>${x.fact}</p></div></div>`},
 war(){
  const w=S.war,f=foe(),m=w.m[S.me];
  return `<div class="ink"><div class="pad"><h2 tabindex="-1">${w.wave?`After wave ${w.wave}`:w.by===S.me?'You struck first':w.by?`${cap(f)} struck first`:'The needle went off the dial'}</h2><p>${S.said||(w.by?'':'Nobody can say who started it. Missiles are being readied in both capitals.')}</p>${bars()}
  <p>You have ${m} missile${m===1?'':'s'} left. ${cap(f)} has ${w.m[f]}.</p>
  <div class="three"><button data-a="fire:forces" ${m?'':'disabled'}>Their missiles<small>So fewer come back</small></button><button data-a="fire:cities" ${m?'':'disabled'}>Their cities<small>They’ll do the same</small></button><button data-a="fire:hold">Hold fire<small>And hope it’s noticed</small></button></div>
  <button class="go" data-a="ring" ${w.called===w.wave+1?'disabled':''}>Ring ${cap(f)}: stop this</button></div></div>`;
 },
 end(){
  const v=E.verdict(S),[t,d]=C.ENDS[v],w=S.war,a=E.score(S,'us'),b=E.score(S,'su'),q=S.wrong&&C.ALARMS.find(x=>x.id===S.wrong);
  return `<div class="${w?'ink':'storm'}"><div class="pad"><h2 tabindex="-1">${t}</h2><p>${d}</p>${q?`<p><b>${q.was}</b> Nobody had launched anything. You did.</p>`:''}${w?`${bars()}<p>The cold and hunger afterwards took ${Math.round(w.winter*100)} in every 100, even in countries that never owned a missile.</p>`:''}</div></div>
  <div class="pad"><h3>The pressure, chapter by chapter</h3><svg id="graph" role="img" aria-label="Pressure through the game"></svg>${w?'':`<p><b>West ${a}, East ${b}.</b> You played ${E.SIDE[S.me].the}. ${cap(foe())} ${S.trust>=4?'trusts you':S.trust>=0?'is still wary of you':'doesn’t trust you'}.</p>`}</div>
  <div class="soft"><div class="pad"><h3>How the history books tell it</h3><p id="hist">${S.hist?esc(S.hist):'<span class="wait dots">A historian is writing</span>'}</p><p class="by" id="histby">${S.histBy?`Written by ${esc(S.histBy)}.`:''}</p></div></div>`;
 }};
const rank=id=>{const b=E.bloc(S,id);return b===S.me?E.loyal(S,id,S.me):b?200-Math.abs(S.L[id])*.5:100+Math.abs(S.L[id])};
const mood=id=>{const b=E.bloc(S,id),l=Math.abs(Math.round(S.L[id]));return (b===S.me?`with you, ${l<45?'but only just':l<62?'fairly firm':'solid'}`:b?`with ${cap(b)}, ${l<45?'but only just':l<62?'fairly firm':'solid'}`:l<6?'undecided':`undecided, leaning to ${cap(S.L[id]>0?'us':'su')}`)+(S.base[id]?`, missiles from ${cap(S.base[id])}`:'')};
const stepCol=x=>x.k==='crisis'?(x.who?col(x.who):G.VIO):x.k==='left'?'#101820':col(x.f);
const how=()=>`<details><summary>How it works</summary><ul><li>Each chapter brings one crisis. Press, trade or step back. ${cap(E.SIDE[(S||setup).me].foe)} chooses at the same moment.</li><li>You also give two orders. Tap a country to send aid, run a covert operation or station missiles. Tap your own country for your arsenal and your orchestra.</li><li>Pressure falls when things get loud. At the bottom of the dial, there’s war.</li><li>Ring the other leader and say what you like. A decent tone helps, and so does keeping your word.</li><li>Allies drift if you neglect them. Below 35 out of 100, they leave.</li><li>The best ending is calm weather and some trust. The next best is a bigger share of the chart.</li></ul></details>`;
const paper=()=>{const n=S.news||{};return [['us','west'],['su','east']].map(([f,k])=>`<article><h4>${C.PAPER[f]}</h4><p>${n[k]?esc(n[k]):'<span class="wait dots">Setting the type</span>'}</p></article>`).join('')};
const bars=()=>{const w=S.war,e=w.end||{us:w.alive.us,su:w.alive.su},r=[['United States','us',G.W==='#0b46c9'?'#7ea2f7':G.W],['Soviet Union','su','#ff8a7f']];if(w.end){r[0][0]='The West';r[1][0]='The East';r.push(['Everyone else','rest','#ffd60a'])}return `<div class="bars">${r.map(([n,k,c])=>`<div>${n}<span><i style="width:${e[k]}%;--c:${c}"></i></span><em>${Math.round(e[k])}%</em></div>`).join('')}</div>`};

function graph(){
 const g=$('#graph');if(!g)return;const w=g.clientWidth,h=150,P=[E.SCEN[S.scen].p,...S.log.map(x=>x.p),...(S.war?[100]:[])],n=Math.max(1,P.length-1),X=i=>44+i*(w-58)/n,Y=p=>12+p*(h-40)/100,l=P.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
 g.innerHTML=`<rect x="44" y="${Y(80)}" width="${w-58}" height="${Y(100)-Y(80)}" fill="${G.VIO}" opacity=".16"/>${[0,50,100].map(p=>`<path d="M44 ${Y(p)}H${w-14}" stroke="#b7c4cd"/><text x="38" y="${Y(p)+4}" text-anchor="end" fill="#4a5760">${1040-.8*p}</text>`).join('')}<path d="${l}" fill="none" stroke="#101820" stroke-width="3" stroke-linejoin="round"/>${P.map((p,i)=>i?`<circle cx="${X(i)}" cy="${Y(p)}" r="4" fill="${p>=80?G.VIO:'#101820'}"/>`:'').join('')}<text x="44" y="${h-6}" fill="#4a5760">${esc(E.SCEN[S.scen].turns[0].replace(' 1962',''))}</text><text x="${w-14}" y="${h-6}" text-anchor="end" fill="#4a5760">${esc(E.SCEN[S.scen].turns[Math.max(0,S.log.length-1)].replace(' 1962',''))}</text><text x="${w-20}" y="${Y(80)+15}" text-anchor="end" fill="${G.VIO}">Stormy</text>`;
}
function top(p){
 const s=S||{p:26};G.dial($('#dial'),p===undefined?s.p:p,E.hpa({p:p===undefined?s.p:p}));$('#dial').hidden=!S;
 $('#score').innerHTML=S?`<i>${E.score(S,'us')}</i> <b>${E.score(S,'su')}</b><small>West, East</small>`:'';$('#when').textContent=S?`${when()}`:'';
}
function show(focus=true){
 const k=S?S.stage:'title';panel.innerHTML=V[k]();top();G.winter(S&&S.war&&k==='end'?Math.min(1,.35+S.war.winter):0);G.update(S,{sel:open});
 const go=(a,t,o='')=>`<button class="go" data-a="${a}" ${o}>${t}</button>`;bar.style.gridTemplateColumns='';
 if(k==='orders')bar.innerHTML=`<button data-a="ring">Ring ${cap(foe())}</button><button data-a="advice">Forecaster</button>${go('end','End the night',S.cr&&!S.mine.stance?'disabled':'')}`;
 else{bar.style.gridTemplateColumns='1fr';bar.innerHTML=k==='done'?go('next',`On to ${E.SCEN[S.scen].turns[S.t]}`):k==='reveal'?go('bed','Go back to bed'):k==='end'?go('again','Play again'):''}
 if(k==='end')graph();if(focus){scrollTo({top:0});panel.scrollTop=0;panel.querySelector('h2')?.focus({preventScroll:true})}if(S)save();
}

/* ---------- sheets ---------- */
function sheetOn(html,k){open=k||'';sheet.innerHTML=`<div class="pad" style="--mine:${S?col(S.me):''}">${html}</div>`;sheet.hidden=shade.hidden=false;sheet.scrollTop=0;sheet.querySelector('h2')?.focus({preventScroll:true})}
function closeSheet(){sheet.hidden=shade.hidden=true;open='';G.select('')}
function land(id){
 if(!S||busy||S.stage!=='orders')return;
 const me=S.me,f=foe(),opt=(k,x,dis)=>{const on=S.mine.orders.some(o=>o.k===k&&o.id===id);return `<button data-a="order:${k}:${id}" ${dis&&!on?'disabled':''}>${G.icon(k)}<b>${on?'Cancel: ':''}${E.ORDER[k].t}</b><span>${E.ORDER[k].d}</span></button>`},fullUp=S.mine.orders.filter(o=>o.id!==id||id===me).length>1;
 let h='';
 if(id===f)h=head(E.SIDE[f].n,`<div class="leader">${G.face(S.leader)}<div><b>${full()}</b><p>${who().d}</p></div></div><p>Their reach is ${E.reach(S,f)}, yours is ${E.reach(S,me)}. ${S.trust>=4?'There’s real trust between you.':S.trust>=1?'There’s a little trust between you.':S.trust>=-2?'You’re wary of each other.':'Neither of you believes a word the other says.'}</p><div class="opts"><button data-a="ring">${G.icon('call')}<b>Ring ${cap(f)}</b><span>Talk, make an offer, or give a warning.</span></button><button class="red" data-a="sure">${G.icon('strike')}<b>Strike first</b><span>Start a nuclear war. There’s no undo.</span></button></div>`);
 else if(id===me)h=head(E.SIDE[me].n,`<p>Your arsenal is ${S.arms[me]} out of 10. With missiles abroad, your reach is ${E.reach(S,me)}. Theirs is ${E.reach(S,f)}. When both sides press, the one with less reach is more likely to blink.</p><div class="opts">${E.orders(S,me,me).map(k=>opt(k,'',fullUp)).join('')}</div>`);
 else{const b=E.bloc(S,id),l=S.L[id];h=head(E.name(id),`<div class="lean" role="img" aria-label="${mood(id)}"><i style="left:${50-l/2}%"></i></div><div class="ends"><span>Washington</span><span>Moscow</span></div><p>${mood(id).replace(/^./,c=>c.toUpperCase())}. Worth ${E.LAND[id][1]} on the chart.</p><p id="amb"><button class="chip" data-a="amb:${id}">Ask the ambassador</button></p><div class="opts">${E.orders(S,me,id).map(k=>opt(k,'',fullUp)).join('')}</div>`)}
 if(fullUp&&!S.mine.orders.some(o=>o.id===id))h+='<p><b>You already have two orders.</b> Remove one to give another.</p>';
 sheetOn(h,id);G.select(id);G.pulse(id,col(id===me||id===f?id:E.bloc(S,id)));
}
async function ambassador(id){
 const b=E.bloc(S,id),l=E.loyal(S,id,S.me),el=$('#amb'),own=b===S.me,facts=`${own?`Your country is an ally of ${cap(S.me)}, and ${l<45?'close to leaving':l<62?'fairly loyal but tired':'very loyal'}.`:b?`Your country belongs to the other side, with ${cap(b)}, but you talk in private.`:`Your country has not chosen a side${Math.abs(l)>9?` but leans to ${cap(S.L[id]>0?'us':'su')}`:''}.`} ${S.base[id]?`${cap(S.base[id])} keeps missiles in your country, and people are nervous.`:''} ${S.cr&&S.cr.at===id?`Tonight's crisis is about your country: ${crisis().x}`:''} Tension is ${tense(S.p)}.`;
 el.innerHTML='<span class="wait dots">The ambassador puts down a coffee</span>';let r;
 try{if(!live())throw 0;r=await ask('ally',{land:E.name(id),adj:E.SIDE[S.me].adj,facts},{ms:60e3,onText:t=>{if(open===id&&$('#amb'))$('#amb').innerHTML=`<span class="say">${esc(t)}</span>`}})}
 catch{const k=S.base[id]&&own?'base':own?(l<45?'low':l<62?'mid':'high'):b?'foe':'open';r={text:E.pick(C.ALLY[k])}}
 if(open===id&&$('#amb'))$('#amb').innerHTML=`<span class="say" style="display:block">${esc(r.text)}</span>${r.model?`<span class="by">${esc(by(r))}</span>`:''}`;
}
function hotline(){
 const f=foe(),war=S.stage==='war',max=3,left=war?(S.war.called===S.war.wave+1?0:1):max-(S.calls||0),now=S.chat.filter(m=>m.t0===S.t),done=S.deal&&S.deal.k;
 if(!now.length){S.chat.push({t0:S.t,t:war?'':E.pick(C.SAY[temper()].hello)});if(war)S.chat.pop()}
 if(war)offer='truce';else if(offer==='truce'||done)offer='';
 sheetOn(`<div class="head"><div class="leader" style="flex:1">${G.face(S.leader)}<div><h2 tabindex="-1" style="font-size:25px">${who().n}</h2><p>${who().d}</p></div></div><button class="x" data-a="close" aria-label="Hang up">&times;</button></div>
 <div id="talk" style="display:grid;gap:8px">${S.chat.filter(m=>m.t0===S.t).map(bubble).join('')}</div>
 ${left>0?`<div class="offers" role="group" aria-label="Add an offer">${Object.entries(E.OFFER).filter(([k,o])=>war?k==='truce':k!=='truce'&&!done&&o.on(S)).map(([k,o])=>`<button data-a="offer:${k}" aria-pressed="${offer===k}" title="${o.d}">${o.t}</button>`).join('')}</div><p id="offd" class="by">${offer?E.OFFER[offer].d:done||war?'':'Add an offer, or just talk.'}</p>
 <form id="say"><textarea id="msg" rows="2" maxlength="280" aria-label="Your message" placeholder="Say it in your own words">${esc(draft)}</textarea><button class="go">Send</button></form>`:`<p><b>The line is closed for tonight.</b></p>`}`,'ring');
}
const bubble=m=>`<p class="say ${m.me?'me':''}">${m.t?esc(m.t):`<span class="wait dots">${esc(who().n)} is thinking</span>`}</p>${m.note?`<p class="by"><b>${esc(m.note)}</b>${m.by?` ${esc(m.by)}`:''}</p>`:m.by?`<p class="by">${esc(m.by)}</p>`:''}`;
const DEFAULT={calm:'Let’s both step back tonight. No speeches.',arms:'I’ll cut mine if you cut yours.',bases:'Take yours home and I’ll take mine home.',threat:'Step back tonight. I won’t ask twice.',truce:'Stop. Please. We can both still stop.'};
async function sayIt(text){
 if(busy)return;const k=offer,msg=(text.trim()||DEFAULT[k]||'').slice(0,280);if(!msg)return;busy=true;draft='';const t0=S.t,mine={t0,me:1,t:msg},his={t0,t:''},past=S.chat.filter(m=>m.t0===t0&&m.t).slice(-4).map(m=>`${m.me?'They':'You'}: ${m.t}`).join('\n');
 S.chat.push(mine,his);if(S.chat.length>24)S.chat.splice(0,S.chat.length-24);$('#say').hidden=true;document.querySelector('.offers').hidden=true;$('#offd').hidden=true;const paint=()=>{const e=$('#talk');if(e){e.innerHTML=S.chat.filter(m=>m.t0===t0).map(bubble).join('');sheet.scrollTop=1e5}};paint();
 let tn=E.tone(msg);if(!tn&&net&&net.hat.ok)try{tn=(await ask('tone',{msg},{ms:9e3})).tone}catch{}
 const r=E.answer(S,k,tn,temper()),o=k&&E.OFFER[k];if(S.stage==='war')S.war.called=S.war.wave+1;
 if(k==='calm'&&r.ok)S.mine.stance='trade';
 his.note=!k?tn<0?'That landed badly. Trust is down.':tn>0?'That was well received.':'':k==='threat'?r.ok?'They’ll step back tonight.':'They won’t step back.':r.ok?({calm:'Agreed: you’ll both trade tonight.',arms:'Agreed: both arsenals are one level smaller.',bases:`Agreed: missiles leave ${E.name(S.deal.x||'us')} and ${E.name(S.deal.y||'su')}.`,truce:'They’ve agreed to stop.'}[k]):'They refused.';
 top();G.update(S,{sel:open});
 const verdict=!k?tn<0?'They were rude to you. React to that. Promise nothing.':'They made no formal offer. React to what they said. Promise nothing.':k==='threat'?r.ok?'This is a threat, and it worries you. Say, without warmth, that you will step back tonight.':'This is a threat, and it makes you angry. Say that you will not step back.':`They offer this: ${o.t}. ${o.d} ${r.ok?'You accept the offer. Say yes clearly.':'You refuse the offer. Say no clearly and give a reason.'}`;
 try{if(!live())throw 0;const a=await ask('hotline',{who:who().n,role:who().r,land:E.SIDE[foe()].the,adj:E.SIDE[S.me].adj,trait:who().d,voice:C.VOICE[temper()],facts:scene(foe()).replace(/ The \w+ leader told you:.*$/,''),past,msg,verdict},{ms:300e3,onText:t=>{his.t=t;paint()}});his.t=a.text;his.by=by(a)}
 catch{his.t=his.t||E.pick(C.SAY[temper()][k==='threat'?r.ok?'bow':'hurt':k?r.ok?'yes':'no':tn<0?'hurt':'talk'])}
 busy=false;if(!S||S.t!==t0)return;offer='';save();
 if(S.stage==='war'&&r.ok){paint();await wait(2600);closeSheet();E.warEnd(S);return finish()}
 if(open==='ring')hotline();if(S.stage==='orders'){const y=scrollY;show(false);scrollTo(0,y)}
}
async function adviceSheet(){
 const f=E.facts(S),key=S.t+'/'+S.p+'/'+S.mine.stance;sheetOn(`${head('The duty forecaster')}<p id="adv" class="say">${advice&&advice.key===key?esc(advice.text):'<span class="wait dots">Looking out of the window</span>'}</p><p class="by" id="advby">${advice&&advice.key===key?esc(advice.by):''}</p><h3>What the instruments say</h3><ul class="steps">${f.map(x=>`<li style="--c:${G.VIO}">${x}</li>`).join('')}</ul>`,'adv');
 if(advice&&advice.key===key)return;let r;
 try{if(!live())throw 0;r=await ask('adviser',{cap:cap(S.me),facts:f.map(x=>'- '+x).join('\n')+(S.cr?`\n- Tonight's crisis: ${crisis().x}`:'')},{ms:300e3,onText:t=>{if(open==='adv')$('#adv').textContent=t}})}catch{r={text:f.slice(0,2).join(' ')||'Fair skies, for once. Do something kind while it lasts.'}}
 advice={key,text:r.text,by:by(r)};if(open==='adv'){$('#adv').textContent=r.text;$('#advby').textContent=advice.by}
}
const menu=()=>sheetOn(`${head('Menu')}<div class="row">${S?'<button class="dark" data-a="quit">Leave this game</button>':''}<button class="plain" data-a="sound">${snd.on?'Sound is on':'Sound is off'}</button></div>${how()}<h3>Models on your Pi</h3><p class="net">${esc(netText())}</p><button class="plain" data-a="recheck">Check again</button><h3>The true stories</h3><p>The false alarms are all based on real ones. PBS NOVA and the National Security Archive have written about most of them.</p>`,'menu');

/* ---------- a turn ---------- */
async function endNight(){
 if(busy||(S.cr&&!S.mine.stance))return;busy=true;closeSheet();const T=S.theirs;
 if(T.pick<0&&thinking&&live()){
  panel.innerHTML=`<div class="storm"><div class="pad"><h2 tabindex="-1">${cap(foe())} is still deciding<span class="dots"></span></h2><p>Your orders are sealed. ${who().n} is choosing between ${T.list.length} plans.</p></div></div>`;bar.style.gridTemplateColumns='1fr';bar.innerHTML='<button class="go" data-a="skip">Don’t wait</button>';scrollTo({top:0});
  await Promise.race([thinking,new Promise(r=>{skip=r;setTimeout(r,25e3)})]);skip=null;
 }
 T.shut=true;if(T.pick<0)T.pick=T.def;const plan=E.bend(S,T.list[T.pick],temper()),was={...S.L},p0=S.p,out=E.resolve(S,S.mine,plan);S.out=out;
 bar.innerHTML='';panel.innerHTML=`<div class="pad"><h2 tabindex="-1">Overnight</h2><ul class="steps" id="steps"></ul></div>`;if(innerWidth<900)scrollTo({top:0});let L=was;top(p0);snd.set(p0);
 for(const x of out){
  const c=stepCol(x),id=x.id;if(['aid','covert','base','unbase'].includes(x.k))G.arrow(x.f,id,col(x.f),{delay:0});else if(['arm','cut','tour','fleet'].includes(x.k))G.pulse(x.f,col(x.f));else if(E.LAND[id])G.pulse(id,c);
  await wait(650);if(E.LAND[id])L={...L,[id]:S.L[id]};G.update({...S,cr:x.k==='crisis'?S.cr:S.cr||{at:id||'pole',round:1}},{L});G.dial($('#dial'),x.p,E.hpa({p:x.p}));$('#steps').insertAdjacentHTML('beforeend',`<li class="new" style="--c:${c}">${line(x)}</li>`);snd.set(x.p);await wait(900);
 }
 await wait(500);busy=false;
 if(S.stage==='war'){E.warStart(S,'');S.said='';snd.bell();return show()}
 if(S.stage==='end')return finish();
 show();press();
}
function press(){
 if(S.news&&S.news.west)return;const t=S.t,put=n=>{if(!S||S.t!==t)return;S.news=n;const e=$('#papers');if(e){e.innerHTML=paper();$('#paperby').textContent=n.by?`Written by ${n.by}.`:''}save()};
 if(!live())return put(headline());ask('press',{facts:told()},{ms:75e3}).then(a=>put({west:a.west,east:a.east,by:by(a)})).catch(()=>put(headline()));
}
function next(){const a=E.alarm(S,temper(),C.ALARMS);if(a){snd.bell();return show()}begin()}
function begin(){E.next(S,C.CRISES);advice=null;offer='';draft='';think();show()}
async function wave(a){
 if(busy)return;busy=true;closeSheet();const f=foe(),b=E.warFoe(S,temper(),a),r=E.warWave(S,a,b);bar.innerHTML='';
 panel.innerHTML=`<div class="ink"><div class="pad"><h2 tabindex="-1">Wave ${S.war.wave}</h2><p>${r.n[S.me]?`You launched ${r.n[S.me]}.`:'You held your fire.'} ${r.n[f]?`${cap(f)} launched ${r.n[f]}.`:`${cap(f)} held its fire.`}</p></div></div>`;if(innerWidth<900)scrollTo({top:0});
 let i=0;for(const h of r.out)for(let k=0;k<(h.to==='us'||h.to==='su'?3:1);k++,i++){G.arrow(h.from,h.to,col(h.from),{bend:(i%2?-1:1)*(.1+k*.13),delay:i*170,width:4,life:2000});setTimeout(()=>{if(S&&S.war){G.storm(h.to);snd.thud()}},G.RM?0:i*170+950)}
 await wait(i*170+2300);G.update(S);S.said=r.n.us+r.n.su?`${r.n[S.me]?`You launched ${r.n[S.me]}, at their ${a==='cities'?'cities':'missiles'}.`:'You held your fire.'} ${r.n[f]?`${cap(f)} launched ${r.n[f]}, at your ${b==='cities'?'cities':'missiles'}.`:`${cap(f)} held its fire.`}`:'Nobody fired. For a moment it was very quiet.';busy=false;
 if(E.warOver(S)||(!r.n.us&&!r.n.su&&S.war.wave>1)){E.warEnd(S);return finish()}show();
}
function finish(){
 S.stage='end';closeSheet();G.calm();snd.set(0);show();if(S.hist)return;const s=S,v=E.verdict(S),ev=S.log.map(l=>`${l.when}: ${l.out.filter(x=>x.k==='crisis'||x.k==='left'||x.flip).slice(0,2).map(x=>line(x,true)).join(' ')||'a quiet spell.'}`);
 const end=S.war?`${S.wrong?`A false alarm was mistaken for an attack, and ${cap(S.me)} launched. `:''}A nuclear war, then a long winter. About ${Math.round(S.war.end.us)} in 100 survived in the West and ${Math.round(S.war.end.su)} in 100 in the East.`:`No war. The West finished with ${E.score(S,'us')} points of influence and the East with ${E.score(S,'su')}. The tension at the end was ${tense(S.p)}.`;
 const put=(t,b)=>{if(S!==s)return;S.hist=t;S.histBy=b;if($('#hist')){$('#hist').textContent=t;$('#histby').textContent=b?`Written by ${b}.`:''}save()};
 const plain=()=>put([...ev.slice(-3),end].join(' '),'');if(!live())return plain();
 ask('history',{facts:ev.slice(-9).join('\n'),end},{ms:400e3,onText:t=>{if(S===s&&$('#hist'))$('#hist').textContent=t}}).then(a=>put(a.text,by(a))).catch(plain);
}

/* ---------- sound: wind that rises as the pressure falls, made on the spot ---------- */
const snd=(()=>{let ac,w,g,f,on=false,p=30;const tone=(h,d,v,at=0,ty='triangle')=>{if(!on)return;const t=ac.currentTime+at,o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.value=h;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.01);a.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d+.05)};
 const set=x=>{p=x;if(!on)return;g.gain.setTargetAtTime(.015+p*.0011,ac.currentTime,1.200);f.frequency.setTargetAtTime(240+p*9,ac.currentTime,1.200)};
 return {get on(){return on},set,toggle(){on=!on;if(on){if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*4,u=ac.createBuffer(1,n,ac.sampleRate),c=u.getChannelData(0);let q=0;for(let i=0;i<n;i++){q=q*.97+(Math.random()*2-1)*.03;c[i]=q*6}w=ac.createBufferSource();w.buffer=u;w.loop=true;f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=.8;g=ac.createGain();g.gain.value=0;const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.13;lg.gain.value=120;l.connect(lg).connect(f.frequency);l.start();w.connect(f).connect(g).connect(ac.destination);w.start()}ac.resume();set(S?S.p:20)}else g.gain.setTargetAtTime(0,ac.currentTime,.2)},
 bell(){for(let i=0;i<6;i++)tone(i%2?830:990,.45,.1,i*.2)},ring(){for(let i=0;i<10;i++)tone(i%2?430:520,.06,.05,i*.06,'square')},thud(){tone(52,.9,.3,0,'sine')}}})();

/* ---------- wiring ---------- */
const DO={
 me(k){setup.me=k;setup.leader=Object.keys(C.LEADERS).find(l=>C.LEADERS[l].side===E.SIDE[k].foe);keep(`me:${k}`)},lead(k){setup.leader=k;keep(`lead:${k}`)},scen(k){setup.scen=k;keep(`scen:${k}`)},
 begin(){S=E.fresh(setup,C.CRISES);G.calm();advice=null;think();show()},
 carry(){S=saved.S;setup=saved.setup||setup;show();if(S.stage==='orders'){if(S.theirs&&S.theirs.pick<0)decide();else if(!S.theirs)think()}if(S.stage==='done')press();if(S.stage==='end'&&!S.hist)finish()},
 stance(k){S.mine.stance=S.mine.stance===k?'':k;const y=scrollY,z=panel.scrollTop;show(false);scrollTo(0,y);panel.scrollTop=z;panel.querySelector(`[data-a="stance:${k}"]`)?.focus({preventScroll:true})},
 drop(i){S.mine.orders.splice(i,1);keepS()},land(id){land(id)},
 order(k,id){const o=S.mine.orders,i=o.findIndex(x=>x.k===k&&x.id===id);if(i>=0)o.splice(i,1);else{if(id!==S.me){const j=o.findIndex(x=>x.id===id);if(j>=0)o.splice(j,1)}else if(k==='arm'||k==='cut'){const j=o.findIndex(x=>x.id===id&&(x.k==='arm'||x.k==='cut'));if(j>=0)o.splice(j,1)}if(o.length<2)o.push({k,id})}closeSheet();keepS()},
 close(){closeSheet()},ring(){if(!busy){snd.ring();hotline()}},advice(){if(!busy)adviceSheet()},amb(id){ambassador(id)},offer(k){draft=$('#msg').value;offer=offer===k?(S.stage==='war'?k:''):k;hotline();$('#msg').focus({preventScroll:true})},
 sure(){sheetOn(`${head('Strike first?')}<p>Every missile they have left will come back the other way. Nobody has ever won one of these.</p><div class="row"><button class="go" data-a="close">Put the key away</button><button class="dark" data-a="strike">Turn the key</button></div>`,'sure')},
 strike(){closeSheet();E.warStart(S,S.me);S.said='The keys are turned. Pick the targets.';show()},end(){endNight()},skip(){skip?.()},next(){if(!busy)next()},
 q(k){S.alarm.asked.push(k);show(false)},hold(){if(S.alarm.real){E.warStart(S,foe());S.said='It was real.';return wave('hold')}S.p=E.clamp(S.p-3,0,100);S.stage='reveal';show()},launch(){if(!S.alarm.real)S.wrong=S.alarm.id;E.warStart(S,S.alarm.real?foe():S.me);S.said=S.alarm.real?'It was real. Yours are ready too.':'The keys are turned. Pick the targets.';show()},
 bed(){begin()},fire(k){wave(k)},again(){S=null;saved=null;G.calm();show()},quit(){saved={S,setup};S=null;closeSheet();G.calm();show()},sound(){snd.toggle();menu()},recheck(){status()},zoom(){}};
const keep=a=>{const y=scrollY,z=panel.scrollTop;show(false);scrollTo(0,y);panel.scrollTop=z;panel.querySelector(`[data-a="${a}"]`)?.focus({preventScroll:true})},keepS=()=>{const y=scrollY,z=panel.scrollTop;show(false);scrollTo(0,y);panel.scrollTop=z};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled)return;const [a,...v]=t.dataset.a.split(':');if(busy&&!['skip','close','menu'].includes(a))return;DO[a]?.(...v)});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='say')sayIt($('#msg').value)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden)closeSheet();if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='msg'){e.preventDefault();sayIt(e.target.value)}});
shade.addEventListener('click',closeSheet);$('#menu').addEventListener('click',menu);$('#zoom').addEventListener('click',()=>G.zoom(!G.zoomed));
G.svg.addEventListener('click',e=>{if(busy)return;const r=G.pickAt(e);if(r.zoom)return G.zoom(true);if(r.id&&S)land(r.id)});
let rt=0;const ro=new ResizeObserver(()=>{clearTimeout(rt);rt=setTimeout(()=>{G.draw();if(S&&S.stage==='end')graph()},60)});ro.observe(G.svg);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!live())status()});
(async()=>{await Promise.all([status(),fetch('api/save').then(r=>r.json()).then(d=>{saved=d&&d.S&&d.S.v===1?d:null;if(d&&d.setup)setup=d.setup}).catch(()=>{})]);show(false);document.fonts?.ready.then(()=>G.draw())})();
})();
