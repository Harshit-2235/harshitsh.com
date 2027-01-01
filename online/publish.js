/* Puts the site on harshitsh.com: makes the online copy, sends new videos to R2, then sends the pages. The live site only changes in the
   last step, so if anything fails before it, visitors see nothing. The "Put it online" button in the work sheet runs this.
   Run by hand: node online/publish.js        One JSON line per step. online/live keeps what is online now, to compare with. */
const {spawn}=require('child_process'),fs=require('fs'),p=require('path'),at=(...a)=>p.join(__dirname,...a),S=f=>at('..','site',f);
const W=process.env.PUBLISH_WRANGLER||at('node_modules/wrangler/bin/wrangler.js'),SITES=(process.env.PUBLISH_CHECK||'https://harshitsh.com,https://harshitsh-43a.pages.dev').split(',');
const LOCK=at('publishing.lock'),tell=o=>console.log(JSON.stringify(o)),read=()=>['data.js','index.html'].map(f=>fs.readFileSync(S(f)));
const env={...process.env,CI:'1',WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'};
const run=(a,cwd,line)=>new Promise(ok=>{let o='';const c=spawn(process.execPath,a,{cwd,env}),t=setTimeout(()=>c.kill(),a[0]==W?15*6e4:3*36e5);const d=x=>{o+=x;if(line)String(x).split('\n').forEach(line)};c.stdout.on('data',d);c.stderr.on('data',d);c.on('error',e=>o+=e);c.on('close',code=>{clearTimeout(t);ok({code,o})})});
const why=(o,x)=>/not authenticated|wrangler login|Authentication error|Invalid access token|code: 10000|code: 9109/i.test(o)?'This Mac is signed out of Cloudflare. Ask Claude to sign it in again.':/ENOTFOUND|ECONNRE|ETIMEDOUT|EAI_AGAIN|fetch failed|network/i.test(o)?'The internet connection dropped. Try again.':x;
const alive=n=>{try{process.kill(n,0);return true}catch{return false}},GB=1e9;
async function main(){
 let now;for(let n=0;;n++){tell({step:'Getting the site ready'});now=read();const b=await run([at('build.js')],__dirname);if(b.code){console.error(b.o);throw/Too big/.test(b.o)?'One photo or sound file is over 25 MB, which is too large to put online.':/Missing/.test(b.o)?'Some files are missing: '+b.o.split('\n').slice(1,4).join(', '):'The online copy could not be made.'}
  if(read().every((x,i)=>x.equals(now[i])))break;if(n>3)throw'The site kept changing while it was being prepared. Try again.'}/* saved in the middle: start again with the new version */
 const {list}=JSON.parse(fs.readFileSync(at('films.json'))),D=at('r2-done.json'),done=fs.existsSync(D)?JSON.parse(fs.readFileSync(D)):{},todo=Object.keys(list).filter(f=>done[f]!=list[f][1]);
 const size=f=>list[f]?.[0]??(fs.existsSync(S(f))?fs.statSync(S(f)).size:0),total=[...new Set([...Object.keys(done),...todo])].reduce((a,f)=>a+size(f),0);
 const big=todo.find(f=>size(f)>300*1024*1024);if(big)throw`The video ${p.basename(big,'.mp4').replace(/_+/g,' ')} is over 300 MB, which is too large to send. Hide it, or ask Claude to make a smaller copy.`;
 if(total>9.5*GB)throw'The videos would pass the free 10 GB of storage. Nothing was sent. Ask Claude to clear out old ones first.';
 if(todo.length){let n=0;const s=()=>tell({step:`Sending videos, ${n} of ${todo.length} sent`});s();const r=await run([at('r2-upload.js')],__dirname,l=>{if(l.startsWith('SENT ')){n++;s()}});if(r.code){console.error(r.o);throw why(r.o,'Some videos could not be sent. Try again, it carries on where it stopped.')}}
 tell({step:'Sending the pages'});const r=await run([W,'pages','deploy','--project-name','harshitsh','--branch','main','--commit-dirty=true'],at('pages'));if(r.code){console.error(r.o);throw why(r.o,'Cloudflare did not accept the update. Try again in a few minutes.')}
 tell({step:'Checking harshitsh.com'});let ok=false;for(let n=0;n<20&&!ok;n++){for(const s of SITES)try{const a=await Promise.all(['/data.js','/?stay'].map(async f=>Buffer.from(await(await fetch(s+f,{cache:'no-store',signal:AbortSignal.timeout(8000)})).arrayBuffer())));if(a[0].equals(now[0])&&a[1].equals(fs.readFileSync(at('site/index.html')))){ok=true;break}}catch{}if(!ok)await new Promise(r=>setTimeout(r,3000))}
 /* accepted by Cloudflare, so this is the version to compare with, even if this Mac could not see it yet */
 fs.mkdirSync(at('live'),{recursive:true});fs.writeFileSync(at('live/data.js'),now[0]);fs.writeFileSync(at('live/index.html'),now[1]);
 tell({done:1,seen:ok})}
let mine=false;(async()=>{try{if(fs.existsSync(LOCK)){if(alive(+fs.readFileSync(LOCK,'utf8')))throw'It is already being put online.';fs.rmSync(LOCK)}fs.writeFileSync(LOCK,String(process.pid),{flag:'wx'});mine=true;await main()}catch(e){if(typeof e!='string')console.error(e);tell({error:typeof e=='string'?e:'Something went wrong. The live site was not changed.'});process.exitCode=1}finally{if(mine)fs.rmSync(LOCK,{force:true})}})();
