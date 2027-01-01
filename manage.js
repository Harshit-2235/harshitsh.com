/* The work sheet: a private page on this Mac for choosing what the portfolio shows.
   Run:  node manage.js   then open http://localhost:4180
   work.json is the full list, including what is hidden. site/data.js is made from it on every save. */
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const D=__dirname,at=(...p)=>path.join(D,...p),PORT=+process.env.MANAGE_PORT||4180,WORK=at('work.json'),DATA=at('site/data.js'),HIST=at('work-history'),INBOX=at('inbox');
const CATS=['Concerts','Brands','Events'],MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const put=(f,s)=>{fs.writeFileSync(f+'.new',s);fs.renameSync(f+'.new',f)};
for(const d of[HIST,INBOX])fs.mkdirSync(d,{recursive:true});
/* first run: read the list the site has now */
function first(){const{G,ROWS,PICKS}=new Function(fs.readFileSync(DATA,'utf8')+';return{G,ROWS,PICKS}')(),c=new Set(ROWS.flat());
 return{rev:1,rows:ROWS,selected:PICKS,projects:G.map((g,i)=>({key:'p'+(i+1),title:g.title,cats:g.cats||[g.cat],items:g.items.map(w=>({...w,on:1,c:c.has(w.id)?1:0}))}))}}
if(!fs.existsSync(WORK))put(WORK,JSON.stringify(first(),null,1));
/* the client logos start from the two rows written in the site itself */
const firstLogos=()=>{const m=/const ABOUT=\{[\s\S]*?rows:(\[\[[\s\S]*?\]\])\}/.exec(fs.readFileSync(at('site/index.html'),'utf8')),R=m?new Function('return '+m[1])():[[],[]];let n=0;return R.flatMap((r,row)=>r.map(x=>({key:'l'+(++n),name:typeof x=='string'?x:x[0],file:typeof x=='string'?'':x[1],h:typeof x=='string'?36:x[2],row,on:1})))};
/* the categories are the tabs on All work, in this order. A project is in one or more; a piece follows its project unless it has its own */
const up=w=>{w.cats??=[...CATS];for(const p of w.projects){p.cats??=[p.cat||w.cats[0]];delete p.cat}return w};
const catList=a=>{const L=(Array.isArray(a)?a:[]).map(c=>String(c||'').replace(/\s+/g,' ').trim().slice(0,24)).filter(Boolean),low=L.map(c=>c.toLowerCase());if(!L.length)throw'Keep at least one category.';if(L.length>8)throw'Eight categories is the most that fits.';if(new Set(low).size!=L.length)throw'Two categories have the same name.';if(low.includes('all'))throw'All is already the first tab. Choose another name.';return L},within=(w,a)=>w.cats.filter(c=>Array.isArray(a)&&a.includes(c));
const read=()=>{const w=up(JSON.parse(fs.readFileSync(WORK,'utf8')));w.logos??=firstLogos();w.snaps??=firstSnaps();w.site??=firstSite();return w};
/* the browser tab and the red background. The icon is a square cut from a photo: x and y are its middle, z the zoom, r the corners */
const PX=[16,32,96,180],firstSite=()=>({title:'Harshit Shah, Videographer/Photographer, India',icon:{file:'me/golden-hour.jpg',x:.3863,y:.2743,z:1.92,r:24,v:'first'},glow:[40,25,40]});
const siteOf=a=>{const n=(v,lo,hi,d)=>Number.isFinite(+v)?Math.min(hi,Math.max(lo,+v)):d,title=String(a?.title||'').replace(/\s+/g,' ').trim().slice(0,80),i=a?.icon||{},v=String(i.v||'');if(!title)throw'The browser tab needs a title.';if(!/^me\/[\w.-]+$/.test(i.file||'')||!fs.existsSync(at('site',i.file)))throw'The icon photo could not be found. Choose another one.';if(!/^\w{1,20}$/.test(v)||PX.some(p=>!fs.existsSync(at('site/icons',`${v}-${p}.png`))))throw'The icon could not be made. Try again.';
 return{title,icon:{file:i.file,x:n(i.x,0,1,.5),y:n(i.y,0,1,.5),z:n(i.z,1,6,1),r:Math.round(n(i.r,0,50,24)),v},glow:[0,1,2].map(k=>Math.round(n(a.glow?.[k],0,100,[40,25,40][k])))}};
