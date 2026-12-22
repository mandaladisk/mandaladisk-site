/* Destek sayfası: e-posta adresini panoya kopyalar (e-posta programı bağlı olmayan bilgisayar için) */
(function () {
  function eskiYol(metin) {
    var alan = document.createElement('textarea'), oldu = false;
    alan.value = metin;
    alan.setAttribute('readonly', '');
    alan.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(alan);
    alan.select();
    try { oldu = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(alan);
    return oldu;
  }
  Array.prototype.forEach.call(document.querySelectorAll('button[data-kopya]'), function (d) {
    var yazi = d.querySelector('[aria-live]'), ilk = yazi.textContent, sure = 0;
    function oldu() {
      d.style.minWidth = d.offsetWidth + 'px';
      yazi.textContent = d.getAttribute('data-tamam');
      clearTimeout(sure);
      sure = setTimeout(function () { yazi.textContent = ilk; d.style.minWidth = ''; }, 2000);
    }
    function yedek() {
      if (eskiYol(d.getAttribute('data-kopya'))) oldu();
      d.focus();
    }
    d.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(d.getAttribute('data-kopya')).then(oldu, yedek);
      else yedek();
    });
  });
})();
