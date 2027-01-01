/* Runs on Cloudflare. Plays the videos from the private R2 bucket and answers "send me bytes x to y", which phones need to play video.
   While the SITE_KEY secret is set the whole site is private: it opens only after /open/<key>. */
import films from './films.json' with {type:'json'};
const {list}=films;
const same=async(a,b)=>{const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),[x,y]=await Promise.all([h(a),h(b)]);let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return !d};
const no=(s=404,H={})=>new Response(s==404?'Not found':null,{status:s,headers:{'Cache-Control':'no-store',...H}});
export default{async fetch(q,env,ctx){
 const u=new URL(q.url),lock=env.LOCKED!=='no';if(q.method!='GET'&&q.method!='HEAD')return no(405);
 if(lock){const K=env.SITE_KEY||'';if(K.length<16)return no();/* no key set: stay shut */
  if(u.pathname.startsWith('/open/'))return await same(u.pathname.slice(6),K)?new Response(null,{status:302,headers:{Location:'/','Cache-Control':'no-store','Set-Cookie':`k=${K}; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax`}}):no();
  const k=/(?:^|;\s*)k=([^;]+)/.exec(q.headers.get('Cookie')||'')?.[1];if(!k||!await same(k,K))return no()}
 let path;try{path=decodeURIComponent(u.pathname)}catch{return no(400)}
 const r=Object.hasOwn(list,path)?await film(q,env,ctx,u,path):await env.ASSETS.fetch(q);
 if(!lock)return r;const o=new Response(r.body,r);o.headers.set('X-Robots-Tag','noindex, nofollow');if(!o.headers.has('ETag')||r.status==200||r.status==206)o.headers.set('Cache-Control','private, no-cache');return o}};
async function film(q,env,ctx,u,path){
 const[size,hash]=list[path],tag=`"${hash}"`,H={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Cache-Control':'public, max-age=86400',ETag:tag};
 let a=0,b=size-1,code=200;const g=/^bytes=(\d*)-(\d*)$/.exec(q.headers.get('Range')||''),ir=q.headers.get('If-Range');
 if(!g&&q.headers.get('If-None-Match')==tag)return new Response(null,{status:304,headers:H});
 if(g&&(g[1]||g[2])&&(!ir||ir==tag)){if(g[1]){a=+g[1];if(g[2])b=Math.min(b,+g[2])}else a=Math.max(0,size-+g[2]);if(a>b||a>=size)return no(416,{'Content-Range':`bytes */${size}`});code=206;H['Content-Range']=`bytes ${a}-${b}/${size}`}
 H['Content-Length']=String(b-a+1);if(q.method=='HEAD')return new Response(null,{status:code,headers:H});
 const o=await env.VIDEOS.get(path.slice(1),{range:{offset:a,length:b-a+1}});if(!o)return no();
 return new Response(o.body,{status:code,headers:H})}
