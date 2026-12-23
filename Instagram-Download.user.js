// ==UserScript==
// @name         Instagram – Direktdownload
// @namespace    local.instagram.download
// @version      1.2.2
// @description  Reels und Videos speichern, Fotos als JPG, PNG oder ZIP herunterladen.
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
    const dialog=root.closest('[role=dialog],dialog,[aria-modal=true]');
    let best, score = 0;
    for (const el of root.querySelectorAll('video,img')) {
      const video = el.tagName === 'VIDEO';
      const article = el.closest('article');
      if (!video && !article && !dialog && !post.test(location.pathname)) continue;
      if (el.closest('header,nav,[aria-hidden=true]') || (!video && el.closest('aside'))) continue;
      const r = el.getBoundingClientRect();
      let x = Math.max(0,r.left), y = Math.max(bounds.height?bounds.top:0,r.top);
      let right = Math.min(innerWidth,r.right), bottom = Math.min(bounds.height?bounds.bottom:innerHeight,r.bottom);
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
  const inChat=()=>location.pathname.startsWith('/direct/');
  function shortcode(value){
    try{
      const url=new URL(value,location.href);
      if(!/^(www\.)?instagram\.com$/.test(url.hostname)) return;
      return url.pathname.match(post)?.[1];
    }catch{}
  }
  let lastReel;
  document.addEventListener('click',event=>{
    if(!inChat() || event.target.closest('[role=dialog],dialog,[aria-modal=true],.ig-direct-save')) return;
    const link=event.target.closest('a[href]');
    const code=link && shortcode(link.href);
    lastReel=code?{code,thread:location.pathname,at:Date.now()}:null;
  },true);
  function codeFor(root,el){
    const direct=shortcode(el.closest('a[href]')?.href || 'about:blank');
    if(direct) return direct;
    const page=shortcode(location.href);
    if(page && !inChat() && (root.matches('main,[role=main],[role=dialog],dialog,[aria-modal=true]') ||
       document.querySelectorAll('article').length<=1)) return page;
    const time=root.querySelector('time')?.closest('a[href]');
    if(time && shortcode(time.href)) return shortcode(time.href);
    if(inChat()) root=el.closest('[role=dialog],dialog,[aria-modal=true]') || root;
    const codes=new Set([...root.querySelectorAll('a[href]')].map(a=>shortcode(a.href)).filter(Boolean));
    if(codes.size===1) return [...codes][0];
    if(!codes.size && inChat() && lastReel?.thread===location.pathname &&
       (lastReel.video || Date.now()-lastReel.at<8000) && el.closest('[role=dialog],dialog,[aria-modal=true]')){
      if(!lastReel.video){lastReel.video=el;lastReel.src=el.currentSrc||el.src;}
      if(lastReel.video===el && lastReel.src===(el.currentSrc||el.src)) return lastReel.code;
    }
    if(!codes.size && (!el.closest('article') || root.closest('[role=dialog],dialog') ||
       document.querySelectorAll('article').length===1)) return shortcode(location.href);
  }
  async function info(code){
    const response=await fetch('/api/v1/media/'+mediaId(code)+'/info/',{
      headers:{'X-IG-App-ID':'936619743392459'},signal:AbortSignal.timeout(12000)
    });
    if(!response.ok) throw Error('Instagram verweigert den Abruf ('+response.status+'). Öffne den Beitrag einzeln.');
    const item=(await response.json()).items?.[0];
    if(!item) throw Error('Keine Beitragsdaten erhalten. Prüfe deine Instagram-Anmeldung.');
    return item;
  }
  const images=item=>item?.image_versions2?.candidates || [];
  const best=list=>[...(list||[])].sort((a,b)=>b.width-a.width).find(v=>valid(v.url))?.url;
  function load(url,video=false){
    if(!valid(url)) throw Error('Keine passende Mediendatei gefunden. Öffne den Beitrag einzeln.');
    return new Promise((resolve,reject)=>{
      const fail=()=>reject(Error('Download fehlgeschlagen. Prüfe die Tampermonkey-Berechtigungen oder lade Instagram neu.'));
      GM_xmlhttpRequest({method:'GET',url,anonymous:true,responseType:'blob',timeout:120000,
        onerror:fail,ontimeout:fail,onabort:fail,
        onload:r=>{
          const file=r.response;
          if(r.status!==200 || !file?.size || !file.type.startsWith(video?'video/':'image/')) return fail();
          resolve(file);
        }});
    });
  }
  function save(file,name){
    const a=document.createElement('a');
    const url=URL.createObjectURL(file);
    a.href=url;
    a.download=name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function photo(url,format){
    const file=await load(url);
    const type=format==='jpg'?'image/jpeg':'image/png';
    if(file.type===type) return file;
    const im=await createImageBitmap(file);
    const canvas=document.createElement('canvas');
    canvas.width=im.width;
    canvas.height=im.height;
    const ctx=canvas.getContext('2d');
    if(format==='jpg'){
      ctx.fillStyle='white';
      ctx.fillRect(0,0,im.width,im.height);
    }
    ctx.drawImage(im,0,0);
    im.close();
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
      if(blob?.type===type) resolve(blob);
      else reject(Error('Bild konnte nicht umgewandelt werden.'));
    },type,0.96));
  }
  // ZIP ohne erneute Kompression der bereits komprimierten Bilder (PKZIP STORE).
  async function archive(items,format,progress){
    const table=Uint32Array.from({length:256},(_,n)=>{
      for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
      return n;
    });
    const chunks=[],directory=[];
    let offset=0,dirSize=0;
    for(const [i,item] of items.entries()){
      progress(i+1,items.length);
      const file=await photo(best(images(item)),format);
      if(offset+file.size>0x7fffffff) throw Error('Das ZIP ist zu groß. Bitte Bilder einzeln speichern.');
      const bytes=new Uint8Array(await file.arrayBuffer());
      let crc=-1;
      for(let k=0;k<bytes.length;k++) crc=(crc>>>8)^table[(crc^bytes[k])&255];
      const name=new TextEncoder().encode(String(i+1).padStart(2,'0')+'.'+format);
      const local=new DataView(new ArrayBuffer(30));
      local.setUint32(0,0x04034b50,true);
      local.setUint16(4,20,true);
      local.setUint16(12,33,true);
      local.setUint32(14,~crc,true);
      local.setUint32(18,file.size,true);
      local.setUint32(22,file.size,true);
      local.setUint16(26,name.length,true);
      const entry=new DataView(new ArrayBuffer(46));
      entry.setUint32(0,0x02014b50,true);
      entry.setUint16(4,20,true);
      new Uint8Array(entry.buffer,6,26).set(new Uint8Array(local.buffer,4));
      entry.setUint32(42,offset,true);
      chunks.push(local,name,file);
      directory.push(entry,name);
      offset+=30+name.length+file.size;
      dirSize+=46+name.length;
    }
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);
    end.setUint16(8,items.length,true);
    end.setUint16(10,items.length,true);
    end.setUint32(12,dirSize,true);
    end.setUint32(16,offset,true);
    return new Blob([...chunks,...directory,end],{type:'application/zip'});
  }
  function choose(video){
    return new Promise(resolve=>{
      const dialog=document.createElement('dialog');
      dialog.style.cssText='padding:18px;border:0;border-radius:16px;background:#22242a;color:white;font:600 16px system-ui;text-align:center';
      dialog.textContent='Instagram · Download';
      const options=video?[]:[['jpg','Dieses Foto · JPG'],['png','Dieses Foto · PNG']];
      options.push(['zip-jpg','Alle Fotos · ZIP (JPG)'],['zip-png','Alle Fotos · ZIP (PNG)'],['','Abbrechen']);
      for(const [value,title] of options){
        const button=document.createElement('button');
        button.type='button';
        button.style.cssText='display:block;width:100%;margin-top:10px;padding:12px;border:0;border-radius:9px;color:white;background:#414550;cursor:pointer;font:500 15px system-ui';
        button.textContent=title;
        button.onclick=()=>dialog.close(value);
        dialog.append(button);
      }
      dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue);};
      document.body.append(dialog);
      dialog.showModal();
    });
  }
  async function run(root,m,all,progress){
    const {el,video}=m;
    const direct=el.currentSrc || el.src;
    const row=el.closest('li');
    const count=row?.parentElement.children.length;
    const index=row?[...row.parentElement.children].indexOf(row):-1;
    const poster=el.poster;
    let code=codeFor(root,el);
    const mode=all||!video?await choose(video):'video';
    if(!mode) return false;
    const zip=mode.startsWith('zip');
    if(!code && (zip || (video && !valid(direct)))){
      const answer=prompt('Instagram zeigt keinen eindeutigen Beitragslink. Füge hier den kopierten Instagram-Link zum Reel oder Beitrag ein.');
      if(!answer?.trim()) return false;
      code=shortcode(answer.trim());
      if(!code) throw Error('Bitte einen Instagram-Link mit /reel/ oder /p/ verwenden.');
    }
    const name='Instagram_'+(code||'Medium')+'_'+Date.now();
    if(zip){
      const item=await info(code);
      const photos=item.carousel_media?.filter(s=>s.media_type!==2 && !s.video_versions?.length);
      if(!photos?.length) throw Error('Kein Karussell mit Fotos gefunden. Einzelbilder kannst du als JPG oder PNG speichern.');
      if(item.carousel_media_count>item.carousel_media.length) throw Error('Instagram hat nicht alle Bilder geliefert. Versuche es im einzelnen Beitrag.');
      save(await archive(photos,mode.slice(4),progress),name+'.zip');
    }else if(video){
      let url=direct;
      if(!valid(url)){
        const item=await info(code);
        const slides=item.carousel_media;
        const target=slides ? slides.find(s=>images(s).some(c=>poster && c.url.split('?')[0]===poster.split('?')[0]))
          || (count===slides.length ? slides[index] : null) : item;
        url=best(target?.video_versions);
      }
      const file=await load(url,true);
      save(file,name+'.'+file.type.split('/')[1].split(';')[0]);
    }else save(await photo(direct,mode),name+'.'+mode);
    return true;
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
    const size=icon?.clientWidth || 24;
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
    const reset=()=>show('Download · Umschalt + Klick für Foto-ZIP','M12 2v14m-6-6 6 6 6-6M2 16v5h20v-5');
    reset();
    for(const event of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend']){
      b.addEventListener(event,e=>e.stopPropagation());
    }
    b.onclick=async e=>{
      e.stopPropagation();
      e.preventDefault();
      if(b.disabled) return;
      const m=current(root);
      if(!m) return alert('Kein Medium erkannt. Öffne den Beitrag einzeln.');
      b.disabled=true;
      show('Lädt …','M5 12h1m5 0h1m5 0h1');
      try{
        const done=await run(root,m,e.shiftKey,(i,n)=>show('Foto '+i+' von '+n,'M5 12h1m5 0h1m5 0h1'));
        if(!done) return;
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
  const modal='[role=dialog],dialog[open],[aria-modal=true]';
  // In der Detailansicht liegen Player und Aktionsleiste oft in getrennten Spalten.
  // Prüfe die ganze Klickfläche, auch bei Zählern ohne eigenen Button.
  function freeSlot(root,icon,m){
    if(!icon) return;
    const mark=icon.getBoundingClientRect();
    if(!mark.width || !mark.height) return;
    const x=mark.left-48, y=mark.top+mark.height/2-20;
    const media=m.el.getBoundingClientRect();
    if(x<0 || (mark.left>=media.right && x<media.right && y<media.bottom)) return;
    let row=icon.parentElement;
    while(row && row!==root && row.getBoundingClientRect().left>x) row=row.parentElement;
    if(!row || row.getBoundingClientRect().left>x) return;
    const overlaps=r=>r.width && r.height && r.right>x && r.left<x+40 && r.bottom>y && r.top<y+40;
    for(const node of row.querySelectorAll('svg,img,button,a,[role=button],input')){
      if(node.contains(icon) || node.closest('.ig-direct-save')) continue;
      if(overlaps(node.getBoundingClientRect())) return;
    }
    const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT);
    const range=document.createRange();
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.data.trim() || node.parentElement.closest('svg,style,script,.ig-direct-save')) continue;
      range.selectNodeContents(node);
      if([...range.getClientRects()].some(overlaps)) return;
    }
    return {x,y};
  }
  function place(root,m,active,icon){
    if(inChat() && lastReel && !lastReel.video) codeFor(root,m.el);
    let b=buttons.get(m.el);
    if(!b || b.parentElement!==root){
      b=makeButton(root,null);
      buttons.set(m.el,b);
      Object.assign(b.style,{background:'#111c',color:'white',borderRadius:'50%',
        zIndex:'2147483647',pointerEvents:'auto',margin:'0',inset:'auto',left:'0px',top:'0px'});
      if(getComputedStyle(root).position==='static') root.style.position='relative';
      root.append(b);
    }
    const slot=freeSlot(root,icon,m);
    const {x,y}=slot || {x:m.x+12,y:Math.max(0,m.y)+12};
    b.style.background=slot?'transparent':'#111c';
    b.style.color=slot?getComputedStyle(icon).color:'white';
    const box=b.getBoundingClientRect();
    b.style.left=parseFloat(b.style.left)+x-box.left+'px';
    b.style.top=parseFloat(b.style.top)+y-box.top+'px';
    // Nur bei verdeckter Klickfläche in die oberste Browserebene wechseln.
    if(!b.popover && b.showPopover && (inChat() || root.matches(modal) || post.test(location.pathname)) &&
       x+20<innerWidth && y+20>0 && y+20<innerHeight && !b.contains(document.elementFromPoint(x+20,y+20))){
      b.popover='manual';
      b.style.position='fixed';
      b.style.left=x+'px';
      b.style.top=y+'px';
      b.showPopover();
    }
    active.add(b);
  }
  window.addEventListener('resize',refresh);
  function refresh(){
    const active=new Set(),covered=new Set();
    const dialogs=[...document.querySelectorAll(modal)].filter(d=>d.getClientRects().length && !d.closest('[aria-hidden=true]'));
    let top=dialogs.at(-1);
    // Manche Chat-Player sind bildschirmfüllende Ebenen ohne Dialogrolle.
    if(!top && inChat()){
      for(const video of document.querySelectorAll('video')){
        const r=video.getBoundingClientRect();
        if(r.height<innerHeight*0.5 || r.bottom<=0 || r.top>=innerHeight) continue;
        for(let node=video.parentElement;node && node!==document.body;node=node.parentElement){
          if(getComputedStyle(node).position==='fixed' && node.querySelectorAll('video').length===1){
            top=node;
            break;
          }
        }
        if(top) break;
      }
    }
    for(const icon of document.querySelectorAll('svg[aria-label],svg:has(title)')){
      const label=icon.getAttribute('aria-label') || icon.querySelector('title')?.textContent || '';
      if(!/^(save|unsave|remove from saved|speichern|gespeichert|nicht mehr speichern|aus gespeicherten .*entfernen|speicherung aufheben|entfernen)$/i.test(label.trim())) continue;
      if(!icon.getClientRects().length || icon.closest('nav,header')) continue;
      const control=icon.closest('button,[role=button],a') || icon.parentElement;
      if(top && !top.contains(icon)) continue;
      let root=top || control.closest('article') || control.parentElement;
      const limit=top || control.closest('main,[role=main]') || document.body;
      if(!limit.contains(root)) root=limit;
      let media;
      while(root && root!==document.body){
        media=current(root);
        if(media || root===limit || (!inChat() && !post.test(location.pathname) && !top && root.matches('article'))) break;
        root=root.parentElement;
      }
      if(!media || covered.has(media.el)) continue;
      covered.add(media.el);
      if(!inChat() || media.video) place(root,media,active,icon);
    }
    if(top && !covered.size){
      const m=current(top);
      if(m && (m.video || !inChat())) place(top,m,active);
    }
    if(!top && post.test(location.pathname)){
      const main=document.querySelector('main,[role=main]');
      const m=main && !covered.size && current(main);
      if(m?.video && !covered.has(m.el) && main.querySelectorAll('video').length===1) place(main,m,active);
    }
    for(const b of document.querySelectorAll('.ig-direct-save')) if(!active.has(b)) b.remove();
  }
  refresh();
  let frame;
  document.addEventListener('scroll',()=>{
    if(!frame && document.querySelector('.ig-direct-save[popover]')){
      frame=requestAnimationFrame(()=>{frame=0;refresh();});
    }
  },true);
  setInterval(refresh,600);
})();
