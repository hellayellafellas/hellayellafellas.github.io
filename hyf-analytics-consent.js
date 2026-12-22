
(function(){
  const key='hyf-analytics-v1',p=window,d=document;
  const noAds={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  let preference;try{preference=localStorage.getItem(key)}catch(e){}
  let loaded=false, panel, settings;
  p.dataLayer=p.dataLayer||[];
  p.gtag=function(){p.dataLayer.push(arguments)};
  p.gtag('consent','default',Object.assign({analytics_storage:'denied'},noAds));

  // Keep free-text searches out of the analytics-visible URL; preserve existing deep-link behavior.
  const privateRoutes=/^(search|downloads|musicfiles|collaboratormusic|collaboratorfiles)$/;
  function cleanQueryRoute(){
    const raw=location.hash.slice(1), slash=raw.indexOf('/');
    if(slash<0)return;
    const route=raw.slice(0,slash);
    if(!privateRoutes.test(route))return;
    try{history.replaceState(Object.assign({},history.state,{hyfRoute:route,hyfQuery:raw.slice(slash+1)}),'',location.pathname+location.search+'#'+route)}catch(e){}
  }
  p.hyfSearchSub=function(route,sub){const st=history.state;return sub||(st&&st.hyfRoute===route?st.hyfQuery||'':'')};
  p.hyfQueryRoute=function(route,q,replace){
    const st={hyfRoute:route,hyfQuery:encodeURIComponent(q||'')};
    history[replace?'replaceState':'pushState'](st,'',location.pathname+location.search+'#'+route);
  };
  cleanQueryRoute();
  p.addEventListener('hashchange',cleanQueryRoute);

  function loadAnalytics(){
    if(loaded)return;
    loaded=true;
    p.gtag('consent','update',Object.assign({analytics_storage:'granted'},noAds));
    p.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const j=d.createElement('script');
    j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id=GTM-PLH6DP5V';
    d.head.appendChild(j);
  }
  function remember(value){preference=value;try{localStorage.setItem(key,value)}catch(e){}}
  function clearAnalyticsCookies(){
    d.cookie.split(';').forEach(function(c){
      const n=c.split('=')[0].trim();
      if(/^_ga(?:_|$)/.test(n)){
        d.cookie=n+'=; Max-Age=0; path=/; SameSite=Lax';
        d.cookie=n+'=; Max-Age=0; path=/; domain='+location.hostname+'; SameSite=Lax';
      }
    });
  }
  function closePanel(){panel.hidden=true;settings.hidden=false}
  function choose(value){
    remember(value);closePanel();
    if(value==='allow'){loadAnalytics();settings.focus()}
    else{
      p.gtag('consent','update',Object.assign({analytics_storage:'denied'},noAds));
      clearAnalyticsCookies();
      if(loaded){location.reload();return}
      settings.focus();
    }
  }
  function mount(){
    panel=d.createElement('section');panel.id='hyf-analytics-panel';panel.setAttribute('aria-label','Analytics preferences');panel.hidden=preference==='allow'||preference==='decline';
    panel.innerHTML='<strong>Help us understand how HYF is explored</strong><p>Optional Google Analytics measures visits and interactions with the archive. We keep free-text searches out of analytics URLs. No advertising pixels or session recordings are enabled. You can change your choice anytime. <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google data information</a>.</p><div class="hyf-choice"><button type="button" data-hyf-consent="allow">Allow analytics</button><button type="button" data-hyf-consent="decline">Decline</button></div>';
    settings=d.createElement('button');settings.type='button';settings.id='hyf-analytics-settings';settings.textContent='Analytics preferences';settings.hidden=!panel.hidden;
    settings.addEventListener('click',()=>{panel.hidden=false;settings.hidden=true;panel.querySelector('button').focus()});
    panel.querySelectorAll('[data-hyf-consent]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.hyfConsent)));
    d.body.append(panel,settings);
    if(preference==='allow')loadAnalytics();
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  p.addEventListener('storage',e=>{if(e.key===key && e.newValue!==preference){if(e.newValue==='decline'&&loaded){p.gtag('consent','update',Object.assign({analytics_storage:'denied'},noAds));clearAnalyticsCookies()}location.reload()}});
})();
