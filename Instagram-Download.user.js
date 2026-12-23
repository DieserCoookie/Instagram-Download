// ==UserScript==
// @name         Instagram – Direktdownload
// @namespace    local.instagram.download
// @version      1.1.1
// @description  Das sichtbare Reel, Video oder Foto speichern.
// @match        https://www.instagram.com/*
// @match        https://instagram.com/*
// @grant        GM_xmlhttpRequest
// @connect      cdninstagram.com
// @connect      fbcdn.net
// @connect      instagram.com
// @noframes
// @run-at       document-idle
// ==/UserScript==
(() => {
  'use strict';
  const post = /\/(?:p|reels?|tv)\/([\w-]+)/;
  function current(root) {
    const bounds=root.getBoundingClientRect();
    const dialog=root.closest('[role=dialog],dialog');
    let best, score = 0;
    for (const el of root.querySelectorAll('video,img')) {
      const video = el.tagName === 'VIDEO';
      const article = el.closest('article');
      if (!video && !article && !dialog && !post.test(location.pathname)) continue;
      if (el.closest('header,nav,aside,[aria-hidden=true]')) continue;
      const r = el.getBoundingClientRect();
      let x = Math.max(0,r.left), y = Math.max(bounds.top,r.top);
      let right = Math.min(innerWidth,r.right), bottom = Math.min(bounds.bottom,r.bottom);
      if (right-x < 140 || bottom-y < 110) continue;
      for(let p=el;p;p=p.parentElement) {
        const s = getComputedStyle(p);
        if (s.visibility==='hidden' || s.opacity==='0') {right=x; break;}
        if (p===root) break;
        if (s.overflowX==='visible' && s.overflowY==='visible') continue;
        const b=p.getBoundingClientRect();
        if(s.overflowX!=='visible'){x=Math.max(x,b.left);right=Math.min(right,b.right);}
        if(s.overflowY!=='visible'){y=Math.max(y,b.top);bottom=Math.min(bottom,b.bottom);}
      }
      if(right-x<140 || bottom-y<110) continue;
      const area=(right-x)*(bottom-y)*(video ? el.paused ? 1.05 : 1.5 : 1);
      if(area>score){ score=area; best={el,article,video,x,y}; }
    }
    return best;
  }
  function mediaId(code){
    let n=0n;
    for(const c of code) n=n*64n+BigInt('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.indexOf(c));
    return n.toString();
  }
  function valid(url){
    try {
      const u=new URL(url);
      return u.protocol==='https:' && /(^|\.)(cdninstagram\.com|fbcdn\.net|instagram\.com)$/.test(u.hostname);
    } catch {return false;}
  }
  async function resolve(m){
    const {el,article,video}=m;
    const direct=el.currentSrc || el.src;
    const link=article?.querySelector('time')?.closest('a')?.pathname;
    const code=link?.match(post)?.[1] || article?.querySelector('a[href*="/p/"],a[href*="/reel/"]')?.pathname.match(post)?.[1]
      || (!article || article.closest('[role=dialog]') || document.querySelectorAll('article').length===1 ? location.pathname.match(post)?.[1] : null);
    const urls=[];
    // Bei MediaSource verweist blob: nur auf den lokalen Player.
    if(video && code && !valid(direct)){
      const row=el.closest('li');
      const index=row ? [...row.parentElement.children].indexOf(row) : -1;
      const poster=el.poster;
      const response=await fetch('/api/v1/media/'+mediaId(code)+'/info/',{
        headers:{'X-IG-App-ID':'936619743392459'},signal:AbortSignal.timeout(12000)
      });
      if(!response.ok) throw Error('Instagram verweigert den Abruf ('+response.status+').');
      const item=(await response.json()).items?.[0];
      const slides=item?.carousel_media;
      const target=slides ? slides.find(s=>s.image_versions2?.candidates?.some(c=>poster && c.url.split('?')[0]===poster.split('?')[0]))
        || (row && row.parentElement.children.length===slides.length ? slides[index] : null) : item;
      for(const v of (target?.video_versions || []).sort((a,b)=>b.width-a.width)) urls.push(v.url);
    }
    urls.push(direct);
    const url=urls.find(valid);
    if(!url) throw Error('Keine direkte Datei gefunden. Öffne den Beitrag einzeln und versuche es erneut.');
    return {url,name:'Instagram_'+(code||'Medium')+'_'+Date.now()};
  }
  function download({url,name},video){
    return new Promise((resolve,reject)=>{
      const fail=()=>reject(Error('Download fehlgeschlagen. Prüfe die Tampermonkey-Berechtigungen oder lade Instagram neu.'));
      GM_xmlhttpRequest({method:'GET',url,anonymous:true,responseType:'blob',timeout:120000,
        onerror:fail,ontimeout:fail,onabort:fail,
        onload:r=>{
          const file=r.response;
          if(r.status!==200 || !file?.size || !file.type.startsWith(video?'video/':'image/')) return fail();
          const a=document.createElement('a');
          a.href=URL.createObjectURL(file);
          a.download=name+'.'+(file.type.split('/')[1].split(';')[0].replace(/^jpeg$/,'jpg'));
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(()=>URL.revokeObjectURL(a.href),60000);
          resolve();
        }});
    });
  }
  const style=document.createElement('style');
  style.textContent=`
    button.ig-direct-save {all:unset;display:inline-flex;align-items:center;justify-content:center;
      padding:8px;cursor:pointer;flex:none;vertical-align:middle;transition:opacity .15s}
    button.ig-direct-save:hover {opacity:.65}
    button.ig-direct-save:focus-visible {outline:2px solid currentColor;border-radius:6px}
    button.ig-direct-save:disabled {opacity:.55;cursor:progress}
  `;
  document.head.append(style);
  // Bei statischem Beitrag einen lokalen Bezugspunkt für absolute Koordinaten setzen.

  function makeButton(root,icon){
    const b=document.createElement('button');
    b.type='button';
    b.className='ig-direct-save';
    Object.assign(b.style,{position:'absolute',left:'0px',top:'0px',zIndex:'2'});
    const size=icon.clientWidth || 24;
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    for(const [key,value] of Object.entries({width:size,height:size,viewBox:'0 0 24 24',
      fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))
      svg.setAttribute(key,value);
    const path=document.createElementNS(ns,'path');
    svg.append(path);
    b.append(svg);
    function show(title,d){
      b.title=title;
      b.setAttribute('aria-label',title);
      path.setAttribute('d',d);
    }
    const reset=()=>show('Download','M12 2v14m-6-6 6 6 6-6M2 16v5h20v-5');
    reset();
    b.onclick=async e=>{
      e.stopPropagation();
      e.preventDefault();
      if(b.disabled) return;
      const m=current(root);
      if(!m) return alert('Kein Medium erkannt. Öffne den Beitrag einzeln.');
      b.disabled=true;
      show('Lädt …','M5 12h1m5 0h1m5 0h1');
      try{
        await download(await resolve(m),m.video);
        show('Heruntergeladen','M3 12l6 6L21 5');
      }catch(err){
        alert(err instanceof SyntaxError ? 'Bitte Anmeldung bei Instagram prüfen.' : err.message);
      }finally{
        setTimeout(()=>{b.disabled=false;reset();},900);
      }
    };
    return b;
  }
  const buttons=new WeakMap();
  window.addEventListener('resize',refresh);
  function refresh(){
    const active=new Set();
    for(const icon of document.querySelectorAll('svg[aria-label],svg:has(title)')){
      const label=icon.getAttribute('aria-label') || icon.querySelector('title')?.textContent || '';
      if(!/^(save|unsave|remove from saved|speichern|gespeichert|nicht mehr speichern|aus gespeicherten .*entfernen|speicherung aufheben|entfernen)$/i.test(label.trim())) continue;
      if(!icon.getClientRects().length || icon.closest('nav,header')) continue;
      const control=icon.closest('button,[role=button],a') || icon.parentElement;
      let root=control.closest('article');
      if(!root){
        root=control.parentElement;
        while(root && !root.querySelector('video') && ![...root.querySelectorAll('img')].some(img=>img.clientWidth>=140) && !root.matches('[role=dialog],main,body')) root=root.parentElement;
        if(!root || root===document.body || !root.querySelector('video,img')) continue;
      }
      // Das Lesezeichen selbst bestimmt die Position, unabhängig vom Layout.
      let b=buttons.get(icon);
      if(!b || b.parentElement!==root){
        b=makeButton(root,icon);
        buttons.set(icon,b);
        if(getComputedStyle(root).position==='static') root.style.position='relative';
        root.append(b);
      }
      const mark=icon.getBoundingClientRect();
      const box=b.getBoundingClientRect();
      const gap=mark.width+16;
      const direction=mark.left-gap-8 < root.getBoundingClientRect().left ? 1 : -1;
      const dx=mark.left+mark.width/2+direction*gap-box.left-box.width/2;
      const dy=mark.top+mark.height/2-box.top-box.height/2;
      if(Math.abs(dx)>.1) b.style.left=(parseFloat(b.style.left)+dx)+'px';
      if(Math.abs(dy)>.1) b.style.top=(parseFloat(b.style.top)+dy)+'px';
      const color=getComputedStyle(icon).color;
      if(b.style.color!==color) b.style.color=color;
      active.add(b);
    }
    for(const b of document.querySelectorAll('.ig-direct-save')) if(!active.has(b)) b.remove();
  }
  refresh();
  setInterval(refresh,600);
})();