/* the title and icon are written into the page itself, between two marks, so Google and shared links see them too */
function pageTop(w){const f=at('site/index.html'),t=fs.readFileSync(f,'utf8'),a=t.indexOf('<!--tab-->'),b=t.indexOf('<!--/tab-->');if(a<0||b<a||b-a>2000)throw'The place for the tab title is missing from the site page. Nothing was changed.';const x=w.site.title.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),v=w.site.icon.v,n=t.slice(0,a)+`<!--tab--><title>${x}</title>`+[16,32,96].map(p=>`<link rel="icon" type="image/png" sizes="${p}x${p}" href="icons/${v}-${p}.png">`).join('')+`<link rel="apple-touch-icon" href="icons/${v}-180.png">`+t.slice(b);return()=>{if(n!=t)put(f,n)}}
async function icon(q){const b=await body(q),v=Date.now().toString(36),L=PX.map(p=>{const d=Buffer.from(String(b[p]||''),'base64');if(d.subarray(1,4).toString()!='PNG'||d.length>4e5)throw'The icon could not be made. Try again.';return[p,d]});fs.mkdirSync(at('site/icons'),{recursive:true});for(const[p,d]of L)fs.writeFileSync(at('site/icons',`${v}-${p}.png`),d);return{v}}
/* the About photos start from the ones written in the site itself */
function firstSnaps(){const m=/photos:(\[\[[\s\S]*?\]\]),/.exec(fs.readFileSync(at('site/index.html'),'utf8'));return(m?new Function('return '+m[1])():[]).map((x,n)=>({key:'s'+(n+1),file:x[0],word:x[1],alt:x[2],on:1}))}
const snapList=a=>{const seen=new Set,L=(Array.isArray(a)?a:[]).slice(0,60).map(q=>{const word=String(q.word||'').trim().replace(/[.,]+$/,'').slice(0,40);if(!/^me\/[\w.-]+$/.test(q.file||'')||!fs.existsSync(at('site',q.file))||!/^s\w+$/.test(q.key||'')||seen.has(q.key))throw'The About photos could not be read. Reload the page.';seen.add(q.key);return{key:q.key,file:q.file,word,alt:String(q.alt||'').trim().slice(0,120)||'Harshit',on:q.on?1:0}});if(!L.some(q=>q.on))throw'About needs at least one photo.';return L};
/* what the page sends is checked piece by piece; only files in site/logos can be used */
const logoList=a=>{const seen=new Set;return(Array.isArray(a)?a:[]).slice(0,200).map(l=>{const name=String(l.name||'').trim().slice(0,60),file=/^logos\/[\w.-]+$/.test(l.file||'')&&fs.existsSync(at('site',l.file))?l.file:'';if(!name)throw'Every logo needs a name.';if(!/^l\w+$/.test(l.key||'')||seen.has(l.key))throw'The logo list could not be read. Reload the page.';seen.add(l.key);return{key:l.key,name,file,h:Math.min(100,Math.max(14,Math.round(+l.h)||36)),row:l.row?1:0,on:l.on?1:0}})};
/* the collage has six rows of about equal width: new pieces join the shortest row, next to their own project where possible, and rows are evened out only when they drift apart */
function rows(w){const on=new Map;for(const p of w.projects)for(const i of p.items)if(i.on&&i.c)on.set(i.id,{ar:i.ar,p:p.key});
 const R=w.rows.map(r=>r.filter(i=>on.has(i))),has=new Set(R.flat()),sum=r=>r.reduce((a,i)=>a+on.get(i).ar,0),changed=on.size!=w.rows.flat().length||has.size!=on.size;
 const join=(r,id)=>{const p=on.get(id).p,k=r.findLastIndex(i=>on.get(i).p==p);r.splice(k<0?r.length:k+1,0,id)};
 for(const id of on.keys())if(!has.has(id))join(R.reduce((a,b)=>sum(b)<sum(a)?b:a),id);
 if(changed)for(let n=0;n<200;n++){const o=[...R].sort((a,b)=>sum(a)-sum(b)),lo=o[0],hi=o[5],gap=sum(hi)-sum(lo);if(gap<1.7)break;const t=hi.map(i=>[Math.abs(gap/2-on.get(i).ar),i]).sort((a,b)=>a[0]-b[0])[0];if(on.get(t[1]).ar>=gap)break;hi.splice(hi.indexOf(t[1]),1);join(lo,t[1])}
 return R}
