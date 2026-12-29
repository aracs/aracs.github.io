(() => {
  'use strict';
  const $ = (s, parent = document) => parent.querySelector(s);
  const $$ = (s, parent = document) => Array.from(parent.querySelectorAll(s));
  const asset = path => window.embedded?.[path] || path;
  const add = (parent, kind, text) => {
    const el = document.createElement(kind);
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  };
  const pad = n => String(n).padStart(2, '0');
  const wrap = (n, len = works.length) => (n % len + len) % len;
  const settings=artist.display || {};
  const reducedMotion = settings.instant ? {matches:true} : matchMedia('(prefers-reduced-motion: reduce)');
  const setText=(sel,text)=>{ if(text) $(sel).textContent=text };
  setText('#works-title',settings.collection);
  setText('#contact-title',settings.contactTitle);
  setText('#contact .prose p',settings.contactText);
  setText('#inquire',settings.inquiry);
  if(settings.enter) $('#enter').firstChild.textContent=settings.enter+' ';
  if(settings.description) $('meta[name="description"]').content=settings.description;
  if(settings.showSound===false) $('#sound').hidden=true;
  if(settings.plaques===false) $('#gallery').classList.add('no-plaques');
  if(settings.thumbnails===false) $('#thumbnails').hidden=true;
  if(settings.zoom===false) {
    $('.zoom-btn').hidden=true;
    $('#view-picture').disabled=true;
  }
  if(works.length>7) $('#thumbnails').classList.add('extended');
  if(settings.contactForm===false) $('#letter').hidden=true;
  const stage = $('#stage'), camera = $('#camera'), gallery = $('#gallery');
  const indexSheet = $('#works'), detailSheet = $('#details'), lightbox = $('#lightbox');
  let current = 0, filter = 'All', selection = works, wheelLock = 0;
  let zoom = 1, x = 0, y = 0;
  const title = settings.pageTitle || artist.name + ' — ' + artist.practice;
  $('#page-title').textContent = document.title = title;
  for (const el of $$('.signature')) {
    if (artist.signature) {
      const logo = add(el, 'img');
      logo.alt = artist.name;
      logo.src = asset(artist.signature);
    } else el.textContent = artist.name;
  }
  $('#home').ariaLabel = artist.name + ', return to first work';
  const walls = works.map((work,i) => {
    const wall = $('#wall-template').content.firstElementChild.cloneNode(true);
    wall.classList.add(work.room);
    wall.classList.toggle('drawing',work.type === 'Drawings');
    if(['oak','ebony','brass','white','canvas'].includes(work.frame)) wall.dataset.finish=work.frame;
    if(work.scale) $('.hanging',wall).style.setProperty('--scale',Math.max(.58,Math.min(1,Number(work.scale)/100)));
    const source = asset(work.image);
    const img = $('.picture',wall);
    if (i===0) img.fetchPriority = 'high';
    img.src = source;
    img.alt = work.alt;
    $('.room',wall).src = asset('assets/gallery/' + work.room + '.webp');
    $('.plaque b',wall).textContent = artist.name;
    $('.plaque i',wall).textContent = work.title + ', ' + work.year;
    const [medium,size] = $$('.plaque span',wall);
    medium.textContent = work.medium;
    size.textContent = work.size;
    const button = $('.hanging',wall);
    button.ariaLabel = 'View ' + work.title + '. ' + work.alt;
    button.onclick = () => showDetails(i);
    camera.append(wall);

    const thumb = add($('#thumbnails'),'button');
    thumb.className = 'thumb';
    thumb.ariaLabel = 'Show ' + work.title;
    thumb.title = work.title;
    thumb.onclick = () => change(i);
    const mini = add(thumb,'img');
    mini.alt = '';
    mini.src = source;
    mini.style.objectPosition='50% '+(work.focus??50)+'%';
    return wall;
  });
  const thumbs = $$('.thumb');
  gallery.classList.toggle('single', works.length===1);
  $$('.filters button').forEach(b=>{b.hidden = b.textContent!=='All' && !works.some(w=>w.type===b.textContent)});
  if ($$('.filters button:not([hidden])').length<3) $('.filters').hidden=true;
  $('#total').textContent = pad(works.length);

  function displayInfo() {
    const work = works[current];
    $('#work-title').textContent = work.title;
    const meta = $('#work-meta');
    meta.replaceChildren(work.medium);
    for (const text of [work.size, work.year].filter(Boolean)) {
      if(meta.textContent) add(meta,'span','·');
      meta.append(text);
    }
    $('#position').textContent = pad(current + 1);
    $('.rail').style.setProperty('--progress',(current + 1) / works.length);
    thumbs.forEach((el,i) => el.setAttribute('aria-current',i===current?'true':'false'));
    gallery.dataset.room = work.room;
    const strip=$('#thumbnails');
    if(strip.classList.contains('extended')) strip.scrollLeft=thumbs[current].offsetLeft-(strip.clientWidth-thumbs[current].offsetWidth)/2;
  }

  // One room spans the distance from one threshold to the next. Distances
  // are measured in viewport heights. The lens is one unit from the picture
  // at rest. Depth increases away from the viewer.
  const run = 1.86, thickness = .167, ground = .784, cornice = -.049;
  const opticalCenter = .445, walkTime = Math.max(1400,Math.min(4500,Number(settings.duration)||2560));
  const smooth = (a,b,x) => {
    const t = Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  const node = (parent,name)=>{
    const el=add(parent,'div');
    el.className=name;
    el.setAttribute('aria-hidden','true');
    return el;
  };
  function surface(parent,className,material) {
    const el=add(parent,'img');
    el.className=className;
    el.alt='';
    el.draggable=false;
    el.src=asset('assets/gallery/'+material+'.webp');
    return el;
  }
  // The camera never rotates a screen or a picture frame. Each front elevation
  // is projected at its own depth. The floor, window walls, jambs and ceiling
  // use perspective matrices with a varying homogeneous divisor.
  let W,H,half,passage;
  const rooms = walls.map((wall,i)=>{
    const kind=works[i].room;
    const sign=kind==='hall2' ? -1 : 1;
    const space=add(camera,'div');
    space.className='chamber '+kind+(sign<0?' westbound':'');
    const windowAtRight=kind==='hall2' || kind==='hall4';
    const ceiling=surface(space,'ceiling','ceiling'), floor=surface(space,'floor','oak');
    const left=surface(space,'side',windowAtRight?'piers':'loggia');
    const right=surface(space,'side',windowAtRight?'loggia':'piers');
    const plaster=node(wall,'plaster');
    plaster.append($('.room',wall));
    space.append(wall);
    const seat=kind==='hall1' ? surface(space,'seat','bench'):null;
    const shadow=seat ? node(space,'seat-shadow') : null;
    const portico=node(space,'passage');
    const shell=surface(portico,'soffit','soffit');
    const sill=node(portico,'threshold');
    const outer=surface(space,'return','piers');
    const jambs=[surface(portico,'reveal','shade'),surface(portico,'reveal','sun')];
    const arch=surface(space,'arch','arch');
    space.insertBefore(portico,wall);
    if (seat) space.append(seat);
    const reverse=windowAtRight;
    return {space,wall,kind,sign,ceiling,floor,left,right,plaster,seat,portico,arch,outer,jambs,shell,reverse,sill,shadow};
  });

  const size=(el,w,h)=>{
    el.style.width=w*H+'px';
    el.style.height=h*H+'px';
  };
  const move=(el,dx,dy,scale)=>{
    el.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
  };
  // Local +Y runs from the back wall toward the camera on a horizontal
  // plane. On a vertical return +X runs toward the camera instead.
  function plane(el,depth,x,y,vertical=false) {
    const u=vertical?[-W/(2*H),-opticalCenter,0,-1/H]:[1,0,0,0];
    const v=vertical?[0,1,0,0]:[-W/(2*H),-opticalCenter,0,-1/H];
    el.style.transform='matrix3d('+[...u,...v,0,0,1,0,W*.5*depth+x*H,H*(opticalCenter*depth+y-opticalCenter),0,depth].join(',')+')';
  }
  // Match the dimensions of the opening in the stone elevation.
  const unit=.91/926;
  const offset=unit*828;
  const radius=unit*236;
  let span;
  function measure() {
    W=camera.clientWidth; H=camera.clientHeight;
    if(!W || !H) return;
    half=Math.max(W*.5/H+.018,.383);
    passage=half+.556;
    span=2*(half+1.255);
    for (const s of rooms) {
      const {plaster,kind,seat,sign}=s;
      const extra=seat ? .301 : .277;
      plaster.style.left=(W*.5-(half+(sign<0?extra:0))*H)+'px';
      plaster.style.top=cornice*H+'px';
      size(plaster,2*half+extra,ground-cornice+.002);
      const picture=$('.room',plaster);
      const width=2*half+extra;
      const shift=kind==='hall4' ? .105:0;
      const widthImage=Math.max(width/(kind==='hall1' ? .751:1-shift),1.48);
      picture.style.width=widthImage*H+'px';
      picture.style.height=(ground-cornice)/.782*H+'px';
      const edge=kind==='hall2'?1:kind==='hall3' ? .5:0;
      picture.style.left=((width-widthImage)*edge-shift*widthImage)*H+'px';
      if (kind==='hall1' && half<.63) picture.style.left=(-.098+.125*half)*H+'px';
      size(s.ceiling,span,run+.045);
      size(s.floor,span,run+.045);

      for (const el of [s.left,s.right]) size(el,run+.042,ground-cornice+.006);
      for (const el of [s.arch,s.shell]) size(el,1672*unit,ground-cornice+.001);
      size(s.outer,1.44,ground-cornice+.008);
      size(s.sill,radius*2+.012,thickness+.012);
      for(const el of s.jambs) size(el,thickness+.012,ground-cornice+.003);
      if(seat) {
        size(seat,.639,.206);
        size(s.shadow,.78,.083);
        s.seatCenter=half-.027;
        s.small=W/H<.91;
        if (s.small) {
          size(seat,.488,.151);
          size(s.shadow,.612,.066);
          s.seatCenter=half+.007;
        }
      }
    }
  }

  const hide=(el,flag)=>{
    if (el.hidden!==flag) el.hidden=flag;
  };
  function threshold(s,d,x) {
    const z=d+thickness, archX=x+s.sign*passage;
    // Inside the tunnel each surface leaves the frustum at its own rate.
    const edge=radius*.87-Math.abs(archX);
    const exit=edge>0 && z<Math.min(.45,edge*2*H/W);
    hide(s.portico,exit);
    if(exit) {hide(s.arch,true);hide(s.outer,true);return}
    const face=(el,d,x,y=cornice)=>move(el,W*.5+H*x/d,H*(opticalCenter+(y-opticalCenter)/d),1/d);
    hide(s.shell,z<=.01);
    if(z>.01) face(s.shell,z,archX-offset);
    s.jambs.forEach((j,i)=>{
      const side=i===0?-1:1;
      const u=archX+side*(radius+.0003);
      hide(j,z<=.01 || u*side<=0);
      if(!j.hidden) plane(j,z+.001,u,cornice,true);
    });
    hide(s.sill,z<.583);
    if(!s.sill.hidden) plane(s.sill,z,archX-radius-.006,ground-.0013);
    hide(s.arch,d<=.015 || (edge>0 && d<Math.min(.4,edge*2*H/W)));
    if (!s.arch.hidden) {
      face(s.arch,d,archX-s.sign*offset);
      if(s.sign<0) s.arch.style.transform+=' scaleX(-1)';
    }
    const u=archX+s.sign*.666;
    hide(s.outer, Math.abs(u)>d*W*.5/H+.012);
    if(!s.outer.hidden) plane(s.outer,d+.003,u,cornice-.004,true);
  }
  function pose(s,x,d,through=false) {
    // Only draw surfaces that are in front of the eye. The floor of the far
    // room continues immediately behind the threshold of the front room.
    hide(s.space,d<=-.168);
    if(s.space.hidden) return;
    if (through) threshold(s,d,x);
    else {hide(s.arch,true);hide(s.outer,true);hide(s.portico,true)}

    const close=d<.012 || (through && Math.abs(x)>half+.32+d*W*.5/H);
    s.wall.style.visibility=close?'hidden':'';
    if(!close) move(s.wall,W*.5+(x*H-W*.5)/d,H*opticalCenter*(1-1/d),1/d);
    const floorVisible=d>.574;
    hide(s.floor,!floorVisible);
    if(floorVisible) {
      const reverse=s.reverse;
      plane(s.floor,d+.006,x+(reverse?1:-1)*span*.5,ground);
      if(reverse) s.floor.style.transform+=' scaleX(-1)';
    }
    const high=d>1.088;
    hide(s.ceiling,!high);
    if (high) plane(s.ceiling,d+.008,x-span*.5,cornice+.002);
    for (const side of [-1,1]) {
      const wall=side<0?s.left:s.right;
      const u=x+side*(half+(s.seat && side===s.sign ? .297 : 0));
      hide(wall,(through && side===s.sign) || u*side<=0 || Math.abs(u)>W*.5/H*d+.02);
      if (!wall.hidden) plane(wall,d+.001,u,cornice-.003,true);
    }
    if(s.seat) {
      const z=d-.118, center=x+s.seatCenter;
      hide(s.seat,z<.05 || Math.abs(center)>z*W*.5/H+.41);
      hide(s.shadow,s.seat.hidden);
      if(!s.seat.hidden) {
        const y=ground-opticalCenter;
        const w=s.small ? .244:.3195;
        move(s.shadow,W*.5+H*(center-w*1.15)/z,H*(opticalCenter+(y-.043)/z),1/z);
        move(s.seat,W*.5+H*(center-w)/z,H*(opticalCenter+(y-(s.small ? .121:.165))/z),1/z);
      }
    }
  }

  let walk=null, pending=null, raf=0;
  const guides=[$('.masthead'),$('.prev'),$('.next'),$('.dock')];
  function endMotion() {
    cancelAnimationFrame(raf);
    const focus=walk?.refocus;
    walk=pending=null;
    camera.classList.remove('travelling');
    gallery.removeAttribute('aria-busy');
    for(const el of guides) el.style.opacity='';
    gallery.classList.remove('crossing');
    rooms.forEach(({wall,space},i) => {
      wall.hidden=wall.inert=space.hidden=i!==current;
      space.style.zIndex='';
    });
    pose(rooms[current],0,1);
    if(focus && document.activeElement===document.body) $('.hanging',walls[current]).focus({preventScroll:true});
  }
  function project() {
    const {a,b,p}=walk;
    const front=rooms[a], back=rooms[b];
    // Track sideways, ease into line with the opening, then dolly forward.
    // A shallow arc gives a view of the sunlit return before passing it.
    const truck=smooth(0,.49,p);
    const withdraw=.225*smooth(0,.32,p);
    const advance=(run+.225)*smooth(.332,1,p);
    const drift=.048*Math.sin(Math.PI*smooth(.38,.995,p));
    const d=1+withdraw-advance;
    const axis=front.sign*passage;
    const eye=truck*axis-front.sign*drift;
    pose(back,axis-eye,d+run);
    pose(front,-eye,d,true);
    const alpha=1-smooth(.013,.162,p)+smooth(.826,.996,p);
    if (walk.alpha!==alpha) {
      walk.alpha=alpha;
      guides.forEach(el=>el.style.opacity=alpha);
      gallery.classList.toggle('crossing',alpha<.15);
    }
    const index=p<.427?a:b;
    if (current!==index) { current=index;displayInfo() }
  }
  function tick(now) {
    if(!walk) return;
    // Don't skip the passage on a delayed first paint or a resumed tab.
    const dt=Math.min(46,Math.max(0,now-walk.stamp));
    walk.stamp=now;
    const target=walk.dir;
    const turn=1-Math.exp(-dt/(target*walk.velocity<0?48:88));
    const speed=pending?1.36:1;
    walk.velocity+=(target*speed-walk.velocity)*turn;
    walk.p=Math.max(0,Math.min(1,walk.p+walk.velocity*dt/walkTime));
    const done=target>0?walk.p>=1:walk.p<=0;
    if(!done && !reducedMotion.matches) {
      project();
      raf=requestAnimationFrame(tick);
      return;
    }
    const hold=pending;
    const goal=target>0?walk.b:walk.a;
    if(current!==goal) {current=goal;displayInfo()}
    endMotion();
    if (hold) change(hold.next,hold.sign);
  }
  function change(to,direction=0,animate=true) {
    const next=wrap(to);
    if (!animate || reducedMotion.matches) {
      current=next;displayInfo();endMotion();return;
    }
    if(walk) {
      if(next===walk.a || next===walk.b) {
        walk.dir=next===walk.a?-1:1;
        pending=null;
      } else {
        pending={next,sign:direction||Math.sign(next-current)};
      }
      return;
    }
    if(current===next) return;
    const sign=direction||Math.sign(next-current);
    const a=sign>0?current:next,b=sign>0?next:current;
    const refocus=walls[current].contains(document.activeElement);
    walk={a,b,refocus,dir:sign,p:sign>0?0:1,velocity:sign,stamp:performance.now()};
    for(const i of [a,b]) {
      rooms[i].space.style.zIndex=i===a?'2':'1';
      rooms[i].space.hidden=walls[i].hidden=false;
      walls[i].inert=true;
    }
    gallery.setAttribute('aria-busy','true');
    camera.classList.add('travelling');
    project();
    raf=requestAnimationFrame(tick);
  }
  function step(direction) {
    if (works.length===1) return;
    if (detailSheet.open) {
      const next = selection[wrap(selection.indexOf(works[current])+direction,selection.length)];
      showDetails(works.indexOf(next));
    } else if(walk) {
      if (direction!==walk.dir) {
        pending=null;walk.dir=direction;
      } else if(!pending) {
        pending={next:wrap((direction>0?walk.b:walk.a)+direction),sign:direction};
      }
    } else change(current+direction,direction);
  }
  // Decode each unique material once, while the entrance is on screen.
  for (const img of $$('.chamber:first-child img,.room,.picture',camera)) {
    img.decode?.().catch(()=>{});
  }
  measure();
  endMotion();
  displayInfo();
  window.addEventListener('resize',()=>{
    measure();
    if(walk) project(); else pose(rooms[current],0,1);
  });
  // Native modal focus management also keeps the gallery inert under stacked dialogs.
  const stack = [];
  function show(el) {
    if (!el.open) {
      stack.push(el);
      el.showModal();
    }
    el.scrollTop = 0;
  }
  $$('dialog').forEach(el => el.addEventListener('close',() => {
    const position = stack.lastIndexOf(el);
    if (position >= 0) stack.splice(position,1);
    if (el === lightbox) resetView();
    if (el === indexSheet) selection = works;
  }));
  $$('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $$('[data-step]').forEach(b => b.onclick = () => step(Number(b.dataset.step)));

  $('#menu-btn').onclick = () => show($('#mobile-menu'));
  $('#caption-btn').onclick = () => showDetails(current);
  $$('[data-action]').forEach(btn => btn.onclick = () => {
    if (btn.closest('dialog')) btn.closest('dialog').close();
    const action = btn.dataset.action;
    if (action === 'works') {
      populateIndex(filter);
      show(indexSheet);
    } else if (action === 'about') show($('#about'));
    else if (action === 'contact') contact();
    else change(0);
  });
  function populateIndex(type) {
    filter = type;
    selection = works.filter(w => type === 'All' || w.type === type);
    $$('.filters button').forEach(btn => btn.setAttribute('aria-pressed',btn.textContent===type));
    const grid = $('#grid');
    grid.replaceChildren();
    for (const work of selection) {
      const card = add(grid,'button');
      card.className = 'index-item';
      const img = add(card,'img');
      img.alt = work.alt;
      img.src = asset(work.image);
      img.style.objectPosition='50% '+(work.focus??(work===works[1]?40:50))+'%';
      const line = add(card,'span');
      add(line,'span',work.title);
      add(line,'small',work.year);
      add(card,'small',work.medium);
      card.onclick = () => showDetails(works.indexOf(work));
    }
  }
  $$('.filters button').forEach(btn => btn.onclick = () => populateIndex(btn.textContent));
  let detailPhoto;
  const views=document.createElement('div'); views.className='additional-views';
  $('#detail-meta').after(views);
  const sale=document.createElement('div'); sale.className='sale';
  $('#note').after(sale);
  function showDetails(i) {
    change(i,0,false);
    if (!indexSheet.open) selection = works;
    const work = works[current];
    detailSheet.classList.toggle('single',selection.length===1);
    $('#detail-title').textContent = work.title;
    $('#detail-category').textContent = [work.type.slice(0,-1),work.year,work.series].filter(Boolean).join('  /  ');
    $('#detail-meta').textContent = [work.medium,work.size,work.edition].filter(Boolean).join('  ·  ');
    $('#note').textContent = work.note;
    $('#detail-count').textContent = pad(selection.indexOf(work)+1) + '   /   ' + pad(selection.length);
    const img = $('#view-picture img');
    const photos=[{image:work.image,alt:work.alt},...(work.views||[])];
    views.replaceChildren();
    const choose=(photo)=>{
      detailPhoto=photo;
      img.alt=photo.alt||work.title;
      img.src=asset(photo.image);
      for(const [idx,el] of [...views.children].entries()) el.setAttribute('aria-pressed',photos[idx]===photo);
    };
    if(photos.length>1) for(const photo of photos){
      const option=add(views,'button');
      option.ariaLabel=photo.alt||work.title;
      const mini=add(option,'img');mini.alt='';mini.src=asset(photo.image);
      option.onclick=()=>choose(photo);
    }
    choose(photos[0]);
    sale.textContent=[work.availability,work.price].filter(Boolean).join('  ·  ');
    $('#inquire').hidden=work.inquire===false;
    show(detailSheet);
    if (!reducedMotion.matches) img.animate([{opacity:.35},{opacity:1}],{duration:320});
  }

  // The gallery also works from a local file, including zoom, copy and mail links.
  $('#studio').src = asset(artist.studio);
  $('#studio').alt = artist.studioAlt;
  $('#practice').textContent = artist.practice;
  $('#about-title').textContent = artist.name;
  artist.statement.forEach(item => add($('#statement'),'p',item));
  if(artist.location) add($('#statement'),'p',artist.location).className='city';
  if(artist.link && /^https:\/\//i.test(artist.link)){
    const link=add($('#statement'),'a',artist.linkLabel || 'Website');
    link.href=artist.link;link.target='_blank';link.rel='noopener noreferrer';
  }
  $('#inquire').onclick = () => contact(works[current]);
  const emailLink = $('.email a'), form = $('#letter');
  emailLink.textContent = artist.email;
  emailLink.href = 'mailto:' + artist.email;
  const drafts = new Map();
  function contact(work) {
    const pic = $('#contact-art img');
    pic.src = asset(work ? work.image : artist.studio);
    pic.alt = work ? work.alt : artist.studioAlt;
    $('#contact-art i').textContent = work ? work.title + ', ' + work.year : '';
    $('#contact-art').classList.toggle('studio',!work);
    form.dataset.subject = work ? 'Inquiry about ' + work.title : 'Studio inquiry';
    const msg = form.elements.message;
    msg.value = drafts.get(form.dataset.subject) ?? (work ? 'I’m interested in ' + work.title + ' (' + work.year + '). Could you tell me more about its availability?' : '');
    $('.email span').textContent = '';
    show($('#contact'));
  }
  form.elements.message.oninput = e => drafts.set(form.dataset.subject,e.target.value);
  form.onsubmit = e => {
    e.preventDefault();
    const {sender,email,message} = form.elements;
    const body = message.value.trim()+'\n\n'+sender.value.trim()+'\n'+email.value.trim();
    location.href = emailLink.href + '?subject=' + encodeURIComponent(form.dataset.subject) + '&body=' + encodeURIComponent(body);
  };
  $('#copy-email').onclick = async () => {
    const msg = $('.email span');
    try {
      await navigator.clipboard.writeText(artist.email);
      msg.textContent='Copied';
    } catch {
      const range = document.createRange(), sel = window.getSelection();
      range.selectNodeContents(emailLink);
      sel.removeAllRanges();
      sel.addRange(range);
      msg.textContent = document.execCommand('copy') ? 'Copied' : 'Select and copy';
    }
  };

  const full = $('#full');
  function fullState() {
    const on = document.fullscreenElement || gallery.classList.contains('focused');
    $('use',full).setAttribute('href',on?'#shrink':'#expand');
    full.ariaLabel = on ? 'Exit full screen' : 'Enter full screen';
    full.title = full.ariaLabel + ' (F)';
  }
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (!gallery.classList.contains('focused') && document.fullscreenEnabled)
        await document.documentElement.requestFullscreen();
      else gallery.classList.toggle('focused');
    } catch { gallery.classList.toggle('focused') }
    fullState();
  };
  document.addEventListener('fullscreenchange',fullState);
  let wheelTime=0, integrated=0;
  window.addEventListener('wheel',e => {
    if (!gate.hidden || e.ctrlKey || $('dialog[open]')) return;
    e.preventDefault();
    const now = performance.now(), dt = now - wheelTime;
    wheelTime = now;
    const delta = (Math.abs(e.deltaY)>=Math.abs(e.deltaX)?e.deltaY:e.deltaX) * (e.deltaMode===1?20:e.deltaMode===2?500:1);
    if (dt>150 || integrated*delta<0) integrated=0;
    if (now < wheelLock || (dt<85 && Math.abs(delta)<12 && now < wheelLock+550)) return;
    if (walk && Math.sign(delta)===walk.dir && (dt<120 || (walk.dir>0 ? walk.p<.73 : walk.p>.27))) return;
    integrated+=delta;
    if (Math.abs(integrated)>=38) {
      step(Math.sign(integrated));
      wheelLock = now + (reducedMotion.matches ? 340 : 520);
      integrated = 0;
    }
  },{passive:false});
  let start = null, suppress = 0;
  stage.addEventListener('touchstart',e => {
    start = e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  stage.addEventListener('touchend',e => {
    if (!start || e.touches.length || window.visualViewport?.scale>1.01) return;
    const dx=start.clientX-e.changedTouches[0].clientX;
    const dy=start.clientY-e.changedTouches[0].clientY;
    const delta=Math.abs(dx)>Math.abs(dy)?dx:dy;
    start=null;
    if (Math.abs(delta)>38) {
      suppress=performance.now()+330;
      step(Math.sign(delta));
    }
  },{passive:true});
  stage.addEventListener('click',e => {
    if (performance.now()<suppress && e.detail) e.stopPropagation();
  },true);

  const viewport=$('#viewport'), large=$('#viewport img'), pointers=new Map();
  const limit = (n,m) => Math.max(-m,Math.min(m,n));
  function renderZoom() {
    x=limit(x,Math.max(0,(large.offsetWidth*zoom-viewport.clientWidth)/2));
    y=limit(y,Math.max(0,(large.offsetHeight*zoom-viewport.clientHeight)/2));
    large.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+zoom+')';
    viewport.style.cursor=zoom>1?'grab':'zoom-in';
    $('#reset').textContent=Math.round(zoom*100)+'%';
    $('#smaller').disabled=zoom<=1;
    $('#bigger').disabled=zoom>=4;
  }
  function scaleView(factor, cx=0, cy=0) {
    const z=Math.max(1,Math.min(4,zoom*factor));
    x=cx-(cx-x)*z/zoom;
    y=cy-(cy-y)*z/zoom;
    zoom=z;
    renderZoom();
  }
  function resetView() {zoom=1; x=y=0; pointers.clear(); renderZoom()}
  $('#view-picture').onclick = $('.zoom-btn').onclick = () => {
    large.src = asset(detailPhoto.image);
    large.alt = detailPhoto.alt || works[current].title;
    show(lightbox);
    resetView();
  };
  $('#bigger').onclick=()=>scaleView(1.5);
  $('#smaller').onclick=()=>scaleView(1/1.5);
  $('#reset').onclick=resetView;
  viewport.onwheel = e => {
    e.preventDefault();
    scaleView(Math.exp(-e.deltaY*.002),e.clientX-innerWidth/2,e.clientY-innerHeight/2);
  };
  let dragged=0;
  viewport.onpointerdown=e=>{
    viewport.setPointerCapture(e.pointerId);
    if (!pointers.size) dragged=0;
    pointers.set(e.pointerId,e);
  };
  viewport.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);
    if (!prev) return;
    const dx=e.clientX-prev.clientX, dy=e.clientY-prev.clientY;
    dragged+=Math.hypot(dx,dy);
    if(pointers.size===1) {
      x+=dx; y+=dy;
      renderZoom();
    } else if(pointers.size===2) {
      const other=[...pointers.values()].find(p=>p!==prev);
      const dist=p=>Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY);
      scaleView(dist(e)/Math.max(dist(prev),1),(other.clientX+e.clientX-innerWidth)/2,(other.clientY+e.clientY-innerHeight)/2);
      dragged=10;
    }
    pointers.set(e.pointerId,e);
  };
  viewport.onpointercancel=e=>pointers.delete(e.pointerId);
  viewport.onpointerup=e=>{
    pointers.delete(e.pointerId);
    if (dragged<6 && !pointers.size)
      zoom>1 ? resetView() : scaleView(2,e.clientX-innerWidth/2,e.clientY-innerHeight/2);
  };
  window.addEventListener('resize',()=>{if(lightbox.open) renderZoom()});
  document.addEventListener('keydown',e=>{
    if(!gate.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
    const dialog = stack[stack.length-1];
    if(dialog===lightbox) {
      if (['+','='].includes(e.key)) scaleView(1.5);
      if (e.key==='-') scaleView(1/1.5);
      if (e.key==='0') resetView();
      return;
    }
    if (dialog && dialog!==detailSheet) return;
    if (['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','PageUp','PageDown'].includes(e.key)) {
      if (dialog && !['ArrowRight','ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      if (!e.repeat) step(['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:-1);
    }
    if (dialog) return;
    if (e.key==='Home') current===0 ? entrance.reset(true) : change(0);
    if (e.key==='End') change(works.length-1);
    if (e.key==='Enter' && e.target===document.body) showDetails(current);
    if (e.key.toLowerCase()==='f' || (e.key==='Escape' && gallery.classList.contains('focused'))) full.click();
  });
  // The entrance uses an architectural elevation as the material atlas. Each
  // leaf rotates about its outside hinge in a shared perspective camera.
  const gate = $('#entrance');
  const entrance = (() => {
    const portico=$('.portico'), joinery=$('.joinery'), enter=$('#enter');
    const east=$('.east'), west=$('.west'), glow=$('.daylight'), spill=$('.floor-light');
    const sound=$('#sound'), skip=$('#skip'), heading=$('#artist-name'), sub=$('#discipline');
    const recording=new Audio();
    recording.preload='none';
    recording.volume=.65;
    recording.src=asset('assets/audio/door.mp3');
    let enabled=false, phase='waiting', tick=0, startAt=0, lens=0, depth=0, aspect='';
    let frameWidth=0, aperture=0, restoreKeyboard=false;
    const artwork=walls[0], lightDust=$('.motes'), surround=$('.surround');
    const ui=[$('.masthead'),$('.prev'),$('.next'),$('.dock')];
    const labels=[$('.monogram'),$('.gate-copy'),sound];
    const elevations={
      wide: {path:'assets/gallery/doors.webp', w:1672,h:941, l:516,m:837.5,r:1159,t:7,b:871, edge:524},
      tall: {path:'assets/gallery/doors-tall.webp', w:941,h:1672, l:168,m:474,r:773,t:388,b:1296,edge:176}
    };
    const clamp=a=>Math.min(1,Math.max(0,a));
    const smooth=(a,b,t)=>{const q=clamp((t-a)/(b-a));return q*q*(3-2*q)};
    const prop=(name,num)=>gate.style.setProperty('--'+name,num+'px');
    const initials=artist.name.trim().split(/\s+/);
    $('.monogram span').textContent=initials[0].charAt(0);
    $('.monogram i').textContent=initials.length>1?initials.at(-1).charAt(0):'';
    heading.textContent=artist.name;
    sub.textContent=artist.practice;
    $('#home').ariaLabel=artist.name+', return to entrance';
    $('#home').title='Return to entrance';
    $('#home').onclick=()=>reset(true);
    sound.onclick=()=>{
      enabled=!enabled;
      sound.setAttribute('aria-pressed',enabled);
      $('span:last-child',sound).textContent=enabled?'Sound on':'Sound off';
      if (enabled) recording.load();
    };
    // The glints are sparse, slow-moving dust in the shaft of light.
    if(!reducedMotion.matches) for(let i=0;i<43;i++) {
      const speck=add($('.motes'),'b');
      const rng=Math.random;
      const diameter=.65+1.7*rng();
      speck.style.cssText='left:'+100*rng()+'%;top:'+88*rng()+'%;width:'+diameter+'px;height:'+diameter+
        'px;--drift:'+(rng()*62-24)+'px;--strength:'+(rng()*.39+.18)+';--life:'+(6+10*rng())+'s;--start:'+(-16*rng())+'s';
    }

    function fitText() {
      if (phase==='inside') return;
      const limit=frameWidth*.876;
      heading.style.fontSize='';
      sub.style.fontSize='';
      for(const line of [heading,sub]) {
        const width=line.scrollWidth;
        if(width>limit) line.style.fontSize=parseFloat(getComputedStyle(line).fontSize)*limit/width+'px';
      }
    }
    function arrange() {
      if (phase==='inside') return;
      const w=gate.clientWidth,h=gate.clientHeight;
      if (!w || !h) return;
      const tall=w/h<.913, kind=tall?'tall':'wide', a=elevations[kind];
      const pw=tall?Math.max(w*1.025,Math.min(h*.62,w*1.3)):Math.max(w*1.01,Math.min(1.78*h,w*2.04));
      const ph=tall?h*(h<700?1.125:1.18):h*1.004;
      const sx=pw/a.w,sy=ph/a.h;
      const oy=tall?h*.496-(a.t+a.b)*.5*sy:-.002*h;
      frameWidth=(a.r-a.l)*sx;
      lens=Math.max(1.17*h,w*.695);
      aperture=frameWidth/w;
      const eye=tall?.44:.43;
      depth=1-Math.min(aperture,(eye-(oy+sy*a.t)/h)/eye,((oy+sy*a.b)/h-eye)/(1-eye));
      prop('pw',pw);prop('ph',ph);prop('ox',w*.5-a.m*sx);prop('oy',oy);
      prop('t',a.t*sy);prop('b',a.b*sy);prop('l',a.l*sx);prop('mid',a.m*sx);prop('r',a.r*sx);
      prop('edge-x',a.edge*sx);
      prop('lens',lens);prop('eye',h*(tall?.44:.43));
      prop('type-y',oy+(a.t+(a.b-a.t)*.302)*sy);
      prop('btn-y',oy+(a.t+(a.b-a.t)*.809)*sy);
      prop('type-size',frameWidth*.165);
      doors[0].span=(a.m-a.l)*sx+1.15;
      doors[1].span=-((a.r-a.m)*sx+1.15);
      if (aspect!==kind) {
        aspect=kind;
        const pic=new Image();
        pic.fetchPriority='high';
        pic.src=asset(a.path);
        joinery.style.setProperty('--timber','url("'+pic.src+'")');
        pic.decode().then(()=>{ if(aspect===kind) gate.classList.add('ready') }).catch(()=>{});
      }
      fitText();
    }

    function clean() {
      pose(rooms[0],0,1);
      camera.classList.remove('travelling');
    }
    function reset(replay=false) {
      if(replay && settings.doors===false) {change(0);return}
      if(replay) {
        if (phase!=='inside') return;
        if(gallery.classList.contains('focused')) gallery.classList.remove('focused');
        fullState();
        change(0,0,false);
      }
      phase='waiting';
      restoreKeyboard=false;
      gate.hidden=false;
      gate.classList.remove('in-transit');
      gate.dataset.phase=phase;
      gallery.inert=true;
      gallery.classList.add('gated');
      enter.disabled=sound.disabled=false;
      for(const el of labels) el.style.opacity='';
      for (const el of $$('.walnut,.edge,.casing',gate)) el.style.transform='';
      for (const face of $$('.walnut',gate)) face.style.removeProperty('--shine');
      surround.style.removeProperty('--shade');
      for(const el of $$('.walnut',gate)) el.style.filter='';
      for(const el of [spill,glow,$('.motes'),skip,portico]) el.style.opacity='';
      for(const el of ui) el.getAnimations().forEach(a=>a.cancel());
      portico.hidden=false;
      arrange();
      if(replay) {
        if (!reducedMotion.matches) gate.animate([{opacity:0},{opacity:1}],{duration:500});
        enter.focus({preventScroll:true});
      }
    }
    function finish(immediate=false) {
      if (phase==='inside') return;
      cancelAnimationFrame(tick);
      phase='inside';
      gate.dataset.phase=phase;
      gate.hidden=true;
      gallery.inert=false;
      gallery.classList.remove('gated');
      wheelLock=performance.now() + 330;
      clean();
      if (immediate) recording.pause();
      if (!immediate && !reducedMotion.matches) {
        for (const el of ui) {
          el.animate([{opacity:0},{opacity:1}],{duration:540,easing:'ease-out'});
        }
      }
      if (restoreKeyboard) $('.hanging',artwork).focus({preventScroll:true});
    }

    // Forward travel is in focal lengths. At constant speed the threshold
    // grows faster than the back wall. The leaves continue past the camera.
    const doors=[west,east].map((el,i)=>({
      face:$('.walnut',el),edge:$('.edge',el),side:i?-1:1,span:0
    }));
    const casing=$('.casing');
    // Project the broad face and its perpendicular end grain separately. This
    // avoids intersection artefacts from a browser sorting a clipped wall.
    function paint(t) {
      const lead=smooth(.20,2.12,t),trail=smooth(.25,2.19,t);
      const travel=smooth(.53,2.98,t);
      const advance=(depth+.012)*travel;
      const roomStart=Math.max(.585,aperture+.002);
      const approach=smooth(.40,depth>1-aperture+.02?1.97:2.98,t);
      const roomScale=Math.min(1,Math.max(roomStart+(1-roomStart)*approach,aperture/(1-advance)+.003));
      const labelFade=1-smooth(.01,.42,t);
      labels.forEach(el=>el.style.opacity=labelFade);
      skip.style.opacity=1-smooth(2.3,2.84,t);
      portico.hidden=advance>depth+.008;
      if(!portico.hidden) {
        const shift=advance*lens;
        casing.style.transform='scale('+(1/(1-advance))+')';
        surround.style.setProperty('--shade',Math.sin(trail*1.54)*.56);
        spill.style.opacity=lead*.41;
        spill.style.transform='scaleX('+Math.max(0,1-Math.cos(lead*1.57))+')';
        for(const {face,edge,side,span} of doors) {
          const amount=side===1?lead:trail;
          const turn=-92*amount*side;
          const z='translateZ('+shift+'px) ';
          const yaw='rotateY('+turn+'deg) ';
          face.style.transform=z+yaw;
          edge.style.transform=z+'translateX('+(-span)+'px) '+yaw+'translateX('+span+'px) rotateY('+(90*side)+'deg)';
          face.style.setProperty('--shine',Math.sin(amount*Math.PI)*.9);
          face.style.filter='brightness('+(1-.69*amount)+')';
        }
      }
      pose(rooms[0],0,1/roomScale);
      glow.style.opacity=smooth(.32,.94,t)*(1-smooth(1.03,2.26,t))*.29;
      lightDust.style.opacity=1-smooth(1.2,2.64,t);
    }
    function draw(now) {
      if (phase!=='moving') return;
      const t=(now-startAt)/1000;
      if (t>=3.01 || reducedMotion.matches) {finish();return}
      paint(t);
      tick=requestAnimationFrame(draw);
    }
    function open(key=false) {
      if (phase!=='waiting') return;
      restoreKeyboard=key;
      if (reducedMotion.matches) return finish(true);
      phase='moving';
      gate.dataset.phase=phase;
      gate.classList.add('in-transit');
      enter.disabled=sound.disabled=true;
      camera.classList.add('travelling');
      if(enabled) {
        recording.currentTime=0;
        recording.play().catch(()=>{});
      }
      startAt=performance.now();
      paint(0);
      tick=requestAnimationFrame(draw);
    }
    enter.onclick=e=>open(!e.detail);
    skip.onclick=e=>{restoreKeyboard=!e.detail;finish(true)};
    gate.onclick=e=>{if(!e.target.closest('button'))open()};
    let hand;
    gate.addEventListener('touchstart',e=>{
      hand=e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    gate.addEventListener('touchend',e=>{
      if(!hand || e.touches.length || window.visualViewport?.scale>1.01) return;
      if(Math.abs(e.changedTouches[0].clientY-hand.clientY)>34)open();
      hand=null;
    },{passive:true});
    let scroll=0,last=0;
    window.addEventListener('wheel',e=>{
      if(phase==='inside' || e.ctrlKey) return;
      e.preventDefault();
      if(performance.now()-last>220)scroll=0;
      last=performance.now();
      scroll+=Math.max(0,e.deltaY)*(e.deltaMode===1?18:e.deltaMode===2?500:1);
      if(scroll>27)open();
    },{passive:false});
    document.addEventListener('keydown',e=>{
      if(phase==='inside' || e.altKey || e.metaKey || e.ctrlKey) return;
      if(e.key==='Escape') {restoreKeyboard=true;finish(true);return}
      if(e.target.closest('button') && ['Enter',' '].includes(e.key)) return;
      if(['Enter',' ','PageDown','ArrowDown','ArrowRight'].includes(e.key)){
        e.preventDefault();
        open(true);
      }
    });
    window.addEventListener('resize',arrange);
    reset();
    if(settings.doors===false || window.startAtWork){
      finish(true);
      if(settings.doors===false) $('#home').ariaLabel=$('#home').title=artist.name+', first work';
      if(window.startAtWork) change(Math.max(0,works.findIndex(w=>w.id===window.startAtWork)),0,false);
    }
    document.fonts.ready.then(fitText);
    return {reset};
  })();
})();
