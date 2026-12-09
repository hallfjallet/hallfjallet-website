/* Hållfjället – bildspel, meny, ljus/mörk logga, till toppen och LÄS MER. */
(function () {
  var rot = document.documentElement;
  var smal = window.matchMedia('(max-width: 800px)');
  var lugn = window.matchMedia('(prefers-reduced-motion: reduce)');
  var sprak = /^en/i.test(rot.lang) ? 'en' : 'sv';

  /* ---------- Bildspelet ---------- */
  var bilder = [].slice.call(document.querySelectorAll('.bildspel img'));
  var nu = 0;
  var FORSTA = 2000;   // första bytet kommer tidigt, så att man ser att det är ett bildspel
  var TEMPO = 3500;    // därefter 3,5 sekunder per bild (övertoningen är 1,6 s, se hf.css)

  function ladda(img) {
    if (img && img.dataset.srcset) {
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute('data-srcset');
    }
  }
  function bildAr(img, nyckel) { return !!img && img.getAttribute('data-ljus-' + nyckel) === '1'; }
  function aktuellLjus() { return bildAr(bilder[nu], smal.matches ? 'm' : 'd'); }

  function visa(i) {
    var forra = bilder[nu];
    nu = i;
    bilder.forEach(function (b) { if (b !== forra) b.className = ''; });
    forra.className = 'under';
    bilder[nu].className = 'synlig';
    ladda(bilder[(nu + 1) % bilder.length]);
    farg();
  }
  function nasta() {
    var i = (nu + 1) % bilder.length, img = bilder[i];
    ladda(img);
    if (document.hidden) return setTimeout(nasta, TEMPO);
    if (img.complete && img.naturalWidth) { visa(i); return setTimeout(nasta, TEMPO); }
    img.addEventListener('load', function () { visa(i); setTimeout(nasta, TEMPO); }, { once: true });
  }
  /* Rubriken och pilen syns under de tre första bilderna och tonar bort när den fjärde kommer, eller när man börjar scrolla */
  var heroText = document.querySelector('.hero-text');
  function gomHero() { if (heroText) heroText.classList.add('borta'); }
  if (heroText) window.addEventListener('scroll', function () { if (window.scrollY > 40) gomHero(); }, { passive: true });

  // Allt i bildspelet startar först när första bilden syns, så att rubriken inte tonas in över en tom yta
  var hero = document.querySelector('.hero'), startad = false;
  function starta() {
    if (startad) return; startad = true;
    if (hero) hero.classList.add('redo');
    if (heroText) setTimeout(gomHero, FORSTA + 2 * TEMPO - 200); // tonar bort när den fjärde bilden kommer
    if (bilder.length > 1) {
      ladda(bilder[1]);
      if (!lugn.matches) setTimeout(nasta, FORSTA);
    }
  }
  if (!bilder.length || (bilder[0].complete && bilder[0].naturalWidth)) starta();
  else { bilder[0].addEventListener('load', starta, { once: true }); bilder[0].addEventListener('error', starta, { once: true }); setTimeout(starta, 4000); }

  /* ---------- Logga och meny: ljusa på mörka bilder ---------- */
  var huvud = document.querySelector('.huvud');
  var ytor = [].slice.call(document.querySelectorAll('.hero, .bild, .uppslag-bild'));
  function farg() {
    if (!huvud) return;
    var y = huvud.getBoundingClientRect().top + 10, ljus = false;
    ytor.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom >= y) {
        ljus = s.classList.contains('hero') ? aktuellLjus() : s.getAttribute('data-ljus-' + (smal.matches ? 'm' : 'd')) === '1';
      }
    });
    rot.classList.toggle('ljus-huvud', ljus);
    // Loggan följer bildspelet; på sidor utan bildspel följer den bilden högst upp. Samma ton som menyn.
    var forsta = ytor[0], loggaLjus = bilder.length ? aktuellLjus() : !!forsta && forsta.getAttribute('data-ljus-' + (smal.matches ? 'm' : 'd')) === '1';
    rot.classList.toggle('ljus-logga', loggaLjus);
    if (toppen) toppen.classList.toggle('synlig', window.scrollY > window.innerHeight);
  }
  var vantar = false;
  function vidScroll() {
    if (vantar) return;
    vantar = true;
    window.requestAnimationFrame(function () { vantar = false; farg(); });
  }

  /* ---------- Till toppen ---------- */
  var toppen = document.querySelector('.till-toppen');
  if (toppen) toppen.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: lugn.matches ? 'auto' : 'smooth' });
  });

  window.addEventListener('scroll', vidScroll, { passive: true });
  window.addEventListener('resize', vidScroll);
  farg();

  /* ---------- Menyn ---------- */
  var meny = document.getElementById('meny');
  var oppna = document.querySelector('.menyknapp');
  var stang = meny && meny.querySelector('.stang');
  function sattMeny(oppen, tangent) {
    if (!meny) return;
    if (oppen && meny.dataset.bild) {
      var bredd = window.innerWidth * (window.devicePixelRatio || 1);
      var storlek = bredd > 1280 ? 1920 : bredd > 640 ? 1280 : 640;
      meny.style.backgroundImage = 'url(' + meny.dataset.bild.replace('{w}', storlek) + ')';
      // Dubbelexponering: fjällskogen skimrar igenom cocktailbilden
      if (meny.dataset.skog) meny.style.setProperty('--skog', 'url(' + meny.dataset.skog.replace('{s}', bredd > 640 ? 900 : 640) + ')');
      meny.removeAttribute('data-bild');
    }
    meny.classList.toggle('oppen', oppen);
    meny.setAttribute('aria-hidden', String(!oppen));
    meny.inert = !oppen;
    oppna.setAttribute('aria-expanded', String(oppen));
    document.body.classList.toggle('meny-oppen', oppen);
    // Markören flyttas bara för den som använder tangentbord; på mobil blir det annars en ruta runt första raden
    if (oppen) { var forsta = meny.querySelector('a'); if (forsta && tangent) forsta.focus({ preventScroll: true }); }
    else if (tangent) oppna.focus({ preventScroll: true });
  }
  if (meny && oppna) {
    meny.inert = true;
    oppna.addEventListener('click', function (e) { sattMeny(true, e.detail === 0); });
    stang.addEventListener('click', function (e) { sattMeny(false, e.detail === 0); });
    meny.addEventListener('click', function (e) { if (e.target.closest('a')) sattMeny(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && meny.classList.contains('oppen')) sattMeny(false, true); });
  }

  /* ---------- Förfrågan (aktivitetssidan) ---------- */
  var form = document.querySelector('form[data-forfragan]');
  [].forEach.call(document.querySelectorAll('.forfragan-lank'), function (a) {
    a.addEventListener('click', function (e) {
      if (!form) return;
      e.preventDefault();
      var val = form.querySelector('input[data-aktivitet="' + a.getAttribute('data-aktivitet') + '"]');
      if (val) val.checked = true;
      document.getElementById('forfragan').scrollIntoView({ behavior: lugn.matches ? 'auto' : 'smooth' });
      setTimeout(function () { form.querySelector('input[name="namn"]').focus({ preventScroll: true }); }, lugn.matches ? 0 : 800);
    });
  });
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var status = form.querySelector('.forfragan-status');
    if (form.webbplats.value) return;                       // fälla för skräppost
    var namn = form.namn.value.trim(), epost = form.epost.value.trim();
    if (!namn || !epost || !form.epost.checkValidity()) { status.textContent = form.dataset.saknas; return; }
    var val = [].map.call(form.querySelectorAll('input[name="upplevelse"]:checked'), function (i) { return i.value; });
    var amne = form.dataset.amne + (val.join(', ') || 'Hållfjället');
    var rader = [val.join(', '), form.datum.value, form.antal.value, form.meddelande.value];
    var nyckel = form.dataset.nyckel;
    if (!nyckel) {
      // Ingen formulärtjänst kopplad än: öppna ett färdigskrivet mejl som reserv
      var text = namn + ' (' + epost + ')\n\n' + rader.filter(Boolean).join('\n');
      location.href = 'mailto:info@hallfjallet.se?subject=' + encodeURIComponent(amne) + '&body=' + encodeURIComponent(text);
      return;
    }
    var knapp = form.querySelector('.skicka'); knapp.disabled = true;
    fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ access_key: nyckel, subject: amne, from_name: namn, email: epost, replyto: epost,
        'Upplevelser': val.join(', '), 'Datum': form.datum.value, 'Antal personer': form.antal.value, 'Meddelande': form.meddelande.value })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.success) { form.reset(); status.textContent = form.dataset.tack; } else { status.textContent = form.dataset.fel; }
    }).catch(function () { status.textContent = form.dataset.fel; }).then(function () { knapp.disabled = false; });
  });

  /* ---------- Nyhetsbrevet: anmälan direkt till Mailchimp, utan att lämna sidan ---------- */
  [].forEach.call(document.querySelectorAll('form[data-mailchimp]'), function (f) {
    var status = f.querySelector('.nb-status'), knapp = f.querySelector('.nb-skicka');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var epost = f.EMAIL.value.trim();
      if (!epost || !f.EMAIL.checkValidity()) { status.textContent = f.dataset.saknas; f.EMAIL.focus(); return; }
      knapp.disabled = true; status.textContent = '';
      var namn = 'mcSvar' + Date.now(), skript = document.createElement('script');
      var data = [].map.call(f.querySelectorAll('input[name]'), function (i) { return encodeURIComponent(i.name) + '=' + encodeURIComponent(i.value.trim()); }).join('&');
      var klar = function () { delete window[namn]; skript.remove(); knapp.disabled = false; };
      var tid = setTimeout(function () { klar(); status.textContent = f.dataset.fel; }, 12000);
      window[namn] = function (svar) {
        clearTimeout(tid); klar();
        if (svar && svar.result === 'success') { f.classList.add('skickad'); status.textContent = f.dataset.ok; }
        else status.textContent = /already subscribed|redan/i.test(svar && svar.msg || '') ? f.dataset.redan : f.dataset.fel;
      };
      skript.src = f.action.replace('/subscribe/post?', '/subscribe/post-json?') + '&' + data + '&c=' + namn;
      skript.onerror = function () { clearTimeout(tid); klar(); status.textContent = f.dataset.fel; };
      document.body.appendChild(skript);
    });
  });

  /* ---------- Brevrutan: visas en gång för nya besökare på startsidan ---------- */
  var ruta = document.querySelector('.brevruta');
  if (ruta) (function () {
    var NYCKEL = 'hf-brevruta';
    function minns() { try { return localStorage.getItem(NYCKEL); } catch (e) { return '1'; } }
    function spara() { try { localStorage.setItem(NYCKEL, '1'); } catch (e) {} }
    if (minns() || /[?&]ingen-ruta/.test(location.search)) return;
    var sektion = document.getElementById('newsletter'), visad = false, klar = false;
    function syns(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }
    function visa() {
      if (visad || klar || syns(sektion) || document.body.classList.contains('meny-oppen')) return;
      visad = true; ruta.classList.add('synlig');
    }
    function gom(minnas) {
      ruta.classList.remove('synlig'); klar = true;
      if (minnas) spara();
    }
    // Först när besökaren har tittat en stund: halvvägs ner genom andra avsnittet, eller efter 25 sekunder och lite scroll
    var start = Date.now();
    function kolla() {
      if (visad || klar) { if (visad && !klar && syns(sektion)) gom(false); return; }
      var djup = window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      if (djup > .28 || (Date.now() - start > 25000 && window.scrollY > innerHeight * .6)) visa();
    }
    window.addEventListener('scroll', kolla, { passive: true });
    setInterval(kolla, 5000);
    ruta.querySelector('.brevruta-stang').addEventListener('click', function () { gom(true); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && visad && !klar) gom(true); });
    ruta.querySelector('form').addEventListener('submit', function () { spara(); });
    // Anmäld i kuvertet längre ner? Då behövs rutan inte heller.
    if (sektion) { var f = sektion.querySelector('form'); if (f) f.addEventListener('submit', function () { spara(); gom(false); }); }
  })();

  /* ---------- LÄS MER / VISA MINDRE ---------- */
  var TEXT = { sv: ['Läs mer', 'Visa mindre'], en: ['Read more', 'Show less'] };
  var nr = 0;
  function ord(p) { return (p.textContent.match(/\S+/g) || []).length; }
  function aktiv(box) { return !box.classList.contains('bara-mobil') || smal.matches; }

  function bygg(box) {
    var stycken = [].filter.call(box.children, function (c) { return c.tagName === 'P' && c.textContent.trim(); });
    if (stycken.length < 3) return;
    // Bryt vid det styckeskifte som ligger närmast halva texten
    var efter = parseInt(box.getAttribute('data-las-mer-efter'), 10);
    if (!efter) {
      var total = 0, summa = 0, bast = Infinity;
      stycken.forEach(function (p) { total += ord(p); });
      for (var i = 0; i < stycken.length - 1; i++) {
        summa += ord(stycken[i]);
        var skillnad = Math.abs(summa - total / 2);
        if (skillnad < bast) { bast = skillnad; efter = i + 1; }
      }
    }
    var sista = stycken[efter - 1];
    var more = document.createElement('div'), inner = document.createElement('div');
    more.className = 'lm-more'; inner.className = 'lm-inner'; more.id = 'las-mer-' + (++nr);
    while (sista.nextSibling) inner.appendChild(sista.nextSibling); // texten flyttas, ingenting ändras
    more.appendChild(inner);
    var rad = document.createElement('p');
    rad.className = 'lm-knapp-rad';
    rad.innerHTML = '<button type="button" class="lm-knapp" aria-expanded="false"><span class="lm-etikett"></span></button>';
    var knapp = rad.firstChild;
    knapp.setAttribute('aria-controls', more.id);
    knapp.firstChild.textContent = TEXT[sprak][0];
    box.appendChild(more); box.appendChild(rad);
    knapp.addEventListener('click', function () { vaxla(box, !box.classList.contains('lm-open')); });
    more.addEventListener('transitionend', function (e) {
      if (e.target !== more || e.propertyName !== 'height') return;
      if (box.classList.contains('lm-open')) more.style.height = 'auto';
      else more.inert = aktiv(box);
    });
    synka(box);
  }
  function vaxla(box, oppen) {
    var more = box.querySelector('.lm-more'), knapp = box.querySelector('.lm-knapp');
    knapp.classList.add('lm-byter');
    setTimeout(function () { knapp.firstChild.textContent = TEXT[sprak][oppen ? 1 : 0]; knapp.classList.remove('lm-byter'); }, 200);
    knapp.setAttribute('aria-expanded', String(oppen));
    var fran = more.getBoundingClientRect().height, till = oppen ? more.scrollHeight : 0;
    more.inert = false;
    if (!oppen) {
      // Har man läst långt ner glider sidan mjukt tillbaka, så att man inte tappar bort sig
      var topp = more.getBoundingClientRect().top;
      if (topp < window.innerHeight * 0.25) window.scrollBy({ top: topp - window.innerHeight * 0.55, behavior: lugn.matches ? 'auto' : 'smooth' });
    }
    more.style.height = fran + 'px';
    more.offsetHeight;
    box.classList.toggle('lm-open', oppen);
    more.style.height = till + 'px';
    if (lugn.matches) { more.style.height = oppen ? 'auto' : '0px'; if (!oppen) more.inert = true; }
  }
  function synka(box) {
    var more = box.querySelector('.lm-more');
    if (more) more.inert = aktiv(box) && !box.classList.contains('lm-open');
  }
  var lasMer = [].slice.call(document.querySelectorAll('.las-mer'));
  lasMer.forEach(bygg);
  smal.addEventListener('change', function () { lasMer.forEach(synka); farg(); });

  /* ---------- Pressidan: raden på översta bilden tonas in som rubriken på startsidan och försvinner efter några sekunder ---------- */
  var pressTopp = document.querySelector('.press-topp');
  if (pressTopp) {
    var pressRad = pressTopp.querySelector('.press-rad'), pressBild = pressTopp.querySelector('img'), pressIgang = false;
    var gomPress = function () { if (pressRad && pressIgang) pressRad.classList.add('borta'); };
    var startaPress = function () {
      if (pressIgang) return; pressIgang = true;
      pressTopp.classList.add('redo');
      setTimeout(gomPress, FORSTA + 2 * TEMPO - 200);  // samma tid som rubriken på startsidan
    };
    if (pressBild && !(pressBild.complete && pressBild.naturalWidth)) {
      pressBild.addEventListener('load', startaPress, { once: true });
      pressBild.addEventListener('error', startaPress, { once: true });
    } else startaPress();
    window.addEventListener('scroll', function () { if (window.scrollY > 40) gomPress(); }, { passive: true });
  }
})();