function build(w){const by=new Map;for(const p of w.projects)for(const i of p.items)by.set(i.id,i);
 for(const id of w.selected)if(by.has(id)){by.get(id).on=1}
 for(const p of w.projects){const on=p.items.filter(i=>i.on);for(const i of on)if(i.v)i.c=1;/* a film is only reachable from its own tile */if(on.length&&!on.some(i=>i.c)&&!on.some(i=>w.selected.includes(i.id)))on[0].c=1}
 w.rows=rows(w);w.selected=w.selected.filter(i=>by.get(i)?.on);
 const n=w.rows.flat().length;if(w.selected.length<2)throw'Selected work needs at least two pieces.';if(n<12||w.rows.some(r=>!r.length))throw`The collage needs at least 12 pieces to fill the screen. It has ${n}.`;
 const G=w.projects.map(p=>({k:p.key,title:p.title,cats:p.cats,items:p.items.filter(i=>i.on).map(({on,c,...i})=>i)})).filter(p=>p.items.length);
 return'const G='+JSON.stringify(G)+',\nROWS='+JSON.stringify(w.rows)+',\nTABS='+JSON.stringify(w.cats)+',\nPICKS='+JSON.stringify(w.selected)+',\nLOGOS='+JSON.stringify([0,1].map(r=>w.logos.filter(l=>l.on&&l.row==r).map(l=>l.file?[l.name,l.file,l.h]:l.name)).filter(r=>r.length))+',\nSNAPS='+JSON.stringify(w.snaps.filter(q=>q.on).map(q=>[q.file,q.word,q.alt]))+',\nSITE='+JSON.stringify({glow:w.site.glow})+';\n'}
const date=d=>{const m=/^(\w+) (\d{4})$/.exec(d||'');return m&&MONTHS.includes(m[1])?d:''};
function save(b){const old=read(),w=structuredClone(old);if(b.rev!=old.rev)throw'The list was changed in another window. Reload this page and try again.';
 if(b.cats)w.cats=catList(b.cats);
 for(const p of w.projects){const q=b.projects.find(x=>x.key==p.key);if(!q)continue;const t=String(q.title||'').trim().slice(0,80);if(!t&&q.items.some(i=>i.on))throw'Every project on the site needs a title.';p.title=t;p.cats=within(w,q.cats);if(!p.cats.length)throw`Choose a category for ${t||'every project'}.`;
  for(const i of p.items){const j=q.items.find(x=>x.id==i.id);if(j){i.on=j.on?1:0;i.c=j.c?1:0;i.d=date(j.d);const own=within(w,j.cats);if(own.length&&String(own)!=String(p.cats))i.cats=own;else delete i.cats;if(i.v){if(/^[a-z0-9]+$/.test(j.t||'')&&fs.existsSync(at('site/s',`${i.id}.${j.t}.jpg`)))i.t=j.t;else delete i.t}}}}
 w.selected=[...new Set(b.selected.filter(x=>typeof x=='string'))];if(b.logos)w.logos=logoList(b.logos);if(b.snaps)w.snaps=snapList(b.snaps);if(b.site)w.site=siteOf(b.site);const js=build(w),top=pageTop(w);w.rev++;
 put(path.join(HIST,`${new Date().toISOString().replace(/[:.]/g,'-')}.json`),JSON.stringify(old));put(DATA,js);top();put(WORK,JSON.stringify(w,null,1));return w}
const past=()=>fs.readdirSync(HIST).filter(f=>f.endsWith('.json')).sort();
/* back to the save before; files added since then stay in the list, hidden */
function undo(){const f=past().at(-1);if(!f)throw'There is nothing to undo.';const now=read(),w=up(JSON.parse(fs.readFileSync(path.join(HIST,f))));
 for(const p of now.projects){let q=w.projects.find(x=>x.key==p.key);if(!q)w.projects.push(q={...p,items:[]});for(const i of p.items)if(!q.items.some(x=>x.id==i.id))q.items.push({...i,on:0})}
 /* something added since then may be in a category that did not exist yet */for(const p of w.projects)for(const x of[p,...p.items])for(const c of x.cats||[])if(!w.cats.includes(c))w.cats.push(c);
 w.site??=now.site;w.snaps??=now.snaps;for(const q of now.snaps)if(!w.snaps.some(x=>x.key==q.key))w.snaps.push({...q,on:0});w.logos??=now.logos;for(const l of now.logos)if(!w.logos.some(x=>x.key==l.key))w.logos.push({...l,on:0});const js=build(w),top=pageTop(w);w.rev=now.rev+1;put(DATA,js);top();put(WORK,JSON.stringify(w,null,1));fs.renameSync(path.join(HIST,f),path.join(HIST,f+'.undone'));return w}
