
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const esc=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
const pick=(obj,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,obj[k]??'']));
const fmt=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
const date=d=>new Date(d).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const icon=(name,cls='')=>`<svg class="i ${cls}" aria-hidden="true"><use href="#ic-${name}"/></svg>`;
const action=(a,html,cls='',title='',attr='')=>`<button type="button" class="${cls}" data-do="${esc(a)}" ${title?`aria-label="${esc(title)}" title="${esc(title)}"`:''} ${attr}>${html}</button>`;
const btn=(a,label,ic,cls='',attr='')=>action(a,(ic?icon(ic):'')+esc(label),'btn '+cls,'',attr);
const ib=(a,ic,title,cls='',attr='')=>action(a,icon(ic),'ic '+cls,title,attr);
const hint=(t,cls='')=>`<div class="alert ${cls}">${icon(cls==='bad'?'circle-alert':cls==='good'?'circle-check':'info')}<span>${esc(t)}</span></div>`;
const field=(key,label,val='',type='text',extra='',help='')=>`<label class="field"><span class="label">${esc(label)}${type==='range'?`<output>${esc(val)}%</output>`:''}</span>${type==='textarea'?`<textarea name="${key}" ${extra}>${esc(val)}</textarea>`:`<input name="${key}" type="${type}" value="${esc(val)}" ${extra}>`}${help?`<small>${esc(help)}</small>`:''}</label>`;
const toggle=(key,label,checked,help='')=>`<label class="toggle"><span>${esc(label)}${help?`<small>${esc(help)}</small>`:''}</span><input name="${key}" type="checkbox" ${checked?'checked':''}></label>`;
const options=(dict,val)=>Object.entries(dict).map(([k,v])=>`<option value="${esc(k)}" ${String(val)===k?'selected':''}>${esc(v)}</option>`).join('');
const select=(key,label,dict,val,extra='')=>`<label class="field">${label?`<span>${esc(label)}</span>`:''}<select name="${key}" ${extra}>${options(dict,val)}</select></label>`;
const status=w=>`<span class="status ${w.visibility==='on'?'on':w.visibility}">${visibility[w.visibility]}</span>`;
const titlebar=(title,controls='',description='',count)=>`<div class="head spread"><div><div class="row"><h1>${esc(title)}</h1>${count!=null?`<span class="count">${count}</span>`:''}</div>${description?`<p>${esc(description)}</p>`:''}</div><div class="tools">${controls}</div></div>`;
const sbLogo='<svg class="sb-sign" viewBox="0 0 24 24" aria-hidden="true"><path fill="#249969" d="M1 13 12 0h1v11h10L12 24h-1V13z"/><path fill="#48cd92" d="M1 13 12 0h1l-2 13z"/></svg>';
const rooms={hall1:'Window & bench',hall2:'Olive tree',hall3:'Sunlit wall',hall4:'Quiet plaster'};
const finishes={auto:'Original wood',oak:'Light oak',ebony:'Ebony',brass:'Brass',white:'White',canvas:'Unframed'};
const visibility={on:'On view',draft:'Draft',archived:'Archived'};
const sales={'':'Not displayed',Available:'Available',Reserved:'Reserved',Sold:'Sold','Private collection':'Private collection','On request':'On request'};
const sections={art:['Artworks','images'],show:['Exhibition','gallery-horizontal-end'],media:['Media library','image'],profile:['Artist profile','user-round'],settings:['Site settings','settings-2'],backup:['Backups','history'],cloud:['Supabase','database']};
const sortModes={order:'Exhibition order',title:'Title A–Z',new:'Newest first',old:'Oldest first'};
const defaultSite={collection:'Selected works',enter:'Enter gallery',contactTitle:'Get in touch',contactText:'For availability, commissions or studio visits, write to',inquiry:'Inquire about this work',contactForm:true,showSound:true,doors:true,instant:false,plaques:true,zoom:true,thumbnails:true,duration:2560,pageTitle:'',description:''};
const workDefaults={visibility:'on',availability:'',price:'',showPrice:false,series:'',edition:'',inventory:'',internal:'',inquire:true,views:[],frame:'auto',scale:100,focus:50};
const mediaKeys=a=>[a.image,...a.views.map(v=>v.image)].filter(Boolean);
const visible=()=>doc.works.filter(w=>w.visibility==='on');
const findWork=id=>doc.works.find(w=>w.id===id);
const media=id=>doc.media.find(m=>m.id===id);
const url=id=>id==='signature'?SEED.embedded['assets/artist/signature.svg']:files[id]||'';
const seedKeys=new Set(['assets/artist/signature.svg',SEED.artist.studio,...SEED.works.map(w=>w.image)]);
const architecture=Object.fromEntries(Object.entries(SEED.embedded).filter(([k])=>!seedKeys.has(k)));
const mimeExt={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
const meta=(id,name,data,alt='')=>({id,name,alt,mime:data.slice(5,data.indexOf(';')),size:Math.round(data.split(',')[1].length*.75),width:0,height:0});
const page=$('#main');
let doc, files={},db, memoryOnly=false, timeline=[],future=[], section='art',layout='grid',tab='all',order='order',query='',availability='any',selected=new Set(),toastTimer,connection={},session=null,cloudLink=null,dirty=0,saved=0;
const actions={};
function sample(){
  const artist={...SEED.artist,statement:SEED.artist.statement.join('\n\n'),signature:'signature',studio:'s01',location:'',link:'',linkLabel:''};
  const library=[];
  function attach(id,name,key,alt){
    files[id]=SEED.embedded[key];
    library.push(meta(id,name,files[id],alt));
    return id;
  }
  const works=SEED.works.map((w,i)=>({...workDefaults,...w,id:'w'+(i+1),image:attach('a0'+(i+1),w.title+'.webp',w.image,w.alt),focus:i===1?41:50,views:[]}));
  attach('s01','Studio.webp',SEED.artist.studio,artist.studioAlt);
  return {artist,works,media:library,site:{...defaultSite}};
}
const activeDialog=()=>$$('dialog[open]').at(-1);
function toast(message){
  const t=$('#toast');clearTimeout(toastTimer);t.textContent=message;t.hidden=false;
  toastTimer=setTimeout(()=>t.hidden=true,4600);
}
function fail(e){
  const msg=e?.message||String(e),d=activeDialog();
  if(d){$('.err',d).innerHTML=hint(msg,'bad');return}
  toast(msg);
}
function modal(title,body,foot='',cls='',tools=''){
  hideMenu();
  const d=document.createElement('dialog');
  d.className=cls;
  d.setAttribute('aria-label',title);
  d.innerHTML=`<div class="bar"><h2>${esc(title)}</h2>${tools}${ib('close','x','Close')}</div><div class="err"></div><div class="content">${body}</div>${foot?`<div class="foot">${foot}</div>`:''}`;
  d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('cancel',e=>{e.preventDefault();dismiss(d)});
  document.body.append(d);d.showModal();
  return d;
}
function dismiss(d){
  if(!d||d.busy)return;
  if(d.changed)return ask('Discard changes?','Your edits in this panel have not been saved.','Discard changes',()=>d.close());
  d.close();
}
function ask(title,text,label,yes,danger=true){
  const d=modal(title,`<p>${esc(text)}</p>`,`<div class="grow"></div>${btn('close','Cancel')}${btn('yes',label,'',danger?'red':'dark')}`);
  d.yes=async()=>{d.close();await yes()};
}
function download(file,contents,mime='text/html'){
  const a=document.createElement('a');const u=URL.createObjectURL(new Blob([contents],{type:mime}));
  a.href=u;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
function hideMenu(){$('#pop').hidden=true}
function menu(el,body){
  const pop=$('#pop');pop.innerHTML=body;pop.hidden=false;
  const r=el.getBoundingClientRect();
  pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-10,r.right-pop.offsetWidth))+'px';
  pop.style.top=Math.max(8,r.bottom+6+pop.offsetHeight>innerHeight?r.top-pop.offsetHeight-6:r.bottom+6)+'px';
  $('button',pop)?.focus({preventScroll:true});
}
const menuItem=(a,name,ic,cls='')=>action(a,icon(ic)+esc(name),cls);
function readForm(root){
 const values={};
 for(const el of $$('input[name],select[name],textarea[name]',root)){
  values[el.name]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value.trim();
 }
 return values;
}
function valid(root){
 for(const el of $$('input,textarea,select',root))if(!el.checkValidity()){el.closest('details')?.setAttribute('open','');el.reportValidity();return false}
 return true;
}
async function init(){
  doc=sample();
  try{
    db=await new Promise((ok,bad)=>{
      const r=indexedDB.open('atelier-studio-v1',1);
      r.onupgradeneeded=()=>{r.result.createObjectStore('studio');r.result.createObjectStore('media')};
      r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);
    });
    const get=store=>new Promise((ok,bad)=>{
      const r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);
    });
    const [[cached],images]=await Promise.all([get('studio'),get('media')]);
    if(cached){doc=cached.doc;timeline=cached.timeline||[];connection=cached.connection||{};cloudLink=cached.cloudLink}
    for(const {id,data} of images)files[id]=data;
  }catch{memoryOnly=true}
  try{layout=localStorage.getItem('atelier.layout')==='list'?'list':'grid'}catch{}
  render();
  if(memoryOnly)toast('Local storage unavailable. Download a backup before closing.');
}
function saveState(newFiles={}){
 Object.assign(files,newFiles);
 const stamp=++dirty;
 if(!db||memoryOnly){refreshStatus();return}
 try{
  const t=db.transaction(['studio','media'],'readwrite');
  t.objectStore('studio').put({doc,timeline,connection,cloudLink},'workspace');
  for(const [id,data] of Object.entries(newFiles))t.objectStore('media').put({id,data},id);
  t.oncomplete=()=>{saved=stamp;refreshStatus()};
  t.onabort=()=>{memoryOnly=true;refreshStatus();toast('Storage limit reached. Export a backup before closing.')};
 }catch{memoryOnly=true}
 refreshStatus();
}
const snapshot=label=>({label,time:new Date().toISOString(),data:clone(doc)});
function commit(label,change,newFiles={}){
 timeline.unshift(snapshot(label));timeline=timeline.slice(0,15);future=[];
 change();saveState(newFiles);selected.clear();render();toast(label);
}
function undo(redo=false){
 const stack=redo?future:timeline, item=stack.shift();
 if(!item)return;
 (redo?timeline:future).unshift(snapshot(item.label));
 doc=clone(item.data);selected.clear();saveState();render();toast((redo?'Redid ':'Undid ')+item.label.toLowerCase());
}
function refreshStatus(){
 const el=$('#save-status');
 if(el&&formDraft?.changed){el.innerHTML=icon('circle-dashed','small')+'<span>Unsaved edits</span>';return}
 if(el)el.innerHTML=icon(memoryOnly?'circle-alert':dirty===saved?'circle-check':'clock-3','small')+`<span>${memoryOnly?'Unsaved':dirty===saved?'Saved locally':'Saving…'}</span>`;
}
function nav(key){
 if(!sections[key])return;
 section=key;selected.clear();query='';document.body.classList.remove('menu');render();window.scrollTo(0,0);
}
function chrome(){
 const link=k=>action('nav:'+k,icon(sections[k][1])+sections[k][0]+(k==='art'?`<em>${doc.works.length}</em>`:''),'nav'+(section===k?' on':''),'',section===k?'aria-current="page"':'');
 const mark=`<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">${Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30},20,20)" d="M19 20C14 11 15 2 19 1Q23 0 23 6Q24 13 19 20"/>`).join('')}<circle cx="20" cy="20" r="4"/></svg>`;
 const initials=doc.artist.name.trim().split(/\s+/).slice(0,2).map(a=>a[0]).join('');
 $('#sidebar').innerHTML=action('nav:art',mark+'Atelier','brand')+`
 <div class="side-label kicker">Portfolio</div><nav>${['art','show','media','profile'].map(link).join('')}</nav>
 <div class="side-label kicker">Manage</div><nav>${['settings','backup'].map(link).join('')}</nav>
 <div class="sidebar-foot">${action('nav:cloud',`<span class="row">${sbLogo} Supabase</span><p>${session?'Signed in as '+esc(session.user.email):'Sync your artwork and publish online.'}</p><span class="row call">${session?'Manage connection':'Connect Supabase'} ${icon('arrow-up-right','small')}</span>`,'sb-box')}
 ${action('nav:profile',`<span class="avatar">${esc(initials)}</span><span class="grow"><span class="clip">${esc(doc.artist.name)}</span><small>Artist workspace</small></span>${icon('chevrons-up-down','small')}`,'user')}</div>`;
 $('#top').innerHTML=`${ib('sidebar','panel-left','Toggle sidebar')}<div class="sep"></div><div class="crumb row"><span>Workspace</span>${icon('chevron-right','small')}<b>${sections[section][0]}</b></div>
 <div class="grow"></div><div id="save-status"></div><div class="sep"></div>${action('preview',icon('eye')+'<span>Preview</span>','btn','Preview gallery')}${action('publish','Publish '+icon('arrow-up-right','small'),'btn dark')}`;
 refreshStatus();
}
function render(){
 hideMenu();chrome();
 ({art:catalogue,show:exhibition,media:library,profile:profilePage,settings:settingsPage,backup:backups,cloud:cloudPage})[section]();
}
function searchBox(text){
 return `<label class="search">${icon('search')}<input id="search" type="search" placeholder="${text}" aria-label="${text}" value="${esc(query)}"><kbd>/</kbd></label>`;
}
const tabs=(values,active)=>`<div class="tabs">${values.map(([k,v,n])=>action('tab:'+k,esc(v)+(n==null?'':` <b>${n}</b>`),active===k?'chosen':'','',`aria-pressed="${active===k}"`)).join('')}</div>`;
function catalogue(){
 const count=k=>doc.works.filter(w=>[w.type,w.visibility].includes(k)).length;
 page.innerHTML=titlebar('Artworks',btn('new','Add artwork','plus','accent big'))+
 tabs([['all','All works',doc.works.length],['Paintings','Paintings',count('Paintings')],['Drawings','Drawings',count('Drawings')],['draft','Drafts',count('draft')],...(count('archived')?[['archived','Archived',count('archived')]]:[])],tab)+
 `<div class="row controls">${searchBox('Search artworks…')}${action('filters',icon('sliders-horizontal')+`<span class="hide-sm">${availability==='any'?'Filter':esc(sales[availability]||'Not displayed')}</span>`,'btn'+(availability==='any'?'':' selected'),'Filter artworks')}
 <div class="grow hide-sm"></div>${action('sort',icon('arrow-down-wide-narrow')+`<span class="hide-sm">${sortModes[order]}</span>`+icon('chevron-down','small hide-sm'),'btn','Sort artworks')}
 <div class="seg">${['grid','list'].map(k=>ib('layout:'+k,k==='grid'?'layout-grid':'list',k==='grid'?'Grid view':'List view',layout===k?'chosen':'')).join('')}</div></div>
 <div id="selection"></div><div id="results"></div>`;
 showCards();
}
function matches(w){
 return (tab==='all'||w.type===tab||w.visibility===tab)&&(availability==='any'||w.availability===availability)&&[w.title,w.medium,w.series,w.year,w.inventory,w.alt,w.note].join(' ').toLowerCase().includes(query.trim().toLowerCase());
}
function showCards(){
 let list=doc.works.filter(matches);
 if(order==='title')list.sort((a,b)=>a.title.localeCompare(b.title));
 if(['new','old'].includes(order))list.sort((a,b)=>(Number(a.year)-Number(b.year))*(order==='old'?1:-1));
 $('#selection').innerHTML=selected.size?`<div class="selectbar"><b>${selected.size} selected</b>${btn('all','Select all',null,'mini')}${btn('bulk:on','Show',null,'mini')}${btn('bulk:draft','Draft',null,'mini')}${btn('bulk:archived','Archive',null,'mini')}${ib('clear','x','Clear selection')}</div>`:'';
 const el=$('#results');
 el.className=list.length?(layout==='list'?'card-list':'card-grid')+(selected.size?' selecting':''):'';
 el.innerHTML=list.map(w=>{
  const id=w.id;
  const image=`<img src="${url(w.image)}" style="object-position:50% ${Number(w.focus)}%" alt="${esc(w.alt||w.title)}" loading="lazy" draggable="false" ${layout==='list'?'class="thumb"':''}>`;
  const check=action('pick:'+id,icon('check','small'),'checkcard'+(selected.has(id)?' on':''),'Select '+w.title,`aria-pressed="${selected.has(id)}"`);
  const name=action('edit:'+id,`<b class="clip">${esc(w.title)}</b><small class="clip">${esc([w.medium,w.year].filter(Boolean).join('  ·  ')||w.type)}</small>`,'art-name');
  const more=ib('more:'+id,'ellipsis','Options for '+w.title);
  return layout==='grid'?`<article class="art-card${selected.has(id)?' picked':''}">${action('edit:'+id,image,'art-cover','Edit '+w.title)}${status(w)}${check}<div class="art-info">${name}${more}</div></article>`:
  `<div class="list-entry">${check}${action('edit:'+id,image)}${name}<span class="extra">${esc(w.size)}</span><span class="extra">${esc(w.availability||'—')}</span>${status(w)}${more}</div>`;
 }).join('')||`<div class="empty">${icon('images')}<h3>${doc.works.length?'No matching artworks':'Add your first artwork'}</h3>${doc.works.length?btn('reset','Clear filters'):btn('new','Add artwork','plus','accent')}</div>`;
}
Object.assign(actions,{
 nav,sidebar:()=>document.body.classList.toggle(innerWidth<=960?'menu':'slim'),
 close:()=>dismiss(activeDialog()),yes:()=>activeDialog().yes(),undo:()=>undo(),redo:()=>undo(true),
 reset:()=>{tab='all';availability='any';query='';selected.clear();catalogue()},
 layout:k=>{layout=k;try{localStorage.setItem('atelier.layout',k)}catch{}catalogue()},
 tab:k=>{tab=k;selected.clear();catalogue()},
 pick:id=>{if(selected.has(id))selected.delete(id);else selected.add(id);showCards()},
 clear:()=>{selected.clear();showCards()},
 all:()=>{doc.works.filter(matches).forEach(w=>selected.add(w.id));showCards()},
 bulk:k=>commit('Updated '+selected.size+' works',()=>doc.works.filter(w=>selected.has(w.id)).forEach(w=>w.visibility=k)),
 filters:(_,el)=>menu(el,`<div class="kicker">Availability</div>`+Object.entries({any:'All availability',...sales}).map(([k,v])=>menuItem('filter:'+k,v,k===availability?'check':'circle-dashed')).join('')+'<div class="rule"></div>'+menuItem('all','Select all shown','square-check')),
 filter:k=>{availability=k;selected.clear();catalogue()},
 sort:(_,el)=>menu(el,Object.entries(sortModes).map(([k,v])=>menuItem('order:'+k,v,k===order?'check':'circle-dashed')).join('')),
 order:k=>{order=k;catalogue()},
 more:(id,el)=>menu(el,menuItem('edit:'+id,'Edit artwork','pencil')+menuItem('room:'+id,'Preview in room','eye')+menuItem('duplicate:'+id,'Duplicate','copy')+menuItem('pick:'+id,selected.has(id)?'Deselect':'Select','square-check')+menuItem('visibility:'+id,findWork(id).visibility==='on'?'Move to drafts':'Show in gallery','frame')+menuItem('archive:'+id,findWork(id).visibility==='archived'?'Restore to drafts':'Archive','archive')+'<div class="rule"></div>'+menuItem('delete:'+id,'Delete','trash-2','warn')),
 visibility:id=>commit('Visibility changed',()=>{let w=findWork(id);w.visibility=w.visibility==='on'?'draft':'on'}),
 archive:id=>commit('Artwork updated',()=>{let w=findWork(id);w.visibility=w.visibility==='archived'?'draft':'archived'}),
 duplicate:id=>{const w=clone(findWork(id));w.id=uid();w.title+=' (copy)';w.inventory='';w.visibility='draft';editWork(null,w)},
 delete:id=>ask('Delete artwork?',`“${findWork(id).title}” will leave the catalogue. Its images will stay in the media library.`,'Delete artwork',()=>commit('Deleted artwork',()=>doc.works=doc.works.filter(w=>w.id!==id)))
});


// Media are immutable. Replacing a picture changes only its references.
function pickFile(accept,callback,multiple=false){
 const input=document.createElement('input');input.type='file';input.accept=accept;input.multiple=multiple;
 input.onchange=()=>{if(input.files.length)Promise.resolve().then(()=>callback([...input.files])).catch(fail)};
 input.click();
}
const formats='image/png,image/jpeg,image/webp';
const dataURL=file=>new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>bad(r.error);r.readAsDataURL(file)});
async function picture(file){
 if(!mimeExt[file.type]||file.size>20971520)throw Error('Choose a JPEG, PNG or WebP image up to 20 MB.');
 const id=uid(), data=await dataURL(file),img=new Image();
 img.src=data;
 try{await img.decode()}catch{throw Error('This file could not be decoded as an image.')}
 return {item:{...meta(id,file.name,data),width:img.naturalWidth,height:img.naturalHeight},data};
}
async function upload(list,callback){
 const d=activeDialog();if(d)d.busy=true;
 try{
  const items=[],assets={};
  for(const file of list){const {item,data}=await picture(file);items.push(item);assets[item.id]=data}
  commit('Added '+items.length+(items.length===1?' image':' images'),()=>doc.media.unshift(...items),assets);
  if(callback)callback(items[0].id);
 }finally{if(d)d.busy=false}
}
function mediaChooser(callback){
 const d=modal('Choose an image',`<div class="media-grid">${doc.media.map(m=>action('choose:'+m.id,`<img src="${url(m.id)}" alt="${esc(m.name)}">`,'art-cover',m.name)).join('')}</div>`,
 `${btn('upload-here','Upload image','upload','accent')}<div class="grow"></div>${btn('close','Cancel')}`,'large');
 d.choose=id=>{d.close();callback(id)};
}
function mediaUsage(id){
 return [...doc.works.filter(w=>mediaKeys(w).includes(id)).map(w=>w.title),...([doc.artist.studio,doc.artist.signature].includes(id)?['Artist profile']:[])];
}
function library(){
 page.innerHTML=titlebar('Media library',btn('batch','Create drafts','images','big')+btn('upload','Upload images','upload','accent big'),'Upload once and reuse across your portfolio.')+
 `<div class="row controls">${searchBox('Search images…')}<span class="grow"></span><small>${doc.media.length} images · ${fmt(doc.media.reduce((n,m)=>n+m.size,0))}</small></div>
 <div id="media-grid" class="media-grid" data-drop="library"></div>`;
 mediaGrid();
}
function mediaGrid(){
 $('#media-grid').innerHTML=doc.media.filter(m=>[m.name,m.alt].join(' ').toLowerCase().includes(query.toLowerCase())).map(m=>`<article class="art-card">
 ${action('asset:'+m.id,`<img loading="lazy" alt="${esc(m.alt||m.name)}" src="${url(m.id)}">`,'art-cover','Manage '+m.name)}
 <div class="art-info">${action('asset:'+m.id,`<b class="clip">${esc(m.name)}</b><small class="clip">${fmt(m.size)} · ${mediaUsage(m.id).length? 'In use':'Unused'}</small>`,'art-name')}${ib('asset:'+m.id,'ellipsis','Manage image')}</div></article>`).join('')+action('upload',icon('image-plus')+'Drop or upload images','drop');
}
function manageMedia(id){
 const m=media(id),used=mediaUsage(id);
 const d=modal('Image details',`<div class="stack"><div class="photo"><img id="full-media" src="${url(id)}" alt=""></div><div class="spread"><small id="pixels"></small><small>${fmt(m.size)} · ${m.mime.split('/')[1].toUpperCase()}</small></div>${field('name','File label',m.name,'text','required')}${field('alt','Default image description',m.alt,'textarea','rows="2"','Used when adding this image to another work.')}<small>${used.length?'Used in '+esc(used.join(', ')):'Unused. Safe to remove from the library.'}</small></div>`,
 `${ib('export-img','download','Download original')}${ib('remove-img','trash-2','Remove from library','warn',used.length?'disabled':'')}<span class="grow"></span>${btn('create-from','Use for new work')}${btn('save-img','Save',null,'dark')}`);
 const img=$('#full-media',d);img.onload=()=>$('#pixels',d).textContent=img.naturalWidth+' × '+img.naturalHeight+' px';
 d['create-from']=()=>{d.close();editWork(null,{image:id,alt:m.alt})};
 d['save-img']=()=>{if(valid(d)){const f=readForm(d);d.close();commit('Image details updated',()=>Object.assign(m,f))}};
 d['remove-img']=()=>{if(!used.length)ask('Remove image?','This removes it from your library. Earlier versions and stored files are retained.','Remove',()=>{d.close();commit('Removed image',()=>doc.media=doc.media.filter(x=>x!==m))})};
 d['export-img']=()=>{const a=document.createElement('a');a.download=m.name.replace(/\.[a-z]{2,5}$/i,'')+'.'+mimeExt[m.mime];a.href=url(id);a.click()};
}
function pictureArea(id,role='image',alt='Artwork',small=false){
 const empty=!id;
 return `<div class="stack tight" data-drop="${role}">${empty?action('upload-one:'+role,icon('image-plus')+`Choose ${esc(alt.toLowerCase())}<small>Drop a file or browse</small>`,'drop'): `<div class="photo ${small?'signature':''}"><img alt="${esc(alt)}" src="${url(id)}"></div>`}
 <div class="row wrap tight">${empty?'':btn('upload-one:'+role,'Replace','replace','mini')}${btn('choose-one:'+role,'Library','images','mini')}${role==='signature'&&!empty?btn('remove-sign','Remove',null,'mini blank'):''}</div></div>`;
}
function editWork(id,initial={}){
 const w=id?clone(findWork(id)):{...workDefaults,id:uid(),title:'',year:String(new Date().getFullYear()),type:'Paintings',medium:'',size:'',alt:'',image:'',note:'',room:'hall'+(doc.works.length%4+1),views:[],...initial};
 const d=modal(id?'Edit artwork':'Add artwork',`
 <div class="editor-layout">
 <div class="stack">
  <div class="stack"><div id="main-picture"></div>${field('alt','Image description',w.alt,'textarea','rows="2" placeholder="Describe the artwork for screen readers"')}
  ${field('focus','Thumbnail position',w.focus,'range','min="0" max="100"')}</div>
  <div class="stack"><div><div class="spread"><h4>Detail images</h4>${ib('add-view','plus','Add detail image')}</div><small>Include close-ups, texture or a second view.</small></div><div class="stack tight" id="views"></div>
  <div class="sheet-preview" id="wall-sample"></div>${btn('test-work','Preview in room','eye')}</div>
 </div>
 <div class="stack">
 ${field('title','Artwork title',w.title,'text','required maxlength="130" placeholder="Untitled"')}
 <div class="two">${select('type','Category',{Paintings:'Painting',Drawings:'Drawing'},w.type)}${select('visibility','Gallery status',visibility,w.visibility)}</div>
 <div class="two">${field('medium','Medium',w.medium,'text','placeholder="Oil on linen"')}${field('year','Year',w.year,'text','maxlength="24"')}</div>
 <div class="two">${field('size','Dimensions',w.size,'text','placeholder="120 × 90 cm"')}${field('series','Series',w.series,'text','placeholder="Optional"' )}</div>
 ${field('note','Artist’s note',w.note,'textarea','rows="4" placeholder="The story behind this work…"')}
 <details open><summary>Room & frame</summary><div class="stack"><div class="two">${select('room','Room',rooms,w.room)}${select('frame','Frame finish',finishes,w.frame)}</div>${field('scale','Size on the wall',w.scale,'range','min="58" max="100"')}</div></details>
 <details><summary>Availability, price & edition</summary><div class="stack">${select('availability','Availability on the work page',sales,w.availability)}${field('price','Price including currency',w.price,'text','placeholder="€1,250"')}${toggle('showPrice','Show price to visitors',w.showPrice)}${field('edition','Edition or print run',w.edition,'text','placeholder="Original or 2 of 20"')}${toggle('inquire','Show inquiry button',w.inquire)}</div></details>
 <details><summary>Private inventory</summary><div class="stack">${field('inventory','Inventory number',w.inventory)}${field('internal','Private notes',w.internal,'textarea','rows="4"','Studio records only. Excluded from published editions.')}</div></details>
 </div></div>`,`${id?ib('delete-current','trash-2','Delete artwork','warn'):''}<span class="grow"></span>${btn('close','Cancel')}${btn('save-work',id?'Save changes':'Save artwork','check','accent')}`,'wide');
 const read=()=>{const x={...w,...readForm(d)};x.views=w.views.map((v,i)=>({...v,alt:$('#alt-'+i,d).value.trim()}));return x};
 const paint=()=>{
   const x=readForm(d),colors={brass:'#c59e56',ebony:'#30251c',white:'#fff',oak:'#b48c61'};
   $('#wall-sample',d).innerHTML=`<img class="wall-bg" alt="" src="${architecture['assets/gallery/'+x.room+'.webp']}"><div class="picture" style="height:${.52*x.scale}%;width:${.65*x.scale}%">${w.image?`<img alt="Frame preview" class="${x.type==='Drawings'&&x.frame!=='canvas'?'draw':''}" style="border-color:${colors[x.frame]||'#754729'};border-width:${x.frame==='canvas'?0:4}px" src="${url(w.image)}">`:''}</div>`;
   const img=$('#main-picture img',d);if(img){img.style.objectFit='cover';img.style.objectPosition='center '+x.focus+'%'}
 };
 const update=()=>{
   $('#main-picture',d).innerHTML=pictureArea(w.image);
   $('#views',d).innerHTML=w.views.map((v,i)=>`<div class="row tight"><div class="photo mini"><img src="${url(v.image)}" alt=""></div><input id="alt-${i}" class="view-alt" value="${esc(v.alt)}" aria-label="Detail description ${i+1}" placeholder="Description">${ib('drop-view:'+i,'x','Remove detail image')}</div>`).join('');
   paint();
 };
 d.image=(role,key)=>{
  w.views=read().views;
  if(role==='view')w.views.push({image:key,alt:media(key).alt});
  else{w.image=key;$('[name=alt]',d).value=media(key).alt}
  d.changed=true;update();
 };
 d['add-view']=()=>mediaChooser(k=>d.image('view',k));
 d['drop-view']=i=>{w.views=read().views;w.views.splice(+i,1);d.changed=true;update()};
 d['test-work']=()=>{const item=read();if(!item.image)throw Error('Choose an image first.');item.title||='Untitled';preview([item],item.id)};
 d['delete-current']=()=>ask('Delete artwork?','Its images stay in the media library.','Delete',()=>{d.close();commit('Deleted artwork',()=>doc.works=doc.works.filter(x=>x.id!==id))});
 d['save-work']=()=>{
   if(d.busy||!valid(d))return;
   const updated=read();
   if(!updated.title||!updated.image)throw Error('Enter a title and choose an image.');
   if(!id){tab='all';query='';availability='any';section='art'}
   d.close();commit(id?'Artwork updated':'Artwork added',()=>{if(id)doc.works[doc.works.findIndex(x=>x.id===id)]=updated;else doc.works.push(updated)});
   if(!id)requestAnimationFrame(()=>$( `[data-do="edit:${updated.id}"]`,page)?.scrollIntoView({block:'nearest'}));
 };
 d.addEventListener('input',e=>{d.changed=true;if(['focus','room','frame','type','scale'].includes(e.target.name))paint()});
 update();if(!id)$('input[name=title]',d).focus({preventScroll:true});
}
Object.assign(actions,{
 new:()=>editWork(),edit:id=>editWork(id),asset:manageMedia,
 upload:()=>pickFile(formats,list=>upload(list),true),
 choose:id=>activeDialog().choose(id),
 'upload-here':()=>{const d=activeDialog();pickFile(formats,list=>upload(list,d.choose))},
 'upload-one':role=>{const d=activeDialog();pickFile(formats,list=>upload(list,key=>d.image(role,key)))},
 'choose-one':role=>{const d=activeDialog();mediaChooser(k=>d.image(role,k))}
});
function exhibition(){
 const list=visible();
 page.innerHTML=titlebar('Exhibition',btn('nav:art','Manage works','images'),'Arrange the walk through your gallery. Drag a row or use the arrows.')+
 `<div class="stack"><div class="hero-room"><img alt="" src="${architecture['assets/gallery/doors.webp']}"><span class="serif">${esc(doc.artist.name)}</span><small>${list.length} on view · ${doc.works.length-list.length} hidden</small></div>
 <div class="card-list sequence">${list.map((w,i)=>`<div class="list-entry" draggable="true" data-sequence="${w.id}"><span class="handle">${icon('grip-vertical')}</span><small>${String(i+1).padStart(2,'0')}</small><img class="thumb" draggable="false" src="${url(w.image)}" alt="">
 ${action('room:'+w.id,`<b class="clip">${esc(w.title)}</b><small>${i===0?'Opening work':esc(w.year)}</small>`,'art-name')}
 ${select('room','',rooms,w.room,`data-room="${w.id}" aria-label="Room for ${esc(w.title)}"`)}
 <div class="row tight">${ib('up:'+w.id,'arrow-up','Move up','',i===0?'disabled':'')}${ib('down:'+w.id,'arrow-down','Move down','',i===list.length-1?'disabled':'')}</div>
 ${ib('edit:'+w.id,'pencil','Edit '+w.title,'edit')}</div>`).join('')||'<div class="empty">Set a work to On view to start an exhibition.</div>'}</div></div>`;
}
function moveWork(id,target){
 const list=visible(),i=list.findIndex(w=>w.id===id);
 if(i<0||i===target||target<0||target>=list.length)return;
 list.splice(target,0,list.splice(i,1)[0]);
 commit('Exhibition order updated',()=>doc.works=doc.works.map(w=>w.visibility==='on'?list.shift():w));
}
actions.up=id=>moveWork(id,visible().findIndex(w=>w.id===id)-1);
actions.down=id=>moveWork(id,visible().findIndex(w=>w.id===id)+1);
let dragged;
document.addEventListener('dragstart',e=>{const row=e.target.closest('[data-sequence]');if(row){dragged=row.dataset.sequence;e.dataTransfer.setData('text/plain',dragged)}});
document.addEventListener('dragover',e=>{
 const area=e.target.closest('[data-drop],[data-sequence]');if(!area)return;
 e.preventDefault();area.classList.add(area.dataset.sequence?'over':'dragover');
});
for(const kind of ['dragleave','dragend','drop'])document.addEventListener(kind,e=>{
 $$('.over,.dragover').forEach(el=>el.classList.remove('over','dragover'));
 if(kind!=='drop')return;
 e.preventDefault();
 const area=e.target.closest('[data-drop],[data-sequence]');if(!area)return;
 if(area.dataset.sequence&&dragged){moveWork(dragged,visible().findIndex(w=>w.id===area.dataset.sequence));dragged=null;return}
 const role=area.dataset.drop,d=activeDialog(),list=[...e.dataTransfer.files];if(!list.length)return;
 if(role==='library')upload(list).catch(fail);
 else if(d?.image)upload(list.slice(0,1),k=>d.image(role,k)).catch(fail);
 else if(section==='profile')upload(list.slice(0,1),k=>profileImage(role,k)).catch(fail);
});


let formDraft=null;
function pageForm(key,data){
 if(formDraft?.key!==key)formDraft={key,data:clone(data),changed:false};
 return formDraft.data;
}
function savePage(){
 if(!formDraft||!valid(page))return false;
 const key=formDraft.key;
 const value={...formDraft.data,...readForm(page)};
 if(key==='artist'){
  if(!value.name||!value.practice)throw Error('Enter the artist’s name and practice.');
  if(value.link&&!/^https:\/\//i.test(value.link))throw Error('Use a website URL starting with https://');
  if(value.name!==SEED.artist.name&&value.signature==='signature')value.signature='';
 }
 formDraft=null;
 commit(key==='site'?'Site settings saved':'Artist profile saved',()=>doc[key]=value);
 return true;
}
function profilePage(){
 const a=pageForm('artist',doc.artist);
 page.innerHTML=titlebar('Artist profile',btn('save-page','Save profile','check','accent'),'Your signature, biography and public contact details.')+
 `<div class="split"><div class="stack"><section class="panel stack"><h3>About the artist</h3>
 ${field('name','Artist name',a.name,'text','required maxlength="75"')}${field('practice','Practice or subtitle',a.practice,'text','required maxlength="80"')}
 ${field('statement','Artist statement',a.statement,'textarea','rows="10"','Use a blank line to start a new paragraph.')}
 ${field('location','Location',a.location,'text','placeholder="City, country"')}</section>
 <section class="panel stack"><h3>Contact</h3>${field('email','Public inquiry email',a.email,'email','required maxlength="180"','The contact page opens a draft in the visitor’s email app.')}${field('link','Website or social profile',a.link,'url','placeholder="https://…"')}${field('linkLabel','Link text',a.linkLabel,'text','placeholder="Instagram"')}</section></div>
 <div class="stack">
 <section class="panel stack"><h3>Studio photograph</h3>${pictureArea(a.studio,'studio','Studio photograph')}${field('studioAlt','Image description',a.studioAlt,'textarea','rows="3"')}</section>
 <section class="panel stack"><h3>Signature</h3>${pictureArea(a.signature,'signature','Signature',true)}<small>Use a transparent PNG or leave this empty for a typeset name. Changing the sample name removes the sample signature.</small></section></div></div>`;
}
function settingsPage(){
 const s=pageForm('site',doc.site);
 page.innerHTML=titlebar('Site settings',btn('save-page','Save settings','check','accent'),'Fine-tune the entrance, gallery, contact page and search description.')+
 `<div class="split"><div class="stack"><section class="panel stack"><h3>Entrance & navigation</h3>
 <div class="hero-room"><img alt="" src="${architecture['assets/gallery/doors.webp']}"><span class="serif">${esc(doc.artist.name)}</span><small>${esc(doc.artist.practice)}</small></div>
 ${toggle('doors','Opening doors',s.doors,'Turn off to start directly in the gallery.')}${toggle('showSound','Entrance sound control',s.showSound,'Sound stays off until a visitor enables it.')}
 ${field('enter','Enter button',s.enter,'text','required maxlength="28"')}${field('collection','Works page heading',s.collection,'text','required maxlength="60"')}
 ${select('duration','Room travel time',{1800:'Brisk · 1.8 seconds',2560:'Natural · 2.56 seconds',3400:'Slow · 3.4 seconds',4200:'Cinematic · 4.2 seconds'},s.duration)}
 ${toggle('instant','Skip motion for everyone',s.instant,'Visitors’ reduced motion preferences are always respected.')}
 </section><section class="panel stack"><h3>Contact page</h3>${field('contactTitle','Heading',s.contactTitle,'text','required')}${field('contactText','Introduction',s.contactText,'textarea','rows="3" required')}${field('inquiry','Artwork inquiry button',s.inquiry,'text','maxlength="60" required')}${toggle('contactForm','Show email draft form',s.contactForm)}</section></div>
 <div class="stack"><section class="panel stack"><h3>Gallery display</h3>${toggle('thumbnails','Thumbnail navigation',s.thumbnails)}${toggle('plaques','Wall labels',s.plaques)}${toggle('zoom','Zoom viewer',s.zoom)}</section>
 <section class="panel stack"><h3>Page information</h3>${field('pageTitle','Browser title',s.pageTitle,'text','maxlength="100" placeholder="Artist name — Practice"')}${field('description','Search description',s.description,'textarea','rows="4" maxlength="300"','Leave blank to use the artist’s name and practice.')}</section>${hint('Use Preview to test the whole exhibition and Publish to choose which version visitors see.')}</div></div>`;
}
function profileImage(role,key){
 const a=formDraft.data;
 a[role]=key;
 if(role==='studio')a.studioAlt=media(key).alt;
 formDraft.changed=true;profilePage();refreshStatus();
}
actions['save-page']=savePage;
actions['remove-sign']=()=>profileImage('signature','');
actions['choose-one']=role=>{const d=activeDialog();mediaChooser(k=>d?d.image(role,k):profileImage(role,k))};
actions['upload-one']=role=>{const d=activeDialog();pickFile(formats,list=>upload(list,key=>d?d.image(role,key):profileImage(role,key)))};

// Build public editions with an explicit allowlist. Never serialize the private catalogue.
const publicArtist='name practice email studioAlt location link linkLabel';
const publicWork='id title year type medium size alt note room series edition availability inquire frame scale focus';
function publicData(list=visible(),live=false){
 const a=doc.artist,embedded={...architecture};
 const image=id=>{
   if(!id)return '';
   if(id==='signature'){embedded['assets/artist/signature.svg']=url(id);return 'assets/artist/signature.svg'}
   const m=media(id);if(!m||!url(id))throw Error('A referenced image is missing. Replace it before publishing.');
   if(live)return connection.url+'/storage/v1/object/public/atelier-public/'+filename(m);
   const path='media/'+filename(m);embedded[path]=url(id);return path;
 };
 const artist={...pick(a,publicArtist),studio:image(a.studio),signature:image(a.signature),statement:a.statement.split(/\n\s*\n/).filter(Boolean),display:pick(doc.site,Object.keys(defaultSite).join(' '))};
 const works=list.map(w=>({...pick(w,publicWork),image:image(w.image),price:w.showPrice?w.price:'',views:w.views.map(v=>({image:image(v.image),alt:v.alt}))}));
 if(!works.length)throw Error('Mark at least one artwork “On view” to create an exhibition.');
 return live?{artist,works}:{artist,works,embedded};
}
function galleryHTML(pack){
 const title=pack.artist?(doc.site.pageTitle||doc.artist.name+' — '+doc.artist.practice):'Online exhibition';
 const description=pack.artist?(doc.site.description||'Selected works by '+doc.artist.name+'.'):'An online exhibition of paintings and drawings.';
 const serial=JSON.stringify(pack).replace(/</g,'\\u003c');
 return TEMPLATE.replace(/<title>.*?<\/title>/,()=>'<title>'+esc(title)+'</title>')
  .replace(/<meta name="description"[^>]*>/,()=>'<meta name="description" content="'+esc(description)+'">')
  .replace('{PORTFOLIO_DATA}',()=>serial);
}
function preview(list=visible(),startAtWork){
 const html=galleryHTML({...publicData(list),startAtWork});
 const d=modal('Gallery preview','<iframe title="Portfolio preview" sandbox="allow-scripts allow-popups" allow="fullscreen"></iframe>','','preview',`<div class="seg">${ib('device:desktop','monitor','Desktop preview','chosen')}${ib('device:phone','smartphone','Phone preview')}</div>`);
 $('iframe',d).srcdoc=html;
 d.device=k=>{d.classList.toggle('phone',k==='phone');$$('.seg button',d).forEach(b=>b.classList.toggle('chosen',b.dataset.do==='device:'+k))};
}
actions.preview=()=>preview();
actions.room=id=>preview(findWork(id).visibility==='on'?visible():[findWork(id)],id);
actions.publish=()=>{
 const list=visible(),noAlt=list.filter(w=>!w.alt).length;
 const warning=doc.artist.email===SEED.artist.email?'The sample contact address is still in use. Verify it under Artist profile before sharing.':'';
 const d=modal('Publish exhibition',`<div class="stack">
 <div class="spread"><h3>${list.length} works on view</h3><small>${doc.works.length-list.length} excluded</small></div>
 ${!list.length?hint('Choose at least one artwork to show in the gallery.','bad'):''}
 ${warning?hint(warning):''}
 ${noAlt?hint(noAlt+' works have no image description. Add descriptions for screen readers.'):''}
 <section class="panel stack"><div class="row">${sbLogo}<h3>Live gallery</h3></div><p>${session?'Publish the current exhibition to Supabase. A connected site reads the new version each time it opens.':'Connect your Supabase project to publish changes without uploading a new website each time.'}</p>
 ${session?btn('publish-live','Publish to Supabase','cloud-upload','accent',list.length?'':'disabled')+btn('connected','Download connected index.html','file-code-2'):btn('go-cloud','Set up Supabase','arrow-right','dark')}</section>
 <section class="panel stack"><h3>Standalone gallery</h3><p>Download a complete HTML snapshot with the images embedded. It works offline and stays at this version.</p>
 ${btn('export','Download gallery HTML','download','',list.length?'':'disabled')}</section>
 <small>Drafts, archived works, private notes, hidden prices and unused media are excluded. Published images retain their original metadata.</small></div>`);
 d['go-cloud']=()=>{d.close();nav('cloud')};
 d.export=()=>{download('Artist Portfolio.html',galleryHTML(publicData()));d.close();toast('Gallery exported')};
};
function backups(){
 page.innerHTML=titlebar('Backups',btn('backup','Download backup','download','accent'),'Save the entire workspace or restore a previous version.')+
 `<div class="stack"><div class="two">
 <section class="panel stack"><div class="row">${icon('hard-drive')}<h3>Local workspace</h3></div><p>Saved edits live in this browser. A backup contains all artworks, images and private records. Keep it somewhere safe.</p><div class="row wrap">${btn('undo','Undo','undo-2','',timeline.length?'':'disabled')}${btn('redo','Redo','redo-2','',future.length?'':'disabled')}</div></section>
 <section class="panel stack"><div class="row">${icon('folder-open')}<h3>Import a portfolio</h3></div><p>Open an Atelier JSON backup or a self-contained HTML portfolio from this studio. Live website files contain no catalogue.</p>${btn('import','Choose a file','upload')}</section></div>
 <div class="spread"><h3>Recent edits</h3><small>Up to 15 local restore points</small></div><div class="card-list">${timeline.map((x,i)=>`<div class="list-entry">${icon('history')}<div class="grow"><h4 class="clip">Before ${esc(x.label.toLowerCase())}</h4><small>${date(x.time)} · ${x.data.works.length} works</small></div>${btn('restore:'+i,'Restore',null,'mini')}</div>`).join('')||'<p class="panel muted">Your first edit will create a restore point here.</p>'}</div>
 <section class="panel spread wrap"><div class="grow"><h4>Clear this device</h4><small>Remove local data, sign out and reopen the sample exhibition. Supabase is unaffected.</small></div>${btn('wipe','Clear local data','trash-2','warn')}</section></div>`;
}
function validateDocument(value){
 if(!value?.artist||!Array.isArray(value.works)||!Array.isArray(value.media)||typeof value.artist.statement!=='string'||!value.artist.name?.trim())throw Error('The workspace is incomplete.');
 const ids=new Set(),works=new Set(),cleanId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&!['__proto__','constructor','prototype','signature'].includes(id);
 for(const m of value.media){
  if(!cleanId(m.id)||ids.has(m.id)||!Object.hasOwn(mimeExt,m.mime)||typeof m.name!=='string')throw Error('Invalid image record.');
  ids.add(m.id);
 }
 for(const w of value.works){
  if(!cleanId(w.id)||works.has(w.id)||!Object.hasOwn(rooms,w.room)||!Object.hasOwn(visibility,w.visibility)||!['Paintings','Drawings'].includes(w.type)||!w.title?.trim()||!Array.isArray(w.views)||!ids.has(w.image)||w.views.some(v=>!ids.has(v.image)))throw Error('An artwork or its image is incomplete.');
  works.add(w.id);
 }
 if(!ids.has(value.artist.studio)||value.artist.signature&&value.artist.signature!=='signature'&&!ids.has(value.artist.signature))throw Error('Missing profile image.');
 value.site={...defaultSite,...value.site};
 return value;
}
function verifyImage(m,data){
 if(typeof data!=='string'||!data.startsWith('data:'+m.mime+';base64,')||!/^[A-Za-z0-9+/=]+$/.test(data.split(',').slice(1).join(','))||data.length>28000000)throw Error('Invalid image data for '+m.name);
 return data;
}
function legacy(pack){
 if(!pack.artist||!Array.isArray(pack.works)||pack.live)throw Error('Choose a standalone portfolio with its images embedded.');
 const lib=[],images={},seen=new Map();
 const resolve=(path,alt)=>{
  if(!path)return '';
  if(seen.has(path))return seen.get(path);
  const data=pack.embedded?.[path];
  if(data===url('signature'))return 'signature';
  if(!data?.startsWith('data:image/'))throw Error('This HTML references an external image. Use an embedded copy.');
  const id=uid(),m=meta(id,path.split('/').pop(),data,alt);
  lib.push(m);images[id]=verifyImage(m,data);seen.set(path,id);return id;
 };
 const a=pack.artist;
 const artist={...pick(a,publicArtist),statement:a.statement.join('\n\n'),studio:resolve(a.studio,a.studioAlt),signature:resolve(a.signature,'')};
 const works=pack.works.map(w=>({...workDefaults,...w,id:uid(),image:resolve(w.image,w.alt),views:(w.views||[]).map(v=>({image:resolve(v.image,v.alt),alt:v.alt})),showPrice:!!w.price}));
 return {doc:{artist,works,site:{...defaultSite,...a.display},media:lib},files:images};
}
function loadBackup(pack){
 const data=validateDocument(pack.doc),images={};
 for(const m of data.media){
  const value=verifyImage(m,pack.files[m.id]);
  if(files[m.id]&&files[m.id]!==value)throw Error('Conflicting image IDs. Import in a clean workspace.');
  images[m.id]=value;
 }
 ask('Import this portfolio?',`${data.artist.name} · ${data.works.length} works. This replaces the current workspace and creates a local restore point.`,'Import portfolio',()=>{
  cloudLink=null;formDraft=null;tab='all';availability='any';query='';section='art';
  commit('Imported portfolio',()=>doc=clone(data),images);
 },false);
}
actions.import=()=>pickFile('.json,.html,.htm',async([file])=>{
 const text=await file.text();
 const hit=text.match(/<script id="portfolio-data" type="application\/json">([\s\S]*?)<\/script>/);
 loadBackup(hit?legacy(JSON.parse(hit[1])):JSON.parse(text));
});
actions.backup=()=>download('Atelier-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({version:1,doc,files:Object.fromEntries(doc.media.map(m=>[m.id,files[m.id]]))}),'application/json');
actions.restore=i=>ask('Restore this version?','Replace the local workspace with the selected snapshot. Your live gallery stays unchanged.','Restore',()=>{const x=clone(timeline[i].data);commit('Restored local version',()=>doc=x)},false);
actions.wipe=()=>ask('Remove local data?','All local work, including the undo history and connection settings, will be lost. Download a backup first.','Clear local data',async()=>{
 if(db)await new Promise((ok,bad)=>{const tx=db.transaction(['studio','media'],'readwrite');tx.objectStore('studio').clear();tx.objectStore('media').clear();tx.oncomplete=ok;tx.onabort=bad});
 session=null;location.reload();
});


function route(b){
 const [cmd,key]=b.dataset.do.split(':');
 const d=b.closest('dialog');
 const f=d?.[cmd] instanceof Function && Object.hasOwn(d,cmd)?d[cmd]:actions[cmd];
 if(!f)return;
 if(!d&&formDraft?.changed&&['nav','preview','publish'].includes(cmd)){
  if(!savePage())return;
 }
 if(cmd==='nav')formDraft=null;
 return f(key,b);
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');
 if(!b||!b.closest('#pop'))hideMenu();
 if(!b||b.disabled)return;
 if(b.closest('#pop'))hideMenu();
 try{await route(b)}catch(err){fail(err)}
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='search'){query=el.value;selected.clear();if(section==='art')showCards();else mediaGrid();return}
 if(el.type==='range')$('output',el.parentNode).textContent=el.value+'%';
 if(formDraft&&el.closest('main')&&['profile','settings'].includes(section)){
  Object.assign(formDraft.data,readForm(page));formDraft.changed=true;
  $('#save-status').innerHTML=icon('circle-dashed','small')+'<span>Unsaved edits</span>';
 }
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.room)commit('Changed room',()=>{findWork(el.dataset.room).room=el.value});
});
document.addEventListener('keydown',e=>{
 if(activeDialog()){
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('[data-do="save-work"]',activeDialog())?.click()}
  return;
 }
 if(e.key==='Escape'){hideMenu();document.body.classList.remove('menu')}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(formDraft)try{savePage()}catch(err){fail(err)}return}
 if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 if(e.key==='/'&&$('#search')){e.preventDefault();$('#search').focus()}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!formDraft?.changed){e.preventDefault();undo(e.shiftKey)}
});
window.addEventListener('beforeunload',e=>{if(formDraft?.changed||activeDialog()?.changed||saved!==dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('resize',hideMenu);
window.addEventListener('scroll',hideMenu);


actions.batch=()=>{
 const d=modal('Create artwork drafts',`<div class="stack"><p>Choose photographs from the library. Each becomes a separate draft. You can edit their titles and details before showing them.</p>
 <div class="three">${select('type','Category',{Paintings:'Paintings',Drawings:'Drawings'},'Paintings')}${field('medium','Medium','','text','placeholder="Oil on canvas"')}${field('year','Year',String(new Date().getFullYear()))}</div>
 <div class="spread"><small>Images already in use can also be selected.</small>${btn('unused','Select unused',null,'mini')}</div>
 <div id="batch-grid">${doc.media.map(m=>`<label><img alt="" src="${url(m.id)}"><span class="row"><input type="checkbox" value="${m.id}"><span class="clip">${esc(m.name)}</span></span></label>`).join('')}</div></div>`, `<div class="grow"></div>${btn('close','Cancel')}${btn('make-batch','Create drafts','plus','accent')}`,'large');
 d.unused=()=>$$('#batch-grid input',d).forEach(el=>el.checked=!mediaUsage(el.value).length);
 d['make-batch']=()=>{
  const items=$$('#batch-grid input:checked',d).map(el=>media(el.value));
  if(!items.length)throw Error('Select one or more images.');
  const shared=readForm(d);
  d.close();section='art';tab='draft';availability='any';order='order';query='';
  commit('Created '+items.length+' drafts',()=>items.forEach(m=>doc.works.push({...workDefaults,...shared,id:uid(),image:m.id,title:m.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim()||'Untitled',alt:m.alt,size:'',note:'',room:'hall'+(1+doc.works.length%4),visibility:'draft',views:[]})));
 };
};

