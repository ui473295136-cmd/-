import '../ganlu-policy-core.js';
const core=(globalThis as any).GanluPolicy;
const base=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const enc=new TextEncoder();
async function digest(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('');}
async function ipKey(s:string){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('');}
async function db(path:string,body?:unknown,method?:string){
 const res=await fetch(base+'/rest/v1/'+path,{method:method||(body===undefined?'GET':'POST'),headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation,resolution=merge-duplicates'},body:body===undefined?undefined:JSON.stringify(body)});
 if(!res.ok)throw Error('数据库操作失败');const text=await res.text();return text?JSON.parse(text):null;
}
function publicRoutes(routes:any[]){return routes.map(({adminDocumentId,...r})=>r);}
Deno.serve(async(req:Request)=>{
 const headers={'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,x-admin-token','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
 const reply=(o:unknown,status=200)=>new Response(JSON.stringify(o),{status,headers});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 try{
  if(req.method==='GET'){const [c]=await db('ganlu_admin_catalog?id=eq.true&select=revision,routes,updated_at');return reply({...c,routes:publicRoutes(c.routes)});}
  if(req.method!=='POST')return reply({error:'不支持的操作'},405);
  // Stream with a hard cap rather than trusting Content-Length.
  const reader=req.body?.getReader();if(!reader)return reply({error:'缺少请求内容'},400);
  let size=0;const chunks:Uint8Array[]=[];while(true){const x=await reader.read();if(x.done)break;size+=x.value.length;if(size>12000000){await reader.cancel();return reply({error:'文件过大，最多8MB'},413);}chunks.push(x.value);}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  const b=JSON.parse(new TextDecoder().decode(bytes));
  if(b.action==='login'){
   if(typeof b.password!=='string'||b.password.length>128)return reply({error:'请输入密码'},400);
   const ip=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
   const r=await db('rpc/ganlu_admin_login',{pass:b.password,ip_hash:await ipKey(ip)});return reply(r,r.status||200);
  }
  const token=req.headers.get('x-admin-token')||'';if(!/^[a-f0-9]{64}$/.test(token))return reply({error:'请先登录管理员后台'},401);
  const hash=await digest(token);const sessions=await db('ganlu_admin_sessions?token_hash=eq.'+hash+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=token_hash');
  if(!sessions.length)return reply({error:'登录已过期，请重新登录'},401);
  if(b.action==='logout'){await db('ganlu_admin_sessions?token_hash=eq.'+hash,undefined,'DELETE');return reply({ok:true});}
  if(b.action==='boot'){const [[catalog],drafts,history,documents]=await Promise.all([db('ganlu_admin_catalog?id=eq.true'),db('ganlu_admin_drafts?order=updated_at.desc'),db('ganlu_admin_versions?select=revision,summary,created_at&order=revision.desc&limit=50'),db('ganlu_admin_documents?select=id,name,size,created_at&order=created_at.desc&limit=100')]);return reply({catalog,drafts,history,documents});}
  if(b.action==='upload'){
   if(typeof b.name!=='string'||b.name.length>240||!/^.+\.(pdf|docx|xlsx|txt|csv|json)$/i.test(b.name)||typeof b.body!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(b.body)||typeof b.text!=='string'||b.text.length>500000)return reply({error:'文件格式或文本长度不正确'},400);
   const actual=atob(b.body).length;if(actual>8*1024*1024||actual===0)return reply({error:'文件不能为空，最多8MB'},400);
   const [d]=await db('ganlu_admin_documents',{name:b.name,mime:String(b.mime||'application/octet-stream').slice(0,100),size:actual,body:b.body,extracted_text:b.text});return reply({id:d.id,name:d.name,size:d.size});
  }
  if(b.action==='document'){
   if(!/^[a-f0-9-]{36}$/.test(b.id||''))return reply({error:'文件编号不正确'},400);
   const [d]=await db('ganlu_admin_documents?id=eq.'+b.id);return d?reply(d):reply({error:'文件不存在'},404);
  }
  if(['draft','publish'].includes(b.action)){
   const errs=core.validate(b.route);if(errs.length)return reply({error:errs.join('；')},400);
   if(b.route.adminDocumentId){const found=await db('ganlu_admin_documents?id=eq.'+encodeURIComponent(b.route.adminDocumentId)+'&select=id');if(!found.length)return reply({error:'源文件未保存，请重新上传'},400);}
   if(b.action==='draft'){await db('ganlu_admin_drafts',{id:b.route.id,payload:b.route,updated_at:new Date().toISOString()});return reply({ok:true});}
   if(!Number.isInteger(b.revision))return reply({error:'版本号缺失，请刷新后台'},400);
   const [c]=await db('ganlu_admin_catalog?id=eq.true');const routes=c.routes.filter((r:any)=>r.id!==b.route.id);routes.push(b.route);
   const result=await db('rpc/ganlu_admin_publish',{expected_revision:b.revision,next_routes:routes,change_summary:'发布：'+b.route.name});
   // A saved draft remains available; never let draft cleanup turn a successful publish into a failed response.
   return reply(result,result.status||200);
  }
  if(b.action==='rollback'){
   if(!Number.isInteger(b.target)||!Number.isInteger(b.revision))return reply({error:'版本号不正确'},400);
   const [v]=await db('ganlu_admin_versions?revision=eq.'+b.target);if(!v)return reply({error:'版本不存在'},404);
   const r=await db('rpc/ganlu_admin_publish',{expected_revision:b.revision,next_routes:v.routes,change_summary:'恢复至版本 '+b.target});return reply(r,r.status||200);
  }
  return reply({error:'未知操作'},400);
 }catch(e){return reply({error:e instanceof SyntaxError?'请求格式不正确':'操作未完成，请稍后重试'},500);}
});
