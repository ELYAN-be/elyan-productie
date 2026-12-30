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
    // Keep the verification button accessible and retain its original desktop presentation.
    const main = document.querySelector('.vbd-identity-main');
    const title = document.querySelector('.vbd-title');
    const badge = document.getElementById('vbdTrustOpen');
    const category = main && main.querySelector('.vbd-identity-top');
    const badgeParent = badge && badge.parentElement;
    const badgeHtml = badge && badge.innerHTML;
    const badgeLabel = badge && badge.getAttribute('aria-label');
    const badgeTitle = badge && badge.getAttribute('title');
    let titleLine = null;
    function setIdentityMode() {
      if (!main || !title || !badge || !category || !badgeParent) return;
      if (mobile.matches && !titleLine) {
        titleLine = document.createElement('div');
        titleLine.className = 'ey-title-line';
        badge.setAttribute('aria-label','Geverifieerd bedrijf');
        badge.setAttribute('title','Geverifieerd bedrijf');
        badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#3d4832" d="M11.26 1.48 Q12.00 0.80 12.74 1.48 L14.63 3.19 Q15.37 3.87 16.37 3.92 L18.92 4.03 Q19.92 4.08 19.97 5.08 L20.08 7.63 Q20.13 8.63 20.81 9.37 L22.52 11.26 Q23.20 12.00 22.52 12.74 L20.81 14.63 Q20.13 15.37 20.08 16.37 L19.97 18.92 Q19.92 19.92 18.92 19.97 L16.37 20.08 Q15.37 20.13 14.63 20.81 L12.74 22.52 Q12.00 23.20 11.26 22.52 L9.37 20.81 Q8.63 20.13 7.63 20.08 L5.08 19.97 Q4.08 19.92 4.03 18.92 L3.92 16.37 Q3.87 15.37 3.19 14.63 L1.48 12.74 Q0.80 12.00 1.48 11.26 L3.19 9.37 Q3.87 8.63 3.92 7.63 L4.03 5.08 Q4.08 4.08 5.08 4.03 L7.63 3.92 Q8.63 3.87 9.37 3.19 L11.26 1.48 Z"/><path d="m7.6 12 2.8 2.8 5.9-5.8" fill="none" stroke="#fff" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        titleLine.append(title,badge);
        category.after(titleLine);
      } else if (!mobile.matches && titleLine) {
        badgeParent.append(badge);
        badge.innerHTML = badgeHtml;
        if (badgeLabel===null) badge.removeAttribute('aria-label'); else badge.setAttribute('aria-label',badgeLabel);
        if (badgeTitle===null) badge.removeAttribute('title'); else badge.setAttribute('title',badgeTitle);
        category.after(title);
        titleLine.remove();
        titleLine = null;
      }
    }
    function setMode() {
      setIdentityMode();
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

/* Mobile editorial reveal; progressively enhanced and disabled for reduced motion. */
(function () {
  'use strict';
  const init = () => {
    if (!window.IntersectionObserver || !window.matchMedia('(max-width:767px) and (prefers-reduced-motion:no-preference)').matches) return;
    const section = document.getElementById('vbdOverview');
    if (!section) return;
    const nodes = [...section.querySelectorAll('.sr-title,.vbd-about,.sr-fact')];
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {rootMargin:'0px 0px -5% 0px',threshold:.08});
    nodes.forEach((node,i) => {node.classList.add('ey-about-reveal');if(i>1)node.style.transitionDelay=((i-2)*65)+'ms';observer.observe(node);});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

(function(){
  function initAboutDisclosure(){
    const toggle=document.getElementById('eyAboutToggle');
    const extra=document.getElementById('eyAboutExtra');
    if(!toggle||!extra)return;
    const mobile=window.matchMedia('(max-width:767px)');
    let expanded=false;
    function render(){
      const show=!mobile.matches||expanded;
      extra.hidden=!show;
      toggle.hidden=!mobile.matches;
      toggle.setAttribute('aria-expanded',String(show));
      toggle.querySelector('span').textContent=show?'Lees minder':'Lees meer';
    }
    toggle.addEventListener('click',()=>{expanded=!expanded;render();});
    mobile.addEventListener('change',render);
    render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAboutDisclosure,{once:true});else initAboutDisclosure();
})();
/* Mobile company portrait and owner-approved, varied on-scroll presentation.
   The original company description remains available on desktop, with JS off,
   and through the existing disclosure on mobile. Motion never blocks navigation. */
(function(){
  function initProfileMotion(){
    const about=document.getElementById('vbdOverview');
    const title=document.getElementById('vbdAboutLead');
    const toggle=document.getElementById('eyAboutToggle');
    const extra=document.getElementById('eyAboutExtra');
    const first=about&&about.querySelector(':scope > p.vbd-about');
    if(!about||!title||!toggle||!extra||!first)return;
    const mobile=matchMedia('(max-width:767px)');
    const motion=matchMedia('(prefers-reduced-motion:no-preference)');
    const intro=document.createElement('div');intro.className='ey-motion-intro';
    const lead=document.createElement('p');lead.className='ey-motion-headline';lead.textContent=window.VBD_COMPANY?.headline || 'Dakrenovatie en dakisolatie';
    const sub=document.createElement('p');sub.className='ey-motion-summary';sub.textContent=window.VBD_COMPANY?.intro || 'Noord Dakatelier begeleidt projecten in de ruime regio Antwerpen, van inspectie tot oplevering.';
    let observer=null,mounted=false,started=false;
    const targets=[];
    function settle(el){
      el.classList.add('ey-motion-visible');
      delete el.dataset.ready;
      if(observer)observer.unobserve(el);
    }
    function clearMotion(){
      if(observer)observer.disconnect();
      observer=null;
      targets.forEach(settle);
      targets.length=0;
      document.body.classList.remove('ey-profile-motion');
    }
    function setupMotion(){
      if(started||!mounted||!motion.matches||!('IntersectionObserver'in window))return;
      started=true;
      function register(el,kind,delay=0){
        if(!el||el.hidden||getComputedStyle(el).display==='none')return;
        el.classList.add('ey-motion-target');
        el.dataset.motion=kind;
        el.style.setProperty('--ey-delay',delay+'ms');
        targets.push(el);
      }
      register(document.querySelector('#vbdMosaicTrack'),'photo');
      document.querySelectorAll('.ey-profile-facts .ey-profile-fact').forEach((el,i)=>register(el,'rise',i*115));
      register(intro,'rise');register(toggle,'left',160);
      register(document.querySelector('#vbdOfferTitle'),'reveal');
      register(document.querySelector('#vbdSvcMore'),'left',110);
      document.querySelectorAll('#vbdSvcGrid>li:not([hidden])').forEach((el,i)=>register(el,'left',i*100));
      register(document.querySelector('#vbdRatesLead'),'reveal');
      document.querySelectorAll('#vbdRatesList>li:not([hidden])').forEach((el,i)=>register(el,'zoom',i*100));
      register(document.querySelector('#vbdReviewsTitle'),'left');
      register(document.querySelector('.vbd-reviews-summary'),'zoom',100);
      document.querySelectorAll('#vbdReviews .vbd-review:not([hidden])').forEach((el,i)=>register(el,'rise',i*90));
      register(document.querySelector('#vbdCredTitle'),'left');
      register(document.querySelector('#vbdCredentials .sr-trust-lead'),'lift',55);
      document.querySelectorAll('#vbdCredentials .sr-trust-card').forEach((el,i)=>register(el,'rise',i*95));
      register(document.querySelector('#vbdAreaMap'),'map');
      register(document.querySelector('#vbdAreaTitle'),'lift');
      register(document.querySelector('#vbdAreaRegion'),'lift',65);
      register(document.querySelector('#eyAtlas'),'lift',105);
      register(document.querySelector('#vbdAreaForm'),'lift',110);
      register(document.querySelector('#vbdContact .ey-contact-logo'),'zoom');
      register(document.querySelector('#vbdContactLead'),'lift',50);
      register(document.querySelector('#vbdContactTitle'),'lift',90);
      register(document.querySelector('#eyContactDate'),'lift',120);
      register(document.querySelector('#vbdContact .sr-contact-actions'),'lift',150);
      observer=new IntersectionObserver(entries=>{
        entries.forEach(entry=>{
          if(!entry.isIntersecting)return;
          const el=entry.target;
          el.classList.add('ey-motion-visible');
          observer&&observer.unobserve(el);
          setTimeout(()=>settle(el),1600);
        });
      },{threshold:.12,rootMargin:'0px 0px -12% 0px'});
      document.body.classList.add('ey-profile-motion');
      targets.forEach(el=>{el.dataset.ready='true';observer.observe(el);});
    }
    function refresh(){
      if(mobile.matches&&!mounted){
        intro.append(title,lead,sub);
        extra.prepend(first);
        about.prepend(intro);
        intro.after(toggle);
        mounted=true;started=false;
        setupMotion();
      }else if(!mobile.matches&&mounted){
        clearMotion();
        about.prepend(title,first);
        extra.after(toggle);
        intro.remove();
        mounted=false;started=false;
      }else if(mounted&&!motion.matches){
        clearMotion();
        // Respect changes in accessibility preferences without replaying visible content.
        started=true;
      }
    }
    function watch(query,callback){
      if(query.addEventListener)query.addEventListener('change',callback);
      else if(query.addListener)query.addListener(callback);
    }
    document.addEventListener('focusin',event=>{
      const el=event.target.closest('.ey-motion-target');
      if(el&&el.hasAttribute('data-ready'))settle(el);
    });
    window.addEventListener('pageshow',event=>{if(event.persisted)clearMotion();});
    watch(mobile,refresh);watch(motion,refresh);
    refresh();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initProfileMotion,{once:true});
  else initProfileMotion();
})();
