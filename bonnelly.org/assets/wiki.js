/* Wiki page interactions */
(function () {
  // --- Index page: category filter --------------------------------------
  var filterBar = document.querySelector('[data-wiki-filter]');
  if (filterBar) {
    var cards = document.querySelectorAll('.wiki-card');
    filterBar.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      filterBar.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
      b.classList.add('active');
      var f = b.getAttribute('data-filter');
      cards.forEach(function (card) {
        var cat = card.getAttribute('data-cat');
        card.style.display = (f === 'todos' || cat === f) ? '' : 'none';
      });
    });
  }

  // --- Article page: highlight TOC item for current section --------------
  var toc = document.querySelector('.wiki-toc');
  var article = document.querySelector('.wiki-article');
  if (!toc || !article) return;

  var headings = Array.prototype.slice.call(article.querySelectorAll('h2[id]'));
  if (!headings.length) return;

  var links = {};
  toc.querySelectorAll('a[href^="#"]').forEach(function (a) {
    var id = a.getAttribute('href').slice(1);
    links[id] = a;
  });

  function setActive() {
    var top = window.scrollY + 140;
    var current = headings[0];
    for (var i = 0; i < headings.length; i++) {
      if (headings[i].offsetTop <= top) current = headings[i];
      else break;
    }
    var cid = current && current.id;
    Object.keys(links).forEach(function (id) {
      links[id].classList.toggle('active', id === cid);
    });
  }
  setActive();
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      requestAnimationFrame(function () { setActive(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });
})();
