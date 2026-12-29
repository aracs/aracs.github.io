
// Supabase Auth, REST and Storage. A public project key identifies the project.
// Only a signed-in, allowlisted editor can read drafts or commit a revision.
const filename=m=>m.id+'.'+mimeExt[m.mime];
function projectConfig(form){
 let url;
 try{url=new URL(form.url)}catch{throw Error('Enter your Supabase project URL.')}
 if(url.username||url.password||url.pathname!=='/'||url.search||url.hash||!((url.protocol==='https:'&&/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname)&&!url.port)||(['127.0.0.1','localhost'].includes(url.hostname)&&['http:','https:'].includes(url.protocol))))throw Error('Use the project URL shown in Supabase, such as https://your-ref.supabase.co.');
 const key=form.key;
 let anon=false;
 try{anon=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{}
 if(!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)&&!(anon&&key.startsWith('eyJ')))throw Error('Use only a publishable key or legacy anon key. Secret and service-role keys are not allowed.');
 return {url:url.origin,key};
}
async function call(path,opts={}){
 const auth=path.startsWith('/auth/v1/token');
 if(!auth&&!session)throw Error('Sign in to Supabase first.');
 if(!auth&&Date.now()+60000>session.expires){
  const renewed=await call('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:session.refresh_token}});
  session={...renewed,expires:Date.now()+1000*renewed.expires_in};
 }
 const headers={apikey:connection.key};
 if(!auth)headers.Authorization='Bearer '+session.access_token;
 let body=opts.body;
 if(body!=null){headers['Content-Type']=opts.type||'application/json';if(!opts.type)body=JSON.stringify(body)}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
 let res;
 try{
  res=await fetch(connection.url+path,{method:body?'POST':'GET',headers,body,cache:'no-store',signal:controller.signal});
 }catch{throw Error('Could not reach Supabase. Check the project URL and network, then try again.')}
 finally{clearTimeout(timer)}
 if(res.ok&&opts.blob)return res.blob();
 const raw=await res.text();let out;
 try{out=JSON.parse(raw)}catch{out={}}
 if(!res.ok)throw Error(out.message||out.msg||out.error_description||out.error||'Supabase returned '+res.status+'. Check the setup SQL and editor permissions.');
 return out;
}
function progress(title){
 const d=modal(title,'<div class="row">'+icon('loader-circle','spin')+'<span id="task-info">Connecting…</span></div>');
 d.busy=true;$('.ic',d).hidden=true;
 return {say:msg=>$('#task-info',d).textContent=msg,end:()=>d.close()};
}
const draftMeta=async()=> (await call('/rest/v1/atelier_draft?id=eq.1&select=revision,updated_at'))[0];
async function login(){
 if(!valid($('#login')))return;
 const form=readForm($('#login'));
 const cfg=projectConfig(form);
 const job=progress('Signing in');
 const previous=connection;connection=cfg;
 try{
  const token=await call('/auth/v1/token?grant_type=password',{body:{email:form.email,password:$('#password').value}});
  session={...token,expires:Date.now()+token.expires_in*1000};
  const allow=await call('/rest/v1/atelier_editors?select=user_id');
  if(!allow.some(x=>x.user_id===session.user.id))throw Error('This account is not an editor. Run the editor access statement in Step 2.');
  const meta=await draftMeta();
  if(cloudLink?.url!==connection.url)cloudLink=null;
  saveState();render();
  toast(meta?'Connected. Check the latest draft before saving.':'Connected. Ready for your first draft.');
 }catch(e){session=null;connection=previous;throw e}
 finally{job.end()}
}
function cloudPage(){
 const connected=!!session;
 page.innerHTML=titlebar('Supabase',connected?btn('signout','Sign out','log-out'):btn('sql','Download SQL','download'),'Store drafts privately and publish the exhibition from one place.')+
 `<div class="split">
 <div class="stack">
 ${connected?`<section class="panel stack"><div class="spread"><div class="row">${sbLogo}<h3>Connected</h3></div><span class="status on">Editor</span></div>
 <div><h4 class="clip">${esc(session.user.email)}</h4><small class="clip">${esc(connection.url)}</small></div>
 <p>Save the complete workspace privately or load the latest saved draft on this device. Changes only go live when you publish.</p>
 <div class="row wrap">${btn('push','Save cloud draft','cloud-upload','dark')}${btn('pull','Load latest draft','cloud-download')}</div>
 ${hint('Sign-in lasts for this tab. Local copies stay on this device after sign-out. Use Backups to clear them.')}</section>
 <section class="panel stack"><div class="spread"><h3>Public gallery</h3><div id="live-state"></div></div><p>Publish first, then download the connected page and put it on your web host as index.html. Future publications appear when the page reloads.</p>
 <div class="row wrap">${btn('publish','Publish','arrow-up-right','accent')}${btn('connected','Download index.html','download')}</div></section>
 <div class="spread"><h3>Cloud history</h3>${ib('refresh','refresh-cw','Refresh history')}</div><div id="revisions" class="card-list"><div class="panel">Loading versions…</div></div>`:
 `<section class="panel stack" id="login"><div class="row">${sbLogo}<h3>Connect project</h3></div>
 ${field('url','Project URL',connection.url||'','url','required placeholder="https://your-ref.supabase.co" autocomplete="off"')}
 ${field('key','Publishable key',connection.key||'','text','required placeholder="sb_publishable_…" autocomplete="off" spellcheck="false"','Never enter a secret or service-role key.')}
 <div class="rule"></div>
 ${field('email','Editor email','','email','required autocomplete="username"')}
 ${field('password','Password','','password','required id="password" autocomplete="current-password"')}
 ${btn('connect','Sign in to Supabase','arrow-right','dark big')}
 <small>Only the project URL and public key are saved locally. Your password and signed-in session are never included in downloads.</small></section>
 ${hint('You can keep working offline. Sign in only when you want to sync drafts or publish online.')}`}
 </div>
 <div class="stack">
 <section class="panel stack"><h3>First-time setup</h3>
 <div class="stack tight"><div class="row"><span class="number">1</span><h4>Create the tables</h4></div><p>Use a new project. Run the supplied SQL in Supabase SQL Editor to create the private workspace, public gallery and image buckets.</p>
 ${btn('copy-sql','Copy setup SQL','copy')}${btn('sql','Download SQL','download')}</div>
 <div class="stack tight"><div class="row"><span class="number">2</span><h4>Grant editor access</h4></div>
 <p>Create a confirmed email and password user in Authentication → Users. Run this second statement using the editor’s email.</p>
 ${field('grant','Editor email','','email','placeholder="artist@example.com" id="grant" required')}${btn('grant','Copy editor SQL','copy')}</div>
 <div class="stack tight"><div class="row"><span class="number">3</span><h4>Sign in and publish</h4></div>
 <p>Find the project URL and publishable key in the Connect panel. Sign in here with the editor account. Choose Publish, then download the connected gallery once for hosting.</p></div></section>
 <section class="panel stack"><div class="row">${icon('shield-check')}<h4>What stays private</h4></div><p>The draft and originals use editor-only access. Publishing copies visible images to public storage. Previously shared image links remain public until removed in Storage.</p></section>
 </div></div>`;
 if(connected){historyList();publicationStatus()}
}
async function historyList(){
 const div=$('#revisions');if(!div)return;
 try{
  const list=await call('/rest/v1/atelier_history?select=revision,updated_at,published&order=updated_at.desc&limit=20');
  div.innerHTML=list.map((r,i)=>`<div class="list-entry"><div class="grow"><h4>${r.published?'Published':'Draft'}${!i?' · Latest':''}</h4><small>${date(r.updated_at)}</small></div>${btn('version:'+r.revision,'Load','history','mini')}</div>`).join('')||'<p class="panel muted">No cloud drafts yet.</p>';
 }catch(e){div.innerHTML=hint(e.message,'bad')}
}
async function listBucket(bucket){
 const found=new Set();
 for(let offset=0;;offset+=100){
  const page=await call('/storage/v1/object/list/'+bucket,{body:{prefix:'',limit:100,offset,sortBy:{column:'name',order:'asc'}}});
  if(!Array.isArray(page))throw Error('Could not read the media list.');
  page.forEach(v=>found.add(v.name));if(page.length<100)break;
 }
 return found;
}
function mediaBlob(m){
 const raw=atob(verifyImage(m,url(m.id)).split(',')[1]);
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Blob([bytes],{type:m.mime});
}
async function uploadBucket(bucket,list,job){
 const stored=await listBucket(bucket);
 const todo=list.filter(m=>!stored.has(filename(m)));
 for(const [i,m] of todo.entries()){
  job.say('Uploading '+(i+1)+' of '+todo.length+' · '+m.name);
  await call('/storage/v1/object/'+bucket+'/'+filename(m),{body:mediaBlob(m),type:m.mime});
 }
}
async function push(publish,approved){
 const job=progress(publish?'Publishing exhibition':'Saving private draft');
 try{
  validateDocument(clone(doc));
  const head=await draftMeta();
  const base=cloudLink?.url===connection.url?cloudLink.revision:null;
  if((head?.revision||null)!==base && (!approved || approved!==head?.revision)){
   if(!head)throw Error('This cloud draft no longer exists. Check your project or reload the latest copy.');
   job.end();
   ask('A different draft is saved online','The cloud version was saved on '+date(head.updated_at)+'. Cancel to load it from Supabase, or intentionally replace it with this workspace. The previous version stays in cloud history.',publish?'Replace and publish':'Replace cloud draft',()=>push(publish,head.revision));
   return;
  }
  const edition=publish?publicData(visible(),true):null;
  await uploadBucket('atelier-vault',doc.media,job);
  if(publish){
   const used=new Set([doc.artist.studio,doc.artist.signature,...visible().flatMap(mediaKeys)]);
   await uploadBucket('atelier-public',doc.media.filter(m=>used.has(m.id)),job);
  }
  job.say('Saving version…');
  const revision=await call('/rest/v1/rpc/atelier_commit',{body:{p_expected:approved||base,p_document:doc,p_public:edition}});
  cloudLink={url:connection.url,revision};saveState();render();
  toast(publish?'Exhibition published. Refresh your connected gallery.':'Private cloud draft saved');
 }finally{job.end()}
}
async function pull(revision){
 const job=progress('Loading gallery');
 try{
  const latest=await draftMeta();
  if(!latest)throw Error('There is no saved cloud draft yet.');
  const target=revision||latest.revision;
  const row=(await call('/rest/v1/atelier_history?select=document&revision=eq.'+encodeURIComponent(target)))[0];
  if(!row)throw Error('This version is unavailable. Refresh the history and try again.');
  const incoming=validateDocument(row.document),assets={};
  for(const [i,m] of incoming.media.entries()){
   if(files[m.id]){verifyImage(m,files[m.id]);continue}
   job.say('Downloading '+(i+1)+' of '+incoming.media.length+' · '+m.name);
   const blob=await call('/storage/v1/object/authenticated/atelier-vault/'+filename(m),{blob:true});
   assets[m.id]=verifyImage(m,await dataURL(blob));
  }
  cloudLink={url:connection.url,revision:latest.revision};
  commit('Loaded cloud draft',()=>doc=incoming,assets);
 }finally{job.end()}
}
async function copyText(text){
 try{await navigator.clipboard.writeText(text);toast('SQL copied')}
 catch{const d=modal('Copy SQL',`<textarea readonly class="code" rows="14">${esc(text)}</textarea>`);$('textarea',d).select()}
}
function exportLive(){
 const config=projectConfig(connection);
 const embedded={...architecture,'assets/artist/signature.svg':url('signature')};
 download('index.html',galleryHTML({embedded,live:config}));
 toast('Connected gallery downloaded');
}
const confirmPull=key=>ask('Load cloud draft?','This replaces the current workspace and creates a local restore point. It leaves the public gallery unchanged.','Load version',()=>pull(key),false);
Object.assign(actions,{
 sql:()=>download('Atelier Supabase.sql',SQL,'text/plain'),
 'copy-sql':()=>copyText(SQL),
 grant:()=>{
  const email=$('#grant');if(!email.reportValidity())return;
  if(!/^[\w.+-]+@[\w.-]+$/.test(email.value))throw Error('Use a standard email address or edit the SQL file manually.');
  return copyText(`insert into public.atelier_editors(user_id)\nselect id from auth.users where lower(email)=lower('${email.value}') on conflict do nothing;`);
 },
 connect:login,connected:exportLive,refresh:historyList,
 signout:async()=>{try{await call('/auth/v1/logout?scope=local',{body:{}})}catch{}finally{session=null;render();toast('Signed out on this device')}},
 push:()=>push(false),pull:()=>confirmPull(null),version:confirmPull,
 'publish-live':()=>{const publishPanel=activeDialog();ask('Publish this exhibition?',`${visible().length} artworks, your artist profile and contact details will be public. This will also save your full private workspace.`, 'Publish now',async()=>{publishPanel.close();await push(true)},false)}
});


async function publicationStatus(){
 const el=$('#live-state');
 try{
  const item=(await call('/rest/v1/atelier_live?id=eq.1&select=revision,updated_at'))[0];
  if(!el)return;
  el.innerHTML=item?btn('pause:'+item.revision,'Unpublish','eye-off','mini warn'):'<span class="status">Offline</span>';
 }catch{if(el)el.textContent='Status unavailable'}
}
actions.pause=id=>ask('Unpublish the exhibition?','The connected gallery will stop showing artworks on its next load. Private drafts, existing image links and standalone exports are unaffected.','Unpublish',async()=>{
 await call('/rest/v1/rpc/atelier_unpublish',{body:{p_revision:id}});
 render();toast('Gallery unpublished');
});

