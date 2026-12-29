/* Approved mobile profile controls. Preserve original gallery and actions on desktop. */
(function () {
  'use strict';
  function init() {
    const mobile = window.matchMedia('(max-width:767px)');
    const crumb = document.querySelector('.vbd-crumb');
    const actions = document.querySelector('.vbd-identity-actions');
    const back = document.querySelector('.vbd-crumb-back');
    const photo = document.getElementById('vbdPhotos');
    const track = document.getElementById('vbdMosaicTrack');
    if (!crumb || !actions || !back || !photo || !track) return;
    const originalParent = actions.parentElement;
    const initialLabel = back.lastChild.textContent;
    const thumbNames = new Set(['demo-roof-1','demo-roof-2','demo-roof-3','elyan-hero-dark-arch','elyan-business-residence']);
    let controls = [];
    let strip = null;
    const cards = () => Array.from(track.querySelectorAll('.vbd-mosaic-card'));
    function activeIndex() {
      const items = cards();
      if (!items.length) return 0;
      const left = track.scrollLeft;
      return items.reduce((best,c,i) => Math.abs(c.offsetLeft-items[0].offsetLeft-left) < Math.abs(items[best].offsetLeft-items[0].offsetLeft-left) ? i : best,0);
    }
    function go(n) {
      const items = cards();
      if (!items.length) return;
      const ix = (n + items.length) % items.length;
      track.scrollTo({left:items[ix].offsetLeft-items[0].offsetLeft,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    function sync() {
      if (!strip) return;
      const i = activeIndex();
      Array.from(strip.children).forEach((el,k)=>el.setAttribute('aria-current',i===k?'true':'false'));
    }
    function arrow(prev) {
      const b = document.createElement('button');
      b.type='button';
      b.className='ey-rail-arrow '+(prev?'ey-rail-prev':'ey-rail-next');
      b.setAttribute('aria-label',prev?'Vorige projectfoto':'Volgende projectfoto');
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="'+(prev?'#i-back':'#i-chev')+'"></use></svg>';
      b.addEventListener('click',()=>go(activeIndex()+(prev?-1:1)));
      return b;
    }
    function thumbnailSource(src) {
      const u = new URL(src,location.href);
      const match = u.origin===location.origin && u.pathname.match(/^\/assets\/photos\/([^/]+)\.jpg$/);
      return match && thumbNames.has(match[1]) ? '/assets/photos/'+match[1]+'-thumb.webp' : src;
    }
    function setMode() {
      if (!mobile.matches) {
        originalParent.append(actions);
        back.lastChild.textContent=initialLabel;
        controls.forEach(el=>el.remove());
        controls=[];
        strip=null;
        track.removeEventListener('scroll',sync);
        return;
      }
      crumb.append(actions);
      back.lastChild.textContent=' Alle vakbedrijven';
      if (controls.length || cards().length<2) return;
      strip=document.createElement('div');
      strip.className='ey-thumb-strip';
      strip.setAttribute('role','group');
      strip.setAttribute('aria-label','Kies een projectfoto');
      cards().forEach((card,ix)=>{
        const b=document.createElement('button');
        b.type='button'; b.className='ey-thumb';
        b.setAttribute('aria-label','Selecteer foto '+(ix+1));
        const img=document.createElement('img');
        img.src=thumbnailSource(card.querySelector('img').src);
        img.alt=''; img.loading='lazy'; img.decoding='async';
        b.append(img); b.addEventListener('click',()=>go(ix)); strip.append(b);
      });
      controls=[arrow(true),arrow(false),strip];
      photo.append(...controls);
      track.addEventListener('scroll',sync,{passive:true});
      sync();
    }
    setMode();
    mobile.addEventListener('change',setMode);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
