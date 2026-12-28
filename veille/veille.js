(function () {
  var racine = document.getElementById('veille');
  if (!racine) return;
  var cle = racine.getAttribute('data-theme-veille');
  var PAR_PAGE = 20;
  var tous = [], filtres = { q: '', cat: '', src: '', periode: 0 }, affiches = PAR_PAGE;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  function norm(s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function jours(d) { return Math.floor((Date.now() - new Date(d + 'T12:00:00').getTime()) / 86400000); }
  function dateFr(d) { var p = d.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

  function charger(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  charger('veille/data/' + cle + '.json').then(function (d) {
    tous = d.articles || [];
    construire(d);
  }).catch(function () {
    racine.appendChild(el('p', 'todo', "Les articles n'ont pas pu être chargés. Recharge la page dans un instant."));
  });

  charger('veille/data/lus-' + cle + '.json').then(afficherLus).catch(function () {});

  function construire(d) {
    var zone = racine;
    zone.textContent = '';

    // Résumé
    var h = el('h2', null, 'Où en est la veille');
    zone.appendChild(h);
    var stats = el('div', 'vstats');
    var n30 = tous.filter(function (a) { return jours(a.date) <= 30; }).length;
    var n7 = tous.filter(function (a) { return jours(a.date) <= 7; }).length;
    [[tous.length, 'articles suivis'], [n7, 'cette semaine'], [n30, 'ces 30 derniers jours'], [d.mis_a_jour ? dateFr(d.mis_a_jour) : '-', 'dernier ajout'], [d.derniere_verif ? dateFr(d.derniere_verif) : '-', 'dernière vérification des flux']].forEach(function (x) {
      var b = el('div'); b.appendChild(el('strong', null, String(x[0]))); b.appendChild(el('span', null, x[1])); stats.appendChild(b);
    });
    zone.appendChild(stats);

    if (!tous.length) {
      zone.appendChild(el('p', 'meta', "La première collecte automatique n'a pas encore eu lieu : la liste se remplit dès qu'elle passe, une fois par jour."));
      return;
    }

    var cats = d.categories || [];
    zone.appendChild(el('p', 'meta', "Les articles sont classés par catégorie. Chaque bloc donne le nombre d'articles et les deux plus récents."));
    var grille = el('div', 'vgrid');
    cats.forEach(function (c) {
      var liste = tous.filter(function (a) { return (a.categories || []).indexOf(c) >= 0; });
      if (!liste.length) return;
      var recents = liste.filter(function (a) { return jours(a.date) <= 30; }).length;
      var carte = el('div', 'card vcat');
      carte.appendChild(el('h3', null, c));
      carte.appendChild(el('p', 'meta', liste.length + ' article' + (liste.length > 1 ? 's' : '') + ', dont ' + recents + ' ces 30 derniers jours'));
      var ul = el('ul', 'vlast');
      liste.slice(0, 2).forEach(function (a) {
        var li = el('li'); var l = el('a', null, a.titre); l.href = a.lien; l.target = '_blank'; l.rel = 'noopener noreferrer'; li.appendChild(l); ul.appendChild(li);
      });
      carte.appendChild(ul);
      var bt = el('button', 'thb', 'Voir cette catégorie'); bt.type = 'button';
      bt.addEventListener('click', function () { filtres.cat = c; majControles(); affiches = PAR_PAGE; rendre(); document.getElementById('v-liste').scrollIntoView(); });
      carte.appendChild(bt);
      grille.appendChild(carte);
    });
    zone.appendChild(grille);

    // Contrôles
    zone.appendChild(el('h2', null, 'Tous les articles')).id = 'v-liste';
    var ctl = el('div', 'vctl');
    var q = el('input'); q.type = 'search'; q.placeholder = 'Rechercher un mot (SQL, XSS, Copilot…)'; q.setAttribute('aria-label', 'Rechercher dans les articles');
    q.addEventListener('input', function () { filtres.q = norm(q.value); affiches = PAR_PAGE; rendre(); });
    var sc = el('select'); sc.setAttribute('aria-label', 'Catégorie');
    sc.appendChild(new Option('Toutes les catégories', ''));
    cats.forEach(function (c) { sc.appendChild(new Option(c, c)); });
    sc.addEventListener('change', function () { filtres.cat = sc.value; affiches = PAR_PAGE; rendre(); });
    var ss = el('select'); ss.setAttribute('aria-label', 'Source');
    ss.appendChild(new Option('Toutes les sources', ''));
    var vus = {}; tous.forEach(function (a) { vus[a.source] = 1; });
    Object.keys(vus).sort().forEach(function (s) { ss.appendChild(new Option(s, s)); });
    ss.addEventListener('change', function () { filtres.src = ss.value; affiches = PAR_PAGE; rendre(); });
    var sp = el('select'); sp.setAttribute('aria-label', 'Période');
    [['0', 'Toute la période'], ['7', '7 derniers jours'], ['30', '30 derniers jours']].forEach(function (x) { sp.appendChild(new Option(x[1], x[0])); });
    sp.addEventListener('change', function () { filtres.periode = +sp.value; affiches = PAR_PAGE; rendre(); });
    [q, sc, ss, sp].forEach(function (x) { ctl.appendChild(x); });
    zone.appendChild(ctl);
    zone._sc = sc;
    var compte = el('p', 'meta'); compte.id = 'v-compte'; zone.appendChild(compte);
    var ul = el('ul', 'vlist'); ul.id = 'v-ul'; zone.appendChild(ul);
    var plus = el('button', 'btn alt', 'Afficher plus'); plus.type = 'button'; plus.id = 'v-plus';
    plus.addEventListener('click', function () { affiches += PAR_PAGE; rendre(); });
    zone.appendChild(plus);
    rendre();
  }

  function majControles() {
    var sc = racine._sc; if (sc) sc.value = filtres.cat;
  }

  function rendre() {
    var liste = tous.filter(function (a) {
      if (filtres.cat && (a.categories || []).indexOf(filtres.cat) < 0) return false;
      if (filtres.src && a.source !== filtres.src) return false;
      if (filtres.periode && jours(a.date) > filtres.periode) return false;
      if (filtres.q && norm(a.titre + ' ' + a.source + ' ' + (a.categories || []).join(' ')).indexOf(filtres.q) < 0) return false;
      return true;
    });
    var ul = document.getElementById('v-ul');
    ul.textContent = '';
    liste.slice(0, affiches).forEach(function (a) {
      var li = el('li', 'vitem');
      var l = el('a', null, a.titre); l.href = a.lien; l.target = '_blank'; l.rel = 'noopener noreferrer';
      li.appendChild(l);
      li.appendChild(el('p', 'meta', dateFr(a.date) + ' · ' + a.source));
      var tg = el('p', 'tags');
      (a.categories || []).forEach(function (c) { tg.appendChild(el('span', 'tag', c)); });
      li.appendChild(tg);
      ul.appendChild(li);
    });
    document.getElementById('v-compte').textContent = liste.length + ' article' + (liste.length > 1 ? 's' : '') + (liste.length ? '' : ' : aucun résultat avec ces filtres');
    document.getElementById('v-plus').style.display = liste.length > affiches ? '' : 'none';
  }

  function afficherLus(d) {
    var lus = (d && d.lectures) || [];
    if (!lus.length) return;
    var zone = document.getElementById('veille-lus');
    if (!zone) return;
    zone.appendChild(el('h2', null, "Articles que j'ai lus"));
    var tw = el('div', 'tw'); var t = el('table');
    var tr = el('tr');
    ['Date', 'Source', 'Sujet', "Ce que j'en retiens"].forEach(function (x) { tr.appendChild(el('th', null, x)); });
    var th = el('thead'); th.appendChild(tr); t.appendChild(th);
    var tb = el('tbody');
    lus.forEach(function (a) {
      var r = el('tr');
      r.appendChild(el('td', null, a.date ? dateFr(a.date) : ''));
      r.appendChild(el('td', null, a.source || ''));
      var td = el('td');
      if (a.lien) { var l = el('a', null, a.sujet || a.lien); l.href = a.lien; l.target = '_blank'; l.rel = 'noopener noreferrer'; td.appendChild(l); } else td.textContent = a.sujet || '';
      r.appendChild(td);
      r.appendChild(el('td', null, a.retenu || ''));
      tb.appendChild(r);
    });
    t.appendChild(tb); tw.appendChild(t); zone.appendChild(tw);
  }
})();