/* new files: one at a time through the same tools that made everything else */
const jobs=[];let busy=0,jid=0;
const run=(c,a)=>new Promise(r=>{let o='';const p=spawn(c,a,{cwd:D});p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);p.on('error',e=>r({code:1,o:String(e)}));p.on('close',code=>r({code,o}))});
const ratio=async f=>{const{o}=await run('sips',['-g','pixelWidth','-g','pixelHeight',f]),w=/pixelWidth: (\d+)/.exec(o),h=/pixelHeight: (\d+)/.exec(o);if(!w||!h)throw'could not read its size';return+(w[1]/h[1]).toFixed(4)};
async function work(j){const id=j.id,site=(...p)=>at('site',...p);let it;
 if(j.video){j.state='Making the web version';const a=await run('/bin/bash',['vid.sh',j.file]);if(!a.o.includes('ok '))throw'this video could not be converted';
  j.state='Making the loop and sound';const b=await run('/bin/bash',['clip.sh',j.file]);if(/^FAIL /m.test(b.o))throw'the loop could not be made';
  it={id,ar:await ratio(site('v',id+'.jpg')),v:1,d:j.d};if(fs.existsSync(site('a',id+'.m4a')))it.a=1}
 else{j.state='Resizing';await run('/bin/bash',['photo.sh',j.file]);if(!fs.existsSync(site('p',id+'.jpg')))throw'this photo could not be read';it={id,ar:await ratio(site('p',id+'.jpg')),d:j.d}}
 await run('sips',['-s','formatOptions','70','-Z','420',site(it.v?'v':'p',id+'.jpg'),'--out',site('s',id+'.jpg')]);if(!fs.existsSync(site('s',id+'.jpg')))throw'its thumbnail could not be made';
 const w=read(),p=w.projects.find(x=>x.key==j.project);if(!p)throw'its project is gone';p.items.push({...it,on:0,c:0});put(WORK,JSON.stringify(w,null,1));j.item=it}
async function next(){if(busy)return;const j=jobs.find(x=>x.state=='Waiting');if(!j)return;busy=1;try{await work(j);j.state='done'}catch(e){j.state='failed';j.why=typeof e=='string'?e:'something went wrong';console.error(j.name,e)}
 fs.rmSync(path.dirname(path.dirname(j.file)),{recursive:true,force:true});busy=0;next()}
const VID=/\.(mp4|mov|m4v)$/i,PIC=/\.(jpe?g|png|heic|heif|webp|tiff?|gif|arw|cr2|cr3|nef|dng|raf)$/i,safe=s=>s.normalize('NFKD').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,50);
function take(q,u){const name=path.basename(u.searchParams.get('name')||''),key=u.searchParams.get('project'),p=read().projects.find(x=>x.key==key);if(!p)throw'That project is gone. Reload the page.';
 const video=VID.test(name);if(!video&&!PIC.test(name))throw'Only photos and mp4 or mov videos can be added.';
 const dir=safe(p.title)||key,base=safe(name.replace(/\.[^.]+$/,''))||'file';let n=base,k=2;const taken=x=>['p','v'].some(s=>fs.existsSync(at('site',s,`${dir}__${x}.jpg`)))||jobs.some(j=>j.id==`${dir}__${x}`&&j.state!='failed');while(taken(n))n=base+'_'+k++;
 const j={n:++jid,id:`${dir}__${n}`,project:key,name,video,d:date(u.searchParams.get('d')),state:'Copying'},box=fs.mkdtempSync(path.join(INBOX,'x-')),f=path.join(box,dir);fs.mkdirSync(f);j.file=path.join(f,n+path.extname(name).toLowerCase());
 /* each upload sits in its own folder, so the clean-up after it can never touch another */
 return new Promise((ok,no)=>{jobs.push(j);const o=fs.createWriteStream(j.file),bad=()=>{j.state='failed';j.why='the copy was interrupted';fs.rmSync(box,{recursive:true,force:true});no('The copy was interrupted.')};q.pipe(o);q.on('aborted',bad);o.on('error',bad);o.on('finish',()=>{if(j.state=='failed')return;j.state='Waiting';ok(j);next()})})}
