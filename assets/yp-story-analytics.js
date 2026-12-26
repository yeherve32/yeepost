/* YEE Post story-page analytics + ads (owner approved Dec 25, 2026).
   Static /story/<slug>/ pages previously carried no GA4/AdSense at all,
   so direct/shared article views were invisible and carried no ads.
   Same consent behaviour as the homepage: Google Analytics and AdSense
   load ONLY after the visitor accepts; the choice is the same
   localStorage 'yp-consent' record the homepage banner writes, so a
   choice made on either surface is honoured on both. No choice saved
   yet -> compact banner here (Accept all / Reject / Manage), mirroring
   the homepage options. Nothing loads before a choice. */
(function () {
  var GA_ID = 'G-BGK3LRLTY7';
  var ADS_ID = 'ca-pub-9789182831699253';
  var gaLoaded = false, adsLoaded = false;

  function readConsent() {
    try {
      var raw = localStorage.getItem('yp-consent');
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveConsent(c) {
    try { localStorage.setItem('yp-consent', JSON.stringify(c)); } catch (e) {}
    try { document.cookie = 'yp_cookie_notice=1; path=/; max-age=31536000; SameSite=Lax'; } catch (e) {}
  }
  function loadGA() {
    if (gaLoaded) return;
    gaLoaded = true;
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(g);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GA_ID, { anonymize_ip: true, send_page_view: false });
    /* One explicit page_view with this story's real path + title. */
    gtag('event', 'page_view', {
      page_path: location.pathname,
      page_title: document.title,
      page_location: location.origin + location.pathname
    });
  }
  function loadAds() {
    if (adsLoaded) return;
    adsLoaded = true;
    var a = document.createElement('script');
    a.async = true;
    a.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(ADS_ID);
    a.setAttribute('crossorigin', 'anonymous');
    document.head.appendChild(a);
  }
  function apply(c) {
    if (c.analytics) loadGA();
    if (c.advertising) loadAds();
  }

  var bar = null;
  function showBanner() {
    if (bar) { bar.style.display = 'block'; return; }
    bar = document.createElement('div');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie consent');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:70;background:#171717;color:#F5F2EA;' +
      'font-family:"Playfair Display",Georgia,serif;font-size:13px;line-height:1.55;' +
      'padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));box-shadow:0 -2px 14px rgba(0,0,0,.25);' +
      'max-height:38vh;overflow-y:auto';
    bar.innerHTML =
      '<div style="max-width:1240px;margin:0 auto;display:flex;gap:14px;align-items:center;flex-wrap:wrap">' +
      '<p style="margin:0;flex:1;min-width:240px"><b>Cookies at YEE Post:</b> We use cookies to run the site and, ' +
      'with your permission, to measure readership and show ads. Optional, only if you accept: Google Analytics ' +
      'cookies, which tell us which stories are read, and Google advertising cookies (AdSense). ' +
      'We never load Google Analytics or ads until you accept.</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">' +
      '<button type="button" id="ypStoryAccept" style="background:#F5F2EA;color:#171717;border:none;font:inherit;font-weight:800;padding:10px 18px;cursor:pointer;min-height:44px">Accept all</button>' +
      '<button type="button" id="ypStoryReject" style="background:transparent;color:#F5F2EA;border:1px solid #F5F2EA;font:inherit;font-weight:800;padding:10px 18px;cursor:pointer;min-height:44px">Reject non-essential</button>' +
      '<button type="button" id="ypStoryManage" aria-expanded="false" style="background:transparent;color:#F5F2EA;border:1px solid #F5F2EA;font:inherit;font-weight:800;padding:10px 18px;cursor:pointer;min-height:44px">Manage choices</button>' +
      '</div>' +
      '<div id="ypStoryManagePanel" style="flex-basis:100%;border-top:1px solid rgba(255,255,255,.25);margin-top:10px;padding-top:10px;display:none">' +
      '<label style="display:block;margin:8px 0"><input type="checkbox" id="ypStoryOptAnalytics" style="margin-right:8px"><b>Analytics</b> — Google Analytics cookies that show us which stories are read and how the site is used.</label>' +
      '<label style="display:block;margin:8px 0"><input type="checkbox" id="ypStoryOptAds" style="margin-right:8px"><b>Advertising</b> — Google advertising cookies (AdSense) that show ads based on page content and your interests.</label>' +
      '<p style="margin:8px 0 0"><button type="button" id="ypStorySave" style="background:#F5F2EA;color:#171717;border:none;font:inherit;font-weight:800;padding:10px 18px;cursor:pointer;min-height:44px">Save choices</button></p>' +
      '</div></div>';
    document.body.appendChild(bar);
    function choose(c) { saveConsent(c); apply(c); bar.style.display = 'none'; }
    bar.querySelector('#ypStoryAccept').addEventListener('click', function () {
      choose({ analytics: true, advertising: true });
    });
    bar.querySelector('#ypStoryReject').addEventListener('click', function () {
      choose({ analytics: false, advertising: false });
    });
    var panel = bar.querySelector('#ypStoryManagePanel');
    var man = bar.querySelector('#ypStoryManage');
    man.addEventListener('click', function () {
      var open = panel.style.display !== 'block';
      panel.style.display = open ? 'block' : 'none';
      man.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var cur = readConsent() || { analytics: false, advertising: false };
        bar.querySelector('#ypStoryOptAnalytics').checked = !!cur.analytics;
        bar.querySelector('#ypStoryOptAds').checked = !!cur.advertising;
      }
    });
    bar.querySelector('#ypStorySave').addEventListener('click', function () {
      choose({
        analytics: !!bar.querySelector('#ypStoryOptAnalytics').checked,
        advertising: !!bar.querySelector('#ypStoryOptAds').checked
      });
    });
  }

  var saved = readConsent();
  if (saved) apply(saved);
  else showBanner();

  var fc = document.getElementById('ypCookieChoices');
  if (fc) fc.addEventListener('click', function (e) {
    e.preventDefault();
    showBanner();
    if (bar) bar.scrollIntoView({ behavior: 'smooth', block: 'end' });
  });
})();
