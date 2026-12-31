// Supabase Edge Function. The caller supplies no round, signature, number or seed.
import { bls12_381 as bls } from 'npm:@noble/curves@1.8.2/bls12-381';

const chain='52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971';
const publicKey='83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a';
const headers={
 'Access-Control-Allow-Origin':'*',
 'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info',
 'Access-Control-Allow-Methods':'POST, OPTIONS'
};
const reply=(status,body)=>Response.json(body,{status,headers});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers});
 if(req.method!=='POST')return reply(405,{error:'POST only'});
 const token=req.headers.get('authorization');
 if(!token?.startsWith('Bearer '))return reply(401,{error:'Sign in'});
 const url=Deno.env.get('SUPABASE_URL');
 const auth={apikey:Deno.env.get('SUPABASE_ANON_KEY'),Authorization:token};
 const rpc=async (name,args,access=auth)=>{
   const res=await fetch(url+'/rest/v1/rpc/fairdraw_'+name,{
     method:'POST',headers:{...access,'Content-Type':'application/json'},body:JSON.stringify(args)
   });
   if(!res.ok) throw Error('Request failed');
   return res.json();
 };
 try{
   const session=await fetch(url+'/auth/v1/user',{headers:auth});
   if(!session.ok)return reply(401,{error:'Invalid session'});
   const {id}=await session.json();
   if(!id || await rpc('action',{op:'staff'})!=='organizer')return reply(403,{error:'Organizer required'});
   const d=await rpc('challenge_info',{});
   if(!d.locked_at || d.proof || !d.round || Date.now()<Date.parse(d.draw_at))
     return reply(409,{error:'Draw unavailable'});
   const res=await fetch('https://api.drand.sh/'+chain+'/public/'+d.round,{signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error('No beacon');
   const b=await res.json();
   const bytes=new DataView(new ArrayBuffer(8));
   bytes.setBigUint64(0,BigInt(d.round));
   const message=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
   if(b.round!==d.round || !/^[a-f0-9]{96}$/.test(b.signature) ||
      !bls.verifyShortSignature(b.signature,message,publicKey))throw Error('Invalid signature');
   const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
   const proof=await rpc('finish',{beacon:d.round,sig:b.signature,operator:id},{apikey:key,Authorization:'Bearer '+key});
   return reply(200,proof);
 }catch{
   return reply(503,{error:'Draw paused. Check the published result before retrying the same round.'});
 }
});