/* a new thumbnail is its own file next to the first one, so Undo and "original" always work */
async function thumb(q,u){const id=u.searchParams.get('id'),i=read().projects.flatMap(p=>p.items).find(x=>x.id==id&&x.v);if(!i)throw'That video is not in the list. Reload the page.';
 const a=[];let n=0;for await(const d of q){n+=d.length;if(n>8e6)throw'That picture is too large.';a.push(d)}const b=Buffer.concat(a);if(b[0]!=0xff||b[1]!=0xd8)throw'That picture could not be read.';
 const t=Date.now().toString(36),big=at('site/v',`${id}.${t}.jpg`),small=at('site/s',`${id}.${t}.jpg`);fs.writeFileSync(big,b);await run('sips',['-s','formatOptions','70','-Z','420',big,'--out',small]);
 if(!fs.existsSync(small)){fs.rmSync(big,{force:true});throw'That picture could not be read.'}return{t}}
async function photo(q){const a=[];let n=0;for await(const d of q){n+=d.length;if(n>8e6)throw'That photo is too large.';a.push(d)}const b=Buffer.concat(a);if(b[0]!=0xff||b[1]!=0xd8)throw'That photo could not be read.';
 const f=`me/photo-${Date.now().toString(36)}.jpg`;fs.mkdirSync(at('site/me'),{recursive:true});fs.writeFileSync(at('site',f),b);return{file:f}}
async function logo(q,u){const a=[];let n=0;for await(const d of q){n+=d.length;if(n>8e6)throw'That logo is too large.';a.push(d)}const b=Buffer.concat(a);if(b.subarray(1,4).toString()!='PNG')throw'That logo could not be read.';
 const f=`logos/${(safe(u.searchParams.get('name')||'')||'logo').toLowerCase().replace(/_/g,'-')}-${Date.now().toString(36)}.png`;fs.mkdirSync(at('site/logos'),{recursive:true});fs.writeFileSync(at('site',f),b);return{file:f}}
/* harshitsh.com: online/live is a copy of what is online now, so the sheet can say what is different. online/publish.js does the sending */
const LIVE=f=>at('online/live',f),lists=f=>new Function(fs.readFileSync(f,'utf8')+';return{G,ROWS,PICKS,LOGOS,SNAPS,SITE,CATS:typeof TABS=="undefined"?["Concerts","Brands","Events"]:TABS}')();
function changes(){if(!fs.existsSync(LIVE('data.js')))return['the whole site'];const ta=fs.readFileSync(LIVE('index.html'),'utf8'),tb=fs.readFileSync(at('site/index.html'),'utf8'),same=(x,y)=>JSON.stringify(x)==JSON.stringify(y),out=[];
 if(!fs.readFileSync(LIVE('data.js')).equals(fs.readFileSync(DATA))){const a=lists(LIVE('data.js')),b=lists(DATA),m=l=>new Map(l.G.flatMap(p=>p.items.map(i=>[i.id,{...i,title:p.title,cats:String(i.cats||p.cats||p.cat)}]))),A=m(a),B=m(b),n=(k,s)=>{if(k)out.push(`${k} ${k==1?'piece':'pieces'} ${s}`)},both=[...B.keys()].filter(i=>A.has(i)),diff=k=>both.some(i=>k.some(x=>A.get(i)[x]!=B.get(i)[x]));
  n([...B.keys()].filter(i=>!A.has(i)).length,'added');n([...A.keys()].filter(i=>!B.has(i)).length,'hidden');if(!same(a.PICKS,b.PICKS))out.push('Selected work');if(diff(['title','cats','d'])||!same(a.CATS,b.CATS))out.push('titles, categories or dates');if(diff(['t']))out.push('thumbnails');if(!same(a.LOGOS,b.LOGOS))out.push('logos');if(!same(a.SNAPS,b.SNAPS))out.push('About photos');if(!same(a.SITE,b.SITE))out.push('the red background');if(A.size==B.size&&!same(a.ROWS,b.ROWS))out.push('the collage');if(!out.length)out.push('the order of your work')}
 if(ta!=tb){const cut=t=>{const i=t.indexOf('<!--tab-->'),j=t.indexOf('<!--/tab-->');return i<0||j<i?['',t]:[t.slice(i,j),t.slice(0,i)+t.slice(j)]},[x,y]=[cut(ta),cut(tb)];if(x[0]!=y[0])out.push('the browser tab');if(x[1]!=y[1])out.push('the design')}return out}
