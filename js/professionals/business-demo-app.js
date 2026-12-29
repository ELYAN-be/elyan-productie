/**
 * ELYAN Business — interactive demo modules (sample preview only).
 * Uses frozen design tokens; all mutations are simulated via ElyanBusinessDemo.
 */
(function () {
  'use strict';
  var EP = window.ElyanProfessionals;
  var Shell = window.ElyanProShell;
  var Demo = window.ElyanBusinessDemo;
  var root = EP.$('#profRoot');
  if (!Shell || !Demo || !root) return;
  if (!Shell.isSamplePreview()) return;

  var page = document.body.getAttribute('data-eb-page') || '';
  if (!page && /\/dashboard/.test(location.pathname)) page = 'aanvragen';
  if (!page) return;

  document.body.setAttribute('data-eb-demo', '1');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&]*)').exec(location.search);
    return m ? decodeURIComponent(m[1]) : '';
  }

  function href(path) {
    return Shell.sampleHref(path);
  }

  function banner() {
    return Shell.sampleBanner(
      'Interactieve simulatie: Dakwerken Van Hecke. Geen e-mails, betalingen of productiedata.'
    );
  }

  function toast(body, msg) {
    var el = document.getElementById('ebDemoToast');
    if (!el) {
      el = document.createElement('p');
      el.id = 'ebDemoToast';
      el.className = 'eb-demo-toast';
      body.insertBefore(el, body.firstChild);
    }
    el.hidden = false;
    el.textContent = msg;
  }

  function sourceLabel(src) {
    if (src === 'elyan') return 'ELYAN';
    if (src === 'booking_link') return 'Boekingslink';
    if (src === 'phone') return 'Telefoon';
    return src || '—';
  }

  function statusChip(text, kind) {
    return '<span class="eb-chip' + (kind ? ' is-' + kind : '') + '">' + esc(text) + '</span>';
  }

  function mount(active, title, subtitle, headerLabel) {
    return Shell.mountShell({
      host: root,
      active: active,
      headerLabel: headerLabel,
      companyName: Demo.COMPANY,
      title: title,
      subtitle: subtitle,
      notifyDot: true,
      badge: Demo.load().opportunities.filter(function (o) { return o.needsResponse; }).length || null
    });
  }

  function wireNotify() {
    var data = Demo.load();
    var notes = document.getElementById('ebNotes');
    if (!notes) return;
    var lines = data.tasks.slice(0, 3).map(function (t) { return '• ' + t.text; });
    notes.textContent = lines.length
      ? 'Simulatie-taken:\n' + lines.join('\n')
      : 'Geen openstaande demotaken.';
  }

  /* ——— Aanvragen helpers (list UI only; detail unchanged) ——— */
  function quoteForOpportunity(data, opportunityId) {
    var found = null;
    data.quotes.forEach(function (q) {
      if (q.opportunityId === opportunityId) found = q;
    });
    return found;
  }

  /** Mutually exclusive KPI / display buckets from the same opportunity+quote set. */
  function requestBucket(data, o) {
    var closed = { won: 1, lost: 1, expired: 1, cancelled: 1 };
    if (closed[o.status]) return 'afgesloten';
    var q = quoteForOpportunity(data, o.id);
    if (o.status === 'quoted' || (q && q.status === 'sent')) return 'offerte';
    if (o.status === 'new') return 'nieuw';
    return 'opvolging';
  }

  function hasRequestedAppointment(data, opportunityId) {
    var i;
    for (i = 0; i < data.appointments.length; i++) {
      var a = data.appointments[i];
      if (a.opportunityId === opportunityId && a.status === 'requested') return true;
    }
    return false;
  }

  function requestStatusNl(data, o) {
    var bucket = requestBucket(data, o);
    if (bucket === 'afgesloten') {
      if (o.status === 'won') return { label: 'Gewonnen', tone: 'won' };
      if (o.status === 'lost') return { label: 'Verloren', tone: 'muted' };
      if (o.status === 'expired') return { label: 'Verlopen', tone: 'muted' };
      return { label: 'Geannuleerd', tone: 'muted' };
    }
    if (bucket === 'offerte') return { label: 'Offerte verstuurd', tone: 'olive' };
    /* Distinguish unread commercial request vs appointment awaiting confirmation */
    if (hasRequestedAppointment(data, o.id)) {
      return { label: 'Afspraak te bevestigen', tone: 'amber' };
    }
    if (bucket === 'nieuw') {
      return o.needsResponse
        ? { label: 'Nog te bekijken', tone: 'amber' }
        : { label: 'Nieuw', tone: 'olive' };
    }
    if (o.status === 'qualified') return { label: 'In opvolging', tone: 'follow' };
    if (o.status === 'visit_planned') return { label: 'Bezoek gepland', tone: 'follow' };
    return { label: 'In opvolging', tone: 'follow' };
  }

  function requestDateLabel(openedAt) {
    if (!openedAt) return '—';
    var parts = String(openedAt).split('-');
    if (parts.length !== 3) return openedAt;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return openedAt;
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var diff = Math.round((today - day) / 86400000);
    if (diff === 0) return 'Vandaag';
    if (diff === 1) return 'Gisteren';
    return d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' });
  }

  function requestSortRank(data, o) {
    if (hasRequestedAppointment(data, o.id) || o.needsResponse) return 0;
    var b = requestBucket(data, o);
    if (b === 'nieuw') return 1;
    if (b === 'opvolging') return 2;
    if (b === 'offerte') return 3;
    return 4;
  }

  function countBuckets(data) {
    var counts = { nieuw: 0, opvolging: 0, offerte: 0, afgesloten: 0 };
    data.opportunities.forEach(function (o) {
      counts[requestBucket(data, o)] += 1;
    });
    return counts;
  }

  function formatReceivedDate(openedAt) {
    if (!openedAt) return 'Onbekend';
    var parts = String(openedAt).split('-');
    if (parts.length !== 3) return openedAt;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return openedAt;
    return d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function appointmentDateLabel(dateKey) {
    if (dateKey === 'today') return 'Vandaag';
    if (dateKey === 'tomorrow') return 'Morgen';
    if (!dateKey || dateKey === 'planned' || dateKey === 'request') return '';
    return String(dateKey);
  }

  function sourceViaLabel(src) {
    if (src === 'elyan') return 'via ELYAN';
    if (src === 'booking_link') return 'via boekingslink';
    if (src === 'phone') return 'via telefoon';
    return 'via ' + (src || 'onbekend');
  }

  function icoPhone() {
    return '<svg class="eb-req-mini-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6.5 3.5h3l1.5 4-2 1.2a12 12 0 0 0 5.3 5.3l1.2-2 4 1.5v3A2 2 0 0 1 17.5 18 14.5 14.5 0 0 1 3.5 4a2 2 0 0 1 3-0.5Z"/></svg>';
  }

  function icoMail() {
    return '<svg class="eb-req-mini-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>';
  }

  function icoCal() {
    return '<svg class="eb-req-mini-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>';
  }

  function renderAanvraagDetail(data, id) {
    var bodyDetail = Shell.mountShell({
      host: root,
      active: 'aanvragen',
      bare: true,
      companyName: Demo.COMPANY,
      notifyDot: true,
      badge: data.opportunities.filter(function (item) { return item.needsResponse; }).length || null
    });
    var o = Demo.findById(data.opportunities, id);
    if (!o) {
      bodyDetail.innerHTML = banner() + '<div class="eb-card"><p>Aanvraag niet gevonden in deze simulatie.</p><a class="eb-text-link" href="' + href('/professionals/dashboard') + '">← Terug</a></div>';
      return;
    }
    var c = Demo.findById(data.customers, o.customerId) || {};
    var st = requestStatusNl(data, o);
    var relatedQuote = quoteForOpportunity(data, o.id);
    var relatedAppt = null;
    data.appointments.forEach(function (a) {
      if (a.opportunityId === o.id) relatedAppt = a;
    });
    var attachCount = Number(o.attachments) || 0;
    if (relatedAppt && relatedAppt.photos) attachCount = Math.max(attachCount, Number(relatedAppt.photos) || 0);
    var notes = o.notes || [];
    var budgetLabel = o.customerBudgetEur == null ? 'Niet opgegeven' : Demo.money(o.customerBudgetEur);
    var execLabel = o.preferredExecution ? o.preferredExecution : 'Niet opgegeven';
    var siteAddress = c.address || (o.city ? o.city : 'Niet opgegeven');
    var estimateHtml =
      o.estimateEur == null
        ? '<span class="eb-req-money">—</span>'
        : '<span class="eb-req-money">' + esc(Demo.money(o.estimateEur)) + '</span>';

    var apptStatusNl = '';
    var apptTone = '';
    var apptLine = '';
    var apptActions = '';
    if (relatedAppt) {
      if (relatedAppt.status === 'requested') {
        apptStatusNl = 'aangevraagd';
        apptTone = 'is-requested';
      } else if (relatedAppt.status === 'confirmed') {
        apptStatusNl = 'bevestigd';
        apptTone = 'is-confirmed';
      } else {
        apptStatusNl = relatedAppt.status;
        apptTone = 'is-confirmed';
      }
      var apptTitle =
        relatedAppt.status === 'confirmed' && /gewenst/i.test(relatedAppt.title || '')
          ? 'Plaatsbezoek'
          : relatedAppt.title || 'Plaatsbezoek';
      apptLine = [appointmentDateLabel(relatedAppt.date), relatedAppt.time, apptTitle + ' (' + apptStatusNl + ')']
        .filter(Boolean)
        .join(' · ');
      apptActions =
        (relatedAppt.status === 'requested'
          ? '<button type="button" class="eb-btn is-primary eb-req-btn-block" data-act="confirm">Afspraak bevestigen</button>'
          : '') +
        '<div class="eb-actions eb-req-actions-row">' +
        '<button type="button" class="eb-btn" data-act="reschedule">Afspraak wijzigen</button>' +
        '<a class="eb-btn" href="' + href(relatedQuote ? '/professionals/offertes?id=' + relatedQuote.id : '/professionals/offertes') + '">Offertes</a>' +
        '</div>';
    } else {
      apptActions =
        '<div class="eb-actions eb-req-actions-row">' +
        '<button type="button" class="eb-btn is-primary" data-act="plan">Plan plaatsbezoek</button>' +
        '<a class="eb-btn" href="' + href(relatedQuote ? '/professionals/offertes?id=' + relatedQuote.id : '/professionals/offertes') + '">Offertes</a>' +
        '</div>';
    }

    var notesHtml = notes.length
      ? '<ul class="eb-req-notes">' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>'
      : '';

    bodyDetail.innerHTML =
      banner() +
      '<div class="eb-req-detail">' +
      '<p class="eb-back"><a href="' + href('/professionals/dashboard') + '">← Alle aanvragen</a></p>' +
      '<section class="eb-card eb-req-dossier">' +
      '<div class="eb-req-sec">' +
      '<div class="eb-row-between"><h2 class="eb-card-title">' + esc(o.title) + '</h2>' +
      statusChip(st.label, o.needsResponse || hasRequestedAppointment(data, o.id) ? 'warn' : 'ok') + '</div>' +
      '<p class="eb-meta">' + esc(sourceLabel(o.source)) + ' · ' + esc(o.city || '—') + '</p>' +
      '<p class="eb-copy">' + esc(o.summary || 'Geen beschrijving beschikbaar.') + '</p>' +
      '</div>' +
      '<div class="eb-req-sec">' +
      '<p class="eb-req-label">Klant</p>' +
      '<p class="eb-req-customer"><a class="eb-text-link" href="' + href('/professionals/mijn-klanten?id=' + o.customerId) + '">' + esc(c.name || 'Onbekende klant') + '</a></p>' +
      (c.phone ? '<p class="eb-req-contact">' + icoPhone() + '<span>' + esc(c.phone) + '</span></p>' : '') +
      (c.email ? '<p class="eb-req-contact">' + icoMail() + '<span>' + esc(c.email) + '</span></p>' : '') +
      '<div class="eb-actions eb-req-actions-row">' +
      '<button type="button" class="eb-btn" data-act="call"' + (c.phone ? '' : ' disabled') + '>' + icoPhone() + ' Bellen</button>' +
      '<button type="button" class="eb-btn" data-act="mail"' + (c.email ? '' : ' disabled') + '>' + icoMail() + ' E-mail</button>' +
      '</div></div>' +
      '<div class="eb-req-sec">' +
      '<div class="eb-req-field"><span>Werfadres</span><strong>' + esc(siteAddress) + '</strong></div>' +
      '<div class="eb-req-field"><span>Ontvangen</span><strong>' + esc(formatReceivedDate(o.openedAt) + ' · ' + sourceViaLabel(o.source)) + '</strong></div>' +
      '<div class="eb-req-field"><span>Gewenste uitvoering</span><strong>' + esc(execLabel) + '</strong></div>' +
      '<div class="eb-req-field"><span>Klantbudget</span><strong>' + esc(budgetLabel) + '</strong></div>' +
      '<div class="eb-req-field"><span>Geschatte projectwaarde</span>' + estimateHtml + '</div>' +
      '<p class="eb-hint eb-req-estimate-note">Indicatieve raming, geen definitieve offerte.</p>' +
      '<button type="button" class="eb-req-attach" data-act="attachments">' +
      '<span>Foto’s en documenten (' + esc(String(attachCount)) + ')</span>' +
      '<span class="eb-day-go" aria-hidden="true">' + Shell.icon('chevron') + '</span></button>' +
      '</div>' +
      '<div class="eb-req-sec">' +
      '<p class="eb-req-label is-strong">Plaatsbezoek</p>' +
      (relatedAppt
        ? '<p class="eb-req-appt ' + apptTone + '">' + icoCal() + '<span>' + esc(apptLine) + '</span></p>'
        : '<p class="eb-meta">Nog geen plaatsbezoek gepland.</p>') +
      apptActions +
      '</div>' +
      '<div class="eb-req-sec eb-req-sec-last">' +
      notesHtml +
      '<button type="button" class="eb-req-note-add" data-act="note">+ Interne notitie toevoegen</button>' +
      (o.status === 'new' || o.needsResponse
        ? '<div class="eb-actions" style="margin-top:12px"><button type="button" class="eb-btn" data-act="follow">Markeer in opvolging</button></div>'
        : '') +
      '</div>' +
      '</section></div>';

    function bind(act, fn) {
      var el = bodyDetail.querySelector('[data-act="' + act + '"]');
      if (el) el.addEventListener('click', fn);
    }
    bind('call', function () {
      toast(bodyDetail, 'Simulatie: bellen is uitgeschakeld. In productie opent dit tel:' + (c.phone || ''));
    });
    bind('mail', function () {
      toast(bodyDetail, 'Simulatie: e-mail is uitgeschakeld. In productie opent dit mailto:' + (c.email || ''));
    });
    bind('confirm', function () {
      if (!relatedAppt) return;
      Demo.confirmAppointment(relatedAppt.id);
      location.reload();
    });
    bind('reschedule', function () {
      if (!relatedAppt) return;
      var time = window.prompt('Nieuw tijdstip (simulatie)', relatedAppt.time || '11:00');
      if (!time) return;
      Demo.rescheduleAppointment(relatedAppt.id, time);
      location.reload();
    });
    bind('plan', function () {
      var time = window.prompt('Tijdstip plaatsbezoek (simulatie)', '10:00');
      if (!time) return;
      Demo.planAppointment(o.id, time);
      location.reload();
    });
    bind('note', function () {
      var text = window.prompt('Interne notitie (alleen simulatie, niet gedeeld met klant)');
      if (!text) return;
      Demo.addOpportunityNote(o.id, text);
      location.reload();
    });
    bind('follow', function () {
      Demo.setOpportunityStatus(o.id, 'qualified');
      location.reload();
    });
    bind('attachments', function () {
      toast(
        bodyDetail,
        attachCount
          ? 'Simulatie: ' + attachCount + ' bijlage(n). Geen bestanden geopend of gedownload.'
          : 'Geen foto’s of documenten gekoppeld aan deze aanvraag.'
      );
    });
    wireNotify();
  }

  /* ——— Aanvragen ——— */
  function renderAanvragen() {
    var data = Demo.load();
    var id = qs('id');

    if (id) {
      renderAanvraagDetail(data, id);
      return;
    }

    var body = Shell.mountShell({
      host: root,
      active: 'aanvragen',
      bare: true,
      companyName: Demo.COMPANY,
      notifyDot: true,
      badge: data.opportunities.filter(function (item) { return item.needsResponse; }).length || null
    });

    var counts = countBuckets(data);
    var filter = qs('filter') || 'alle';
    var q = (qs('q') || '').trim().toLowerCase();

    function matchesFilter(o) {
      var b = requestBucket(data, o);
      if (filter === 'nieuw') return b === 'nieuw';
      if (filter === 'opvolging') return b === 'opvolging' || b === 'offerte';
      if (filter === 'afgesloten') return b === 'afgesloten';
      return true;
    }

    function matchesSearch(o) {
      if (!q) return true;
      var name = Demo.customerName(data, o.customerId).toLowerCase();
      var hay = [o.title, name, o.city, sourceLabel(o.source), o.summary].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    }

    var list = data.opportunities
      .filter(matchesFilter)
      .filter(matchesSearch)
      .slice()
      .sort(function (a, b) {
        var ra = requestSortRank(data, a);
        var rb = requestSortRank(data, b);
        if (ra !== rb) return ra - rb;
        return String(b.openedAt || '').localeCompare(String(a.openedAt || ''));
      });

    var cards = list.map(function (item) {
      var name = Demo.customerName(data, item.customerId);
      var st = requestStatusNl(data, item);
      return (
        '<a class="eb-req-card" href="' + href('/professionals/dashboard?id=' + item.id) + '">' +
        '<div class="eb-req-card-top">' +
        '<span class="eb-req-source">' + esc(sourceLabel(item.source)) + '</span>' +
        '<span class="eb-req-date">' + esc(requestDateLabel(item.openedAt)) + '</span>' +
        '</div>' +
        '<p class="eb-req-title">' + esc(item.title) + '</p>' +
        '<p class="eb-req-sub">' + esc(name) + ' · ' + esc(item.city) + '</p>' +
        '<div class="eb-req-card-foot">' +
        '<span class="eb-req-status is-' + esc(st.tone) + '"><i aria-hidden="true"></i>' + esc(st.label) + '</span>' +
        '<span class="eb-day-go" aria-hidden="true">' + Shell.icon('chevron') + '</span>' +
        '</div></a>'
      );
    }).join('');

    function filterHref(key) {
      var params = ['voorbeeld=1', 'filter=' + encodeURIComponent(key)];
      if (q) params.push('q=' + encodeURIComponent(q));
      return '/professionals/dashboard?' + params.join('&');
    }

    body.innerHTML =
      banner() +
      '<div class="eb-req">' +
      '<header class="eb-req-head">' +
      '<div class="eb-req-head-copy">' +
      '<h1>Aanvragen</h1>' +
      '<p>Beheer en volg uw commerciële aanvragen op.</p>' +
      '</div>' +
      '<button type="button" class="eb-req-add" id="ebReqAdd">+ Aanvraag</button>' +
      '</header>' +
      '<section class="eb-req-kpis" aria-label="Aanvraagindicatoren">' +
      '<div class="eb-req-kpi"><strong>' + esc(String(counts.nieuw)) + '</strong><span>Nieuw</span></div>' +
      '<div class="eb-req-kpi"><strong>' + esc(String(counts.opvolging)) + '</strong><span>In opvolging</span></div>' +
      '<div class="eb-req-kpi"><strong>' + esc(String(counts.offerte)) + '</strong><span>Offerte verstuurd</span></div>' +
      '</section>' +
      '<form class="eb-req-search" id="ebReqSearch" role="search">' +
      '<span class="eb-req-search-ico" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>' +
      '</span>' +
      '<input type="search" name="q" id="ebReqQ" value="' + esc(qs('q') || '') + '" placeholder="Zoek op klant, dienst of locatie" autocomplete="off">' +
      '</form>' +
      '<div class="eb-req-filters" role="tablist" aria-label="Filters">' +
      '<a class="eb-req-filter' + (filter === 'alle' ? ' is-active' : '') + '" href="' + esc(filterHref('alle')) + '">Alle</a>' +
      '<a class="eb-req-filter' + (filter === 'nieuw' ? ' is-active' : '') + '" href="' + esc(filterHref('nieuw')) + '">Nieuw</a>' +
      '<a class="eb-req-filter' + (filter === 'opvolging' ? ' is-active' : '') + '" href="' + esc(filterHref('opvolging')) + '">In opvolging</a>' +
      '<a class="eb-req-filter' + (filter === 'afgesloten' ? ' is-active' : '') + '" href="' + esc(filterHref('afgesloten')) + '">Afgesloten</a>' +
      '</div>' +
      '<section class="eb-req-list" aria-label="Aanvragenlijst">' +
      (cards || '<p class="eb-req-empty">Geen aanvragen voor deze filter of zoekopdracht.</p>') +
      '</section>' +
      '<p class="eb-hint">KPI’s en filters tellen dezelfde demodataset. Productie-aanvragen laden via uw account buiten dit voorbeeld.</p>' +
      '</div>';

    document.getElementById('ebReqSearch').addEventListener('submit', function (event) {
      event.preventDefault();
      var value = (document.getElementById('ebReqQ').value || '').trim();
      var params = ['voorbeeld=1'];
      if (filter && filter !== 'alle') params.push('filter=' + encodeURIComponent(filter));
      if (value) params.push('q=' + encodeURIComponent(value));
      location.href = '/professionals/dashboard?' + params.join('&');
    });

    document.getElementById('ebReqAdd').addEventListener('click', function () {
      var customerName = window.prompt('Klantnaam (simulatie: handmatige aanvraag)');
      if (!customerName) return;
      var title = window.prompt('Dienst / onderwerp', 'Nieuwe aanvraag') || 'Nieuwe aanvraag';
      var city = window.prompt('Gemeente', '') || '';
      Demo.addOpportunity({
        customerName: customerName,
        title: title,
        city: city,
        source: 'phone'
      });
      location.href = href('/professionals/dashboard?filter=nieuw');
    });

    wireNotify();
  }

  /* ——— Planning ——— */
  var PLAN_DAY_NAMES = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var PLAN_DAY_NAMES_CAP = ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'];
  var PLAN_MONTHS = [
    'januari', 'februari', 'maart', 'april', 'mei', 'juni',
    'juli', 'augustus', 'september', 'oktober', 'november', 'december'
  ];
  var PLAN_TYPES = ['Plaatsbezoek', 'Werfbespreking', 'Offertebespreking', 'Oplevering', 'Overig'];
  var PLAN_TIMES = (function () {
    var out = [];
    for (var h = 7; h <= 19; h++) {
      for (var m = 0; m < 60; m += 15) {
        if (h === 19 && m > 0) break;
        out.push((h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m);
      }
    }
    return out;
  })();

  function planCloseOverlay() {
    var el = document.getElementById('ebPlanOverlay');
    if (el && typeof el._ebPlanCleanup === 'function') {
      try {
        el._ebPlanCleanup();
      } catch (e) { /* ignore */ }
    }
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.body.classList.remove('eb-plan-overlay-open');
    document.documentElement.style.removeProperty('--eb-plan-vvh');
  }

  /**
   * iOS Safari root cause: position:fixed overlays track the *layout* viewport.
   * When the keyboard opens, visualViewport shrinks/offsets while layout viewport
   * stays tall — a centered modal then sits under the keyboard, and transforming
   * the dialog with offsetTop fights Safari's own scroll. Pin the overlay shell
   * to visualViewport bounds instead; never translate the dialog.
   */
  function planPinOverlayToVisualViewport(wrap) {
    if (!wrap) return;
    var vv = window.visualViewport;
    var layoutH = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!vv) {
      wrap.style.top = '0px';
      wrap.style.left = '0px';
      wrap.style.width = '100%';
      wrap.style.height = layoutH ? layoutH + 'px' : '100%';
      wrap.classList.remove('is-keyboard');
      document.documentElement.style.setProperty('--eb-plan-vvh', Math.max(240, layoutH || 640) + 'px');
      return;
    }
    wrap.style.top = Math.round(vv.offsetTop) + 'px';
    wrap.style.left = Math.round(vv.offsetLeft) + 'px';
    wrap.style.width = Math.round(vv.width) + 'px';
    wrap.style.height = Math.round(vv.height) + 'px';
    var keyboardOpen = vv.height < layoutH * 0.82;
    wrap.classList.toggle('is-keyboard', keyboardOpen);
    document.documentElement.style.setProperty('--eb-plan-vvh', Math.max(200, Math.floor(vv.height)) + 'px');
    var dialog = wrap.querySelector('.eb-plan-dialog, .eb-plan-sheet');
    if (dialog) dialog.style.transform = '';
  }

  function planScrollFieldIntoModal(wrap, field) {
    if (!wrap || !field) return;
    var scroller = wrap.querySelector('.eb-plan-sheet-scroll');
    if (!scroller || !scroller.contains(field)) return;
    var fr = field.getBoundingClientRect();
    var sr = scroller.getBoundingClientRect();
    var pad = 20;
    if (fr.bottom > sr.bottom - pad) {
      scroller.scrollTop += fr.bottom - sr.bottom + pad;
    } else if (fr.top < sr.top + pad) {
      scroller.scrollTop -= sr.top - fr.top + pad;
    }
  }

  function planMountOverlay(innerHtml, opts) {
    opts = opts || {};
    var sheet = !!opts.sheet;
    var autoFocus = opts.autoFocus !== false;
    planCloseOverlay();
    var wrap = document.createElement('div');
    wrap.id = 'ebPlanOverlay';
    wrap.className = 'eb-plan-overlay' + (sheet ? ' is-sheet' : ' is-dialog');
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<div class="eb-plan-overlay-backdrop" data-plan-dismiss="1"></div>' +
      '<div class="' +
      (sheet ? 'eb-plan-sheet' : 'eb-plan-dialog') +
      (opts.dialogClass ? ' ' + opts.dialogClass : '') +
      '" role="dialog" aria-modal="true">' +
      innerHtml +
      '</div>';
    document.body.appendChild(wrap);
    document.body.classList.add('eb-plan-overlay-open');
    planPinOverlayToVisualViewport(wrap);

    var onVp = function () {
      planPinOverlayToVisualViewport(wrap);
      var active = document.activeElement;
      if (active && wrap.contains(active)) {
        planScrollFieldIntoModal(wrap, active);
      }
    };
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onVp);
      window.visualViewport.addEventListener('scroll', onVp);
    }
    window.addEventListener('resize', onVp);
    wrap.addEventListener('focusin', function (ev) {
      var t = ev.target;
      if (!t || !t.tagName) return;
      if (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA' && t.tagName !== 'SELECT') return;
      setTimeout(function () {
        planPinOverlayToVisualViewport(wrap);
        planScrollFieldIntoModal(wrap, t);
      }, 50);
      setTimeout(function () {
        planPinOverlayToVisualViewport(wrap);
        planScrollFieldIntoModal(wrap, t);
      }, 300);
    });
    wrap._ebPlanCleanup = function () {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onVp);
        window.visualViewport.removeEventListener('scroll', onVp);
      }
      window.removeEventListener('resize', onVp);
      document.documentElement.style.removeProperty('--eb-plan-vvh');
    };
    wrap.querySelectorAll('[data-plan-dismiss]').forEach(function (node) {
      node.addEventListener('click', function () {
        planCloseOverlay();
      });
    });
    wrap.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        planCloseOverlay();
      }
    });
    if (autoFocus) {
      var focusable = wrap.querySelector(
        opts.focusSelector || 'button.eb-plan-dialog-x, input, select, textarea, button'
      );
      if (focusable) {
        setTimeout(function () {
          try {
            focusable.focus({ preventScroll: true });
          } catch (e) {
            try {
              focusable.focus();
            } catch (e2) { /* ignore */ }
          }
        }, 30);
      }
    }
    return wrap;
  }

  function planOpenConfirmDialog(opts) {
    opts = opts || {};
    var html =
      '<div class="eb-plan-dialog-head">' +
      '<div class="eb-plan-dialog-titles">' +
      '<h2 id="ebPlanDialogTitle">' +
      esc(opts.title || 'Bevestigen') +
      '</h2>' +
      (opts.subtitle ? '<p class="eb-plan-sheet-sub">' + esc(opts.subtitle) + '</p>' : '') +
      '</div>' +
      '<button type="button" class="eb-plan-dialog-x" data-plan-dismiss="1" aria-label="Sluiten">×</button>' +
      '</div>' +
      '<div class="eb-plan-dialog-body">' +
      (opts.bodyHtml || '') +
      '</div>' +
      '<div class="eb-plan-dialog-actions">' +
      (opts.confirmLabel
        ? '<button type="button" class="eb-plan-primary' +
          (opts.danger ? ' is-danger' : '') +
          '" data-plan-confirm="1">' +
          esc(opts.confirmLabel) +
          '</button>'
        : '') +
      '<button type="button" class="eb-plan-cancel-link" data-plan-dismiss="1">' +
      esc(opts.cancelLabel || 'Annuleren') +
      '</button>' +
      '</div>';
    var wrap = planMountOverlay(html, { sheet: false, dialogClass: 'eb-plan-confirm' });
    var title = wrap.querySelector('#ebPlanDialogTitle');
    if (title) wrap.querySelector('.eb-plan-dialog').setAttribute('aria-labelledby', 'ebPlanDialogTitle');
    var ok = wrap.querySelector('[data-plan-confirm]');
    if (ok) {
      ok.addEventListener('click', function () {
        planCloseOverlay();
        if (typeof opts.onConfirm === 'function') opts.onConfirm();
      });
    }
    return wrap;
  }

  function planSourceLabel(src) {
    if (src === 'elyan') return 'ELYAN';
    if (src === 'phone') return 'Telefoon';
    if (src === 'website') return 'Website';
    if (src === 'referral') return 'Doorverwijzing';
    if (src === 'social') return 'Sociale media';
    if (src === 'own_network') return 'Eigen netwerk';
    if (src === 'booking_link') return 'Boekingslink';
    if (src === 'other') return 'Overig';
    return src || '—';
  }

  function planConflictBody(conflicts, dateYmd, time) {
    var lines = (conflicts || [])
      .map(function (c) {
        return (
          '<li><strong>' +
          esc(c.title || 'Conflict') +
          '</strong> · ' +
          esc(c.time || time || '') +
          (c.blocked ? ' (geblokkeerd)' : '') +
          '</li>'
        );
      })
      .join('');
    return (
      '<p class="eb-copy">Dit tijdstip botst met bestaande planning of capaciteit op <strong>' +
      esc(planFormatFullDate(dateYmd)) +
      ' · ' +
      esc(time) +
      '</strong>. Kies een ander moment.</p>' +
      '<ul class="eb-plan-conflict-list">' +
      lines +
      '</ul>'
    );
  }

  function planMinutesBetween(start, end) {
    return Demo.timeToMinutes(end) - Demo.timeToMinutes(start);
  }

  function planEndFromDuration(start, durationMinutes) {
    if (!durationMinutes) return '';
    var total = Demo.timeToMinutes(start) + Number(durationMinutes);
    var h = Math.floor(total / 60);
    var m = total % 60;
    if (h > 23) return '23:45';
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function planOpenAppointmentSheet(opts) {
    opts = opts || {};
    var data = opts.data || Demo.load();
    var editing = opts.appointment || null;
    var selectedDate = opts.selectedDate || planTodayYmd();
    var initialCustomerId = editing
      ? editing.customerId
      : opts.customerId
        ? String(opts.customerId)
        : '';
    var initialCustomer = initialCustomerId ? Demo.findById(data.customers, initialCustomerId) : null;
    if (initialCustomer && initialCustomer.status === 'deleted') {
      initialCustomer = null;
      initialCustomerId = '';
    }
    var typeChoices = PLAN_TYPES.slice();
    var initialType = editing ? editing.title : 'Plaatsbezoek';
    if (editing && /gewenst/i.test(initialType)) initialType = 'Plaatsbezoek';
    if (typeChoices.indexOf(initialType) < 0 && initialType) typeChoices.push(initialType);
    var initialDate = editing ? planApptYmd(editing) : selectedDate;
    var initialStart = editing ? editing.time || '10:00' : '10:00';
    var initialEnd =
      editing && editing.endTime
        ? editing.endTime
        : editing && editing.durationMinutes
          ? planEndFromDuration(initialStart, editing.durationMinutes)
          : '11:00';
    var initialLink = editing && editing.opportunityId ? 'o:' + editing.opportunityId : '';
    if (!initialLink && editing) {
      data.projects.forEach(function (p) {
        if (p.customerId === editing.customerId && p.opportunityId === editing.opportunityId) {
          initialLink = 'p:' + p.id;
        }
      });
    }
    var initialNote = editing ? editing.notes || '' : '';

    function countLinks(customerId) {
      var n = 0;
      if (!customerId) return 0;
      data.opportunities.forEach(function (o) {
        if (o.customerId === customerId) n += 1;
      });
      data.projects.forEach(function (p) {
        if (p.customerId === customerId) n += 1;
      });
      return n;
    }

    function linkOptions(customerId, selected) {
      if (!customerId) {
        return '<option value="">Selecteer eerst een klant…</option>';
      }
      var opts = '';
      data.opportunities.forEach(function (o) {
        if (o.customerId !== customerId) return;
        var val = 'o:' + o.id;
        opts +=
          '<option value="' +
          esc(val) +
          '"' +
          (selected === val ? ' selected' : '') +
          '>Aanvraag: ' +
          esc(o.title) +
          (o.city ? ' · ' + esc(o.city) : '') +
          '</option>';
      });
      data.projects.forEach(function (p) {
        if (p.customerId !== customerId) return;
        var val = 'p:' + p.id;
        opts +=
          '<option value="' +
          esc(val) +
          '"' +
          (selected === val ? ' selected' : '') +
          '>Project: ' +
          esc(p.title) +
          (p.city ? ' · ' + esc(p.city) : '') +
          '</option>';
      });
      if (!opts) {
        return '<option value="">Geen gekoppelde aanvraag of project</option>';
      }
      return '<option value="">Geen koppeling (optioneel)</option>' + opts;
    }

    function refreshLinkSelect(customerId, selected) {
      var count = countLinks(customerId);
      var show = !!(customerId && count > 0);
      if (linkBlock) linkBlock.hidden = !show;
      if (!show) {
        linkSel.innerHTML = '<option value=""></option>';
        linkSel.value = '';
        linkSel.disabled = true;
        if (linkHint) linkHint.hidden = true;
        return;
      }
      linkSel.disabled = false;
      linkSel.innerHTML = linkOptions(customerId, selected || '');
      if (linkHint) linkHint.hidden = true;
    }

    function timeOptions(selected) {
      var html = '';
      var found = false;
      PLAN_TIMES.forEach(function (t) {
        if (t === selected) found = true;
        html +=
          '<option value="' +
          esc(t) +
          '"' +
          (t === selected ? ' selected' : '') +
          '>' +
          esc(t) +
          '</option>';
      });
      if (selected && !found) {
        html = '<option value="' + esc(selected) + '" selected>' + esc(selected) + '</option>' + html;
      }
      return html;
    }

    var customerChips = data.customers
      .map(function (c) {
        var hay = [c.name, c.city, c.phone, c.email].join(' ').toLowerCase();
        return (
          '<button type="button" class="eb-plan-cust' +
          (c.id === initialCustomerId ? ' is-selected' : '') +
          '" data-customer="' +
          esc(c.id) +
          '" data-hay="' +
          esc(hay) +
          '">' +
          '<strong>' +
          esc(c.name) +
          '</strong>' +
          (c.city ? '<span>' + esc(c.city) + '</span>' : '') +
          '</button>'
        );
      })
      .join('');

    var typeOpts = typeChoices
      .map(function (t) {
        return (
          '<option value="' +
          esc(t) +
          '"' +
          (t === initialType ? ' selected' : '') +
          '>' +
          esc(t) +
          '</option>'
        );
      })
      .join('');

    var html =
      '<div class="eb-plan-dialog-head">' +
      '<div class="eb-plan-dialog-titles">' +
      '<h2 id="ebPlanApptTitle">' +
      esc(editing ? 'Afspraak wijzigen' : 'Nieuwe afspraak') +
      '</h2>' +
      '<p class="eb-plan-sheet-sub">' +
      esc(editing ? 'Pas de afspraakdetails aan en bewaar de wijzigingen.' : 'Plan een afspraak in en koppel deze aan een klant.') +
      '</p>' +
      '</div>' +
      '<button type="button" class="eb-plan-dialog-x" data-plan-dismiss="1" aria-label="Sluiten">×</button>' +
      '</div>' +
      '<form class="eb-plan-sheet-form" id="ebPlanApptForm" novalidate>' +
      '<div class="eb-plan-sheet-scroll">' +
      '<input type="hidden" name="customerId" id="ebPlanCustomerId" value="' +
      esc(initialCustomerId) +
      '">' +
      '<div class="eb-plan-mode" role="tablist" aria-label="Klantmodus">' +
      '<button type="button" class="eb-plan-mode-btn is-active" data-mode="existing" role="tab" aria-selected="true">Bestaande klant</button>' +
      '<button type="button" class="eb-plan-mode-btn" data-mode="new" role="tab" aria-selected="false"' +
      (editing ? ' disabled' : '') +
      '>Nieuwe klant</button>' +
      '</div>' +
      '<div id="ebPlanExistingBlock">' +
      '<label class="eb-plan-label" for="ebPlanCustSearch">Klant <span aria-hidden="true">*</span></label>' +
      '<div class="eb-plan-search-wrap" id="ebPlanSearchWrap"' +
      (initialCustomer ? ' hidden' : '') +
      '>' +
      '<input class="eb-plan-field is-select" id="ebPlanCustSearch" type="search" enterkeyhint="search" autocomplete="off" inputmode="search" placeholder="Zoek op naam of gemeente…">' +
      '<div class="eb-plan-cust-list" id="ebPlanCustList" hidden>' +
      (customerChips || '<p class="eb-plan-empty">Geen klanten gevonden. Gebruik Nieuwe klant.</p>') +
      '</div>' +
      '</div>' +
      '<div class="eb-plan-selected" id="ebPlanSelected"' +
      (initialCustomer ? '' : ' hidden') +
      '>' +
      (initialCustomer
        ? '<strong>' +
          esc(initialCustomer.name) +
          '</strong>' +
          (initialCustomer.city ? '<span>' + esc(initialCustomer.city) + '</span>' : '') +
          '<button type="button" class="eb-plan-selected-clear" data-clear-cust="1">Wijzigen</button>'
        : '') +
      '</div>' +
      '<p class="eb-plan-form-error" id="ebPlanCustErr" hidden>Selecteer een bestaande klant.</p>' +
      '</div>' +
      '<div id="ebPlanNewBlock" hidden>' +
      '<label class="eb-plan-label" for="ebPlanNewName">Naam <span aria-hidden="true">*</span></label>' +
      '<input class="eb-plan-field" id="ebPlanNewName" name="newName" autocomplete="name" placeholder="Voor- en achternaam">' +
      '<label class="eb-plan-label" for="ebPlanNewPhone">Telefoon</label>' +
      '<input class="eb-plan-field" id="ebPlanNewPhone" name="newPhone" type="tel" autocomplete="tel" placeholder="bv. +32 …">' +
      '<label class="eb-plan-label" for="ebPlanNewEmail">E-mail</label>' +
      '<input class="eb-plan-field" id="ebPlanNewEmail" name="newEmail" type="email" autocomplete="email" placeholder="naam@voorbeeld.be">' +
      '<label class="eb-plan-label" for="ebPlanNewAddress">Adres en gemeente</label>' +
      '<input class="eb-plan-field" id="ebPlanNewAddress" name="newAddress" autocomplete="street-address" placeholder="Straat, postcode gemeente">' +
      '<p class="eb-plan-form-error" id="ebPlanNewErr" hidden>Naam en telefoon of e-mail zijn verplicht.</p>' +
      '</div>' +
      '<label class="eb-plan-label" for="ebPlanType">Type afspraak <span aria-hidden="true">*</span></label>' +
      '<select class="eb-plan-field is-select" id="ebPlanType" name="type" required>' +
      typeOpts +
      '</select>' +
      '<div id="ebPlanLinkBlock"' +
      (initialCustomerId && countLinks(initialCustomerId) ? '' : ' hidden') +
      '>' +
      '<label class="eb-plan-label" for="ebPlanLink">Gekoppelde aanvraag of project (optioneel)</label>' +
      '<select class="eb-plan-field is-select" id="ebPlanLink" name="link">' +
      (initialCustomerId && countLinks(initialCustomerId)
        ? linkOptions(initialCustomerId, initialLink)
        : '<option value=""></option>') +
      '</select>' +
      '<p class="eb-plan-empty eb-plan-link-hint" id="ebPlanLinkHint" hidden></p>' +
      '</div>' +
      '<label class="eb-plan-label" for="ebPlanDate">Datum <span aria-hidden="true">*</span></label>' +
      '<input class="eb-plan-field eb-plan-date" id="ebPlanDate" name="date" type="date" required value="' +
      esc(initialDate) +
      '">' +
      '<div class="eb-plan-time-grid">' +
      '<div><label class="eb-plan-label" for="ebPlanStart">Startuur <span aria-hidden="true">*</span></label>' +
      '<select class="eb-plan-field is-select" id="ebPlanStart" name="start" required>' +
      timeOptions(initialStart) +
      '</select></div>' +
      '<div><label class="eb-plan-label" for="ebPlanEnd">Einduur <span aria-hidden="true">*</span></label>' +
      '<select class="eb-plan-field is-select" id="ebPlanEnd" name="end" required>' +
      timeOptions(initialEnd) +
      '</select></div>' +
      '</div>' +
      '<p class="eb-plan-form-error" id="ebPlanTimeErr" hidden>Einduur moet na het startuur liggen.</p>' +
      '<div class="eb-plan-conflict-box" id="ebPlanConflict" hidden></div>' +
      '<label class="eb-plan-label" for="ebPlanNote">Notitie (optioneel)</label>' +
      '<textarea class="eb-plan-field eb-plan-note" id="ebPlanNote" name="note" rows="3" maxlength="500" placeholder="Aanvullende informatie…">' +
      esc(initialNote) +
      '</textarea>' +
      '</div>' +
      '<div class="eb-plan-sheet-actions">' +
      '<button type="button" class="eb-plan-cancel-link" data-plan-dismiss="1">Annuleren</button>' +
      '<button type="submit" class="eb-plan-primary">' +
      esc(editing ? 'Opslaan' : 'Afspraak bewaren') +
      '</button>' +
      '</div>' +
      '</form>';

    var wrap = planMountOverlay(html, {
      sheet: false,
      dialogClass: 'eb-plan-appt',
      autoFocus: false,
      focusSelector: 'button.eb-plan-dialog-x'
    });
    wrap.querySelector('.eb-plan-dialog').setAttribute('aria-labelledby', 'ebPlanApptTitle');
    var form = wrap.querySelector('#ebPlanApptForm');
    var custIdInput = wrap.querySelector('#ebPlanCustomerId');
    var search = wrap.querySelector('#ebPlanCustSearch');
    var searchWrap = wrap.querySelector('#ebPlanSearchWrap');
    var list = wrap.querySelector('#ebPlanCustList');
    var selectedBox = wrap.querySelector('#ebPlanSelected');
    var linkSel = wrap.querySelector('#ebPlanLink');
    var linkBlock = wrap.querySelector('#ebPlanLinkBlock');
    var linkHint = wrap.querySelector('#ebPlanLinkHint');
    var custErr = wrap.querySelector('#ebPlanCustErr');
    var newErr = wrap.querySelector('#ebPlanNewErr');
    var timeErr = wrap.querySelector('#ebPlanTimeErr');
    var conflictBox = wrap.querySelector('#ebPlanConflict');
    var existingBlock = wrap.querySelector('#ebPlanExistingBlock');
    var newBlock = wrap.querySelector('#ebPlanNewBlock');
    var mode = data.customers.length || editing ? 'existing' : 'new';
    var listOpen = false;

    function setMode(next) {
      mode = next;
      wrap.querySelectorAll('.eb-plan-mode-btn').forEach(function (btn) {
        var on = btn.getAttribute('data-mode') === next;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      existingBlock.hidden = next !== 'existing';
      newBlock.hidden = next !== 'new';
      custErr.hidden = true;
      newErr.hidden = true;
      if (next === 'new') {
        custIdInput.value = '';
        showSelected(null);
        list.querySelectorAll('.eb-plan-cust').forEach(function (btn) {
          btn.classList.remove('is-selected');
          btn.hidden = false;
        });
        refreshLinkSelect('', '');
      } else {
        closeCustList();
        refreshLinkSelect(custIdInput.value || '', linkSel.value || '');
      }
    }

    function openCustList() {
      if (selectedBox && !selectedBox.hidden) return;
      list.hidden = false;
      listOpen = true;
    }

    function closeCustList() {
      list.hidden = true;
      listOpen = false;
    }

    function showSelected(customer) {
      if (!customer) {
        selectedBox.hidden = true;
        selectedBox.innerHTML = '';
        if (searchWrap) searchWrap.hidden = false;
        closeCustList();
        return;
      }
      selectedBox.hidden = false;
      selectedBox.innerHTML =
        '<strong>' +
        esc(customer.name) +
        '</strong>' +
        (customer.city ? '<span>' + esc(customer.city) + '</span>' : '') +
        '<button type="button" class="eb-plan-selected-clear" data-clear-cust="1">Wijzigen</button>';
      if (searchWrap) searchWrap.hidden = true;
      closeCustList();
      search.value = '';
      var clearBtn = selectedBox.querySelector('[data-clear-cust]');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          custIdInput.value = '';
          showSelected(null);
          refreshLinkSelect('', '');
          list.querySelectorAll('.eb-plan-cust').forEach(function (btn) {
            btn.classList.remove('is-selected');
            btn.hidden = false;
          });
          setTimeout(function () {
            try {
              search.focus({ preventScroll: true });
            } catch (e) {
              search.focus();
            }
            openCustList();
          }, 0);
        });
      }
    }

    function selectCustomer(id) {
      var customer = Demo.findById(data.customers, id);
      custIdInput.value = id || '';
      list.querySelectorAll('.eb-plan-cust').forEach(function (btn) {
        btn.classList.toggle('is-selected', btn.getAttribute('data-customer') === id);
      });
      refreshLinkSelect(id, '');
      custErr.hidden = true;
      showSelected(customer);
    }

    wrap.querySelectorAll('.eb-plan-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        setMode(btn.getAttribute('data-mode'));
      });
    });
    list.querySelectorAll('.eb-plan-cust').forEach(function (btn) {
      btn.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
      });
      btn.addEventListener('click', function () {
        selectCustomer(btn.getAttribute('data-customer'));
      });
    });
    search.addEventListener('focus', function () {
      openCustList();
    });
    search.addEventListener('click', function () {
      openCustList();
    });
    search.addEventListener('blur', function () {
      setTimeout(function () {
        if (!list.contains(document.activeElement)) closeCustList();
      }, 120);
    });
    search.addEventListener('input', function () {
      openCustList();
      var q = String(search.value || '')
        .trim()
        .toLowerCase();
      list.querySelectorAll('.eb-plan-cust').forEach(function (btn) {
        var hay = btn.getAttribute('data-hay') || '';
        btn.hidden = !!(q && hay.indexOf(q) < 0);
      });
    });
    if (initialCustomer) {
      showSelected(initialCustomer);
      refreshLinkSelect(initialCustomerId, initialLink);
    } else if (!data.customers.length) {
      setMode('new');
    } else {
      setMode('existing');
      closeCustList();
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var type = wrap.querySelector('#ebPlanType').value;
      var dateYmd = Demo.resolveApptYmd(wrap.querySelector('#ebPlanDate').value);
      var start = wrap.querySelector('#ebPlanStart').value;
      var end = wrap.querySelector('#ebPlanEnd').value;
      var note = wrap.querySelector('#ebPlanNote').value;
      var link = wrap.querySelector('#ebPlanLink').value || '';
      var duration = planMinutesBetween(start, end);
      if (!(duration > 0)) {
        timeErr.hidden = false;
        conflictBox.hidden = true;
        return;
      }
      timeErr.hidden = true;

      var customerId = '';
      var newCustomer = null;
      if (mode === 'existing') {
        customerId = custIdInput.value;
        if (!customerId) {
          custErr.hidden = false;
          return;
        }
        custErr.hidden = true;
      } else {
        var name = String(wrap.querySelector('#ebPlanNewName').value || '').trim();
        var phone = String(wrap.querySelector('#ebPlanNewPhone').value || '').trim();
        var email = String(wrap.querySelector('#ebPlanNewEmail').value || '').trim();
        var address = String(wrap.querySelector('#ebPlanNewAddress').value || '').trim();
        if (!name || (!phone && !email)) {
          newErr.hidden = false;
          return;
        }
        newErr.hidden = true;
        newCustomer = {
          name: name,
          phone: phone,
          email: email,
          address: address,
          source: 'own_network'
        };
      }

      var opportunityId = null;
      var projectTitle = type;
      var place = '';
      var linkedCustomer = customerId ? Demo.findById(data.customers, customerId) : null;
      if (link.indexOf('o:') === 0) {
        opportunityId = link.slice(2);
        var o = Demo.findById(data.opportunities, opportunityId);
        if (o) {
          projectTitle = o.title;
          place = o.address || o.city || '';
        }
      } else if (link.indexOf('p:') === 0) {
        var p = Demo.findById(data.projects, link.slice(2));
        if (p) {
          projectTitle = p.title;
          opportunityId = p.opportunityId || null;
          place = p.address || p.city || '';
        }
      }
      if (!place && newCustomer && newCustomer.address) place = newCustomer.address;
      if (!place && linkedCustomer) place = linkedCustomer.address || linkedCustomer.city || '';

      var conflicts = Demo.appointmentConflicts(
        dateYmd,
        start,
        editing ? editing.id : null,
        duration
      );
      if (conflicts.length) {
        conflictBox.hidden = false;
        conflictBox.innerHTML =
          '<p class="eb-plan-conflict-title">Planningconflict</p>' + planConflictBody(conflicts, dateYmd, start);
        conflictBox.scrollIntoView({ block: 'nearest' });
        return;
      }
      conflictBox.hidden = true;

      var payload = {
        customerId: customerId || null,
        newCustomer: newCustomer,
        opportunityId: opportunityId,
        date: dateYmd,
        time: start,
        endTime: end,
        durationMinutes: duration,
        title: type,
        projectTitle: projectTitle,
        place: place,
        notes: note
      };
      planCloseOverlay();
      if (typeof opts.onSave === 'function') opts.onSave(payload, editing);
    });

    return wrap;
  }

  function planParseYmd(ymd) {
    var p = String(ymd || '').split('-');
    if (p.length !== 3) return new Date();
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function planTodayYmd() {
    return Demo.toYmd(new Date());
  }

  function planApptYmd(a) {
    return Demo.resolveApptYmd(a && a.date);
  }

  function planStatusNl(status) {
    if (status === 'requested') return 'Aangevraagd';
    if (status === 'confirmed') return 'Bevestigd';
    if (status === 'completed') return 'Afgerond';
    if (status === 'cancelled') return 'Geannuleerd';
    if (status === 'no_show') return 'Niet verschenen';
    return status || '—';
  }

  function planFormatDayLabel(ymd) {
    var d = planParseYmd(ymd);
    return d.getDate() + ' ' + PLAN_MONTHS[d.getMonth()];
  }

  function planFormatFullDate(ymd) {
    var d = planParseYmd(ymd);
    return d.getDate() + ' ' + PLAN_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function planFormatMonthYear(ymd) {
    var d = planParseYmd(ymd);
    return PLAN_MONTHS[d.getMonth()].charAt(0).toUpperCase() + PLAN_MONTHS[d.getMonth()].slice(1) + ' ' + d.getFullYear();
  }

  function planWeekStart(ymd) {
    var d = planParseYmd(ymd);
    var day = d.getDay();
    var diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return Demo.toYmd(d);
  }

  function planAddDays(ymd, n) {
    var d = planParseYmd(ymd);
    d.setDate(d.getDate() + n);
    return Demo.toYmd(d);
  }

  function planAddMonths(ymd, n) {
    var d = planParseYmd(ymd);
    d.setMonth(d.getMonth() + n);
    return Demo.toYmd(d);
  }

  function planHref(params) {
    var parts = ['voorbeeld=1'];
    Object.keys(params).forEach(function (k) {
      if (params[k] != null && params[k] !== '') parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
    });
    return '/professionals/planning?' + parts.join('&');
  }

  function planProjectBits(data, a) {
    var o = a.opportunityId ? Demo.findById(data.opportunities, a.opportunityId) : null;
    var p = null;
    if (a.opportunityId) {
      data.projects.forEach(function (proj) {
        if (proj.opportunityId === a.opportunityId) p = proj;
      });
    }
    var c = Demo.findById(data.customers, a.customerId) || {};
    var projectTitle = (o && o.title) || (p && p.title) || (a.place ? String(a.place).split('•')[0].trim() : a.title);
    var city = (o && o.city) || (p && p.city) || c.city || '';
    return { opportunity: o, project: p, customer: c, projectTitle: projectTitle, city: city };
  }

  function planSortByTime(list) {
    return list.slice().sort(function (a, b) {
      return String(a.time || '').localeCompare(String(b.time || ''));
    });
  }

  function planDayIndicators(data) {
    var map = {};
    (data.appointments || []).forEach(function (a) {
      if (!a || a.status === 'cancelled') return;
      var ymd = planApptYmd(a);
      if (!map[ymd]) map[ymd] = { confirmed: false, requested: false };
      if (a.status === 'requested') map[ymd].requested = true;
      else map[ymd].confirmed = true; /* confirmed, completed, no_show */
    });
    return map;
  }

  function planDotHtml(ind) {
    if (!ind) return '';
    var html = '';
    if (ind.confirmed) html += '<span class="eb-plan-dot is-confirmed" aria-hidden="true"></span>';
    if (ind.requested) html += '<span class="eb-plan-dot is-requested" aria-hidden="true"></span>';
    return html ? '<span class="eb-plan-dots">' + html + '</span>' : '';
  }

  function planDurationLabel(a) {
    if (!a) return '';
    if (a.durationMinutes != null && a.durationMinutes > 0) return a.durationMinutes + ' min';
    if (a.endTime) return 'tot ' + a.endTime;
    return '';
  }

  function renderPlanning() {
    var data = Demo.load();
    var id = qs('id');
    var body = Shell.mountShell({
      host: root,
      active: 'planning',
      bare: true,
      companyName: Demo.COMPANY,
      notifyDot: true,
      badge: data.opportunities.filter(function (item) { return item.needsResponse; }).length || null
    });

    if (id) {
      renderPlanningDetail(body, data, id);
      return;
    }

    var view = qs('view') || 'week';
    if (view !== 'dag' && view !== 'week' && view !== 'maand') view = 'week';
    var selected = qs('date') || planTodayYmd();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(selected)) selected = planTodayYmd();
    var todayYmd = planTodayYmd();
    var dayDots = planDayIndicators(data);

    var dayAppts = planSortByTime(
      (data.appointments || []).filter(function (a) {
        if (!a || a.status === 'cancelled' || a.status === 'requested') return false;
        return planApptYmd(a) === selected;
      })
    );
    var pending = planSortByTime(
      (data.appointments || []).filter(function (a) {
        return a && a.status === 'requested';
      })
    );

    function viewBtn(key, label) {
      return (
        '<button type="button" class="eb-plan-view-btn' + (view === key ? ' is-active' : '') + '" data-view="' + key + '">' +
        esc(label) +
        '</button>'
      );
    }

    var calHtml = '';
    if (view === 'week' || view === 'dag') {
      var weekStart = planWeekStart(selected);
      var cells = '';
      for (var i = 0; i < 7; i++) {
        var ymd = planAddDays(weekStart, i);
        var d = planParseYmd(ymd);
        var isSel = ymd === selected;
        var ind = dayDots[ymd];
        cells +=
          '<button type="button" class="eb-plan-day' + (isSel ? ' is-selected' : '') + (ymd === todayYmd ? ' is-today' : '') + '" data-date="' + esc(ymd) + '">' +
          '<span class="eb-plan-day-name">' + esc(PLAN_DAY_NAMES_CAP[d.getDay()]) + '</span>' +
          '<span class="eb-plan-day-num">' + esc(String(d.getDate())) + '</span>' +
          planDotHtml(ind) +
          '</button>';
      }
      calHtml =
        '<div class="eb-plan-nav">' +
        '<button type="button" class="eb-plan-chev" data-nav="prev" aria-label="Vorige">' + Shell.icon('chevron') + '</button>' +
        '<p class="eb-plan-month">' + esc(planFormatMonthYear(selected)) + '</p>' +
        '<button type="button" class="eb-plan-chev is-next" data-nav="next" aria-label="Volgende">' + Shell.icon('chevron') + '</button>' +
        '</div>' +
        '<div class="eb-plan-week">' + cells + '</div>';
    } else {
      var monthAnchor = selected.slice(0, 8) + '01';
      var first = planParseYmd(monthAnchor);
      var startPad = first.getDay() === 0 ? 6 : first.getDay() - 1;
      var gridStart = planAddDays(monthAnchor, -startPad);
      var grid = '';
      for (var m = 0; m < 42; m++) {
        var my = planAddDays(gridStart, m);
        var md = planParseYmd(my);
        var inMonth = md.getMonth() === first.getMonth();
        var mind = dayDots[my];
        grid +=
          '<button type="button" class="eb-plan-mday' +
          (my === selected ? ' is-selected' : '') +
          (inMonth ? '' : ' is-out') +
          (mind ? ' has-dot' : '') +
          '" data-date="' + esc(my) + '">' +
          '<span class="eb-plan-mday-num">' + esc(String(md.getDate())) + '</span>' +
          planDotHtml(mind) +
          '</button>';
      }
      calHtml =
        '<div class="eb-plan-nav">' +
        '<button type="button" class="eb-plan-chev" data-nav="prev" aria-label="Vorige maand">' + Shell.icon('chevron') + '</button>' +
        '<p class="eb-plan-month">' + esc(planFormatMonthYear(selected)) + '</p>' +
        '<button type="button" class="eb-plan-chev is-next" data-nav="next" aria-label="Volgende maand">' + Shell.icon('chevron') + '</button>' +
        '</div>' +
        '<div class="eb-plan-wdays">' +
        ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map(function (w) {
          return '<span>' + w + '</span>';
        }).join('') +
        '</div>' +
        '<div class="eb-plan-month-grid">' + grid + '</div>';
    }

    function apptRow(a, tone) {
      var bits = planProjectBits(data, a);
      var statusNl = planStatusNl(a.status);
      var dur = planDurationLabel(a);
      var timeHtml =
        '<time class="eb-plan-time">' +
        esc(a.time || '—') +
        (tone === 'pending'
          ? '<small class="eb-plan-when">' + esc(planFormatDayLabel(planApptYmd(a))) + '</small>'
          : '') +
        (dur ? '<small>' + esc(dur) + '</small>' : '') +
        '</time>';
      return (
        '<a class="eb-plan-row' + (tone ? ' is-' + tone : '') + '" href="' + href('/professionals/planning?id=' + a.id) + '">' +
        timeHtml +
        '<span class="eb-plan-rail" aria-hidden="true"></span>' +
        '<span class="eb-plan-main">' +
        '<strong>' + esc(a.title) + '</strong>' +
        '<span class="eb-plan-proj">' + esc(bits.projectTitle) + '</span>' +
        '<span class="eb-plan-meta">' + esc(bits.customer.name || 'Klant') + (bits.city ? ' · ' + esc(bits.city) : '') + '</span>' +
        (tone === 'pending'
          ? '<span class="eb-plan-when-line">' + esc(planFormatFullDate(planApptYmd(a))) + ' · ' + esc(a.time || '—') + '</span>'
          : '') +
        '<span class="eb-plan-status"><span class="eb-plan-status-dot" aria-hidden="true"></span>' + esc(statusNl) + '</span>' +
        '</span>' +
        '<span class="eb-day-go" aria-hidden="true">' + Shell.icon('chevron') + '</span></a>'
      );
    }

    var listHtml =
      dayAppts.length
        ? '<section class="eb-card eb-plan-list">' + dayAppts.map(function (a) { return apptRow(a); }).join('') + '</section>'
        : '<section class="eb-card"><p class="eb-empty">Geen bevestigde afspraken op deze dag.</p></section>';

    var pendingHtml = '';
    if (pending.length) {
      pendingHtml =
        '<div class="eb-plan-pending-head"><h3>Te bevestigen</h3><span class="eb-plan-pending-count">' +
        esc(String(pending.length)) +
        '</span></div>' +
        '<section class="eb-card eb-plan-list is-pending">' +
        pending.map(function (a) { return apptRow(a, 'pending'); }).join('') +
        '</section>';
    }

    body.innerHTML =
      banner() +
      '<div class="eb-plan">' +
      '<div class="eb-plan-head">' +
      '<div><h1>Planning</h1><p>Beheer uw afspraken en plaatsbezoeken.</p></div>' +
      '<button type="button" class="eb-btn is-primary eb-plan-add" data-act="create">+ Afspraak</button>' +
      '</div>' +
      '<div class="eb-plan-toolbar">' +
      '<div class="eb-plan-views">' + viewBtn('dag', 'Dag') + viewBtn('week', 'Week') + viewBtn('maand', 'Maand') + '</div>' +
      '<button type="button" class="eb-plan-today" data-act="today">Vandaag</button>' +
      '</div>' +
      calHtml +
      '<div class="eb-plan-day-head"><h2>' + esc(planFormatDayLabel(selected)) + '</h2>' +
      '<span class="eb-meta">' + esc(String(dayAppts.length)) + ' afspraak' + (dayAppts.length === 1 ? '' : 'en') + '</span></div>' +
      listHtml +
      pendingHtml +
      '</div>';

    function go(nextView, nextDate) {
      location.href = planHref({ view: nextView || view, date: nextDate || selected });
    }

    body.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        go(btn.getAttribute('data-view'), selected);
      });
    });
    body.querySelectorAll('[data-date]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        go(view === 'maand' ? 'week' : view, btn.getAttribute('data-date'));
      });
    });
    body.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = btn.getAttribute('data-nav') === 'next' ? 1 : -1;
        if (view === 'maand') go(view, planAddMonths(selected, dir));
        else go(view, planAddDays(selected, dir * 7));
      });
    });
    var todayBtn = body.querySelector('[data-act="today"]');
    if (todayBtn) {
      todayBtn.addEventListener('click', function () {
        go(view, todayYmd);
      });
    }
    function openCreateSheet(customerId) {
      planOpenAppointmentSheet({
        data: data,
        selectedDate: selected,
        customerId: customerId || '',
        onSave: function (payload) {
          Demo.createAppointment(payload);
          location.href = planHref({ view: view, date: payload.date });
        }
      });
    }
    var createBtn = body.querySelector('[data-act="create"]');
    if (createBtn) {
      createBtn.addEventListener('click', function () {
        openCreateSheet(qs('customer') || '');
      });
    }
    if (qs('new') === '1' || qs('customer')) {
      openCreateSheet(qs('customer') || '');
    }
    wireNotify();
  }

  function renderPlanningDetail(body, data, id) {
    var a = Demo.findById(data.appointments, id);
    if (!a) {
      body.innerHTML = banner() + '<div class="eb-card"><p>Afspraak niet gevonden.</p></div>';
      wireNotify();
      return;
    }
    var bits = planProjectBits(data, a);
    var c = bits.customer;
    var o = bits.opportunity;
    var p = bits.project;
    var ymd = planApptYmd(a);
    var statusNl = planStatusNl(a.status);
    var durLabel = planDurationLabel(a);
    var actions = '';
    if (a.status === 'requested') {
      actions +=
        '<button type="button" class="eb-btn is-primary eb-req-btn-block" data-act="confirm">Afspraak bevestigen</button>';
    }
    if (a.status === 'requested' || a.status === 'confirmed') {
      actions +=
        '<div class="eb-actions eb-req-actions-row">' +
        '<button type="button" class="eb-btn" data-act="reschedule">Afspraak wijzigen</button>' +
        (a.status === 'confirmed'
          ? '<button type="button" class="eb-btn" data-act="complete">Afspraak afronden</button>'
          : '') +
        '</div>' +
        '<div class="eb-actions eb-req-actions-row">' +
        '<button type="button" class="eb-btn" data-act="cancel">Afspraak annuleren</button>' +
        '</div>';
    }

    var attachCount = 0;
    if (o && o.attachments) attachCount = Math.max(attachCount, Number(o.attachments) || 0);
    if (a.photos) attachCount = Math.max(attachCount, Number(a.photos) || 0);

    var contextHtml = '';
    if (o || p) {
      contextHtml =
        '<div class="eb-req-sec">' +
        '<p class="eb-req-label">Project</p>' +
        '<p class="eb-plan-context-title">' + esc(bits.projectTitle) + '</p>' +
        (o && o.summary
          ? '<p class="eb-copy eb-plan-context-copy">' + esc(o.summary) + '</p>'
          : '') +
        (o && o.preferredExecution
          ? '<p class="eb-req-field"><span>Gewenste uitvoering</span><strong>' + esc(o.preferredExecution) + '</strong></p>'
          : '') +
        (o && o.customerBudgetEur != null
          ? '<p class="eb-req-field"><span>Klantbudget</span><strong>' + esc(Demo.money(o.customerBudgetEur)) + '</strong></p>'
          : '') +
        (o && o.estimateEur != null
          ? '<p class="eb-req-field"><span>Geschatte projectwaarde</span><strong class="eb-plan-money">' + esc(Demo.money(o.estimateEur)) + '</strong></p>'
          : '') +
        (attachCount > 0
          ? '<p class="eb-plan-attach-line">Foto’s en documenten (' + esc(String(attachCount)) + ')</p>'
          : '') +
        (o
          ? '<p class="eb-plan-dossier-link"><a class="eb-text-link" href="' + href('/professionals/dashboard?id=' + o.id) + '">Volledige aanvraag →</a></p>'
          : '') +
        (p
          ? '<p class="eb-plan-dossier-link"><a class="eb-text-link" href="' + href('/professionals/projecten?id=' + p.id) + '">Projectdossier →</a></p>'
          : '') +
        '</div>';
    }

    body.innerHTML =
      banner() +
      '<div class="eb-plan-detail">' +
      '<p class="eb-back"><a href="' + href('/professionals/planning') + '">← Planning</a></p>' +
      '<section class="eb-card eb-plan-dossier">' +
      '<div class="eb-req-sec">' +
      '<div class="eb-row-between"><h2 class="eb-card-title">' + esc(a.title) + '</h2>' +
      statusChip(statusNl, a.status === 'requested' ? 'warn' : a.status === 'cancelled' ? '' : 'ok') +
      '</div>' +
      '<p class="eb-plan-when-detail">' +
      esc(planFormatFullDate(ymd)) +
      ' · ' +
      esc(a.time || '—') +
      (durLabel ? ' · ' + esc(durLabel) : '') +
      '</p>' +
      '</div>' +
      contextHtml +
      '<div class="eb-req-sec">' +
      '<p class="eb-req-label">Klant</p>' +
      '<p class="eb-req-customer"><a class="eb-text-link" href="' +
      href('/professionals/mijn-klanten?id=' + a.customerId) +
      '">' +
      esc(c.name || 'Onbekende klant') +
      '</a></p>' +
      (c.phone ? '<p class="eb-req-contact">' + esc(c.phone) + '</p>' : '') +
      (c.email ? '<p class="eb-req-contact">' + esc(c.email) + '</p>' : '') +
      '<div class="eb-actions eb-req-actions-row">' +
      '<button type="button" class="eb-btn" data-act="call"' + (c.phone ? '' : ' disabled') + '>Bellen</button>' +
      '<button type="button" class="eb-btn" data-act="mail"' + (c.email ? '' : ' disabled') + '>E-mail</button>' +
      '</div></div>' +
      '<div class="eb-req-sec">' +
      (c.address
        ? '<p class="eb-req-field"><span>Adres</span><strong>' + esc(c.address) + '</strong></p>' +
          '<button type="button" class="eb-text-link eb-plan-nav-link" data-act="maps">Open navigatie</button>'
        : '<p class="eb-meta">Geen werfadres beschikbaar.</p>') +
      '</div>' +
      '<div class="eb-req-sec">' +
      '<label class="eb-label" for="ebNote">Werfnota</label>' +
      '<textarea id="ebNote" class="eb-input" rows="3" placeholder="Observaties na plaatsbezoek…">' +
      esc(a.notes || '') +
      '</textarea>' +
      '<p class="eb-meta eb-plan-photo-meta">Foto’s (simulatie): <strong>' +
      esc(String(a.photos || 0)) +
      '</strong></p>' +
      '<div class="eb-actions eb-req-actions-row">' +
      '<button type="button" class="eb-btn" data-act="note">Bewaar nota</button>' +
      '<button type="button" class="eb-btn" data-act="photo">+ Foto (lokaal)</button>' +
      '</div></div>' +
      '<div class="eb-req-sec eb-req-sec-last">' +
      actions +
      '<p class="eb-hint eb-plan-hint">Simulatie: geen e-mails of klantmeldingen. Capaciteitsblokkades volgen de demodata.</p>' +
      '</div></section></div>';

    function bind(act, fn) {
      var el = body.querySelector('[data-act="' + act + '"]');
      if (el) el.addEventListener('click', fn);
    }
    bind('call', function () {
      toast(body, 'Simulatie: bellen is uitgeschakeld. In productie opent dit tel:' + (c.phone || ''));
    });
    bind('mail', function () {
      toast(body, 'Simulatie: e-mail is uitgeschakeld. In productie opent dit mailto:' + (c.email || ''));
    });
    bind('maps', function () {
      toast(body, 'Simulatie: navigatie niet geopend. In productie: kaarten voor “' + (c.address || '') + '”.');
    });
    bind('confirm', function () {
      planOpenConfirmDialog({
        title: 'Afspraak bevestigen',
        bodyHtml:
          '<p class="eb-copy"><strong>' +
          esc(a.title) +
          '</strong><br>' +
          esc(planFormatFullDate(ymd)) +
          ' · ' +
          esc(a.time || '—') +
          '<br>' +
          esc(c.name || 'Klant') +
          '</p><p class="eb-hint">De gevraagde afspraak wordt bevestigd. Er wordt geen e-mail naar de klant gestuurd in deze simulatie.</p>',
        confirmLabel: 'Bevestigen',
        onConfirm: function () {
          Demo.confirmAppointment(a.id);
          location.reload();
        }
      });
    });
    bind('reschedule', function () {
      planOpenAppointmentSheet({
        data: data,
        selectedDate: ymd,
        appointment: a,
        onSave: function (payload) {
          Demo.rescheduleAppointment(a.id, {
            date: payload.date,
            time: payload.time,
            endTime: payload.endTime,
            durationMinutes: payload.durationMinutes,
            title: payload.title,
            notes: payload.notes,
            opportunityId: payload.opportunityId,
            customerId: payload.customerId,
            projectTitle: payload.projectTitle,
            confirm: true
          });
          location.href = href('/professionals/planning?id=' + a.id);
        }
      });
    });
    bind('cancel', function () {
      planOpenConfirmDialog({
        title: 'Afspraak annuleren',
        danger: true,
        bodyHtml:
          '<p class="eb-copy"><strong>' +
          esc(a.title) +
          '</strong><br>' +
          esc(planFormatFullDate(ymd)) +
          ' · ' +
          esc(a.time || '—') +
          '<br>' +
          esc(c.name || 'Klant') +
          '</p><p class="eb-hint">De afspraak blijft in de historiek met status Geannuleerd. Het tijdslot komt opnieuw vrij.</p>',
        confirmLabel: 'Annuleren',
        cancelLabel: 'Terug',
        onConfirm: function () {
          Demo.cancelAppointment(a.id);
          location.href = href('/professionals/planning');
        }
      });
    });
    bind('complete', function () {
      planOpenConfirmDialog({
        title: 'Afspraak afronden',
        bodyHtml:
          '<p class="eb-copy"><strong>' +
          esc(a.title) +
          '</strong><br>' +
          esc(planFormatFullDate(ymd)) +
          ' · ' +
          esc(a.time || '—') +
          '<br>' +
          esc(c.name || 'Klant') +
          '</p><p class="eb-hint">Markeer deze afspraak als afgerond in de simulatie.</p>',
        confirmLabel: 'Afronden',
        onConfirm: function () {
          Demo.completeAppointment(a.id);
          location.reload();
        }
      });
    });
    bind('note', function () {
      Demo.addVisitNote(a.id, (document.getElementById('ebNote') || {}).value);
      toast(body, 'Werfnota bewaard in simulatie (geen cloud-upload).');
    });
    bind('photo', function () {
      Demo.addVisitPhoto(a.id);
      location.reload();
    });
    wireNotify();
  }

  /* ——— Klanten ——— */
  function custInitials(name) {
    var parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return '—';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function custChannelLabel(src) {
    if (src === 'elyan') return 'ELYAN';
    if (src === 'booking_link') return 'Boekingslink';
    if (src === 'phone') return 'Telefoon';
    if (src === 'own_network') return 'Eigen netwerk';
    if (src === 'website') return 'Website';
    if (src === 'referral') return 'Doorverwijzing';
    if (src === 'social') return 'Sociale media';
    if (src === 'other') return 'Overig';
    return sourceLabel(src);
  }

  function custAcquisitionLine(src) {
    return src === 'elyan' ? 'ELYAN' : 'Eigen klant';
  }

  function custVisible(c) {
    return c && c.status !== 'deleted';
  }

  function custStage(data, customerId) {
    var projects = data.projects.filter(function (p) {
      return p.customerId === customerId && p.status !== 'cancelled';
    });
    if (projects.length) return { label: 'Project', tone: 'project' };
    var quotes = data.quotes.filter(function (q) {
      return q.customerId === customerId && (q.status === 'sent' || q.status === 'accepted' || q.status === 'draft');
    });
    if (quotes.some(function (q) { return q.status === 'sent' || q.status === 'accepted'; })) {
      return { label: 'Offerte', tone: 'quote' };
    }
    if (quotes.length) return { label: 'Offerte', tone: 'quote' };
    var opps = data.opportunities.filter(function (o) {
      return o.customerId === customerId && o.status !== 'lost' && o.status !== 'cancelled';
    });
    if (opps.length) return { label: 'Aanvraag', tone: 'request' };
    return null;
  }

  /** Open dossier line for the Klanten directory (list only). */
  function custOpenDossier(data, customerId) {
    var i;
    for (i = 0; i < data.projects.length; i++) {
      var p = data.projects[i];
      if (p.customerId === customerId && p.status !== 'cancelled' && p.status !== 'completed') {
        return { kind: 'project', title: p.title || 'Lopend project' };
      }
    }
    for (i = 0; i < data.quotes.length; i++) {
      var q = data.quotes[i];
      if (q.customerId === customerId && (q.status === 'sent' || q.status === 'draft')) {
        return { kind: 'quote', title: q.title || 'Offerte' };
      }
    }
    for (i = 0; i < data.opportunities.length; i++) {
      var o = data.opportunities[i];
      if (o.customerId === customerId && o.status !== 'lost' && o.status !== 'cancelled' && o.status !== 'won') {
        return { kind: 'request', title: o.title || 'Aanvraag' };
      }
    }
    return null;
  }

  function custNeedsFollowUp(data, customerId) {
    if (
      data.appointments.some(function (a) {
        return a.customerId === customerId && a.status === 'requested';
      })
    ) {
      return true;
    }
    return data.quotes.some(function (q) {
      return q.customerId === customerId && q.status === 'sent' && !!q.followUpDue;
    });
  }

  function custLastTouchIso(data, c) {
    var best = c.createdAt || '';
    function consider(iso) {
      if (iso && String(iso) > String(best)) best = iso;
    }
    (c.activity || []).forEach(function (a) {
      consider(a.at);
    });
    (c.notes || []).forEach(function (n) {
      consider(n.at);
    });
    data.opportunities.forEach(function (o) {
      if (o.customerId !== c.id) return;
      consider(o.openedAt ? o.openedAt + 'T12:00:00' : '');
    });
    data.quotes.forEach(function (q) {
      if (q.customerId !== c.id) return;
      consider(q.sentAt ? q.sentAt + (String(q.sentAt).indexOf('T') >= 0 ? '' : 'T12:00:00') : '');
    });
    data.appointments.forEach(function (a) {
      if (a.customerId !== c.id) return;
      consider((a.date || '') + 'T' + (a.time || '09:00') + ':00');
    });
    return best;
  }

  function custFormatTouchShort(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
      d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
    }
    if (isNaN(d.getTime())) return '—';
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var diff = Math.round((today - day) / 86400000);
    if (diff === 0) return 'Vandaag';
    if (diff === 1) return 'Gisteren';
    if (diff > 1 && diff < 7) return diff + ' d. geleden';
    return d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' });
  }

  function custFormatWhen(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
      d = new Date(String(iso).slice(0, 10) + 'T12:00:00');
    }
    if (isNaN(d.getTime())) return String(iso);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var diff = Math.round((today - day) / 86400000);
    var time = d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });
    if (diff === 0) return 'Vandaag, ' + time;
    if (diff === 1) return 'Gisteren, ' + time;
    return d.toLocaleDateString('nl-BE', { day: 'numeric', month: 'short' }) + ', ' + time;
  }

  function custBuildActivity(data, c) {
    var items = [];
    (c.activity || []).forEach(function (a) {
      items.push({ at: a.at, kind: a.kind || 'event', title: a.text || 'Activiteit', detail: '' });
    });
    (c.notes || []).forEach(function (n) {
      items.push({
        at: n.at,
        kind: 'note',
        title: 'Notitie toegevoegd',
        detail: String(n.text || '').slice(0, 80)
      });
    });
    data.opportunities.forEach(function (o) {
      if (o.customerId !== c.id) return;
      items.push({
        at: o.openedAt ? o.openedAt + 'T12:00:00' : c.createdAt,
        kind: 'request',
        title: 'Aanvraag toegevoegd',
        detail: o.title || ''
      });
    });
    data.quotes.forEach(function (q) {
      if (q.customerId !== c.id || !q.sentAt) return;
      items.push({
        at: q.sentAt + (String(q.sentAt).indexOf('T') >= 0 ? '' : 'T12:00:00'),
        kind: 'quote',
        title: 'Offerte verstuurd',
        detail: q.title || Demo.money(q.amountEur)
      });
    });
    data.appointments.forEach(function (a) {
      if (a.customerId !== c.id) return;
      items.push({
        at: a.date + 'T' + (a.time || '09:00') + ':00',
        kind: 'appointment',
        title: a.status === 'requested' ? 'Afspraak aangevraagd' : 'Afspraak gepland',
        detail: (a.title || 'Afspraak') + (a.place ? ' · ' + a.place : '')
      });
    });
    items.sort(function (a, b) {
      return String(b.at || '').localeCompare(String(a.at || ''));
    });
    var seen = {};
    return items.filter(function (it) {
      var key = it.kind + '|' + it.title + '|' + String(it.at || '').slice(0, 16);
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function custCloseDlg() {
    var wrap = document.getElementById('ebDlgOverlay');
    if (wrap && wrap._ebDlgCleanup) wrap._ebDlgCleanup();
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    document.body.classList.remove('eb-dlg-open');
  }

  function custPinDlg(wrap) {
    if (!wrap) return;
    var vv = window.visualViewport;
    var layoutH = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!vv) {
      wrap.style.top = '0px';
      wrap.style.left = '0px';
      wrap.style.width = '100%';
      wrap.style.height = layoutH ? layoutH + 'px' : '100%';
      wrap.classList.remove('is-keyboard');
      return;
    }
    wrap.style.top = Math.round(vv.offsetTop) + 'px';
    wrap.style.left = Math.round(vv.offsetLeft) + 'px';
    wrap.style.width = Math.round(vv.width) + 'px';
    wrap.style.height = Math.round(vv.height) + 'px';
    wrap.classList.toggle('is-keyboard', vv.height < layoutH * 0.82);
  }

  function custOpenDlg(opts) {
    opts = opts || {};
    custCloseDlg();
    var wrap = document.createElement('div');
    wrap.id = 'ebDlgOverlay';
    wrap.className = 'eb-dlg-overlay';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<div class="eb-dlg-backdrop" data-dlg-dismiss="1"></div>' +
      '<div class="eb-dlg' +
      (opts.wide ? ' is-wide' : '') +
      (opts.danger ? ' is-danger' : '') +
      '" role="dialog" aria-modal="true" aria-labelledby="ebDlgTitle">' +
      '<div class="eb-dlg-head">' +
      '<div class="eb-dlg-titles">' +
      '<h2 id="ebDlgTitle">' +
      esc(opts.title || 'Dialoog') +
      '</h2>' +
      (opts.subtitle ? '<p class="eb-dlg-sub">' + esc(opts.subtitle) + '</p>' : '') +
      '</div>' +
      '<button type="button" class="eb-dlg-x" data-dlg-dismiss="1" aria-label="Sluiten">×</button>' +
      '</div>' +
      '<div class="eb-dlg-body">' +
      (opts.bodyHtml || '') +
      '</div>' +
      (opts.hideActions
        ? ''
        : '<div class="eb-dlg-actions">' +
          (opts.confirmLabel
            ? '<button type="button" class="eb-dlg-primary' +
              (opts.danger ? ' is-danger' : '') +
              '" data-dlg-confirm="1">' +
              esc(opts.confirmLabel) +
              '</button>'
            : '') +
          '<button type="button" class="eb-dlg-cancel" data-dlg-dismiss="1">' +
          esc(opts.cancelLabel || 'Annuleren') +
          '</button>' +
          '</div>') +
      '</div>';
    document.body.appendChild(wrap);
    document.body.classList.add('eb-dlg-open');
    custPinDlg(wrap);
    var onVp = function () {
      custPinDlg(wrap);
    };
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onVp);
      window.visualViewport.addEventListener('scroll', onVp);
    }
    window.addEventListener('resize', onVp);
    wrap.addEventListener('focusin', function (ev) {
      var t = ev.target;
      if (!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA' && t.tagName !== 'SELECT')) return;
      setTimeout(function () {
        custPinDlg(wrap);
      }, 50);
      setTimeout(function () {
        custPinDlg(wrap);
      }, 300);
    });
    wrap._ebDlgCleanup = function () {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', onVp);
        window.visualViewport.removeEventListener('scroll', onVp);
      }
      window.removeEventListener('resize', onVp);
    };
    wrap.querySelectorAll('[data-dlg-dismiss]').forEach(function (node) {
      node.addEventListener('click', function () {
        custCloseDlg();
        if (typeof opts.onCancel === 'function') opts.onCancel();
      });
    });
    var ok = wrap.querySelector('[data-dlg-confirm]');
    if (ok) {
      ok.addEventListener('click', function () {
        if (typeof opts.onConfirm === 'function') {
          var keep = opts.onConfirm(wrap);
          if (keep === false) return;
        }
        custCloseDlg();
      });
    }
    wrap.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        custCloseDlg();
      }
    });
    setTimeout(function () {
      var focusable = wrap.querySelector('input, textarea, select, button.eb-dlg-primary, button.eb-dlg-x');
      if (focusable) {
        try {
          focusable.focus({ preventScroll: true });
        } catch (e) {
          focusable.focus();
        }
      }
    }, 30);
    return wrap;
  }

  function custSourceOptions(selected) {
    var opts = [
      ['phone', 'Telefoon'],
      ['booking_link', 'Boekingslink'],
      ['elyan', 'ELYAN'],
      ['own_network', 'Eigen netwerk'],
      ['website', 'Website'],
      ['referral', 'Doorverwijzing'],
      ['social', 'Sociale media'],
      ['other', 'Overig']
    ];
    return opts
      .map(function (o) {
        return (
          '<option value="' +
          esc(o[0]) +
          '"' +
          (o[0] === selected ? ' selected' : '') +
          '>' +
          esc(o[1]) +
          '</option>'
        );
      })
      .join('');
  }

  function custFormFields(c) {
    c = c || {};
    return (
      '<label class="eb-dlg-label" for="ebCustName">Naam <span aria-hidden="true">*</span></label>' +
      '<input class="eb-dlg-field" id="ebCustName" name="name" autocomplete="name" required value="' +
      esc(c.name || '') +
      '" placeholder="Voor- en achternaam">' +
      '<label class="eb-dlg-label" for="ebCustPhone">Telefoon</label>' +
      '<input class="eb-dlg-field" id="ebCustPhone" name="phone" type="tel" autocomplete="tel" value="' +
      esc(c.phone || '') +
      '" placeholder="bv. +32 …">' +
      '<label class="eb-dlg-label" for="ebCustEmail">E-mail</label>' +
      '<input class="eb-dlg-field" id="ebCustEmail" name="email" type="email" autocomplete="email" value="' +
      esc(c.email || '') +
      '" placeholder="naam@voorbeeld.be">' +
      '<label class="eb-dlg-label" for="ebCustAddress">Adres</label>' +
      '<input class="eb-dlg-field" id="ebCustAddress" name="address" autocomplete="street-address" value="' +
      esc(c.address || '') +
      '" placeholder="Straat en nummer">' +
      '<label class="eb-dlg-label" for="ebCustCity">Gemeente</label>' +
      '<input class="eb-dlg-field" id="ebCustCity" name="city" autocomplete="address-level2" value="' +
      esc(c.city || '') +
      '" placeholder="Gemeente">' +
      '<label class="eb-dlg-label" for="ebCustSource">Herkomst</label>' +
      '<select class="eb-dlg-field is-select" id="ebCustSource" name="source">' +
      custSourceOptions(c.source || 'phone') +
      '</select>' +
      '<p class="eb-dlg-err" id="ebCustFormErr" hidden>Naam is verplicht.</p>'
    );
  }

  function custReadForm(wrap) {
    return {
      name: (wrap.querySelector('#ebCustName') || {}).value || '',
      phone: (wrap.querySelector('#ebCustPhone') || {}).value || '',
      email: (wrap.querySelector('#ebCustEmail') || {}).value || '',
      address: (wrap.querySelector('#ebCustAddress') || {}).value || '',
      city: (wrap.querySelector('#ebCustCity') || {}).value || '',
      source: (wrap.querySelector('#ebCustSource') || {}).value || 'phone'
    };
  }

  function custOpenEditor(existing, onDone) {
    var editing = !!existing;
    custOpenDlg({
      title: editing ? 'Klant bewerken' : 'Nieuwe klant',
      subtitle: editing
        ? 'Pas contactgegevens aan. Gekoppelde dossiers blijven behouden.'
        : 'Voeg een klant toe vanuit eender welk acquisitiekanaal.',
      wide: true,
      confirmLabel: editing ? 'Opslaan' : 'Klant bewaren',
      bodyHtml: '<form id="ebCustForm" class="eb-dlg-form" novalidate>' + custFormFields(existing) + '</form>',
      onConfirm: function (wrap) {
        var payload = custReadForm(wrap);
        var err = wrap.querySelector('#ebCustFormErr');
        if (!String(payload.name || '').trim()) {
          if (err) err.hidden = false;
          return false;
        }
        if (err) err.hidden = true;
        if (editing) {
          Demo.updateCustomer(existing.id, payload);
          if (typeof onDone === 'function') onDone(existing.id);
        } else {
          var created = Demo.addCustomer(payload);
          if (typeof onDone === 'function') onDone(created);
        }
        return true;
      }
    });
  }

  function renderKlanten() {
    var data = Demo.load();
    var id = qs('id');
    var filter = qs('filter') || 'active';
    if (filter !== 'all' && filter !== 'archived') filter = 'active';

    if (id) {
      var bodyDetail = mount('klanten', 'Klant', 'Dossier en opvolging.');
      var pageHead = root.querySelector('.eb-page-head');
      if (pageHead) pageHead.hidden = true;
      var c = Demo.findById(data.customers, id);
      if (!c || c.status === 'deleted') {
        bodyDetail.innerHTML =
          banner() +
          '<div class="eb-card"><p>Klant niet gevonden of verwijderd.</p>' +
          '<a class="eb-btn" href="' +
          href('/professionals/mijn-klanten') +
          '">Terug naar klanten</a></div>';
        wireNotify();
        return;
      }
      var opps = data.opportunities.filter(function (o) {
        return o.customerId === id;
      });
      var quotes = data.quotes.filter(function (qItem) {
        return qItem.customerId === id;
      });
      var projects = data.projects.filter(function (p) {
        return p.customerId === id;
      });
      var todayYmd = planTodayYmd();
      var upcomingAppts = planSortByTime(
        data.appointments.filter(function (a) {
          if (!a || a.customerId !== id || a.status === 'cancelled') return false;
          var ymd = planApptYmd(a);
          return ymd >= todayYmd || a.status === 'requested';
        })
      ).sort(function (a, b) {
        var da = planApptYmd(a) + (a.time || '');
        var db = planApptYmd(b) + (b.time || '');
        return da < db ? -1 : da > db ? 1 : 0;
      });
      var activity = custBuildActivity(data, c);
      var showAllActivity = qs('activity') === 'all';
      var activityView = showAllActivity ? activity : activity.slice(0, 4);
      var primaryOpp = opps[0] || null;
      var notes = c.notes || [];

      function openCustAppointmentSheet() {
        planOpenAppointmentSheet({
          data: data,
          customerId: id,
          selectedDate: todayYmd,
          onSave: function (payload) {
            Demo.createAppointment(payload);
            reloadDetail();
          }
        });
      }

      function scrollToCustAppointments() {
        var section = document.getElementById('ebCustAppts');
        if (!section) return false;
        try {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (e) {
          section.scrollIntoView(true);
        }
        return true;
      }

      /** Quick “Afspraak”: scroll to existing appointments, otherwise open create dialog. */
      function onCustQuickAppt() {
        if (upcomingAppts.length) {
          scrollToCustAppointments();
          return;
        }
        openCustAppointmentSheet();
      }

      function dossierRow(title, meta, link, badgeHtml) {
        var inner =
          '<span class="eb-cust-dossier-copy"><strong>' +
          esc(title) +
          '</strong><small>' +
          esc(meta) +
          '</small></span>' +
          (badgeHtml || '') +
          '<span class="eb-day-go" aria-hidden="true">' +
          Shell.icon('chevron') +
          '</span>';
        if (!link) return '<div class="eb-cust-dossier-row is-static">' + inner + '</div>';
        return '<a class="eb-cust-dossier-row" href="' + href(link) + '">' + inner + '</a>';
      }

      var apptsBlock =
        '<section class="eb-cust-panel" id="ebCustAppts">' +
        '<div class="eb-cust-panel-head"><h2>Afspraken</h2>' +
        '<button type="button" class="eb-cust-inline" id="ebCustPlanAppt">Afspraak inplannen</button></div>' +
        (upcomingAppts.length
          ? '<div class="eb-cust-appts">' +
            upcomingAppts
              .map(function (a) {
                var ymd = planApptYmd(a);
                return (
                  '<a class="eb-cust-appt-row" href="' +
                  href('/professionals/planning?id=' + a.id) +
                  '">' +
                  '<span class="eb-cust-appt-copy"><strong>' +
                  esc(a.title || 'Afspraak') +
                  '</strong><small>' +
                  esc(planFormatFullDate(ymd) + (a.time ? ' · ' + a.time : '')) +
                  '</small></span>' +
                  '<span class="eb-cust-badge is-' +
                  (a.status === 'confirmed' ? 'project' : a.status === 'requested' ? 'request' : 'quote') +
                  '">' +
                  esc(planStatusNl(a.status)) +
                  '</span>' +
                  '<span class="eb-day-go" aria-hidden="true">' +
                  Shell.icon('chevron') +
                  '</span></a>'
                );
              })
              .join('') +
            '</div>'
          : '<p class="eb-cust-empty">Geen geplande afspraken</p>' +
            '<button type="button" class="eb-cust-plan-cta" id="ebCustPlanApptEmpty">Afspraak inplannen</button>') +
        '</section>';

      bodyDetail.innerHTML =
        banner() +
        '<div class="eb-cust-detail-top">' +
        '<a class="eb-cust-back" href="' +
        href('/professionals/mijn-klanten') +
        '">← Alle klanten</a>' +
        '<button type="button" class="eb-cust-more" id="ebCustMore" aria-haspopup="menu" aria-expanded="false" aria-label="Meer acties">⋯</button>' +
        '</div>' +
        '<div class="eb-cust-menu" id="ebCustMenu" hidden role="menu">' +
        '<button type="button" role="menuitem" data-cust-act="edit">Bewerken</button>' +
        (c.status === 'archived'
          ? '<button type="button" role="menuitem" data-cust-act="restore">Herstellen</button>'
          : '<button type="button" role="menuitem" data-cust-act="archive">Archiveren</button>') +
        '<button type="button" role="menuitem" class="is-danger" data-cust-act="delete">Verwijderen</button>' +
        '</div>' +
        '<header class="eb-cust-hero">' +
        '<span class="eb-cust-avatar is-lg" aria-hidden="true">' +
        esc(custInitials(c.name)) +
        '</span>' +
        '<div class="eb-cust-hero-copy">' +
        '<h1>' +
        esc(c.name) +
        '</h1>' +
        '<p>' +
        esc([c.city, custAcquisitionLine(c.source)].filter(Boolean).join(' · ')) +
        (c.status === 'archived' ? ' · Gearchiveerd' : '') +
        '</p>' +
        '</div></header>' +
        '<div class="eb-cust-quick">' +
        (c.phone
          ? '<a class="eb-cust-quick-btn" href="tel:' + esc(c.phone.replace(/\s+/g, '')) + '">Bellen</a>'
          : '<button type="button" class="eb-cust-quick-btn" disabled>Bellen</button>') +
        (c.email
          ? '<a class="eb-cust-quick-btn" href="mailto:' + esc(c.email) + '">E-mail</a>'
          : '<button type="button" class="eb-cust-quick-btn" disabled>E-mail</button>') +
        '<button type="button" class="eb-cust-quick-btn" id="ebCustQuickAppt">Afspraak</button>' +
        '</div>' +
        '<section class="eb-cust-panel">' +
        '<div class="eb-cust-panel-head"><h2>Contactgegevens</h2>' +
        '<button type="button" class="eb-cust-inline" id="ebCustEditContact">Bewerken</button></div>' +
        '<div class="eb-cust-contact">' +
        '<div><span>Adres</span><strong>' +
        esc(c.address || '—') +
        '</strong></div>' +
        '<div><span>Telefoon</span><strong>' +
        esc(c.phone || '—') +
        '</strong></div>' +
        '<div><span>E-mail</span><strong>' +
        esc(c.email || '—') +
        '</strong></div>' +
        '<div><span>Herkomst</span><strong>' +
        esc(custChannelLabel(c.source)) +
        '</strong></div>' +
        '</div></section>' +
        '<div class="eb-cust-metrics" aria-label="Gekoppelde dossiers">' +
        '<div><strong>' +
        esc(String(opps.length)) +
        '</strong><span>Aanvragen</span></div>' +
        '<div><strong>' +
        esc(String(quotes.length)) +
        '</strong><span>Offertes</span></div>' +
        '<div><strong>' +
        esc(String(projects.length)) +
        '</strong><span>Projecten</span></div>' +
        '</div>' +
        apptsBlock +
        '<section class="eb-cust-panel eb-cust-panel-flush">' +
        dossierRow(
          'Aanvragen',
          primaryOpp ? primaryOpp.title : 'Geen aanvragen',
          primaryOpp ? '/professionals/dashboard?id=' + primaryOpp.id : '/professionals/dashboard',
          primaryOpp && primaryOpp.status === 'new'
            ? '<span class="eb-cust-badge is-request">Nieuw</span>'
            : ''
        ) +
        dossierRow(
          'Offertes',
          quotes.length ? quotes[0].title + ' · ' + Demo.money(quotes[0].amountEur) : 'Geen offertes',
          quotes[0] ? '/professionals/offertes?id=' + quotes[0].id : '/professionals/offertes'
        ) +
        dossierRow(
          'Projecten',
          projects.length ? projects[0].title : 'Geen projecten',
          projects[0] ? '/professionals/projecten?id=' + projects[0].id : '/professionals/projecten'
        ) +
        '</section>' +
        '<section class="eb-cust-panel">' +
        '<div class="eb-cust-panel-head"><h2>Notities</h2>' +
        '<button type="button" class="eb-cust-inline" id="ebCustAddNote">+ Toevoegen</button></div>' +
        (notes.length
          ? '<ul class="eb-cust-notes">' +
            notes
              .map(function (n) {
                return (
                  '<li><p>' +
                  esc(n.text) +
                  '</p><time>' +
                  esc(custFormatWhen(n.at)) +
                  '</time></li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="eb-cust-empty">Nog geen notities</p>') +
        '</section>' +
        '<section class="eb-cust-panel">' +
        '<div class="eb-cust-panel-head"><h2>Activiteit</h2>' +
        (activity.length > 4
          ? '<a class="eb-cust-inline" href="' +
            href(
              '/professionals/mijn-klanten?id=' +
                id +
                (showAllActivity ? '' : '&activity=all')
            ) +
            '">' +
            (showAllActivity ? 'Toon minder' : 'Toon alles') +
            '</a>'
          : '') +
        '</div>' +
        (activityView.length
          ? '<ol class="eb-cust-activity">' +
            activityView
              .map(function (ev) {
                return (
                  '<li class="is-' +
                  esc(ev.kind) +
                  '"><strong>' +
                  esc(ev.title) +
                  '</strong>' +
                  (ev.detail ? '<span>' + esc(ev.detail) + '</span>' : '') +
                  '<time>' +
                  esc(custFormatWhen(ev.at)) +
                  '</time></li>'
                );
              })
              .join('') +
            '</ol>'
          : '<p class="eb-cust-empty">Nog geen activiteit</p>') +
        '</section>';

      function reloadDetail() {
        var next = href('/professionals/mijn-klanten?id=' + id);
        try {
          var target = new URL(next, location.origin);
          var sameId = new URLSearchParams(location.search).get('id') === target.searchParams.get('id');
          if (location.pathname === target.pathname && sameId) {
            location.reload();
            return;
          }
        } catch (e) {
          /* fall through */
        }
        location.href = next;
      }

      var moreBtn = document.getElementById('ebCustMore');
      var menu = document.getElementById('ebCustMenu');
      if (moreBtn && menu) {
        moreBtn.addEventListener('click', function () {
          var open = menu.hidden;
          menu.hidden = !open;
          moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.addEventListener('click', function (ev) {
          if (!menu.hidden && !menu.contains(ev.target) && ev.target !== moreBtn) {
            menu.hidden = true;
            moreBtn.setAttribute('aria-expanded', 'false');
          }
        });
        menu.querySelectorAll('[data-cust-act]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            menu.hidden = true;
            var act = btn.getAttribute('data-cust-act');
            if (act === 'edit') {
              custOpenEditor(c, reloadDetail);
              return;
            }
            if (act === 'archive') {
              custOpenDlg({
                title: 'Klant archiveren?',
                subtitle: 'Het dossier verdwijnt uit Actief. Gekoppelde aanvragen, offertes en projecten blijven bewaard.',
                confirmLabel: 'Archiveren',
                onConfirm: function () {
                  Demo.archiveCustomer(id);
                  location.href = href('/professionals/mijn-klanten?filter=archived');
                }
              });
              return;
            }
            if (act === 'restore') {
              custOpenDlg({
                title: 'Klant herstellen?',
                subtitle: 'De klant verschijnt opnieuw onder Actief.',
                confirmLabel: 'Herstellen',
                onConfirm: function () {
                  Demo.restoreCustomer(id);
                  location.href = href('/professionals/mijn-klanten?id=' + id);
                }
              });
              return;
            }
            if (act === 'delete') {
              custOpenDlg({
                title: 'Klant verwijderen?',
                subtitle:
                  'De klant verdwijnt uit uw lijst. Aanvragen, offertes, projecten en afspraken blijven bewaard en worden niet vernietigd.',
                confirmLabel: 'Verwijderen',
                danger: true,
                onConfirm: function () {
                  Demo.softDeleteCustomer(id);
                  location.href = href('/professionals/mijn-klanten');
                }
              });
            }
          });
        });
      }
      var editContact = document.getElementById('ebCustEditContact');
      if (editContact) {
        editContact.addEventListener('click', function () {
          custOpenEditor(c, reloadDetail);
        });
      }
      var quickAppt = document.getElementById('ebCustQuickAppt');
      if (quickAppt) quickAppt.addEventListener('click', onCustQuickAppt);
      var planAppt = document.getElementById('ebCustPlanAppt');
      if (planAppt) planAppt.addEventListener('click', openCustAppointmentSheet);
      var planApptEmpty = document.getElementById('ebCustPlanApptEmpty');
      if (planApptEmpty) planApptEmpty.addEventListener('click', openCustAppointmentSheet);
      var addNote = document.getElementById('ebCustAddNote');
      if (addNote) {
        addNote.addEventListener('click', function () {
          custOpenDlg({
            title: 'Notitie toevoegen',
            subtitle: 'Interne notitie, niet zichtbaar voor de klant.',
            confirmLabel: 'Bewaren',
            bodyHtml:
              '<label class="eb-dlg-label" for="ebCustNoteText">Notitie</label>' +
              '<textarea class="eb-dlg-field eb-dlg-note" id="ebCustNoteText" rows="4" maxlength="500" placeholder="Schrijf een interne notitie…"></textarea>' +
              '<p class="eb-dlg-err" id="ebCustNoteErr" hidden>Vul een notitie in.</p>',
            onConfirm: function (wrap) {
              var text = ((wrap.querySelector('#ebCustNoteText') || {}).value || '').trim();
              var err = wrap.querySelector('#ebCustNoteErr');
              if (!text) {
                if (err) err.hidden = false;
                return false;
              }
              Demo.addCustomerNote(id, text);
              reloadDetail();
              return true;
            }
          });
        });
      }
      wireNotify();
      return;
    }

    var body = mount('klanten', 'Klanten', 'Klantendossiers en opvolging.');
    var head = root.querySelector('.eb-page-head');
    if (head) head.hidden = true;

    var sort = qs('sort') === 'recent' ? 'recent' : 'name';
    var all = data.customers.filter(custVisible);
    var counts = {
      all: all.length,
      active: all.filter(function (c) {
        return c.status !== 'archived';
      }).length,
      archived: all.filter(function (c) {
        return c.status === 'archived';
      }).length
    };
    var list = all.filter(function (c) {
      if (filter === 'active' && c.status === 'archived') return false;
      if (filter === 'archived' && c.status !== 'archived') return false;
      return true;
    });
    list.sort(function (a, b) {
      if (sort === 'recent') {
        var ta = custLastTouchIso(data, a);
        var tb = custLastTouchIso(data, b);
        if (ta !== tb) return String(tb).localeCompare(String(ta));
      }
      return String(a.name || '').localeCompare(String(b.name || ''), 'nl', { sensitivity: 'base' });
    });

    function filterHref(key) {
      var path = '/professionals/mijn-klanten?filter=' + encodeURIComponent(key);
      if (sort === 'recent') path += '&sort=recent';
      return path;
    }

    function sortHref(key) {
      var path = '/professionals/mijn-klanten?filter=' + encodeURIComponent(filter);
      if (key === 'recent') path += '&sort=recent';
      return path;
    }

    var rows = list
      .map(function (c) {
        var touch = custLastTouchIso(data, c);
        var contact = c.phone || c.email || custChannelLabel(c.source);
        var metaBits = [c.city || '', contact];
        if (c.status === 'archived') metaBits.push('Gearchiveerd');
        var meta = metaBits.filter(Boolean).join(' · ');
        var hay = [c.name, c.city, c.email, c.phone, custChannelLabel(c.source)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return (
          '<a class="eb-cust-row' +
          (c.status === 'archived' ? ' is-archived' : '') +
          '" href="' +
          href('/professionals/mijn-klanten?id=' + c.id) +
          '" data-hay="' +
          esc(hay) +
          '">' +
          '<span class="eb-cust-mark" aria-hidden="true">' +
          esc(custInitials(c.name)) +
          '</span>' +
          '<span class="eb-cust-row-main">' +
          '<strong>' +
          esc(c.name) +
          '</strong>' +
          '<small class="eb-cust-row-meta">' +
          esc(meta || '—') +
          '</small>' +
          '</span>' +
          '<time class="eb-cust-touch" datetime="' +
          esc(String(touch || '').slice(0, 10)) +
          '">' +
          esc(custFormatTouchShort(touch)) +
          '</time>' +
          '<span class="eb-day-go" aria-hidden="true">' +
          Shell.icon('chevron') +
          '</span></a>'
        );
      })
      .join('');

    body.innerHTML =
      banner() +
      '<div class="eb-cust-dir-page">' +
      '<header class="eb-cust-dir-headbar">' +
      '<div class="eb-cust-dir-copy">' +
      '<p class="eb-cust-dir-kicker">' +
      esc(Demo.COMPANY) +
      '</p>' +
      '<h1>Klanten</h1>' +
      '<p class="eb-cust-dir-sub">Uw klantenbestand: ' +
      esc(String(counts.active)) +
      ' actief</p>' +
      '</div>' +
      '<button type="button" class="eb-cust-add" id="ebAddCustomer">+ Klant</button>' +
      '</header>' +
      '<div class="eb-cust-controls">' +
      '<label class="eb-cust-search">' +
      '<span class="eb-cust-search-ico" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 3.5 3.5"/></svg>' +
      '</span>' +
      '<input class="eb-cust-search-input" id="ebCustSearch" type="search" enterkeyhint="search" autocomplete="off" inputmode="search" placeholder="Zoek op naam, gemeente, telefoon of e-mail…" aria-label="Zoek klanten">' +
      '</label>' +
      '<div class="eb-cust-controls-row">' +
      '<div class="eb-cust-tabs" role="tablist" aria-label="Klantfilters">' +
      '<a class="eb-cust-tab' +
      (filter === 'active' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('active')) +
      '" role="tab" aria-selected="' +
      (filter === 'active' ? 'true' : 'false') +
      '">Actief</a>' +
      '<a class="eb-cust-tab' +
      (filter === 'all' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('all')) +
      '" role="tab" aria-selected="' +
      (filter === 'all' ? 'true' : 'false') +
      '">Alle</a>' +
      '<a class="eb-cust-tab' +
      (filter === 'archived' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('archived')) +
      '" role="tab" aria-selected="' +
      (filter === 'archived' ? 'true' : 'false') +
      '">Archief</a>' +
      '</div>' +
      '<label class="eb-cust-sort">' +
      '<select id="ebCustSort" aria-label="Sorteer klanten">' +
      '<option value="name"' +
      (sort === 'name' ? ' selected' : '') +
      '>Naam A–Z</option>' +
      '<option value="recent"' +
      (sort === 'recent' ? ' selected' : '') +
      '>Recent</option>' +
      '</select>' +
      '</label>' +
      '</div>' +
      '</div>' +
      '<section class="eb-cust-dir" aria-label="Klantenlijst">' +
      '<div class="eb-cust-list" id="ebCustList">' +
      (rows || '<p class="eb-cust-empty">Geen klanten voor deze filter.</p>') +
      '</div>' +
      '<p class="eb-cust-dir-foot" id="ebCustFoot">' +
      esc(String(list.length)) +
      (list.length === 1 ? ' klant' : ' klanten') +
      '</p>' +
      '</section>' +
      '</div>';

    var addBtn = document.getElementById('ebAddCustomer');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        custOpenEditor(null, function (createdId) {
          location.href = href('/professionals/mijn-klanten?id=' + createdId);
        });
      });
    }
    var sortSel = document.getElementById('ebCustSort');
    if (sortSel) {
      sortSel.addEventListener('change', function () {
        location.href = href(sortHref(sortSel.value === 'recent' ? 'recent' : 'name'));
      });
    }
    var searchInput = document.getElementById('ebCustSearch');
    var listHost = document.getElementById('ebCustList');
    var foot = document.getElementById('ebCustFoot');
    if (searchInput && listHost) {
      searchInput.addEventListener('input', function () {
        var val = String(searchInput.value || '')
          .trim()
          .toLowerCase();
        var visible = 0;
        listHost.querySelectorAll('.eb-cust-row').forEach(function (row) {
          var hay = row.getAttribute('data-hay') || '';
          var show = !val || hay.indexOf(val) >= 0;
          row.hidden = !show;
          if (show) visible += 1;
        });
        var empty = listHost.querySelector('.eb-cust-empty');
        if (!visible) {
          if (!empty) {
            empty = document.createElement('p');
            empty.className = 'eb-cust-empty';
            empty.setAttribute('data-search-empty', '1');
            empty.textContent = 'Geen klanten voor deze zoekopdracht.';
            listHost.appendChild(empty);
          }
          empty.hidden = false;
        } else if (empty) {
          empty.hidden = true;
        }
        if (foot) {
          foot.textContent =
            visible + (visible === 1 ? ' klant' : ' klanten') + (val ? ' gevonden' : '');
        }
      });
    }
    wireNotify();
  }

  /* ——— Offertes ——— */
  function renderOffertes() {
    var data = Demo.load();
    var id = qs('id');
    var body = mount('meer', 'Offertes', 'Commerciële opvolging, niet hetzelfde als potentiële omzet.', 'Offertes');
    if (id) {
      var q = Demo.findById(data.quotes, id);
      if (!q) {
        body.innerHTML = banner() + '<div class="eb-card"><p>Offerte niet gevonden.</p></div>';
        return;
      }
      body.innerHTML =
        banner() +
        '<p class="eb-back"><a href="' + href('/professionals/offertes') + '">← Offertes</a></p>' +
        '<section class="eb-card">' +
        '<div class="eb-row-between"><h2 class="eb-card-title">' + esc(q.title) + '</h2>' + statusChip(q.status) + '</div>' +
        '<p class="eb-value">' + esc(Demo.money(q.amountEur)) + '</p>' +
        '<p class="eb-meta">Klant: ' + esc(Demo.customerName(data, q.customerId)) + '</p>' +
        '<div class="eb-actions">' +
        (q.status === 'sent' ? '<button type="button" class="eb-btn" data-act="follow">Markeer opgevolgd</button><button type="button" class="eb-btn is-primary" data-act="accept">Accepteer → project</button>' : '') +
        (q.status === 'accepted' ? '<a class="eb-btn is-primary" href="' + href('/professionals/projecten') + '">Naar projecten</a>' : '') +
        '</div>' +
        '<p class="eb-hint">Acceptatie maakt een project in deze simulatie. Er wordt geen echte offerte-e-mail gestuurd.</p>' +
        '</section>';
      var follow = body.querySelector('[data-act="follow"]');
      var accept = body.querySelector('[data-act="accept"]');
      if (follow) follow.addEventListener('click', function () { Demo.followUpQuote(q.id); location.reload(); });
      if (accept) accept.addEventListener('click', function () {
        Demo.acceptQuote(q.id);
        location.href = href('/professionals/projecten');
      });
      wireNotify();
      return;
    }
    var rows = data.quotes.map(function (q) {
      return (
        '<a class="eb-list-row" href="' + href('/professionals/offertes?id=' + q.id) + '">' +
        '<span class="eb-list-main"><strong>' + esc(q.title) + '</strong><small>' + esc(Demo.money(q.amountEur)) + ' · ' + esc(q.status) + (q.followUpDue ? ' · opvolging' : '') + '</small></span>' +
        '<span class="eb-day-go" aria-hidden="true">' + Shell.icon('chevron') + '</span></a>'
      );
    }).join('');
    body.innerHTML = banner() + '<section class="eb-card eb-card-flush">' + rows + '</section>';
    wireNotify();
  }

  /* ——— Projecten ——— */
  function projStatusNl(status) {
    if (status === 'planned') return { label: 'Gepland', tone: 'muted' };
    if (status === 'active') return { label: 'Lopend', tone: 'olive' };
    if (status === 'completed') return { label: 'Afgerond', tone: 'done' };
    if (status === 'archived') return { label: 'Archief', tone: 'muted' };
    if (status === 'cancelled') return { label: 'Geannuleerd', tone: 'muted' };
    return { label: status || '—', tone: 'muted' };
  }

  function projVisible(p) {
    return p && p.status !== 'deleted';
  }

  function projBucket(p) {
    if (!p || p.status === 'deleted') return 'gone';
    if (p.status === 'archived') return 'archived';
    if (p.status === 'completed') return 'done';
    if (p.status === 'planned') return 'planned';
    return 'active';
  }

  var PROJ_MONTHS_SHORT = [
    'jan',
    'feb',
    'mrt',
    'apr',
    'mei',
    'jun',
    'jul',
    'aug',
    'sep',
    'okt',
    'nov',
    'dec'
  ];

  function projFormatDayMonth(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '';
    var d = planParseYmd(ymd);
    return d.getDate() + ' ' + PROJ_MONTHS_SHORT[d.getMonth()];
  }

  function projFormatFull(ymd) {
    if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '—';
    return planFormatFullDate(ymd);
  }

  function projExecutionLine(p) {
    var start = p.startDate || '';
    var end = p.endDate || '';
    if (start && end) {
      var sameMonth = start.slice(0, 7) === end.slice(0, 7);
      if (start === end) return 'Uitvoering: ' + projFormatDayMonth(start) + ' ' + start.slice(0, 4);
      if (sameMonth) {
        return (
          'Uitvoering: ' +
          Number(start.slice(8, 10)) +
          ' – ' +
          Number(end.slice(8, 10)) +
          ' ' +
          PROJ_MONTHS_SHORT[Number(start.slice(5, 7)) - 1] +
          ' ' +
          start.slice(0, 4)
        );
      }
      return (
        'Uitvoering: ' +
        projFormatDayMonth(start) +
        ' – ' +
        projFormatDayMonth(end) +
        ' ' +
        end.slice(0, 4)
      );
    }
    if (start) return 'Start: ' + projFormatDayMonth(start) + ' ' + start.slice(0, 4);
    if (end) return 'Oplevering: ' + projFormatDayMonth(end) + ' ' + end.slice(0, 4);
    return 'Geen uitvoeringsdata';
  }

  function projReload(id, filter) {
    if (id) {
      location.href = href('/professionals/projecten?id=' + encodeURIComponent(id));
      return;
    }
    var path = '/professionals/projecten';
    if (filter && filter !== 'active') path += '?filter=' + encodeURIComponent(filter);
    location.href = href(path);
  }

  function projForceReloadDetail(id) {
    var next = href('/professionals/projecten?id=' + encodeURIComponent(id));
    try {
      var target = new URL(next, location.origin);
      var sameId = new URLSearchParams(location.search).get('id') === target.searchParams.get('id');
      if (location.pathname === target.pathname && sameId) {
        location.reload();
        return;
      }
    } catch (e) {
      /* fall through */
    }
    location.href = next;
  }

  function projOpenEditor(existing, onDone) {
    var data = Demo.load();
    var customers = (data.customers || []).filter(custVisible).filter(function (c) {
      return c.status !== 'archived';
    });
    var isEdit = !!(existing && existing.id);
    var custOpts =
      '<option value="">Selecteer klant…</option>' +
      customers
        .map(function (c) {
          return (
            '<option value="' +
            esc(c.id) +
            '"' +
            (existing && existing.customerId === c.id ? ' selected' : '') +
            '>' +
            esc(c.name) +
            (c.city ? ' · ' + esc(c.city) : '') +
            '</option>'
          );
        })
        .join('');

    custOpenDlg({
      title: isEdit ? 'Project bewerken' : 'Nieuw project',
      subtitle: isEdit
        ? 'Pas de projectgegevens aan.'
        : 'Voeg een project toe, ook als het buiten ELYAN werd verworven.',
      confirmLabel: isEdit ? 'Bewaren' : 'Project aanmaken',
      wide: true,
      bodyHtml:
        '<form id="ebProjForm" class="eb-dlg-form" novalidate>' +
        '<label class="eb-dlg-label" for="ebProjTitle">Projectnaam <span aria-hidden="true">*</span></label>' +
        '<input class="eb-dlg-field" id="ebProjTitle" name="title" required maxlength="120" value="' +
        esc((existing && existing.title) || '') +
        '" placeholder="Bv. Dakvensters Willebroek">' +
        '<label class="eb-dlg-label" for="ebProjCustomer">Klant</label>' +
        '<select class="eb-dlg-field is-select" id="ebProjCustomer" name="customerId">' +
        custOpts +
        '</select>' +
        (!isEdit
          ? '<p class="eb-dlg-hint">Geen klant in de lijst? Vul hieronder een nieuwe klantnaam in.</p>' +
            '<label class="eb-dlg-label" for="ebProjNewCust">Nieuwe klant (optioneel)</label>' +
            '<input class="eb-dlg-field" id="ebProjNewCust" name="newCustomer" maxlength="80" placeholder="Naam klant">'
          : '') +
        '<label class="eb-dlg-label" for="ebProjCity">Gemeente</label>' +
        '<input class="eb-dlg-field" id="ebProjCity" name="city" maxlength="80" value="' +
        esc((existing && existing.city) || '') +
        '">' +
        '<label class="eb-dlg-label" for="ebProjValue">Contractwaarde (€)</label>' +
        '<input class="eb-dlg-field" id="ebProjValue" name="valueEur" inputmode="decimal" value="' +
        esc(existing && existing.valueEur != null ? String(existing.valueEur) : '') +
        '" placeholder="21800">' +
        '<div class="eb-dlg-grid2">' +
        '<div><label class="eb-dlg-label" for="ebProjStart">Startdatum</label>' +
        '<input class="eb-dlg-field" id="ebProjStart" name="startDate" type="date" value="' +
        esc((existing && existing.startDate) || '') +
        '"></div>' +
        '<div><label class="eb-dlg-label" for="ebProjEnd">Geplande oplevering</label>' +
        '<input class="eb-dlg-field" id="ebProjEnd" name="endDate" type="date" value="' +
        esc((existing && existing.endDate) || '') +
        '"></div></div>' +
        (!isEdit
          ? '<label class="eb-dlg-label" for="ebProjStatus">Status</label>' +
            '<select class="eb-dlg-field is-select" id="ebProjStatus" name="status">' +
            '<option value="planned">Gepland</option>' +
            '<option value="active" selected>Lopend</option>' +
            '</select>' +
            '<label class="eb-dlg-label" for="ebProjSource">Herkomst</label>' +
            '<select class="eb-dlg-field is-select" id="ebProjSource" name="source">' +
            '<option value="own" selected>Buiten ELYAN / eigen netwerk</option>' +
            '<option value="elyan">Via ELYAN</option>' +
            '</select>'
          : '') +
        '<p class="eb-dlg-err" id="ebProjFormErr" hidden>Projectnaam is verplicht.</p>' +
        '</form>',
      onConfirm: function (wrap) {
        var err = wrap.querySelector('#ebProjFormErr');
        var title = String((wrap.querySelector('#ebProjTitle') || {}).value || '').trim();
        if (!title) {
          if (err) err.hidden = false;
          return false;
        }
        if (err) err.hidden = true;
        var customerId = String((wrap.querySelector('#ebProjCustomer') || {}).value || '');
        var newName = String((wrap.querySelector('#ebProjNewCust') || {}).value || '').trim();
        var city = String((wrap.querySelector('#ebProjCity') || {}).value || '').trim();
        var valueRaw = String((wrap.querySelector('#ebProjValue') || {}).value || '').trim();
        var startDate = String((wrap.querySelector('#ebProjStart') || {}).value || '');
        var endDate = String((wrap.querySelector('#ebProjEnd') || {}).value || '');
        var payload = {
          title: title,
          customerId: customerId || null,
          city: city,
          valueEur: valueRaw === '' ? null : Number(String(valueRaw).replace(',', '.')),
          startDate: startDate,
          endDate: endDate
        };
        if (!isEdit) {
          payload.status = String((wrap.querySelector('#ebProjStatus') || {}).value || 'active');
          payload.source = String((wrap.querySelector('#ebProjSource') || {}).value || 'own');
          if (!payload.customerId && newName) {
            payload.newCustomer = { name: newName, city: city };
          }
          var createdId = Demo.createProject(payload);
          if (typeof onDone === 'function') onDone(createdId);
        } else {
          Demo.updateProject(existing.id, payload);
          if (typeof onDone === 'function') onDone(existing.id);
        }
        return true;
      }
    });
  }

  function renderProjecten() {
    var data = Demo.load();
    var id = qs('id');
    var filter = qs('filter') || 'active';
    if (
      filter !== 'all' &&
      filter !== 'planned' &&
      filter !== 'done' &&
      filter !== 'archived'
    ) {
      filter = 'active';
    }

    function panelNav(label, meta, link, actionId) {
      var copy =
        '<span class="eb-proj-nav-copy"><strong>' +
        esc(label) +
        '</strong><small>' +
        esc(meta) +
        '</small></span><span class="eb-day-go" aria-hidden="true">' +
        Shell.icon('chevron') +
        '</span>';
      if (actionId) {
        return (
          '<button type="button" class="eb-proj-nav" data-proj-nav="' +
          esc(actionId) +
          '">' +
          copy +
          '</button>'
        );
      }
      if (!link) {
        return '<div class="eb-proj-nav is-static">' + copy + '</div>';
      }
      return '<a class="eb-proj-nav" href="' + href(link) + '">' + copy + '</a>';
    }

    if (id) {
      var bodyDetail = mount('projecten', 'Project', 'Uitvoeringsdossier.');
      var pageHead = root.querySelector('.eb-page-head');
      if (pageHead) pageHead.hidden = true;
      var p = Demo.findById(data.projects, id);
      if (!p || p.status === 'deleted') {
        bodyDetail.innerHTML =
          banner() +
          '<div class="eb-card"><p>Project niet gevonden of verwijderd.</p>' +
          '<a class="eb-btn" href="' +
          href('/professionals/projecten') +
          '">Terug naar projecten</a></div>';
        wireNotify();
        return;
      }

      var st = projStatusNl(p.status);
      var customer = Demo.findById(data.customers, p.customerId);
      var quote = p.quoteId ? Demo.findById(data.quotes, p.quoteId) : null;
      var opp = p.opportunityId ? Demo.findById(data.opportunities, p.opportunityId) : null;
      var progress = Math.max(0, Math.min(100, Number(p.progress) || 0));
      var phases = Array.isArray(p.phases) ? p.phases : [];
      var notes = Array.isArray(p.notes) ? p.notes : [];
      var docs = Array.isArray(p.documents) ? p.documents : [];
      var photos = Array.isArray(p.photos) ? p.photos : [];
      var relatedAppts = (data.appointments || []).filter(function (a) {
        return a && a.customerId === p.customerId && a.status !== 'cancelled';
      });
      var isArchived = p.status === 'archived';
      var isDone = p.status === 'completed';

      function reloadDetail() {
        projForceReloadDetail(p.id);
      }

      var phasesDone = phases.filter(function (ph) {
        return ph && ph.done;
      }).length;

      bodyDetail.innerHTML =
        banner() +
        '<div class="eb-proj-detail">' +
        '<div class="eb-proj-detail-top">' +
        '<a class="eb-proj-back" href="' +
        href('/professionals/projecten') +
        '">← Projecten</a>' +
        '<button type="button" class="eb-proj-more" id="ebProjMore" aria-haspopup="menu" aria-expanded="false" aria-label="Meer acties">⋯</button>' +
        '<div class="eb-proj-menu" id="ebProjMenu" hidden role="menu">' +
        '<button type="button" role="menuitem" data-proj-act="edit">Bewerken</button>' +
        (isArchived
          ? '<button type="button" role="menuitem" data-proj-act="restore">Herstellen</button>'
          : '<button type="button" role="menuitem" data-proj-act="archive">Archiveren</button>') +
        '<button type="button" role="menuitem" class="is-danger" data-proj-act="delete">Verwijderen</button>' +
        '</div></div>' +
        '<header class="eb-proj-hero">' +
        '<div class="eb-proj-hero-copy">' +
        '<h1>' +
        esc(p.title) +
        '</h1>' +
        '<p>' +
        (customer
          ? '<a class="eb-text-link" href="' +
            href('/professionals/mijn-klanten?id=' + customer.id) +
            '">' +
            esc(customer.name) +
            '</a>'
          : 'Onbekende klant') +
        (p.city ? ' · ' + esc(p.city) : '') +
        ' · ' +
        esc(st.label) +
        '</p></div></header>' +
        '<div class="eb-proj-quick">' +
        (!isArchived && !isDone
          ? '<button type="button" class="eb-proj-quick-btn" id="ebProjProgressBtn">Voortgang</button>'
          : '<button type="button" class="eb-proj-quick-btn" disabled>Voortgang</button>') +
        (!isArchived
          ? '<button type="button" class="eb-proj-quick-btn" id="ebProjEditDates">Data</button>'
          : '<button type="button" class="eb-proj-quick-btn" disabled>Data</button>') +
        (!isArchived && !isDone
          ? '<button type="button" class="eb-proj-quick-btn" id="ebProjComplete">Afronden</button>'
          : '<button type="button" class="eb-proj-quick-btn" disabled>Afronden</button>') +
        '</div>' +
        '<div class="eb-proj-metrics" aria-label="Contract en voortgang">' +
        '<div><strong>' +
        esc(Demo.money(p.valueEur)) +
        '</strong><span>Contract</span></div>' +
        '<div><strong>' +
        esc(String(progress)) +
        '%</strong><span>Voortgang</span></div>' +
        '<div><strong>' +
        esc(String(phasesDone)) +
        '/' +
        esc(String(phases.length || 0)) +
        '</strong><span>Fases</span></div></div>' +
        (isDone
          ? '<p class="eb-proj-panel-note">Afgerond. Contractwaarde ≠ gefactureerd bedrag.</p>'
          : isArchived
            ? '<p class="eb-proj-panel-note">Dit project staat in het archief.</p>'
            : '') +
        '<section class="eb-proj-panel">' +
        '<div class="eb-proj-panel-head"><h2>Uitvoering</h2>' +
        (!isArchived
          ? '<button type="button" class="eb-proj-inline" id="ebProjEditDates2">Bewerken</button>'
          : '') +
        '</div>' +
        '<div class="eb-proj-fields">' +
        '<div class="eb-proj-field"><span>Startdatum</span><strong>' +
        esc(projFormatFull(p.startDate)) +
        '</strong></div>' +
        '<div class="eb-proj-field"><span>Geplande oplevering</span><strong>' +
        esc(projFormatFull(p.endDate)) +
        '</strong></div></div></section>' +
        '<section class="eb-proj-panel">' +
        '<div class="eb-proj-panel-head"><h2>Werkzaamheden</h2>' +
        (!isArchived
          ? '<button type="button" class="eb-proj-inline" id="ebProjAddPhase">+ Toevoegen</button>'
          : '') +
        '</div>' +
        (phases.length
          ? '<ul class="eb-proj-phases">' +
            phases
              .map(function (ph) {
                return (
                  '<li class="eb-proj-phase' +
                  (ph.done ? ' is-done' : '') +
                  '">' +
                  '<button type="button" class="eb-proj-check" data-phase-toggle="' +
                  esc(ph.id) +
                  '" aria-pressed="' +
                  (ph.done ? 'true' : 'false') +
                  '"' +
                  (isArchived ? ' disabled' : '') +
                  '><span aria-hidden="true"></span><span class="eb-proj-phase-label">' +
                  esc(ph.title) +
                  '</span></button>' +
                  (!isArchived
                    ? '<button type="button" class="eb-proj-phase-del" data-phase-del="' +
                      esc(ph.id) +
                      '" aria-label="Fase verwijderen">×</button>'
                    : '') +
                  '</li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="eb-proj-empty-inline">Nog geen werkzaamheden.</p>') +
        '</section>' +
        '<section class="eb-proj-panel eb-proj-panel-flush">' +
        panelNav(
          'Werfafspraken',
          relatedAppts.length
            ? relatedAppts.length + (relatedAppts.length === 1 ? ' afspraak' : ' afspraken')
            : 'Geen afspraken',
          relatedAppts.length ? '/professionals/planning?id=' + relatedAppts[0].id : null,
          relatedAppts.length ? '' : 'appts'
        ) +
        panelNav(
          'Foto’s',
          photos.length ? photos.length + (photos.length === 1 ? ' foto' : ' foto’s') : 'Geen foto’s',
          null,
          'photos'
        ) +
        panelNav(
          'Documenten',
          docs.length ? docs.length + (docs.length === 1 ? ' bestand' : ' bestanden') : 'Geen documenten',
          null,
          'docs'
        ) +
        panelNav(
          'Interne notities',
          notes.length ? notes.length + (notes.length === 1 ? ' notitie' : ' notities') : 'Geen notities',
          null,
          'notes'
        ) +
        panelNav(
          'Klantendossier',
          customer ? customer.name : 'Geen klant',
          customer ? '/professionals/mijn-klanten?id=' + customer.id : null
        ) +
        (opp
          ? panelNav('Aanvraag', opp.title, '/professionals/dashboard?id=' + opp.id)
          : '') +
        panelNav(
          'Offerte',
          quote ? Demo.money(quote.amountEur) : 'Geen offerte',
          quote ? '/professionals/offertes?id=' + quote.id : null
        ) +
        '</section>' +
        '<p class="eb-proj-footnote">Contractwaarde = gewonnen opdrachtwaarde, niet gefactureerd of geïnd. Bestanden/foto’s zijn simulatie-metadata.</p>' +
        '</div>';

      var moreBtn = document.getElementById('ebProjMore');
      var menu = document.getElementById('ebProjMenu');
      if (moreBtn && menu) {
        moreBtn.addEventListener('click', function () {
          var open = menu.hidden;
          menu.hidden = !open;
          moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.addEventListener('click', function (ev) {
          if (!menu.hidden && !menu.contains(ev.target) && ev.target !== moreBtn) {
            menu.hidden = true;
            moreBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      bodyDetail.querySelectorAll('[data-proj-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (menu) menu.hidden = true;
          var act = btn.getAttribute('data-proj-act');
          if (act === 'edit') {
            projOpenEditor(p, function () {
              reloadDetail();
            });
          } else if (act === 'archive') {
            custOpenDlg({
              title: 'Project archiveren?',
              subtitle: 'Het project verdwijnt uit Lopend/Gepland. Gegevens blijven bewaard.',
              confirmLabel: 'Archiveren',
              onConfirm: function () {
                Demo.archiveProject(p.id);
                projReload(null, 'archived');
                return true;
              }
            });
          } else if (act === 'restore') {
            Demo.restoreProject(p.id);
            reloadDetail();
          } else if (act === 'delete') {
            custOpenDlg({
              title: 'Project verwijderen?',
              subtitle:
                'Het project verdwijnt uit uw lijst. Klant, aanvraag en offerte blijven bewaard.',
              confirmLabel: 'Verwijderen',
              danger: true,
              onConfirm: function () {
                Demo.softDeleteProject(p.id);
                projReload(null, 'active');
                return true;
              }
            });
          }
        });
      });

      var progressBtn = document.getElementById('ebProjProgressBtn');
      if (progressBtn) {
        progressBtn.addEventListener('click', function () {
          custOpenDlg({
            title: 'Voortgang aanpassen',
            subtitle: 'Stel een percentage tussen 0 en 100 in.',
            confirmLabel: 'Bewaren',
            bodyHtml:
              '<label class="eb-dlg-label" for="ebProjPct">Voortgang (%)</label>' +
              '<input class="eb-dlg-field" id="ebProjPct" type="number" min="0" max="100" step="1" inputmode="numeric" value="' +
              esc(String(progress)) +
              '">' +
              '<input class="eb-proj-range" id="ebProjRange" type="range" min="0" max="100" step="1" value="' +
              esc(String(progress)) +
              '" aria-label="Voortgang schuifregelaar">' +
              '<p class="eb-dlg-err" id="ebProjPctErr" hidden>Voer een getal tussen 0 en 100 in.</p>',
            onConfirm: function (wrap) {
              var raw = String((wrap.querySelector('#ebProjPct') || {}).value || '').trim();
              var n = Number(raw);
              if (!isFinite(n) || n < 0 || n > 100) {
                var err = wrap.querySelector('#ebProjPctErr');
                if (err) err.hidden = false;
                return false;
              }
              Demo.setProjectProgress(p.id, Math.round(n));
              reloadDetail();
              return true;
            }
          });
          var dlg = document.getElementById('ebDlgOverlay');
          if (dlg) {
            var num = dlg.querySelector('#ebProjPct');
            var range = dlg.querySelector('#ebProjRange');
            if (num && range) {
              num.addEventListener('input', function () {
                range.value = num.value;
              });
              range.addEventListener('input', function () {
                num.value = range.value;
              });
            }
          }
        });
      }

      function openDatesDlg() {
        custOpenDlg({
          title: 'Uitvoeringsdata',
          subtitle: 'Startdatum en geplande oplevering.',
          confirmLabel: 'Bewaren',
          bodyHtml:
            '<label class="eb-dlg-label" for="ebProjStartEdit">Startdatum</label>' +
            '<input class="eb-dlg-field" id="ebProjStartEdit" type="date" value="' +
            esc(p.startDate || '') +
            '">' +
            '<label class="eb-dlg-label" for="ebProjEndEdit">Geplande oplevering</label>' +
            '<input class="eb-dlg-field" id="ebProjEndEdit" type="date" value="' +
            esc(p.endDate || '') +
            '">',
          onConfirm: function (wrap) {
            Demo.updateProject(p.id, {
              startDate: String((wrap.querySelector('#ebProjStartEdit') || {}).value || ''),
              endDate: String((wrap.querySelector('#ebProjEndEdit') || {}).value || '')
            });
            reloadDetail();
            return true;
          }
        });
      }
      ['ebProjEditDates', 'ebProjEditDates2'].forEach(function (eid) {
        var el = document.getElementById(eid);
        if (el) el.addEventListener('click', openDatesDlg);
      });

      var addPhase = document.getElementById('ebProjAddPhase');
      if (addPhase) {
        addPhase.addEventListener('click', function () {
          custOpenDlg({
            title: 'Fase toevoegen',
            subtitle: 'Eigen werkzaamheid in dit project.',
            confirmLabel: 'Toevoegen',
            bodyHtml:
              '<label class="eb-dlg-label" for="ebProjPhaseTitle">Omschrijving</label>' +
              '<input class="eb-dlg-field" id="ebProjPhaseTitle" maxlength="80" placeholder="Bv. Isolatie plaatsen">' +
              '<p class="eb-dlg-err" id="ebProjPhaseErr" hidden>Vul een omschrijving in.</p>',
            onConfirm: function (wrap) {
              var title = String((wrap.querySelector('#ebProjPhaseTitle') || {}).value || '').trim();
              if (!title) {
                var err = wrap.querySelector('#ebProjPhaseErr');
                if (err) err.hidden = false;
                return false;
              }
              Demo.addProjectPhase(p.id, title);
              reloadDetail();
              return true;
            }
          });
        });
      }

      bodyDetail.querySelectorAll('[data-phase-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Demo.toggleProjectPhase(p.id, btn.getAttribute('data-phase-toggle'));
          reloadDetail();
        });
      });
      bodyDetail.querySelectorAll('[data-phase-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          Demo.removeProjectPhase(p.id, btn.getAttribute('data-phase-del'));
          reloadDetail();
        });
      });

      function openListDlg(kind) {
        if (kind === 'notes') {
          custOpenDlg({
            title: 'Interne notities',
            subtitle: 'Alleen zichtbaar voor u, niet voor de klant.',
            confirmLabel: 'Notitie toevoegen',
            wide: true,
            bodyHtml:
              (notes.length
                ? '<ul class="eb-proj-note-list">' +
                  notes
                    .map(function (n) {
                      return (
                        '<li><p>' +
                        esc(n.text) +
                        '</p><time>' +
                        esc(custFormatWhen(n.at)) +
                        '</time></li>'
                      );
                    })
                    .join('') +
                  '</ul>'
                : '<p class="eb-proj-empty-inline">Nog geen notities.</p>') +
              '<label class="eb-dlg-label" for="ebProjNote">Nieuwe notitie</label>' +
              '<textarea class="eb-dlg-field eb-dlg-note" id="ebProjNote" rows="3" maxlength="500" placeholder="Schrijf een interne notitie…"></textarea>' +
              '<p class="eb-dlg-err" id="ebProjNoteErr" hidden>Vul een notitie in.</p>',
            onConfirm: function (wrap) {
              var text = String((wrap.querySelector('#ebProjNote') || {}).value || '').trim();
              if (!text) {
                var err = wrap.querySelector('#ebProjNoteErr');
                if (err) err.hidden = false;
                return false;
              }
              Demo.addProjectNote(p.id, text);
              reloadDetail();
              return true;
            }
          });
          return;
        }
        if (kind === 'docs' || kind === 'photos') {
          var isPhoto = kind === 'photos';
          var items = isPhoto ? photos : docs;
          custOpenDlg({
            title: isPhoto ? 'Foto’s' : 'Documenten',
            subtitle: isPhoto
              ? 'Simulatie: geen echte fotoupload.'
              : 'Simulatie: geen echte bestandsupload.',
            confirmLabel: isPhoto ? 'Foto toevoegen' : 'Document toevoegen',
            bodyHtml:
              (items.length
                ? '<ul class="eb-proj-file-list">' +
                  items
                    .map(function (f) {
                      return '<li>' + esc(f.name) + '</li>';
                    })
                    .join('') +
                  '</ul>'
                : '<p class="eb-proj-empty-inline">Nog niets toegevoegd.</p>') +
              '<label class="eb-dlg-label" for="ebProjFileName">Bestandsnaam</label>' +
              '<input class="eb-dlg-field" id="ebProjFileName" maxlength="80" placeholder="' +
              (isPhoto ? 'Bv. Werffoto.jpg' : 'Bv. Werfplan.pdf') +
              '">' +
              '<p class="eb-dlg-err" id="ebProjFileErr" hidden>Vul een bestandsnaam in.</p>',
            onConfirm: function (wrap) {
              var name = String((wrap.querySelector('#ebProjFileName') || {}).value || '').trim();
              if (!name) {
                var err = wrap.querySelector('#ebProjFileErr');
                if (err) err.hidden = false;
                return false;
              }
              if (isPhoto) Demo.addProjectPhoto(p.id, name);
              else Demo.addProjectDocument(p.id, name);
              reloadDetail();
              return true;
            }
          });
          return;
        }
        if (kind === 'appts') {
          custOpenDlg({
            title: 'Werfafspraken',
            subtitle: 'Nog geen afspraken voor deze klant.',
            confirmLabel: 'Afspraak inplannen',
            cancelLabel: 'Sluiten',
            bodyHtml: '<p class="eb-proj-empty-inline">Plan een afspraak via Planning of het klantendossier.</p>',
            onConfirm: function () {
              if (customer) {
                location.href = href('/professionals/planning?new=1&customer=' + customer.id);
              } else {
                location.href = href('/professionals/planning?new=1');
              }
              return true;
            }
          });
        }
      }

      bodyDetail.querySelectorAll('[data-proj-nav]').forEach(function (node) {
        var key = node.getAttribute('data-proj-nav');
        if (!key) return;
        node.addEventListener('click', function () {
          openListDlg(key);
        });
      });

      var completeBtn = document.getElementById('ebProjComplete');
      if (completeBtn) {
        completeBtn.addEventListener('click', function () {
          custOpenDlg({
            title: 'Project afronden?',
            subtitle: 'Voortgang wordt op 100% gezet. Facturatie volgt later. Hier wordt geen factuur gemaakt.',
            confirmLabel: 'Afronden',
            onConfirm: function () {
              Demo.completeProject(p.id);
              reloadDetail();
              return true;
            }
          });
        });
      }

      wireNotify();
      return;
    }

    var body = mount('projecten', 'Projecten', 'Beheer al uw projecten en uitvoering.');
    var head = root.querySelector('.eb-page-head');
    if (head) head.hidden = true;

    var all = (data.projects || []).filter(projVisible);
    var counts = {
      all: all.filter(function (p) {
        return projBucket(p) !== 'archived';
      }).length,
      active: all.filter(function (p) {
        return projBucket(p) === 'active';
      }).length,
      planned: all.filter(function (p) {
        return projBucket(p) === 'planned';
      }).length,
      done: all.filter(function (p) {
        return projBucket(p) === 'done';
      }).length,
      archived: all.filter(function (p) {
        return projBucket(p) === 'archived';
      }).length
    };

    var list = all.filter(function (p) {
      var b = projBucket(p);
      if (filter === 'archived') return b === 'archived';
      if (b === 'archived') return filter === 'all';
      if (filter === 'all') return true;
      return b === filter;
    });
    list.sort(function (a, b) {
      var rank = { active: 0, planned: 1, done: 2, archived: 3 };
      var ba = projBucket(a);
      var bb = projBucket(b);
      if (rank[ba] !== rank[bb]) return rank[ba] - rank[bb];
      return String(a.title || '').localeCompare(String(b.title || ''), 'nl', { sensitivity: 'base' });
    });

    function filterHref(key) {
      return '/professionals/projecten?filter=' + encodeURIComponent(key);
    }

    var rows = list
      .map(function (p) {
        var st = projStatusNl(p.status);
        var customerName = Demo.customerName(data, p.customerId);
        var progress = Math.max(0, Math.min(100, Number(p.progress) || 0));
        var bucket = projBucket(p);
        var mark =
          bucket === 'active'
            ? String(progress) + '%'
            : bucket === 'planned'
              ? 'Plan'
              : bucket === 'done'
                ? 'OK'
                : 'Arch';
        var when = projExecutionLine(p)
          .replace(/^Uitvoering:\s*/i, '')
          .replace(/^Start:\s*/i, '');
        var hay = [p.title, p.city, customerName, st.label].join(' ').toLowerCase();
        return (
          '<a class="eb-proj-row' +
          (bucket === 'archived' ? ' is-archived' : '') +
          '" href="' +
          href('/professionals/projecten?id=' + p.id) +
          '" data-hay="' +
          esc(hay) +
          '">' +
          '<span class="eb-proj-mark is-' +
          esc(st.tone) +
          '" aria-hidden="true">' +
          esc(mark) +
          '</span>' +
          '<span class="eb-proj-row-main">' +
          '<strong>' +
          esc(p.title) +
          '</strong>' +
          '<small class="eb-proj-row-meta">' +
          esc(customerName) +
          (p.city ? ' · ' + esc(p.city) : '') +
          ' · ' +
          esc(st.label) +
          '</small>' +
          '</span>' +
          '<span class="eb-proj-touch">' +
          '<strong>' +
          esc(Demo.money(p.valueEur)) +
          '</strong>' +
          '<small>' +
          esc(when || '—') +
          '</small></span>' +
          '<span class="eb-day-go" aria-hidden="true">' +
          Shell.icon('chevron') +
          '</span></a>'
        );
      })
      .join('');

    body.innerHTML =
      banner() +
      '<div class="eb-proj-page">' +
      '<header class="eb-proj-headbar">' +
      '<div class="eb-proj-head-copy">' +
      '<p class="eb-proj-kicker">' +
      esc(Demo.COMPANY) +
      '</p>' +
      '<h1>Projecten</h1>' +
      '<p class="eb-proj-sub">Uitvoering: ' +
      esc(String(counts.active)) +
      ' lopend</p>' +
      '</div>' +
      '<button type="button" class="eb-proj-add" id="ebAddProject">+ Project</button>' +
      '</header>' +
      '<div class="eb-proj-controls">' +
      '<label class="eb-proj-search">' +
      '<span class="eb-proj-search-ico" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 3.5 3.5"/></svg>' +
      '</span>' +
      '<input class="eb-proj-search-input" id="ebProjSearch" type="search" enterkeyhint="search" autocomplete="off" inputmode="search" placeholder="Zoek op project, klant of gemeente…" aria-label="Zoek projecten">' +
      '</label>' +
      '<div class="eb-proj-tabs" role="tablist" aria-label="Projectfilters">' +
      '<a class="eb-proj-tab' +
      (filter === 'active' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('active')) +
      '" role="tab" aria-selected="' +
      (filter === 'active' ? 'true' : 'false') +
      '">Lopend</a>' +
      '<a class="eb-proj-tab' +
      (filter === 'planned' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('planned')) +
      '" role="tab" aria-selected="' +
      (filter === 'planned' ? 'true' : 'false') +
      '">Gepland</a>' +
      '<a class="eb-proj-tab' +
      (filter === 'done' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('done')) +
      '" role="tab" aria-selected="' +
      (filter === 'done' ? 'true' : 'false') +
      '">Afgerond</a>' +
      '<a class="eb-proj-tab' +
      (filter === 'all' ? ' is-active' : '') +
      '" href="' +
      href(filterHref('all')) +
      '" role="tab" aria-selected="' +
      (filter === 'all' ? 'true' : 'false') +
      '">Alle</a>' +
      (counts.archived
        ? '<a class="eb-proj-tab' +
          (filter === 'archived' ? ' is-active' : '') +
          '" href="' +
          href(filterHref('archived')) +
          '" role="tab" aria-selected="' +
          (filter === 'archived' ? 'true' : 'false') +
          '">Archief</a>'
        : '') +
      '</div></div>' +
      '<section class="eb-proj-dir" aria-label="Projectenlijst">' +
      '<div class="eb-proj-list" id="ebProjList">' +
      (rows || '<p class="eb-proj-empty">Geen projecten voor deze filter.</p>') +
      '</div>' +
      '<p class="eb-proj-dir-foot" id="ebProjFoot">' +
      esc(String(list.length)) +
      (list.length === 1 ? ' project' : ' projecten') +
      '</p></section></div>';

    var addBtn = document.getElementById('ebAddProject');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        projOpenEditor(null, function (createdId) {
          projReload(createdId);
        });
      });
    }

    var searchInput = document.getElementById('ebProjSearch');
    var listHost = document.getElementById('ebProjList');
    var foot = document.getElementById('ebProjFoot');
    if (searchInput && listHost) {
      searchInput.addEventListener('input', function () {
        var val = String(searchInput.value || '')
          .trim()
          .toLowerCase();
        var visible = 0;
        listHost.querySelectorAll('.eb-proj-row').forEach(function (row) {
          var hay = row.getAttribute('data-hay') || '';
          var show = !val || hay.indexOf(val) >= 0;
          row.hidden = !show;
          if (show) visible += 1;
        });
        if (foot) {
          foot.textContent = visible + (visible === 1 ? ' project' : ' projecten');
        }
        var empty = listHost.querySelector('.eb-proj-empty');
        if (!visible) {
          if (!empty) {
            empty = document.createElement('p');
            empty.className = 'eb-proj-empty';
            empty.setAttribute('data-search-empty', '1');
            empty.textContent = 'Geen projecten voor deze zoekopdracht.';
            listHost.appendChild(empty);
          }
          empty.hidden = false;
        } else if (empty) {
          empty.hidden = true;
        }
      });
    }
    wireNotify();
  }

  /* ——— Boekingslink ——— */
  function renderBoekingslink() {
    var data = Demo.load();
    var body = mount('meer', 'Mijn boekingslink', 'Deelbare aanvraagpagina voor eigen klanten.', 'Boekingslink');
    var url = location.origin + data.booking.url;
    body.innerHTML =
      banner() +
      '<section class="eb-card">' +
      '<p class="eb-meta">' + esc(data.booking.label) + '</p>' +
      '<p class="eb-value" style="font-size:18px;word-break:break-all">' + esc(url) + '</p>' +
      '<div class="eb-actions">' +
      '<button type="button" class="eb-btn is-primary" id="ebCopyLink">Kopieer link</button>' +
      '<a class="eb-btn" href="' + esc(data.booking.url) + '" target="_blank" rel="noopener">Open intake (demo)</a>' +
      '</div>' +
      '<p class="eb-hint">Klanten laten contact, adres, diensten, omschrijving en voorkeursslots achter. Slots blijven <strong>gevraagd</strong> tot u bevestigt. Geen klantaccount verplicht.</p>' +
      '</section>';
    document.getElementById('ebCopyLink').addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          toast(body, 'Link gekopieerd (simulatie zonder tracking).');
        }).catch(function () {
          toast(body, url);
        });
      } else {
        toast(body, url);
      }
    });
    wireNotify();
  }

  /* ——— Financieel ——— */
  function renderFinancieel() {
    var data = Demo.load();
    var f = data.finance;
    var body = mount('meer', 'Financieel inzicht', 'Gescheiden begrippen, geen accounting-suite.', 'Financieel');
    body.innerHTML =
      banner() +
      '<section class="eb-card">' +
      '<p class="eb-meta">POTENTIËLE OMZET</p>' +
      '<p class="eb-value">' + esc(Demo.money(f.potentialEur)) + '</p>' +
      '<p class="eb-meta">' + esc(f.potentialBasis) + ' · ' + esc(f.potentialMom) + '</p>' +
      '<p class="eb-hint">Geschatte waarde van open kansen. Geen garantie of winst.</p>' +
      '</section>' +
      '<section class="eb-kpis" aria-label="Geldstromen">' +
      '<div class="eb-kpi"><span class="eb-kpi-value">' + esc(Demo.money(f.wonEur)) + '</span><span class="eb-kpi-label">Gewonnen</span></div>' +
      '<div class="eb-kpi"><span class="eb-kpi-value">' + esc(Demo.money(f.revenueYtdEur)) + '</span><span class="eb-kpi-label">Omzet YTD</span></div>' +
      '<div class="eb-kpi"><span class="eb-kpi-value">' + esc(String(f.conversionPct)) + '%</span><span class="eb-kpi-label">Conversie</span></div>' +
      '</section>' +
      '<section class="eb-card">' +
      '<p class="eb-meta">Openstaande offertes: <strong>' + esc(Demo.money(f.openQuotesEur)) + '</strong></p>' +
      '<p class="eb-meta">Gefactureerd: <strong>' + esc(Demo.money(f.invoicedEur)) + '</strong></p>' +
      '<p class="eb-meta">Geïnd: <strong>' + esc(Demo.money(f.collectedEur)) + '</strong></p>' +
      '<p class="eb-hint">' + esc(f.note) + '</p>' +
      '</section>';
    wireNotify();
  }

  /* ——— ELYAN maandrapport ——— */
  function monthSeriesPath(values, width, height, pad) {
    var nums = (values || []).map(function (v) {
      return Number(v) || 0;
    });
    if (!nums.length) return '';
    var max = Math.max.apply(null, nums.concat([1]));
    var step = nums.length > 1 ? (width - pad * 2) / (nums.length - 1) : 0;
    return nums
      .map(function (v, i) {
        var x = pad + i * step;
        var y = height - pad - (v / max) * (height - pad * 2);
        return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
      })
      .join(' ');
  }

  function monthAreaPath(values, width, height, pad) {
    var line = monthSeriesPath(values, width, height, pad);
    if (!line) return '';
    return line + ' L' + (width - pad).toFixed(1) + ' ' + (height - pad) + ' L' + pad + ' ' + (height - pad) + ' Z';
  }

  function renderMaandrapport() {
    var data = Demo.load();
    var m = Demo.elyanMonthSummary(data);
    var hist = m.history || {};
    var body = mount(
      'overzicht',
      'ELYAN: uw maandrapport',
      'Kanaalresultaten via ELYAN, gescheiden van eigen acquisitie.',
      'Maandrapport'
    );
    var w = 280;
    var h = 84;
    var pad = 8;
    var visitsLine = monthSeriesPath(hist.profileVisits, w, h, pad);
    var visitsArea = monthAreaPath(hist.profileVisits, w, h, pad);
    var reqElyan = monthSeriesPath(hist.requestsElyan, w, h, pad);
    var reqOwn = monthSeriesPath(hist.requestsOwn, w, h, pad);
    var wonElyan = monthSeriesPath(hist.wonValueElyan, w, h, pad);
    var wonOwn = monthSeriesPath(hist.wonValueOwn, w, h, pad);

    var gaps = (m.trackingGaps || [])
      .map(function (g) {
        return '<li>' + esc(g) + '</li>';
      })
      .join('');

    body.innerHTML =
      banner() +
      '<p class="eb-sample">Illustratief maandrapport. Bezoek- en contactcijfers zijn gesimuleerd; aanvragen/opdrachten hergebruiken gekoppelde demodossiers.</p>' +
      '<section class="eb-card">' +
      '<p class="eb-meta">' +
      esc(m.periodLabel) +
      ' · ELYAN-kanaal</p>' +
      '<p class="eb-hint">Contactacties zijn klikken op bel/mail of vrijgave van contactgegevens, geen afgeronde gesprekken. Gewonnen opdrachtwaarde is contractwaarde via ELYAN, geen omzet of winst.</p>' +
      '</section>' +
      '<div class="eb-month-split" aria-label="Kerncijfers ELYAN">' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Profielbezoeken</span><span class="eb-month-stat-value">' +
      esc(String(m.profileVisits == null ? '—' : m.profileVisits)) +
      '</span><span class="eb-month-stat-hint">Illustratieve marketplace-tracking</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Contactacties</span><span class="eb-month-stat-value">' +
      esc(String(m.contactActions == null ? '—' : m.contactActions)) +
      '</span><span class="eb-month-stat-hint">Klikken, geen gesprekken</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Ontvangen aanvragen (ELYAN)</span><span class="eb-month-stat-value">' +
      esc(String(m.requestsReceived)) +
      '</span><span class="eb-month-stat-hint">Uit gekoppelde dossiers · source=elyan</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Gewonnen opdrachten (ELYAN)</span><span class="eb-month-stat-value">' +
      esc(String(m.wonCount)) +
      '</span><span class="eb-month-stat-hint">Status won · ELYAN-bron</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Gewonnen opdrachtwaarde via ELYAN</span><span class="eb-month-stat-value">' +
      esc(Demo.money(m.wonValueEur)) +
      '</span><span class="eb-month-stat-hint">Contractwaarde, geen omzet of winst</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Eigen acquisitie (ter vergelijking)</span><span class="eb-month-stat-value">' +
      esc(String(m.ownRequestsReceived)) +
      ' / ' +
      esc(Demo.money(m.ownWonValueEur)) +
      '</span><span class="eb-month-stat-hint">Aanvragen / gewonnen waarde · boekingslink &amp; telefoon</span></div>' +
      '</div>' +
      '<section class="eb-card">' +
      '<h2 class="eb-card-title">Afspraken &amp; offertes</h2>' +
      '<div class="eb-month-split">' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Bevestigde afspraken</span><span class="eb-month-stat-value">' +
      esc(String(m.appointmentsConfirmed)) +
      '</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Afgeronde afspraken</span><span class="eb-month-stat-value">' +
      esc(String(m.appointmentsCompleted)) +
      '</span><span class="eb-month-stat-hint">Completed-status in planning</span></div>' +
      '<div class="eb-month-stat"><span class="eb-month-stat-label">Verzonden offertes</span><span class="eb-month-stat-value">' +
      esc(String(m.quotesSent)) +
      '</span><span class="eb-month-stat-hint">Sent / accepted / rejected</span></div>' +
      '</div>' +
      '</section>' +
      '<section class="eb-card">' +
      '<h2 class="eb-card-title">Profielbezoeken (historisch)</h2>' +
      '<div class="eb-month-chart" aria-hidden="true">' +
      '<svg viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" preserveAspectRatio="none" focusable="false">' +
      '<defs><linearGradient id="ebMonthFill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#84934c" stop-opacity="0.22"></stop>' +
      '<stop offset="100%" stop-color="#6c7c3b" stop-opacity="0"></stop>' +
      '</linearGradient></defs>' +
      (visitsArea ? '<path class="eb-month-chart-area" d="' + visitsArea + '"></path>' : '') +
      (visitsLine ? '<path class="eb-month-chart-line" d="' + visitsLine + '"></path>' : '') +
      '</svg></div>' +
      '<p class="eb-hint">Illustratieve reeks · productie-tracking ontbreekt nog.</p>' +
      '</section>' +
      '<section class="eb-card">' +
      '<h2 class="eb-card-title">Aanvragen: ELYAN tegenover eigen kanaal</h2>' +
      '<div class="eb-month-chart" aria-hidden="true">' +
      '<svg viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" preserveAspectRatio="none" focusable="false">' +
      (reqElyan ? '<path class="eb-month-chart-line" d="' + reqElyan + '"></path>' : '') +
      (reqOwn ? '<path class="eb-month-chart-line is-own" d="' + reqOwn + '"></path>' : '') +
      '</svg></div>' +
      '<div class="eb-month-legend"><span><i class="eb-month-swatch" aria-hidden="true"></i>ELYAN</span><span><i class="eb-month-swatch is-own" aria-hidden="true"></i>Eigen acquisitie</span></div>' +
      '</section>' +
      '<section class="eb-card">' +
      '<h2 class="eb-card-title">Vergelijking gewonnen opdrachtwaarde</h2>' +
      '<div class="eb-month-chart" aria-hidden="true">' +
      '<svg viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" preserveAspectRatio="none" focusable="false">' +
      (wonElyan ? '<path class="eb-month-chart-line" d="' + wonElyan + '"></path>' : '') +
      (wonOwn ? '<path class="eb-month-chart-line is-own" d="' + wonOwn + '"></path>' : '') +
      '</svg></div>' +
      '<div class="eb-month-legend"><span><i class="eb-month-swatch" aria-hidden="true"></i>Via ELYAN</span><span><i class="eb-month-swatch is-own" aria-hidden="true"></i>Eigen acquisitie</span></div>' +
      '<p class="eb-hint">Opdrachtwaarde ≠ omzet of winst. Eigen kanaal blijft gescheiden van marketplace-resultaten.</p>' +
      '</section>' +
      '<section class="eb-card">' +
      '<h2 class="eb-card-title">Ontbrekende tracking</h2>' +
      '<ul class="eb-month-gaps">' +
      gaps +
      '</ul>' +
      '<div class="eb-actions" style="margin-top:12px">' +
      '<a class="eb-btn" href="' +
      href('/professionals/workspace') +
      '">Terug naar overzicht</a>' +
      '</div>' +
      '</section>';
    wireNotify();
  }

  /* ——— Taken ——— */
  function renderTaken() {
    var data = Demo.load();
    var body = mount('meer', 'Taken & meldingen', 'Wat vandaag aandacht vraagt.', 'Taken');
    var rows = data.tasks.map(function (t) {
      return (
        '<a class="eb-list-row" href="' + href(t.href) + '">' +
        '<span class="eb-list-main"><strong>' + esc(t.text) + '</strong><small>' + esc(t.kind) + '</small></span>' +
        '<span class="eb-day-go" aria-hidden="true">' + Shell.icon('chevron') + '</span></a>'
      );
    }).join('');
    body.innerHTML =
      banner() +
      '<section class="eb-card eb-card-flush">' + (rows || '<p class="eb-empty">Geen openstaande taken.</p>') + '</section>' +
      '<div class="eb-actions" style="margin-top:12px">' +
      '<button type="button" class="eb-btn" id="ebResetDemo">Reset demodata</button>' +
      '</div>';
    document.getElementById('ebResetDemo').addEventListener('click', function () {
      Demo.reset();
      location.href = href('/professionals/workspace');
    });
    wireNotify();
  }

  /* ——— Instellingen (demo-aware) ——— */
  function renderInstellingen() {
    var body = mount('meer', 'Instellingen', 'Account in beperkte demomodus.', 'Instellingen');
    body.innerHTML =
      banner() +
      '<section class="eb-card">' +
      '<p class="eb-copy">Wachtwoordherstel en uitloggen vereisen een echte account.</p>' +
      '<div class="eb-actions">' +
      '<a class="eb-btn" href="' + href('/professionals/beschikbaarheid') + '">Beschikbaarheid</a>' +
      '<a class="eb-btn" href="' + href('/professionals/taken') + '">Taken</a>' +
      '<a class="eb-btn" href="' + href('/professionals/financieel') + '">Financieel</a>' +
      '<a class="eb-btn" href="' + href('/professionals/offertes') + '">Offertes</a>' +
      '</div></section>';
    wireNotify();
  }

  var routers = {
    aanvragen: renderAanvragen,
    planning: renderPlanning,
    klanten: renderKlanten,
    projecten: renderProjecten,
    boekingslink: renderBoekingslink,
    offertes: renderOffertes,
    financieel: renderFinancieel,
    maandrapport: renderMaandrapport,
    taken: renderTaken,
    instellingen: renderInstellingen
  };

  if (routers[page]) {
    routers[page]();
    window.__elyanDemoRendered = true;
  }
})();
