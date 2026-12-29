(async()=>{
  const pack=JSON.parse(document.getElementById('portfolio-data').textContent);
  let edition=pack;
  window.embedded=pack.embedded;
  window.startAtWork=pack.startAtWork;
  if(pack.live) {
    const {url,key}=pack.live;
    const loading=document.createElement('section');
    loading.style.cssText='position:fixed;inset:0;z-index:9999;display:grid;place-content:center;text-align:center;gap:1em;padding:32px;background:#ede6da;font:26px EB,serif';
    loading.textContent='Opening the exhibition…';
    document.body.append(loading);
    try {
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),18000);
      const response=await fetch(url+'/rest/v1/atelier_live?select=document&id=eq.1',{headers:{apikey:key},signal:controller.signal,cache:'no-store'});
      clearTimeout(timeout);
      if(!response.ok)throw Error();
      const row=(await response.json())[0];
      if(!row?.document?.works?.length){ loading.textContent='The exhibition has not opened yet.';return }
      edition=row.document;
      loading.remove();
    } catch {
      loading.textContent='The exhibition could not load.';
      const btn=document.createElement('button');
      btn.textContent='Try again';btn.style.textDecoration='underline';btn.onclick=()=>location.reload();
      loading.append(btn);
      return;
    }
  }
  const {artist,works}=edition;
  /*START*/
})()
