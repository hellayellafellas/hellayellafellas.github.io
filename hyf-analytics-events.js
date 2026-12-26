/* HYF archive measurement: approved public catalog labels only, opt-in only. */
(function () {
  'use strict';
  if (window.hyfEventsInstalled || !['hellayellafellas.github.io','hellayellafellas.com','www.hellayellafellas.com'].includes(location.hostname)) return;
  window.hyfEventsInstalled = true;
  const optedIn = () => {try {return localStorage.getItem('hyf-analytics-v1') === 'allow';} catch (_) {return false;}};
  const normalized = v => String(v || '').toLowerCase().normalize('NFKC').replace(/[^a-z0-9]/g, '');
  const djNorm = v => normalized(v).replace(/^dj/, '');
  const validRoute = x => typeof pages !== 'undefined' && Object.prototype.hasOwnProperty.call(pages,x);
  const publicRoute = () => {
    const route = (location.hash.slice(1).split('/')[0] || document.documentElement.dataset.initialRoute || 'home');
    if (route === 'events' || (route === 'history' && /^#history\/(?:event-|year-)/.test(location.hash)) || /^(event-timeline|flyer-gallery|featured-events)$/.test(route)) return 'flyers';
    if (/^(original-mission|individual-philosophy|intentional-networking|principles|lasting-legacy)$/.test(route)) return 'philosophy';
    return route === 'search' || validRoute(route) ? route : 'home';
  };
  const bounded = s => String(s || '').slice(0, 96);
  function emit(event, item, section) {
    if (!optedIn()) return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event: 'hyf_' + event, hyf_item: bounded(item || 'none'), hyf_section: bounded(section || publicRoute())});
  }
  let catalog;
  function catalogLabels() {
    if (catalog) return catalog;
    // All mapped values are labels drawn from the site's published catalog, not user text.
    catalog = new Map();
    const put = (key,label) => {if(key && key.length >= 3 && !catalog.has(key)) catalog.set(key,label);};
    if (typeof hallDJs !== 'undefined') for (const d of hallDJs) {
      put(normalized(d[0]),d[0]);
      for (const a of d[0].split(/\s*\/\s*/)) {
        const key = normalized(a);
        put(key,d[0]); put(djNorm(a),d[0]);
      }
    }
    if (typeof hyfEventRows !== 'undefined') for (const e of hyfEventRows) put(normalized(e.title),e.title);
    if (typeof unifiedMusic !== 'undefined') for (const r of unifiedMusic) put(normalized(r.title),r.title);
    for (const term of ['HYF','HELLAYELLAFELLAS','Asian Breaks','Asian Breakbeat','Austin','Dallas','Houston','Enlightened','Hot Import Nights','HIN','HIP HOP','1996','1997','1998','1999','2000','2001','2002','2003','2004','2005','2006']) put(normalized(term),term);
    return catalog;
  }
  function searchLabel(value) {
    const label = catalogLabels().get(normalized(value));
    return label || 'other_search';
  }
  let lastRoute;
  const alumni = new Set(['larry','jonny','toan','james','john','luu']);
  function viewRoute() {
    const route = publicRoute();
    if (lastRoute === route) return;
    lastRoute = route;
    emit('section_view',route,route);
    if (route.startsWith('dj-') && validRoute(route)) emit('view_dj_profile',route, 'artists');
    if (alumni.has(route) && validRoute(route)) emit('view_alumni_profile',route,'alumni');
  }
  function trackSearch() {
    const input = document.getElementById('search');
    if (input && input.value.trim()) emit('site_search',searchLabel(input.value),'search');
  }
  let filterTimer;
  let lastFilter;
  function filterSearch(event) {
    const input = event.target;
    if (!input.matches('[data-index-search]')) return;
    clearTimeout(filterTimer);
    const section = publicRoute();
    filterTimer = setTimeout(() => {
      if (!input.isConnected || section !== publicRoute() || !input.value.trim()) {lastFilter = null;return;}
      const label = searchLabel(input.value);
      const tag = section + ':' + label;
      if (tag !== lastFilter) {lastFilter = tag;emit('site_search',label,section);}
    }, 800);
  }
  function click(event) {
    const el = event.target instanceof Element ? event.target : event.target.parentElement;
    if (!el) return;
    if (el.closest('#search-button')) trackSearch();
    const zoom = el.closest('.zoom');
    if (zoom) {
      const flyer = zoom.closest('[data-flyer-source]');
      const id = flyer && flyer.dataset.flyerSource;
      if (id && /^s\d+$/.test(id)) emit('flyer_view',id);
    }
    const a = el.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('mailto:') || href.startsWith('blob:') || href.startsWith('javascript:')) return;
    const source = href.match(/^#sources\/(s\d+)$/);
    if (source) emit('citation_click',source[1]);
    const card = a.closest('.unified-record, .listening-row, .download-card, .music-card');
    const heading = card && card.querySelector('h3');
    // Match the heading back to the published catalog; no arbitrary link URL or URL query is sent.
    const label = heading && catalogLabels().get(normalized(heading.textContent));
    const record = label || 'archive_link';
    if (a.matches('.file-download')) {emit('music_download',record);return;}
    let url;
    try {url = new URL(href,location.href);} catch (_) {return;}
    if (!/^https?:$/.test(url.protocol)) return;
    if (/\.pdf$/i.test(url.pathname)) {emit('pdf_download','archive_pdf');return;}
    if (/^(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com)$/.test(url.hostname)) {
      // YouTube IDs are public catalog identifiers, not user-entered values.
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v');
      emit('video_click',label || (id && /^[\w-]{11}$/.test(id) ? id : 'youtube_link'));
      return;
    }
    if (card && /\.(mp3|zip|rar|wav|7z|flac)$/i.test(url.pathname)) emit('music_download',record);
  }
  function init() {
    if (!optedIn()) return;
    viewRoute();
    document.addEventListener('click',click,true);
    document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='search') trackSearch();},true);
    document.addEventListener('input',filterSearch,true);
    window.addEventListener('hashchange',()=>{lastFilter=null;viewRoute();});
    window.addEventListener('popstate',viewRoute);
    // Archive modes may use history.replaceState without a hashchange. Observe only
    // the route itself, never the history state or free-text search query.
    let prior=location.hash.split('/')[0];
    const observer = new MutationObserver(()=>{
      const next=location.hash.split('/')[0];
      if(next!==prior){prior=next;viewRoute();}
    });
    const root=document.getElementById('view');
    if(root) observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-pressed']});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
