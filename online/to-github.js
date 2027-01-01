/* Saves the code to GitHub. The repository is public, so only work that is on the site goes in:
   pictures and sound of hidden pieces, and the work sheet's own file, stay on this Mac.
   node online/to-github.js "what changed"            stages, commits and pushes
   node online/to-github.js --check                   stages and checks only */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const R=path.join(__dirname,'..'),git=(...a)=>execFileSync('git',a,{cwd:R,encoding:'utf8',maxBuffer:1e8});
const G=new Function(fs.readFileSync(path.join(R,'site/data.js'),'utf8').replace(/^const /,'var ')+';return G')();
const live=new Set,ids=new Set;
for(const g of G)for(const w of g.items){ids.add(w.id);const t=w.id+(w.t?'.'+w.t:'');live.add(`site/s/${t}.jpg`).add(`site/p/${t}.jpg`);if(w.a)live.add(`site/a/${w.id}.m4a`)}
const want=[...live].filter(f=>fs.existsSync(path.join(R,f)));
git('add','-A');
const gone=git('ls-files','-z','site/s','site/p','site/a').split('\0').filter(f=>f&&!live.has(f));
if(gone.length)git('rm','-q','--cached','--',...gone);
git('add','-f','--',...want);
/* stop if the name of a hidden piece is anywhere in what would be public */
const hidden=JSON.parse(fs.readFileSync(path.join(R,'work.json'),'utf8')).projects.flatMap(p=>p.items.map(i=>i.id)).filter(i=>!ids.has(i));
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),bad=[];
const files=git('ls-files','-z').split('\0').filter(Boolean);
for(const f of files){const text=/\.(js|mjs|json|html|md|sh|swift|svg|command|jsonc)$/.test(f)?git('show',':'+f):'';for(const h of hidden)if(new RegExp(esc(h)+'(?![A-Za-z0-9_])').test(f+'\n'+text))bad.push(f+': '+h)}
if(files.includes('work.json'))bad.push('work.json');
if(bad.length){console.error('Hidden work would become public, nothing was sent:\n'+bad.slice(0,20).join('\n'));process.exit(1)}
console.log(`${files.length} files ready, ${want.length} pictures and sounds, ${hidden.length} hidden pieces left out`);
if(process.argv[2]!='--check'){if(git('diff','--cached','--name-only')){git('commit','-q','-m',(process.argv[2]||'Update the site')+'\n\n'+'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>')}git('push','-q','origin','main');console.log('Pushed')}
