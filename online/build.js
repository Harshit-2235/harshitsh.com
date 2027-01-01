/* Makes online/site, the copy that goes on Cloudflare: only the files the site uses. The videos are not in it: they live in the
   private R2 bucket harshitsh-videos (node r2-upload.js copies new ones) and worker.js plays them from there.
   Run: node online/build.js        Never changes anything in site/ */
const fs=require('fs'),p=require('path'),vm=require('vm'),c=require('crypto'),S=p.join(__dirname,'..','site'),O=p.join(__dirname,'site');
const html=fs.readFileSync(p.join(S,'index.html'),'utf8'),data=fs.readFileSync(p.join(S,'data.js'),'utf8'),G=vm.runInNewContext(data+';G');
const files=new Set(['index.html','data.js','preview.jpg']),films=new Set;
for(const m of (html+data).matchAll(/(?:(?:icons|logos|me|eyes|sfx)\/[\w.&-]+\.\w+)/g))files.add(m[0]);
for(const f of fs.readdirSync(S))if(fs.statSync(p.join(S,f)).isFile()&&(html+data).includes(f))files.add(f);/* loose files such as hand.svg */
for(const f of fs.readdirSync(p.join(S,'eyes')))if(f.endsWith('.webp'))files.add('eyes/'+f);
for(const g of G)for(const w of g.items){const t=w.id+(w.t?'.'+w.t:'');files.add(`s/${t}.jpg`);files.add(`${w.v?'v':'p'}/${t}.jpg`);
 if(w.v){films.add(`v/${w.id}.mp4`);films.add(`v/${w.id}.loop.mp4`);if(w.a)files.add(`a/${w.id}.m4a`)}else files.add(`ph/${w.id}.jpg`)}
const missing=[...files,...films].filter(f=>!fs.existsSync(p.join(S,f)));if(missing.length){console.error('Missing from site/:\n'+missing.join('\n'));process.exit(1)}
fs.rmSync(O,{recursive:true,force:true});let bytes=0,n=0;const list={};
for(const f of files){const o=p.join(O,f);fs.mkdirSync(p.dirname(o),{recursive:true});fs.copyFileSync(p.join(S,f),o,fs.constants.COPYFILE_FICLONE);const z=fs.statSync(o).size;if(z>25*1024*1024){console.error('Too big: '+f);process.exit(1)}bytes+=z;n++}
/* the browser may keep pictures and sound for a day */
fs.writeFileSync(p.join(O,'_headers'),['p','ph','s','v','a','me','logos','eyes','icons','sfx'].map(d=>`/${d}/*\n  Cache-Control: public, max-age=86400\n`).join(''));
for(const f of films){const x=fs.readFileSync(p.join(S,f));list['/'+f]=[x.length,c.createHash('sha256').update(x).digest('hex').slice(0,16)]}
/* Cloudflare Pages: _worker.js answers only for the videos, everything else is plain files. The background .pages.dev address sends people
   to harshitsh.com (add ?stay to test it there) */
const once=(t,a,b)=>{if(t.split(a).length!=2)throw Error('Expected exactly once: '+a);return t.replace(a,()=>b)};
fs.writeFileSync(p.join(O,'_worker.js'),once(fs.readFileSync(p.join(__dirname,'worker.js'),'utf8'),"import films from './films.json' with {type:'json'};",'const films='+JSON.stringify({list})+';'));
fs.writeFileSync(p.join(O,'_routes.json'),JSON.stringify({version:1,include:['/v/*'],exclude:['/v/*.jpg']}));
fs.writeFileSync(p.join(O,'index.html'),once(html,'<meta charset="utf-8">',`<meta charset="utf-8"><link rel="canonical" href="https://harshitsh.com/"><script>if(location.hostname.endsWith('.pages.dev')&&!location.search.includes('stay'))location.replace('https://harshitsh.com'+location.pathname+location.search)</script>`));
/* what WhatsApp and Instagram show for a shared link. The site itself: the picture of the intro's last frame. Every film and every artist's photos also get
   their own small page with their own picture and name; they open the same site at that piece */
