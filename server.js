// Cold Front server. No dependencies: Node's standard library only.
// It serves the game, keeps the saved game, and passes questions to the Pi's two model servers.
const http=require('http'),fs=require('fs'),path=require('path'),TASK=require('./prompts.js');
const env=(k,d)=>process.env[k]||d,list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const PORT=+env('PORT',8092),DATA=env('DATA_DIR','/data'),FILE=path.join(DATA,'save.json'),PUB=path.join(__dirname,'public');
const BACK={
 hat:{label:'AI HAT',url:env('HAT_URL','http://host.docker.internal:8000').replace(/\/$/,''),want:list(env('HAT_MODELS','qwen2.5-instruct:1.5b,qwen2.5:1.5b,qwen2:1.5b,llama3.2:3b')),first:90e3},
 cpu:{label:'processor',url:env('CPU_URL','http://host.docker.internal:11434').replace(/\/$/,''),want:list(env('CPU_MODELS','gemma3:4b,gemma3:1b')),first:240e3}};
const USE={quick:env('QUICK_ON','hat'),talk:env('TALK_ON','cpu')};
for(const k in USE)if(!BACK[USE[k]]){console.error(`${k.toUpperCase()}_ON must be "hat" or "cpu"`);process.exit(1)}
const other=b=>b==='hat'?'cpu':'hat';