let pub={};const online=()=>({...pub,changes:changes()});
function publish(){if(pub.step)throw'It is already being put online.';if(!changes().length)throw'Everything is already online.';pub={step:'Starting'};let o='',end=null;const c=spawn(process.execPath,[at('online/publish.js')],{cwd:at('online'),stdio:['ignore','pipe','inherit']});
 c.stdout.on('data',d=>{o+=d;const L=o.split('\n');o=L.pop();for(const l of L)try{const j=JSON.parse(l);if(j.step)pub={step:j.step};else end=j}catch{}});c.on('error',()=>end??={error:'Something went wrong. The live site was not changed.'});
 c.on('close',()=>{pub=end?.done?{done:1,seen:end.seen}:{error:end?.error||'It stopped before it finished. Try again.'}});return online()}
const M={'.html':'text/html; charset=utf-8','.js':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.m4a':'audio/mp4','.mp3':'audio/mpeg'};
function file(q,r,root,rel){let f;try{f=path.join(root,decodeURIComponent(rel))}catch{r.writeHead(400);return r.end()}if(f!==root&&!f.startsWith(root+path.sep)){r.writeHead(403);return r.end()}if(f==root||f.endsWith('/'))f=path.join(f,'index.html');
 fs.stat(f,(e,s)=>{if(e||!s.isFile()){r.writeHead(404);return r.end()}const H={'Content-Type':M[path.extname(f)]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'},g=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');let a=0,b=s.size-1;if(g){a=+g[1];if(g[2])b=Math.min(b,+g[2]);if(a>b){r.writeHead(416);return r.end()}H['Content-Range']=`bytes ${a}-${b}/${s.size}`}r.writeHead(g?206:200,{...H,'Content-Length':b-a+1});if(s.size)fs.createReadStream(f,{start:a,end:b}).pipe(r);else r.end()})}
const body=q=>new Promise((ok,no)=>{let s='';q.on('data',d=>{s+=d;if(s.length>5e6){no('Too much data.');q.destroy()}});q.on('end',()=>{try{ok(JSON.parse(s||'{}'))}catch{no('The page sent something unreadable.')}})});
http.createServer(async(q,r)=>{const send=(c,o)=>{r.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});r.end(JSON.stringify(o))};
 /* only this Mac, and only this page: other websites cannot reach it through the browser */
 const own=[`localhost:${PORT}`,`127.0.0.1:${PORT}`];if(!own.includes(q.headers.host)){r.writeHead(403);return r.end()}
 if(q.method!='GET'&&(!q.headers['x-work-sheet']||q.headers.origin&&!own.includes(q.headers.origin.replace('http://','')))){r.writeHead(403);return r.end()}
 const u=new URL(q.url,'http://x'),p=u.pathname,view=w=>({...w,undo:past().length,online:online()});
 try{if(p=='/api/state')return send(200,view(read()));if(p=='/api/publish')return send(200,q.method=='POST'?publish():online());if(p=='/api/jobs')return send(200,jobs.map(({file,...j})=>j));
  if(p=='/api/save'&&q.method=='POST')return send(200,view(save(await body(q))));if(p=='/api/undo'&&q.method=='POST')return send(200,view(undo()));
  if(p=='/api/project'&&q.method=='POST'){const b=await body(q),w=read(),t=String(b.title||'').trim().slice(0,80);if(!t)throw'Give the project a title first.';const n={key:'p'+(Math.max(0,...w.projects.map(x=>+x.key.slice(1)))+1),title:t,cats:[w.cats.includes(b.cat)?b.cat:w.cats[0]],items:[]};w.projects.unshift(n);put(WORK,JSON.stringify(w,null,1));return send(200,n)}
  if(p=='/api/upload'&&q.method=='PUT'){const{file,...j}=await take(q,u);return send(200,j)}
  if(p=='/api/photo'&&q.method=='PUT')return send(200,await photo(q));
  if(p=='/api/icon'&&q.method=='PUT')return send(200,await icon(q));
  if(p=='/api/logo'&&q.method=='PUT')return send(200,await logo(q,u));
  if(p=='/api/thumb'&&q.method=='PUT')return send(200,await thumb(q,u));
  if(q.method!='GET')return send(404,{});if(p=='/site'){r.writeHead(302,{Location:'/site/'});return r.end()}if(p.startsWith('/site/'))return file(q,r,at('site'),/\.\w+$/.test(p)?p.slice(6):'');/* /site/about and links to one piece are all the one page */return file(q,r,at('manage'),p.slice(1))}
 catch(e){if(typeof e!='string')console.error(e);send(400,{error:typeof e=='string'?e:'Something went wrong. Nothing was changed.'})}
}).listen(PORT,'127.0.0.1',()=>console.log('Work sheet: http://localhost:'+PORT));