const {CODE,SLUG}=new Function(html.slice(html.indexOf('const CODE='),html.indexOf('/*links end*/'))+';return{CODE,SLUG}')(),U='https://harshitsh.com/',esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),main=fs.readFileSync(p.join(O,'index.html'),'utf8'),TT=/<title>(.*?)<\/title>/.exec(html)[1],WHAT='Harshit Shah films concerts, events and brands in India.';
const page=(name,path,title,what,img,big)=>fs.writeFileSync(p.join(O,name),once(main,'<link rel="canonical" href="https://harshitsh.com/">',`<link rel="canonical" href="${U+path}"><meta name="description" content="${esc(what)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Harshit Shah"><meta property="og:title" content="${title}"><meta property="og:description" content="${esc(what)}"><meta property="og:url" content="${U+path}"><meta property="og:image" content="${U+encodeURI(img)}">${big?'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">':''}<meta name="twitter:card" content="summary_large_image">`));
page('index.html','',TT,WHAT,'preview.jpg',1);page('about.html','about',TT,WHAT,'preview.jpg',1);page('all-work.html','all-work',TT,WHAT,'preview.jpg',1);let pages=0;
/* each link picture is made once and kept in online/pictures until its thumbnail or the name changes */
const PD=p.join(__dirname,'pictures'),OV=p.join(__dirname,'name-over.png'),jobs=[],keep=new Set;fs.mkdirSync(PD,{recursive:true});const ovh=c.createHash('md5').update(fs.readFileSync(OV)).digest('hex');
const picture=(s,src)=>{const h=c.createHash('md5').update(ovh).update(fs.readFileSync(p.join(S,src))).digest('hex').slice(0,8),n=`${s}-${h}.jpg`;keep.add(n);if(!fs.existsSync(p.join(PD,n)))jobs.push([p.join(S,src),p.join(PD,n)]);return'l/'+n};
for(const g of G){const P=g.items.filter(w=>!w.v),L=g.items.filter(w=>w.v);if(P.length)L.push(P[0]);for(const w of L){const s=SLUG({...w,title:g.title,g}),t=w.id+(w.t?'.'+w.t:'');page(s+'.html',s,esc(g.title)+', by Harshit Shah',w.v?`Film, ${w.d}`:`${P.length} ${P.length==1?'photo':'photos'}, ${w.d}`,picture(s,`${w.v?'v':'p'}/${t}.jpg`),1);pages++}}
if(jobs.length){const L=p.join(PD,'jobs.json');fs.writeFileSync(L,JSON.stringify(jobs));const q=require('child_process').spawnSync('osascript',['-l','JavaScript',p.join(__dirname,'pictures.js'),L,OV],{encoding:'utf8'});fs.rmSync(L,{force:true});if(q.status||jobs.some(j=>!fs.existsSync(j[1]))){console.error('Link pictures could not be made: '+q.stderr);process.exit(1)}}
fs.mkdirSync(p.join(O,'l'),{recursive:true});for(const f of fs.readdirSync(PD)){if(!f.endsWith('.jpg'))continue;if(keep.has(f))fs.copyFileSync(p.join(PD,f),p.join(O,'l',f));else fs.rmSync(p.join(PD,f))}
fs.writeFileSync(p.join(O,'404.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found, Harshit Shah</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;text-align:center;background:#0a0a0a;color:#f2f0ee;font:17px/1.35 "Helvetica Neue",Helvetica,Arial,sans-serif}a{color:inherit}</style><script>/* a link made before a title changed still finds its piece */const c=/-(\\w{5})$/.exec(location.pathname);if(c)location.replace("/?p="+c[1])</script><p>This page doesn\'t exist.</p><a href="/">See my work</a></html>');
const D=p.join(__dirname,'r2-done.json'),done=fs.existsSync(D)?JSON.parse(fs.readFileSync(D)):{},wait=Object.keys(list).filter(f=>done[f]!=list[f][1]);
fs.writeFileSync(p.join(__dirname,'films.json'),JSON.stringify({list}));
console.log(`${pages} piece links, ${n} files, ${(bytes/1e6).toFixed(0)} MB, ${films.size} videos in R2${wait.length?', STILL TO COPY with node r2-upload.js: '+wait.join(' '):''}`);
