/* Lightweight site behaviors:
   1. Resolve data-drive image refs to Google's lh3 URL (works for publicly-shared files).
   2. Graceful fallback: if the image fails, replace with a styled SVG placeholder.
   3. Active nav highlighting based on current pathname.
*/

(function () {
  // --- Drive image loader -------------------------------------------------
  // Google serves Drive thumbnails from a few endpoints. They occasionally
  // 429/stall — so we try a chain of URLs before giving up.
  function driveUrlChain(id, w) {
    w = Math.min(parseInt(w, 10) || 1200, 1600);
    return [
      'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + w,
      'https://lh3.googleusercontent.com/d/' + id + '=w' + w,
      'https://lh3.googleusercontent.com/d/' + id + '=w900'
    ];
  }

  function buildFallback(alt) {
    // SVG placeholder that fits the parent box
    var ph = document.createElement('div');
    ph.className = 'img-fallback';
    ph.setAttribute('aria-label', alt || 'imagen del archivo');
    ph.innerHTML = '\n      <svg viewBox="0 0 100 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">\n        <rect width="100" height="100" fill="var(--bone)"/>\n        <g fill="none" stroke="var(--brass)" stroke-width=".5">\n          <rect x="14" y="14" width="72" height="72" rx="1"/>\n          <line x1="14" y1="14" x2="86" y2="86"/>\n          <line x1="86" y1="14" x2="14" y2="86"/>\n        </g>\n        <text x="50" y="54" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="6" fill="var(--ink-soft)" letter-spacing="2">ARCHIVO · BONNELLY</text>\n      </svg>';
    return ph;
  }

  function loadDriveImage(img) {
    var id = img.getAttribute('data-drive');
    var w = img.getAttribute('data-w');
    var urls = driveUrlChain(id, w);
    // referrerPolicy must be set BEFORE src so the very first request honors it
    img.referrerPolicy = 'no-referrer';
    img.crossOrigin = null; // ensure no CORS preflight
    // No lazy loading — these are part of the editorial layout, not far-off
    img.loading = 'eager';
    img.decoding = 'async';

    var idx = 0;
    var timer = null;

    function tryNext() {
      if (idx >= urls.length) {
        if (timer) { clearTimeout(timer); timer = null; }
        var fb = buildFallback(img.alt);
        fb.style.cssText = (img.style.cssText || '') + ';width:100%;height:100%;display:block;';
        if (img.parentNode) img.parentNode.replaceChild(fb, img);
        return;
      }
      var url = urls[idx++];
      if (timer) clearTimeout(timer);
      // 9-second stall guard — Drive sometimes leaves requests pending forever
      timer = setTimeout(tryNext, 9000);
      img.src = url;
    }

    img.addEventListener('load', function () {
      if (timer) { clearTimeout(timer); timer = null; }
    });
    img.addEventListener('error', tryNext);
    tryNext();
  }

  document.querySelectorAll('img[data-drive]').forEach(loadDriveImage);

  // --- Active nav highlighting -------------------------------------------
  // Works with clean URLs (/biografia, /wiki) and with .html URLs.
  function norm(p) {
    p = p.toLowerCase().replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
    return p.length > 1 ? p.replace(/\/$/, '') : p;
  }
  var here = norm(location.pathname);
  var inWiki = here === '/wiki' || here.indexOf('/wiki/') === 0;
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    var target = norm(new URL(a.getAttribute('href') || '', location.href).pathname);
    if (target === here || (inWiki && target === '/wiki')) {
      document.querySelectorAll('.nav-links a.active').forEach(function (e) { e.classList.remove('active'); });
      a.classList.add('active');
    }
  });

  // --- Mobile nav toggle --------------------------------------------------
  // Auto-injects a hamburger button next to .nav-actions and toggles a panel
  // form of .nav-links. CSS handles the desktop/mobile visibility split.
  (function () {
    var nav = document.querySelector('.nav');
    var links = document.querySelector('.nav-links');
    if (!nav || !links) return;

    // Hamburger button
    var btn = document.createElement('button');
    btn.className = 'nav-toggle';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', 'Abrir menú');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'nav-links');
    btn.innerHTML = '<span class="nt-label">Menú</span><span class="nt-icon"><span></span><span></span><span></span></span>';

    // Insert before .nav-actions (or at end of nav)
    var actions = nav.querySelector('.nav-actions');
    if (actions) nav.insertBefore(btn, actions); else nav.appendChild(btn);
    if (!links.id) links.id = 'nav-links';

    // Clone the Contacto CTA into the mobile menu so it's reachable when the
    // .nav-actions block is hidden on small screens. Desktop CSS keeps it hidden.
    if (actions && !links.querySelector('.nav-mobile-cta')) {
      var firstLink = actions.querySelector('a');
      if (firstLink) {
        var li = document.createElement('li');
        li.className = 'nav-mobile-cta';
        var a = firstLink.cloneNode(true);
        a.className = '';
        li.appendChild(a);
        links.appendChild(li);
      }
    }

    function setOpen(open) {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    }

    btn.addEventListener('click', function () {
      setOpen(!document.body.classList.contains('menu-open'));
    });

    // Close on link click
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    // Close on Escape, on viewport resize past breakpoint, on outside click
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) setOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.target.closest('.nav') || e.target.closest('.nav-toggle')) return;
      setOpen(false);
    });
  })();

  // --- Archive filter (only on archivo.html) -----------------------------
  var filterBar = document.querySelector('[data-filter-bar]');
  if (filterBar) {
    var cards = document.querySelectorAll('[data-cat]');
    filterBar.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      filterBar.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
      b.classList.add('active');
      var f = b.getAttribute('data-filter');
      cards.forEach(function (card) {
        var cat = card.getAttribute('data-cat');
        card.style.display = (f === 'all' || cat === f) ? '' : 'none';
      });
    });
  }

  // --- Document lightbox (archivo.html) ----------------------------------
  var modal = document.querySelector('[data-modal]');
  if (modal) {
    document.querySelectorAll('[data-modal-open]').forEach(function (el) {
      el.addEventListener('click', function () {
        var titleEl = el.querySelector('h4');
        var metaEl = el.querySelector('.doc-meta');
        var srcEl = el.querySelector('.doc-source');
        var imgEl = el.querySelector('img');
        modal.querySelector('[data-modal-title]').textContent = titleEl ? titleEl.textContent : '';
        modal.querySelector('[data-modal-meta]').innerHTML = metaEl ? metaEl.innerHTML : '';
        modal.querySelector('[data-modal-source]').textContent = srcEl ? srcEl.textContent : '';
        var artImg = modal.querySelector('[data-modal-img]');
        if (imgEl && imgEl.src) { artImg.src = imgEl.src; artImg.alt = imgEl.alt; artImg.style.display = ''; }
        else { artImg.style.display = 'none'; }
        modal.classList.add('open');
      });
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.closest('.close')) modal.classList.remove('open');
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') modal.classList.remove('open'); });
  }
})();
