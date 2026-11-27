/* Mandala Disk sitesi: kaydırınca belirme, dil tercihi, ana sayfadaki oynanabilir disk */
(function () {
  var el = document.querySelectorAll('.belir');
  if (!('IntersectionObserver' in window)) { el.forEach(function (e) { e.classList.add('gor'); }); }
  else {
    var g = new IntersectionObserver(function (k) { k.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('gor'); g.unobserve(x.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    el.forEach(function (e) { g.observe(e); });
  }

  // elle seçilen dil hatırlanır; Türkçe sayfalardaki tarayıcı dili yönlendirmesi bunu görünce durur
  document.querySelectorAll('.dil a[data-dil]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('md_dil', a.getAttribute('data-dil')); } catch (e) {} });
  });
  // açık dil listesi dışarı dokununca kapanır
  document.addEventListener('click', function (o) {
    document.querySelectorAll('details.dil[open]').forEach(function (d) { if (!d.contains(o.target)) d.removeAttribute('open'); });
  });

  var tuval = document.getElementById('sahne');
  if (!tuval || !window.MandalaSahne) return;
  var Y = window.MD_YAZI || {};
  var s = window.sahne = MandalaSahne.kur(tuval, { tema: 'ahsap', elle: true, parca: false, bosluk: 1.06, egim: 0.78, kok: tuval.getAttribute('data-kok') || '' });
  var nk = 0, nm = 0, haber = document.getElementById('haber'), zaman = 0, benim = false;
  function zip(id) { var e = document.getElementById(id); e.classList.remove('zip'); void e.offsetWidth; e.classList.add('zip'); }
  function soyle(m) { haber.textContent = m; haber.classList.add('ac'); clearTimeout(zaman); zaman = setTimeout(function () { haber.classList.remove('ac'); }, 1100); }
  tuval.addEventListener('pointerup', function () { benim = true; });
  s.olay = function (t) {
    if (t === 'kes') { document.getElementById('nk').textContent = ++nk; zip('sk'); if (benim) soyle(Y.kes); }
    else if (t === 'sapla') { document.getElementById('nm').textContent = ++nm; zip('sm'); }
    else if (t === 'sek') soyle(Y.sek);
    else if (t === 'temiz') soyle(Y.temiz);
  };
})();
