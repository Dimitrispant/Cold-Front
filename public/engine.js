// Cold Front: the rules. Runs in the browser and in Node, and only touches the state it is given.
const ENGINE=(()=>{
const SIDE={us:{n:'United States',the:'the United States',cap:'Washington',adj:'American',foe:'su',s:1},su:{n:'Soviet Union',the:'the Soviet Union',cap:'Moscow',adj:'Soviet',foe:'us',s:-1}};
// id: name, weight, lean at the start (+ West, - East), and 1 if missiles there sit on the other side's doorstep
const LAND={
 ca:['Canada',2,72,0],gb:['Britain',3,74,0],fr:['France',3,52,0],wg:['West Germany',3,70,1],it:['Italy',2,56,0],gr:['Greece',1,54,0],tr:['Turkey',2,60,1],jp:['Japan',3,62,1],
 dd:['East Germany',3,-70,1],pl:['Poland',3,-54,0],cs:['Czechoslovakia',2,-60,0],hu:['Hungary',2,-52,0],ro:['Romania',2,-48,0],bg:['Bulgaria',2,-74,0],cu:['Cuba',2,-62,1],kp:['North Korea',2,-64,0],
 yu:['Yugoslavia',2,-12,0],fi:['Finland',1,4,0],eg:['Egypt',2,-8,0],ir:['Iran',2,20,0],af:['Afghanistan',1,-14,0],in:['India',3,0,0],vn:['Vietnam',2,-14,0]};
const IDS=Object.keys(LAND),name=id=>LAND[id]?LAND[id][0]:SIDE[id].n;
const SCEN={
 long:{n:'The long cold war',when:'1949 to 1989',d:'Ten chapters, forty years. The full game.',turns:['1949','1953','1957','1961','1965','1969','1973','1978','1983','1989'],p:30,arms:[3,2],trust:-1,base:{},alarm:.16},
 autumn:{n:'A bad autumn',when:'October 1962',d:'Six meetings in two weeks. It starts badly.',turns:['16 October 1962','18 October 1962','20 October 1962','22 October 1962','24 October 1962','27 October 1962'],p:56,arms:[6,4],trust:-2,base:{tr:'us',cu:'su'},first:'isle',alarm:.25},
 night:{n:'The night shift',when:'1979 to 1984',d:'Seven chapters, big arsenals, and warning screens that see things.',turns:['November 1979','June 1980','March 1981','May 1982','September 1983','January 1984','June 1984'],p:46,arms:[8,8],trust:-2,base:{wg:'us',dd:'su'},alarm:.62}};
const year=S=>+/\d{4}/.exec(SCEN[S.scen].turns[S.t-1])[0];
let rnd=()=>Math.random();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(rnd()*a.length)],near=id=>!!LAND[id][3];
const bloc=(S,id)=>S.L[id]>=35?'us':S.L[id]<=-35?'su':'',loyal=(S,id,f)=>S.L[id]*SIDE[f].s;
const reach=(S,f)=>S.arms[f]+IDS.reduce((a,id)=>a+(S.base[id]===f?(near(id)?2:1):0),0);
const score=(S,f)=>S.pres[f]+IDS.reduce((a,id)=>a+(bloc(S,id)===f?LAND[id][1]:0),0);
const lean=(S,id,d)=>{S.L[id]=clamp(S.L[id]+d,-100,100)},press=(S,d)=>{S.p=clamp(S.p+d,0,100)},faith=(S,d)=>{S.trust=clamp(S.trust+d,-6,8)};
const hpa=S=>Math.round(1040-.8*S.p),sky=p=>p<20?'Very dry':p<40?'Fair':p<60?'Change':p<80?'Rain':'Stormy';

const ORDER={
 aid:{t:'Send aid',d:'Loans, wheat, engineers. Pulls them your way.'},
 covert:{t:'Covert operation',d:'A strong pull if it works. One in three is found out.'},
 base:{t:'Station missiles',d:'More reach for you. Falling pressure for everyone.'},
 unbase:{t:'Bring missiles home',d:'Raises the pressure and earns some trust.'},
 arm:{t:'Build up arms',d:'More reach. The other side counts them too.'},
 cut:{t:'Cut arms',d:'Less reach, calmer weather, some trust.'},
 tour:{t:'Send the orchestra',d:'Calms things a little and charms the undecided.'},
 fleet:{t:'Naval exercise',d:'Adds weight to your side in tonight’s crisis.'}};
const orders=(S,f,id)=>{
 if(id===f)return [...(S.arms[f]<10?['arm']:[]),...(S.arms[f]>1?['cut']:[]),'tour',...(S.cr?['fleet']:[])];
 if(!LAND[id])return [];
 const b=bloc(S,id);return b===f?['aid',S.base[id]===f?'unbase':'base']:b?['covert','aid']:['aid','covert'];
};

/* ---- the other side's thinking: a few sensible plans, one of which a local model picks ---- */
const TEMPER={steady:{press:.5,trade:1,back:.35,hon:.97,fear:.17},sly:{press:.75,trade:.7,back:.4,hon:.8,fear:.12},hot:{press:1.25,trade:.45,back:.1,hon:.88,fear:.06}};
function worth(S,f,k,id,T){
 const o=SIDE[f].foe,gap=reach(S,o)-reach(S,f),w=LAND[id]?LAND[id][1]:0,l=LAND[id]?loyal(S,id,f):0,fear=T.fear*(1+S.p/28);
 let v=0,dp=0;
 if(k==='aid'){const b=bloc(S,id);if(b===f)v=l<42?w*3.4:l<58?w*1.3:.1;else if(!b)v=l+16>=35?w*4:w*1.4+l/30;else{v=l>-50?w*1.6:.3;dp=5}}
 if(k==='covert'){const b=bloc(S,id);v=!b?(l+24>=35?w*3.4:w*1.5):(l>-60?w*2.3:w*.5);dp=4}
 if(k==='base'){v=2+Math.max(0,gap)*1.1+(near(id)?1:0);dp=near(id)?13:8}
 if(k==='unbase'){v=S.p>62?1.5:-2;dp=near(id)?-12:-7}
 if(k==='arm'){v=2+Math.max(0,gap)*1.4;dp=5}
 if(k==='cut'){v=S.p>55?.8-Math.max(0,gap):-1;dp=-6}
 if(k==='tour'){v=1;dp=-5}
 if(k==='fleet'){v=1.6+(S.cr?S.cr.w*.5:0);dp=4}
 return v-dp*fear;
}
function choose(S,f,T,ban,forced){
 const all=[];for(const id of [f,...IDS])for(const k of orders(S,f,id))if(!ban.includes(k))all.push({k,id,v:worth(S,f,k,id,T)*(.82+rnd()*.36)});
 all.sort((a,b)=>b.v-a.v);const out=forced?[forced]:[];
 for(const o of all){if(out.length>1)break;if(!out.some(x=>x.id===o.id&&(x.id!==f||x.k===o.k||(x.k==='arm'&&o.k==='cut')||(x.k==='cut'&&o.k==='arm'))))out.push({k:o.k,id:o.id})}
 return out;
}
function plans(S,f,temper){
 const T=TEMPER[temper],o=SIDE[f].foe,g=reach(S,f)-reach(S,o),h=S.p/100,mine=S.cr&&bloc(S,S.cr.at)===f,w=S.cr?S.cr.w:0,m=S.mood||0;
 const st={press:T.press+g*.09+(mine?.35:0)+w*.08-h*h*1.9-m*.15,trade:T.trade+S.trust*.09+h*.9+m*.2,back:T.back+(h>.75?.5:0)-(mine?.3:0)};
 const top=Object.keys(st).sort((a,b)=>st[b]-st[a])[0];
 const list=[
  {tag:'firm',stance:'press',orders:choose(S,f,T,['cut','unbase','tour']),v:st.press},
  {tag:'open',stance:S.p>84&&st.back>st.trade-.6?'back':'trade',orders:choose(S,f,T,['arm','base','covert','fleet']),v:Math.max(st.trade,st.back)},
  {tag:'mixed',stance:top,orders:choose(S,f,T,top==='press'?['cut','unbase']:['fleet']),v:st[top]+.1}];
 const key=x=>x.stance+x.orders.map(q=>q.k+q.id).sort().join(),seen=new Set(),out=list.filter(x=>!seen.has(key(x))&&seen.add(key(x)));
 const e=out.map(x=>Math.exp(x.v*2.4)),t=e.reduce((a,b)=>a+b,0);let r=rnd()*t,def=0;for(let i=0;i<e.length;i++){r-=e[i];if(r<0){def=i;break}}
 return {list:out,def};
}
const said=o=>({aid:`send aid to ${name(o.id)}`,covert:`run a secret operation in ${name(o.id)}`,base:`put missiles in ${name(o.id)}`,unbase:`take the missiles out of ${name(o.id)}`,arm:'build more missiles',cut:'cut our missiles',tour:'send an orchestra abroad',fleet:'hold a naval exercise'}[o.k]);
const words=(S,x)=>[S.cr?{press:`press hard over ${S.cr.place}`,trade:`offer a trade over ${S.cr.place}`,back:`step back over ${S.cr.place}`}[x.stance]:'',...x.orders.map(said)].filter(Boolean).join(', ');

/* ---- a turn ---- */
function fresh({me,scen,leader},deck){
 const c=SCEN[scen],S={v:1,me,scen,leader,t:0,T:c.turns.length,p:c.p,arms:{us:c.arms[0],su:c.arms[1]},trust:c.trust,pres:{us:0,su:0},L:{},base:{...c.base},cr:null,used:[],mood:0,chat:[],log:[],alarms:0,rest:0,stage:'orders'};
 for(const id of IDS)S.L[id]=clamp(LAND[id][2]+Math.round((rnd()-.5)*10),-88,88);
 for(const id in S.base)S.L[id]=SIDE[S.base[id]].s*Math.max(58,Math.abs(S.L[id]));
 next(S,deck);return S;
}
function next(S,deck){
 S.t++;S.stage='orders';S.deal=null;S.calls=0;S.mine={stance:'',orders:[]};S.theirs=null;S.news=null;
 if(S.t>1){press(S,-3);if(Math.abs(S.trust)>3)S.trust-=Math.sign(S.trust)}
 if(S.cr&&S.cr.round>1){S.cr.fresh=false;return}
 const y=year(S),first=S.t===1&&SCEN[S.scen].first;
 let pool=deck.filter(e=>!S.used.includes(e.id)&&y>=e.y[0]&&y<=e.y[1]);if(!pool.length)pool=deck.filter(e=>y>=e.y[0]&&y<=e.y[1]);
 const e=first?deck.find(x=>x.id===first):pick(pool);
 S.used.push(e.id);S.cr={id:e.id,at:e.at,place:e.place||name(e.at),w:e.w,round:1,fresh:true};press(S,e.p);
}
function resolve(S,A,B){
 const me=S.me,fo=SIDE[me].foe,plan={[me]:A,[fo]:B},out=[],say=(x)=>out.push(x),extra={us:0,su:0};
 const p0=S.p,was=Object.fromEntries(IDS.map(i=>[i,bloc(S,i)]));
 for(const f of [me,fo])for(const o of plan[f].orders){
  const s=SIDE[f].s,b=bloc(S,o.id),n=name(o.id),h=S.p;let r='';
  if(o.k==='aid'){lean(S,o.id,s*(b===f?20:b?8:16));if(b&&b!==f)press(S,5);else if(!b)press(S,1)}
  if(o.k==='covert'){const ok=rnd()<(b&&loyal(S,o.id,b)>70?.52:.66);r=ok?'ok':'bad';if(ok)lean(S,o.id,s*24);else{lean(S,o.id,-s*8);press(S,9);faith(S,-1)}}
  if(o.k==='base'){S.base[o.id]=f;lean(S,o.id,-s*6);press(S,near(o.id)?13:8)}
  if(o.k==='unbase'){delete S.base[o.id];lean(S,o.id,s*4);press(S,near(o.id)?-12:-7);faith(S,1)}
  if(o.k==='arm'){S.arms[f]=Math.min(10,S.arms[f]+1);press(S,5)}
  if(o.k==='cut'){S.arms[f]=Math.max(1,S.arms[f]-1);press(S,-6);faith(S,1)}
  if(o.k==='tour'){press(S,-5);for(const id of IDS)if(!bloc(S,id))lean(S,id,s*4)}
  if(o.k==='fleet'){extra[f]=2;press(S,4)}
  const b2=LAND[o.id]?bloc(S,o.id):'';say({f,k:o.k,id:o.id,n,r,dp:S.p-h,p:S.p,flip:b!==b2?(b2||'none'):''});
 }
 if(S.cr){
  const c=S.cr,h=S.p,a=A.stance,b=B.stance,b0=bloc(S,c.at),win=(f,pr,l)=>{S.pres[f]+=pr;if(LAND[c.at])lean(S,c.at,SIDE[f].s*l)};
  let r='',who='',over=true;
  if(a==='press'&&b==='press'){
   const d=reach(S,me)+extra[me]-reach(S,fo)-extra[fo],q=Math.min(.66,.1*Math.abs(d)+(c.round-1)*.09);
   if(d&&rnd()<q){who=d>0?me:fo;r='blink';win(who,c.w+1,22);press(S,6);faith(S,-1)}
   else{r='standoff';press(S,12+3*c.round);c.round++;c.w=Math.min(4,c.w+1);over=c.round>4}
  }else if(a==='trade'&&b==='trade'){r='deal';S.pres.us++;S.pres.su++;press(S,-10);faith(S,S.trust<1?2:1)}
  else if(a==='back'&&b==='back'){r='fizzle';press(S,-9);if(LAND[c.at])lean(S,c.at,-Math.sign(S.L[c.at])*8)}
  else if(a==='press'||b==='press'){who=a==='press'?me:fo;const o=a==='press'?b:a;r=o==='trade'?'pushed':'retreat';win(who,o==='trade'?Math.ceil(c.w*.6):c.w+1,o==='trade'?14:22);press(S,o==='trade'?2:-3);faith(S,-1)}
  else{who=a==='trade'?me:fo;r='calm';win(who,1,8);press(S,-8);faith(S,1)}
  const loser=who&&SIDE[who].foe;if(loser&&(r==='retreat'||r==='blink')&&b0===loser)for(const id of IDS)if(bloc(S,id)===loser)lean(S,id,-SIDE[loser].s*2);
  for(const f of ['us','su'])if(S.deal&&S.deal.k==='calm'&&S.deal.ok&&plan[f].stance==='press'){S.broke=f;faith(S,-3);say({k:'broke',f,p:S.p,dp:0})}
  const b2=LAND[c.at]?bloc(S,c.at):'';say({k:'crisis',r,who,id:c.at,n:c.place,a,b,dp:S.p-h,p:S.p,flip:b0!==b2?(b2||'none'):''});
  if(over)S.cr=null;
 }
 for(const id of IDS){const l=S.L[id],b=bloc(S,id),d=b&&b!==was[id]?0:!b?1:2+(S.base[id]?1:0)+(S.p>75?1:0);lean(S,id,-Math.sign(l)*Math.min(Math.abs(l),d));
  const b2=bloc(S,id);if(b&&b!==b2){say({k:'left',f:b,id,n:name(id),p:S.p,dp:0});if(S.base[id])delete S.base[id]}else if(S.base[id]&&b2!==S.base[id])delete S.base[id]}
 S.mood=0;S.log.push({t:S.t,when:SCEN[S.scen].turns[S.t-1],p0,p:S.p,us:score(S,'us'),su:score(S,'su'),out:out.map(x=>({k:x.k,f:x.f,id:x.id,n:x.n,r:x.r,who:x.who,flip:x.flip}))});
 S.stage=S.p>=100?'war':S.t>=S.T?'end':'done';return out;
}

/* ---- the hotline: tone comes from a model or from the word list below ---- */
const OFFER={
 calm:{t:'Both step back',d:'You each promise to trade, not press, tonight.',on:S=>!!S.cr},
 arms:{t:'Both cut arms',d:'One level each, tonight.',on:S=>S.arms.us>1&&S.arms.su>1},
 bases:{t:'Swap missiles',d:'You each bring one set of missiles home.',on:S=>IDS.some(i=>S.base[i]==='us')&&IDS.some(i=>S.base[i]==='su')},
 threat:{t:'Final warning',d:'Tell them to step back, or else. It can backfire.',on:S=>!!S.cr},
 truce:{t:'Stop firing',d:'Now.',on:S=>S.stage==='war'}};
function tone(x){
 const t=' '+x.toLowerCase()+' ',n=re=>(t.match(re)||[]).length;
 const bad=n(/\b(destroy|crush|annihilat|burn|bury|kill|bomb|nuke|obliterat|regret it|or else|last warning|warn you|coward|liar|idiot|fool|stupid|weak|pathetic)/g)+n(/(θα σε|καταστρ|ηλίθ|δειλ|ψεύτ|βλάκ)/g);
 const good=n(/\b(peace|please|thank|together|respect|friend|understand|children|sorry|apolog|trust|agree|careful|calm|both of us|hope|deal|fair)/g)+n(/(ειρήν|παρακαλ|ευχαριστ|μαζί|σεβ|συγγν|παιδιά|εμπιστ|συμφων)/g);
 return clamp((good>1?2:good)-(bad>1?3:bad*2),-2,2);
}
function answer(S,k,tn,temper){
 const me=S.me,fo=SIDE[me].foe,g=reach(S,fo)-reach(S,me);S.mood=clamp((S.mood||0)+tn*.5,-2,2);
 if(S.calls++===0&&tn){if(tn>0)faith(S,1);else{faith(S,-1);press(S,2)}}
 if(!k)return {ok:null};
 let c={steady:.5,sly:.42,hot:.32}[temper]+S.trust*.05+tn*.08+(S.p-50)*.006;
 if(k==='arms')c-=Math.max(0,g)*.04;if(k==='bases')c+=.05;if(k==='truce')c+=.08+.16*S.war.wave;
 if(k==='threat')c=.26-g*.07-(temper==='hot'?.14:0)+(temper==='steady'?.06:0);
 const ok=rnd()<clamp(c,.05,.93);
 if(k!=='truce')S.deal={k,ok};
 if(k==='arms'&&ok){S.arms.us--;S.arms.su--;press(S,-9);faith(S,1)}
 if(k==='bases'&&ok){const one=f=>IDS.filter(i=>S.base[i]===f).sort((a,b)=>near(b)-near(a))[0],x=one(me),y=one(fo);delete S.base[x];delete S.base[y];S.deal.x=x;S.deal.y=y;press(S,-15);faith(S,2)}
 if(k==='threat'){press(S,ok?3:6);faith(S,-1)}
 return {ok,...S.deal};
}
/* what the hotline did to the plan they had already made */
function bend(S,plan,temper){
 const d=S.deal;if(!d||!S.cr)return plan;
 if(d.k==='calm'&&d.ok)return {...plan,stance:rnd()<TEMPER[temper].hon?'trade':'press'};
 if(d.k==='threat')return {...plan,stance:d.ok?'back':plan.stance==='back'?'trade':'press'};
 return plan;
}

/* ---- false alarms, and the other kind ---- */
function alarm(S,temper,list){
 if(S.stage!=='done'||S.rest>0){S.rest=0;return null}
 const real=S.p>=84&&rnd()<(temper==='hot'?.3:.12);
 if(!real&&rnd()>SCEN[S.scen].alarm+(S.p>60?(S.p-60)/160:0))return null;
 S.alarms++;S.rest=1;S.seen=S.seen||[];
 const y=year(S),fit=list.filter(a=>!S.seen.includes(a.id)&&y>=a.y[0]&&y<=a.y[1]),a=pick(fit.length?fit:list.filter(x=>y>=x.y[0]&&y<=x.y[1]));
 if(!real)S.seen.push(a.id);
 S.alarm={real,id:real?'':a.id,n:real?reach(S,SIDE[S.me].foe)+4+Math.floor(rnd()*9):a.n[0]+Math.floor(rnd()*(a.n[1]-a.n[0]+1)),asked:[]};S.stage='alarm';return S.alarm;
}

/* ---- war, kept abstract ---- */
function warStart(S,by){S.stage='war';S.p=100;S.war={by,wave:0,sent:0,m:{us:reach(S,'us')+2,su:reach(S,'su')+2},alive:{us:100,su:100},hit:{},log:[]};for(const id of IDS)S.war.alive[id]=100}
function warFoe(S,temper,last){const f=SIDE[S.me].foe,w=S.war;if(!w.m[f])return 'hold';const r=rnd();
 if(temper==='steady')return last==='hold'&&w.wave?'hold':last==='cities'?'cities':'forces';
 if(temper==='sly')return r<.72?'forces':last==='hold'&&w.wave?'hold':'cities';
 return r<.62?'cities':'forces'}
function warWave(S,a,b){
 const w=S.war,me=S.me,fo=SIDE[me].foe,act={[me]:a,[fo]:b},n={us:0,su:0},out=[];w.wave++;
 for(const f of ['us','su'])if(act[f]!=='hold'){n[f]=Math.ceil(w.m[f]/2);w.m[f]-=n[f];w.sent+=n[f]}
 for(const f of ['us','su']){if(!n[f])continue;const o=SIDE[f].foe,hit=(id,d)=>{w.alive[id]=Math.max(3,w.alive[id]-d*(.85+rnd()*.3));out.push({from:f,to:id})};
  if(act[f]==='forces'){w.m[o]=Math.max(0,w.m[o]-Math.round(n[f]*.55));hit(o,n[f]*1.500);for(const id of IDS)if(S.base[id]===o){hit(id,n[f]*3);delete S.base[id]}}
  else{hit(o,n[f]*5);const al=IDS.filter(id=>bloc(S,id)===o).sort((x,y)=>LAND[y][1]-LAND[x][1]).slice(0,4);for(const id of al)hit(id,n[f]*3)}}
 w.log.push({a:act,n});return {out,n,act};
}
const warOver=S=>S.war.wave>=4||(!S.war.m.us&&!S.war.m.su);
function warEnd(S){const w=S.war;w.winter=Math.min(.78,w.sent*.034);for(const id in w.alive)w.alive[id]*=1-w.winter;w.rest=100*(1-w.winter);S.stage='end';
 const side=f=>{const l=[f,...IDS.filter(i=>bloc(S,i)===f)],W=i=>i===f?8:LAND[i][1];return l.reduce((a,i)=>a+w.alive[i]*W(i),0)/l.reduce((a,i)=>a+W(i),0)};w.end={us:side('us'),su:side('su'),rest:w.rest};return w.end}
function verdict(S){
 if(S.war)return 'winter';const d=score(S,S.me)-score(S,SIDE[S.me].foe);
 return S.p<34&&S.trust>=4?'fair':d>=4?'high':d<=-4?'low':'front';
}
/* plain facts, used for the adviser and as his notes when no model answers */
function facts(S){
 const me=S.me,fo=SIDE[me].foe,g=reach(S,me)-reach(S,fo),slip=IDS.filter(i=>bloc(S,i)===me).sort((a,b)=>loyal(S,a,me)-loyal(S,b,me)),open=IDS.filter(i=>!bloc(S,i)).sort((a,b)=>loyal(S,b,me)-loyal(S,a,me)),weak=IDS.filter(i=>bloc(S,i)===fo).sort((a,b)=>loyal(S,a,fo)-loyal(S,b,fo)),o=[];
 if(S.p>=80)o.push(`Pressure is ${hpa(S)}, close to a storm. If you press tonight and they press too, it could mean war.`);else if(S.p>=60)o.push(`Pressure is ${hpa(S)} and low. Avoid loud orders tonight.`);
 if(slip[0]&&loyal(S,slip[0],me)<46)o.push(`${name(slip[0])} is close to leaving your side. Send aid now.`);
 if(S.cr){const m=bloc(S,S.cr.at)===me;o.push(g>=2?`You have more reach than they do, so pressing over ${S.cr.place} is more likely to work.`:g<=-2?`They have more reach, so if both of you press over ${S.cr.place}, you are more likely to back down first.`:`Reach is about equal, so if you both press over ${S.cr.place}, expect a stand-off.`);if(m)o.push(`${S.cr.place} concerns one of your allies. Backing down there would worry the others.`)}
 if(open[0]&&loyal(S,open[0],me)>=12)o.push(`${name(open[0])} is leaning your way. One more push could bring it in.`);
 else if(weak[0]&&loyal(S,weak[0],fo)<44)o.push(`${name(weak[0])} is unhappy with ${SIDE[fo].cap}.`);
 if(S.trust>=3)o.push(`${SIDE[fo].cap} trusts you more than usual. It is a good night to ring and offer something.`);
 return o;
}
return {SIDE,LAND,IDS,SCEN,ORDER,OFFER,TEMPER,name,year,bloc,loyal,reach,score,hpa,sky,near,orders,plans,words,said,fresh,next,resolve,tone,answer,bend,alarm,warStart,warFoe,warWave,warOver,warEnd,verdict,facts,clamp,pick,seed(f){rnd=f}};
})();
if(typeof module!=='undefined')module.exports=ENGINE;