// Which of the wanted models does this server have? Remembered for a minute.
async function model(b){
 const B=BACK[b];if(B.t>Date.now())return B.model;
 let m='',err='';
 try{const r=await fetch(B.url+'/api/tags',{signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error('HTTP '+r.status);
  const have=((await r.json()).models||[]).map(x=>x.name||x.model);
  m=B.want.find(w=>have.includes(w)||have.includes(w+':latest'))||'';if(!m)err=`none of ${B.want.join(', ')} is installed`;
 }catch(e){err=e.name==='TimeoutError'?'no answer':'cannot connect'+(/^HTTP/.test(e.message)?` (${e.message})`:'')}
 B.model=m;B.err=err;B.t=Date.now()+(m?60e3:5e3);return m;
}

// One question at a time for each server, the most urgent first.
const queue={hat:[],cpu:[]},busy={hat:false,cpu:false};
const inLine=(b,rank,run)=>new Promise((ok,no)=>{queue[b].push({rank,run,ok,no});queue[b].sort((x,y)=>y.rank-x.rank);turn(b)});
async function turn(b){if(busy[b]||!queue[b].length)return;busy[b]=true;const j=queue[b].shift();try{j.ok(await j.run())}catch(e){j.no(e)}busy[b]=false;turn(b)}

// hailo-ollama can fail on raw newlines, quotes and backslashes inside a message, so keep its text plain.
const plain=s=>s.replace(/\\/g,'/').replace(/["“”]/g,"'").replace(/\s+/g,' ').trim();
// The story has no real people in it, so a sentence that names one is dropped.
const REAL=/\b(kennedy|khrush?ch[eo]v|kruschev|stalin|truman|eisenhower|nixon|kissinger|reagan|gorbach[eo]v|brezhnev|andropov|chernenko|yeltsin|carter|castro|churchill|thatcher|de gaulle|adenauer|mao|tito|lenin|putin|trump|biden|obama|clinton|bush)\b/i;
const OUT=/\b(language model|as an ai|i(?:'|’)?m an ai|ai assistant|i cannot assist|i can't assist)\b/i;
const tidy=s=>s.replace(/<think>[\s\S]*?(<\/think>|$)/g,'').replace(/[*_#`]+/g,'').replace(/^\s*(?:"|“|')?\s*(?:[A-Z][\w .]{2,40}:)\s*/,'').replace(/\s+/g,' ').replace(/^["“'\s]+/,'');

// Ask one server. Text is handed on sentence by sentence, once each sentence has been checked.
async function generate(b,task,prompt,signal,onText){
 const B=BACK[b],m=await model(b),T=TASK[task];if(!m)throw Error(B.err);
 const body=b==='hat'
  ?{model:m,messages:[{role:'user',content:plain(prompt)}],stream:true}   // no tools, format or options: the HAT server rejects some of them
  :{model:m,messages:[{role:'user',content:prompt}],stream:true,think:false,keep_alive:'10m',options:{temperature:.75,num_predict:T.on==='talk'?190:70}};
 const stop=new AbortController();let timer=setTimeout(()=>stop.abort(),B.first),raw='',said=0,count=0,out='',done=false;
 const push=(last)=>{
  if(!T.max)return;                                                          // structured answers are read whole
  const text=tidy(raw),parts=text.match(/[^.!?…]+(?:[.!?…]+["”’')]*|$)/g)||[],n=last?parts.length:parts.length-1;
  for(;said<n&&!done;said++){const s=parts[said].replace(/["“”]/g,'').trim();if(!/[\p{L}]{2}/u.test(s)||REAL.test(s)||OUT.test(s))continue;
   const whole=/[.!?…]["”’')]*$/.test(s);if(last&&said===n-1&&!whole&&out)break;                     // a sentence that was cut off
   if(out.length+s.length>T.chars&&out){done=true;break}
   const t=(out?' ':'')+(whole?s:s+'.');out+=t;onText?.(t,m);if(++count>=T.max)done=true}
 };
 try{
  const r=await fetch(B.url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.any([signal,stop.signal])});
  if(!r.ok)throw Error('HTTP '+r.status);
  const dec=new TextDecoder();let buf='';
  const line=l=>{if(!l.trim())return;const j=JSON.parse(l);if(j.error)throw Error(typeof j.error==='string'?j.error:'model error');raw+=j.message?.content||''};
  for await(const chunk of r.body){
   clearTimeout(timer);timer=setTimeout(()=>stop.abort(),45e3);
   buf+=dec.decode(chunk,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){line(buf.slice(0,i));buf=buf.slice(i+1)}
   push(false);if(T.enough&&T.enough.test(raw.replace(/<think>[\s\S]*?(<\/think>|$)/g,'')))done=true;if(done||raw.length>T.chars*3+200){stop.abort();break}
  }
  if(!done&&buf.trim())line(buf);
 }catch(e){if(!(done||(raw&&stop.signal.aborted&&!signal.aborted)))throw e.name==='AbortError'?Error(signal.aborted?'cancelled':'took too long'):e}
 finally{clearTimeout(timer)}
 push(true);
 if(T.max&&!out)throw Error('empty answer');
 return {text:T.max?out:raw,raw,model:m};
}

// Reading the answers of the tasks that must fit the rules
const READ={
 rival(raw,d){const s=raw.replace(/<think>[\s\S]*?(<\/think>|$)/g,'').replace(/[*_#`"“”]/g,'').trim(),n=d.plans.length;
  const hit=/^\W*(?:i choose |i pick |my choice is )?(?:plan |option )?([A-C])(?=\W|$)/i.exec(s)||/\b(?:plan|option|choose|pick|answer)\W{0,3}([A-C])\b/i.exec(s)||/\b([BC])\b/.exec(s);
  if(!hit)throw Error('no plan chosen');const i='ABC'.indexOf(hit[1].toUpperCase());if(i<0||i>=n)throw Error('no such plan');
  const rest=s.slice(hit.index+hit[0].length).replace(/^[\s.:,;)\-–]+/,'').replace(/\s+/g,' ');let why=(rest.match(/^[^.!?]+[.!?]/)||[rest])[0].trim();
  if(why.length<12||why.length>200||REAL.test(why)||OUT.test(why)||/\b(plan|option) [A-C]\b|patient than sorry/i.test(why))why='';   // small models like to copy the example
  return {pick:i,why:why&&(why[0].toUpperCase()+why.slice(1))}},
 tone(raw){const w=(/\b(THREAT|RUDE|PLAIN|KIND)/i.exec(raw)||[])[1];if(!w)throw Error('no tone');return {tone:{THREAT:-2,RUDE:-1,PLAIN:0,KIND:1}[w.toUpperCase()]}},
 press(raw){const s=raw.replace(/<think>[\s\S]*?(<\/think>|$)/g,'').replace(/[*_#`]/g,''),w=/WEST\W*?:\s*([\s\S]+?)(?=\n|EAST\W*?:|$)/i.exec(s),e=/EAST\W*?:\s*([^\n]+)/i.exec(s);
  const ok=x=>{const t=(x?.[1]||'').replace(/^["“'\s]+|["”'\s.]+$/g,'').replace(/\s+/g,' ');return t.length>=10&&t.length<=96&&!REAL.test(t)&&!OUT.test(t)?t:''};
  const o={west:ok(w),east:ok(e)};if(!o.west||!o.east)throw Error('no headlines');return o}};

// The saved game, one for the whole house, so you can start on the phone and carry on at the computer.
const readS=()=>{try{return JSON.parse(fs.readFileSync(FILE,'utf8'))}catch{return null}};
try{fs.mkdirSync(DATA,{recursive:true});fs.accessSync(DATA,fs.constants.W_OK)}catch{console.warn(`Cannot write to ${DATA}: games will not be saved`)}

const TYPE={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',woff2:'font/woff2',txt:'text/plain; charset=utf-8',webmanifest:'application/manifest+json'};
const SAFE={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"};
const json=(r,o,c=200)=>{r.writeHead(c,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...SAFE});r.end(JSON.stringify(o))};
const body=(q,max)=>new Promise((ok,no)=>{let s='',n=0;q.setEncoding('utf8');q.on('data',c=>{n+=c.length;if(n>max){no(Object.assign(Error('too large'),{code:413}));q.destroy()}else s+=c});q.on('end',()=>ok(s));q.on('error',no)});
const cut=(v,n)=>typeof v==='string'?v.replace(/[\u0000-\u0008\u000b-\u001f]/g,'').slice(0,n):'';

async function handle(q,r){
 const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
 if(q.method==='POST'){
  if(!/^application\/json/.test(q.headers['content-type']||''))return json(r,{error:'send JSON'},415);
  let d;try{d=JSON.parse(await body(q,u==='/api/ask'?16e3:4e5))}catch(e){return json(r,{error:e.code===413?'too large':'bad JSON'},e.code||400)}
  if(u==='/api/save'){
   if(!d||d.app!=='cold-front')return json(r,{error:'not a Cold Front save'},400);
   try{fs.writeFileSync(FILE+'.tmp',JSON.stringify(d));fs.renameSync(FILE+'.tmp',FILE);return json(r,{ok:true})}catch(e){return json(r,{error:'cannot save'},500)}
  }
  if(u==='/api/ask'){
   const T=TASK[d.task];if(!T||!d.d||typeof d.d!=='object')return json(r,{error:'bad request'},400);
   const x={};for(const k in d.d)x[k]=Array.isArray(d.d[k])?d.d[k].slice(0,3).map(v=>cut(v,220)):cut(d.d[k],k==='facts'?1800:k==='past'?900:500);
   if(d.task==='rival'&&!(x.plans?.length))return json(r,{error:'bad request'},400);
   const gone=new AbortController();r.on('close',()=>gone.abort());
   const b1=BACK[d.on]?d.on:USE[T.on],why=[],rank={hotline:3,tone:3,rival:2,adviser:2,ally:1}[d.task]||0,read=READ[d.task],t0=Date.now();
   for(const b of [b1,other(b1)]){
    try{
     const a=await inLine(b,rank,()=>{if(gone.signal.aborted)throw Error('cancelled');return generate(b,d.task,T.ask(x),gone.signal,read?null:(t,m)=>{if(!r.headersSent)r.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Model':m,'X-Runs-On':BACK[b].label,...SAFE});r.write(t)})});
     if(read)return json(r,{...read(a.raw,x),model:a.model,on:BACK[b].label,ms:Date.now()-t0});
     return r.end();
    }catch(e){if(gone.signal.aborted)return;console.warn(`${d.task} on ${BACK[b].label}: ${e.message}`);why.push(`${BACK[b].label}: ${e.message}`);if(r.headersSent)return r.end()}
   }
   return json(r,{error:why.join('; ')},502);
  }
  return json(r,{error:'not found'},404);
 }
 if(q.method!=='GET'&&q.method!=='HEAD')return json(r,{error:'not allowed'},405);
 if(u==='/healthz')return json(r,{ok:true});
 if(u==='/api/save')return json(r,readS());
 if(u==='/api/summary')return json(r,readS()?.summary||{message:'No game saved yet'});
 if(u==='/api/status'){const o={};await Promise.all(Object.keys(BACK).map(async b=>{const m=await model(b);o[b]={label:BACK[b].label,ok:!!m,model:m,error:BACK[b].err}}));return json(r,{...o,use:USE})}
 const f=path.join(PUB,path.normalize(u==='/'?'/index.html':u));
 if(!f.startsWith(PUB+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return json(r,{error:'not found'},404);
 r.writeHead(200,{'Content-Type':TYPE[path.extname(f).slice(1)]||'application/octet-stream','Cache-Control':/\.woff2$/.test(f)?'max-age=604800':'no-cache',...SAFE});r.end(q.method==='HEAD'?undefined:fs.readFileSync(f));
}
const s=http.createServer((q,r)=>handle(q,r).catch(e=>{console.error(e.message);if(!r.headersSent)json(r,{error:'server error'},500);else r.end()}));
s.listen(PORT,()=>console.log(`Cold Front is ready on port ${PORT}. Quick answers: ${USE.quick}, conversation: ${USE.talk}`));
for(const x of ['SIGTERM','SIGINT'])process.on(x,()=>{s.close(()=>process.exit(0));s.closeAllConnections()});
