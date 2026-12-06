/**
 * ELYAN Business overview — approved dark enterprise dashboard.
 * ?voorbeeld=1 on safe preview hosts shows illustrative sample data only.
 * Production accounts never receive fabricated financial or appointment data.
 */
(function () {
  'use strict';
  var EP = window.ElyanProfessionals;
  var Shell = window.ElyanProShell;
  var root = EP.$('#profRoot');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function privateLanHost(host) {
    var parts = String(host || '').split('.');
    if (parts.length !== 4) return false;
    var n = parts.map(function (part) {
      return /^\d{1,3}$/.test(part) ? Number(part) : NaN;
    });
    if (n.some(function (value) { return !isFinite(value) || value > 255; })) return false;
    if (n[0] === 10) return true;
    if (n[0] === 192 && n[1] === 168) return true;
    return n[0] === 172 && n[1] >= 16 && n[1] <= 31;
  }

  function localSample() {
    var host = location.hostname;
    var previewHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      privateLanHost(host) ||
      /\.loca\.lt$/i.test(host) ||
      /\.trycloudflare\.com$/i.test(host);
    return previewHost && /(?:^|[?&])voorbeeld=1(?:&|$)/.test(location.search);
  }

  function periodLabel(date) {
    var month = date.toLocaleDateString('nl-BE', { month: 'long', year: 'numeric' });
    return month.charAt(0).toUpperCase() + month.slice(1);
  }

  function profileLabel(status) {
    var labels = {
      not_created: 'Nog niet aangemaakt',
      draft: 'Concept',
      under_review: 'In beoordeling',
      ready: 'Klaar om te publiceren',
      published: 'Gepubliceerd',
      paused: 'Gepauzeerd',
      hidden: 'Verborgen'
    };
    return labels[status] || 'Nog niet gepubliceerd';
  }

  function safeSlug(slug) {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(slug || '')) ? slug : '';
  }

  function linkHref(href) {
    return Shell.sampleHref ? Shell.sampleHref(href) : href;
  }

  function chevron() {
    return Shell.icon ? Shell.icon('chevron') : '';
  }

  function trendUp() {
    return Shell.icon ? Shell.icon('trend') : '';
  }

  function metric(label, value, delta) {
    var deltaHtml = '';
    if (delta && delta.kind === 'up') {
      deltaHtml = '<span class="eb-metric-delta is-up">' + trendUp() + '<em>' + esc(delta.text) + '</em></span>';
    } else if (delta && delta.kind === 'flat') {
      deltaHtml = '<span class="eb-metric-delta is-flat"><em>— ' + esc(delta.text) + '</em></span>';
    } else if (delta && delta.kind === 'muted') {
      deltaHtml = '<span class="eb-metric-delta is-muted"><em>' + esc(delta.text) + '</em></span>';
    }
    return '<div class="eb-metric">' +
      '<span class="eb-metric-label">' + esc(label) + '</span>' +
      '<span class="eb-metric-value">' + esc(value) + '</span>' +
      deltaHtml +
      '</div>';
  }

  function apptRow(time, title, place, href) {
    var inner =
      '<time>' + esc(time) + '</time>' +
      '<span class="eb-day-copy"><strong>' + esc(title) + '</strong><small>' + esc(place) + '</small></span>' +
      '<span class="eb-day-go" aria-hidden="true">' + chevron() + '</span>';
    if (!href) return '<div class="eb-day-row">' + inner + '</div>';
    return '<a class="eb-day-row" href="' + linkHref(href) + '">' + inner + '</a>';
  }

  function shortcut(title, text, href) {
    return '<a class="eb-shortcut" href="' + linkHref(href) + '">' +
      '<span class="eb-shortcut-copy"><strong>' + esc(title) + '</strong><small>' + esc(text) + '</small></span>' +
      '<span class="eb-day-go" aria-hidden="true">' + chevron() + '</span></a>';
  }

  /** Compact olive area chart — demo series only; never invent production trends. */
  function potentialChart(demo) {
    if (!demo) {
      return '<div class="eb-potential-chart is-empty" aria-hidden="true">' +
        '<svg viewBox="0 0 120 56" preserveAspectRatio="none" focusable="false">' +
        '<path class="eb-potential-line is-flat" d="M0 40 H120"></path>' +
        '</svg></div>';
    }
    var area =
      'M0 46 C10 44 16 42 22 38 C30 32 36 36 44 30 C52 24 58 28 66 22 C74 16 82 20 90 14 C98 8 106 12 120 6 V56 H0 Z';
    var line =
      'M0 46 C10 44 16 42 22 38 C30 32 36 36 44 30 C52 24 58 28 66 22 C74 16 82 20 90 14 C98 8 106 12 120 6';
    return '<div class="eb-potential-chart" aria-hidden="true">' +
      '<svg viewBox="0 0 120 56" preserveAspectRatio="none" focusable="false">' +
      '<defs>' +
      '<linearGradient id="ebPotentialFill" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#84934c" stop-opacity="0.22"></stop>' +
      '<stop offset="55%" stop-color="#6c7c3b" stop-opacity="0.08"></stop>' +
      '<stop offset="100%" stop-color="#6c7c3b" stop-opacity="0"></stop>' +
      '</linearGradient>' +
      '</defs>' +
      '<path class="eb-potential-area" d="' + area + '" fill="url(#ebPotentialFill)"></path>' +
      '<path class="eb-potential-line" d="' + line + '"></path>' +
      '</svg>' +
      '<span class="eb-potential-endpoint"></span></div>';
  }

  function formatCount(n) {
    if (n == null || !isFinite(n)) return '—';
    return String(Math.round(n));
  }

  function formatMoney(n) {
    if (n == null || !isFinite(n)) return '—';
    if (window.ElyanBusinessDemo && window.ElyanBusinessDemo.money) {
      return window.ElyanBusinessDemo.money(n);
    }
    return '€ ' + Math.round(n).toLocaleString('nl-BE');
  }

  function elyanMonthModel(sample) {
    if (sample && window.ElyanBusinessDemo && window.ElyanBusinessDemo.elyanMonthSummary) {
      return window.ElyanBusinessDemo.elyanMonthSummary(window.ElyanBusinessDemo.load());
    }
    return {
      periodLabel: periodLabel(new Date()),
      profileVisits: null,
      contactActions: null,
      requestsReceived: null,
      wonCount: null,
      wonValueEur: null,
      ownRequestsReceived: null,
      ownWonCount: null,
      ownWonValueEur: null,
      illustrative: false,
      trackingGaps: [
        'Profielbezoeken en contactacties zijn nog niet beschikbaar in Business.',
        'ELYAN-kanaalstatistieken volgen wanneer marketplace-tracking gekoppeld is.'
      ]
    };
  }

  function elyanMonthSection(sample) {
    var m = elyanMonthModel(sample);
    var reportHref = linkHref('/professionals/maandrapport');
    var note = sample
      ? 'Illustratief kanaalbeeld. Contactacties zijn klikken, geen gesprekken. Opdrachtwaarde is geen omzet of winst.'
      : 'Profielbezoeken en contactacties zijn nog niet beschikbaar. Geen illustratieve cijfers op uw account.';

    return (
      '<section class="eb-elyan-month" aria-label="ELYAN — Uw maand">' +
      '<div class="eb-elyan-month-head">' +
      '<h2><span class="eb-elyan-month-brand">ELYAN</span> Uw maand</h2>' +
      '<span class="eb-elyan-month-period">' +
      esc(m.periodLabel || '') +
      '</span>' +
      '</div>' +
      '<div class="eb-elyan-month-strip" role="list">' +
      '<div class="eb-elyan-month-item" role="listitem"><span class="eb-elyan-month-value">' +
      esc(formatCount(m.profileVisits)) +
      '</span><span class="eb-elyan-month-label">Profielbezoeken</span></div>' +
      '<div class="eb-elyan-month-item" role="listitem"><span class="eb-elyan-month-value">' +
      esc(formatCount(m.contactActions)) +
      '</span><span class="eb-elyan-month-label">Contactacties</span></div>' +
      '<div class="eb-elyan-month-item" role="listitem"><span class="eb-elyan-month-value">' +
      esc(formatCount(m.requestsReceived)) +
      '</span><span class="eb-elyan-month-label">Ontvangen aanvragen</span></div>' +
      '<div class="eb-elyan-month-item" role="listitem"><span class="eb-elyan-month-value">' +
      esc(formatCount(m.wonCount)) +
      '</span><span class="eb-elyan-month-label">Gewonnen opdrachten</span></div>' +
      '</div>' +
      '<div class="eb-elyan-month-focus">' +
      '<span class="eb-elyan-month-label">Gewonnen opdrachtwaarde via ELYAN</span>' +
      '<span class="eb-elyan-month-focus-value">' +
      esc(formatMoney(m.wonValueEur)) +
      '</span>' +
      '</div>' +
      '<p class="eb-elyan-month-note">' +
      esc(note) +
      '</p>' +
      '<a class="eb-elyan-month-link" href="' +
      reportHref +
      '"><span>Bekijk uw maandrapport</span><span class="eb-day-go" aria-hidden="true">' +
      chevron() +
      '</span></a>' +
      '</section>'
    );
  }

  function potentialPanel(sample) {
    if (sample) {
      return '<section class="eb-potential" aria-label="Potentiële omzet">' +
        '<div class="eb-potential-copy">' +
        '<p class="eb-potential-label">Potentiële omzet</p>' +
        '<p class="eb-potential-value">€ 148.500</p>' +
        '<p class="eb-potential-meta">Op basis van 18 lopende aanvragen</p>' +
        '<p class="eb-potential-trend">' + trendUp() + '<span>+24% t.o.v. vorige maand</span></p>' +
        '</div>' +
        potentialChart(true) +
        '</section>';
    }
    return '<section class="eb-potential is-unavailable" aria-label="Potentiële omzet">' +
      '<div class="eb-potential-copy">' +
      '<p class="eb-potential-label">Potentiële omzet</p>' +
      '<p class="eb-potential-value">—</p>' +
      '<p class="eb-potential-meta">Nog niet beschikbaar — open pipelinewaarde vereist geprijsde opportuniteiten.</p>' +
      '</div>' +
      potentialChart(false) +
      '</section>';
  }

  function render(model) {
    var now = model.now || new Date();
    var name = model.companyName || 'Uw bedrijf';
    var sample = !!model.sample;
    var newCount = Number(model.newCount) || 0;
    var body = Shell.mountShell({
      host: root,
      active: 'overzicht',
      bare: true,
      headerLabel: 'Overzicht',
      companyName: name,
      badge: newCount > 0 ? newCount : null,
      notifyDot: sample || newCount > 0
    });

    var metrics = sample
      ? '<section class="eb-metrics" aria-label="Commerciële indicatoren">' +
        metric('Gewonnen opdrachten', '€ 48.200', { kind: 'up', text: '+ 12%' }) +
        metric('Totale omzet (YTD)', '€ 96.850', { kind: 'up', text: '+ 18%' }) +
        metric('Conversie', '31%', { kind: 'flat', text: '0%' }) +
        '</section>'
      : '<section class="eb-metrics" aria-label="Commerciële indicatoren">' +
        metric('Gewonnen opdrachten', '—', { kind: 'muted', text: 'Nog niet beschikbaar' }) +
        metric('Totale omzet (YTD)', '—', { kind: 'muted', text: 'Nog niet beschikbaar' }) +
        metric('Conversie', '—', { kind: 'muted', text: 'Nog niet beschikbaar' }) +
        '</section>';

    var dayRows = sample
      ? apptRow('09:00', 'Plaatsbezoek', 'Dakrenovatie • Mechelen', '/professionals/planning?id=a-sofie') +
        apptRow('14:30', 'Werfbespreking', 'Dakisolatie • Bonheiden', '/professionals/planning?id=a-tom')
      : '<p class="eb-empty">Afspraakplanning is nog niet beschikbaar. Geplande plaatsbezoeken verschijnen hier zodra die module actief is.</p>';

    var actionBanner = '';
    if (sample) {
      actionBanner =
        '<a class="eb-action-banner" href="' + linkHref('/professionals/dashboard') + '">' +
        '<span class="eb-action-dot" aria-hidden="true"></span>' +
        '<span class="eb-action-text">2 aanvragen vragen een reactie</span>' +
        '<span class="eb-action-cta">Bekijken →</span></a>';
    } else if (newCount > 0) {
      actionBanner =
        '<a class="eb-action-banner" href="' + linkHref('/professionals/dashboard') + '">' +
        '<span class="eb-action-dot" aria-hidden="true"></span>' +
        '<span class="eb-action-text">' +
        (newCount === 1 ? '1 aanvraag vraagt een reactie' : newCount + ' aanvragen vragen een reactie') +
        '</span>' +
        '<span class="eb-action-cta">Bekijken →</span></a>';
    } else if (!model.publicHref) {
      actionBanner =
        '<a class="eb-action-banner is-soft" href="' + linkHref('/professionals/mijn-profiel') + '">' +
        '<span class="eb-action-dot" aria-hidden="true"></span>' +
        '<span class="eb-action-text">Publiek profiel nog niet live — ' + esc(model.profileLabel || 'rond af om vindbaar te zijn') + '</span>' +
        '<span class="eb-action-cta">Bekijken →</span></a>';
    }

    var dayMeta = sample ? '2 afspraken • 2 acties' : (newCount > 0 ? newCount + ' openstaande acties' : 'Geen openstaande acties');

    var kpis = sample
      ? '<section class="eb-kpis" aria-label="Kerncijfers">' +
        '<div class="eb-kpi"><span class="eb-kpi-value">4</span><span class="eb-kpi-label">Nieuwe aanvragen</span></div>' +
        '<div class="eb-kpi"><span class="eb-kpi-value">€ 76.650</span><span class="eb-kpi-label">Openstaande offertes</span></div>' +
        '<div class="eb-kpi"><span class="eb-kpi-value">12</span><span class="eb-kpi-label">Lopende projecten</span></div>' +
        '</section>'
      : '<section class="eb-kpis" aria-label="Kerncijfers">' +
        '<a class="eb-kpi" href="' + linkHref('/professionals/dashboard') + '"><span class="eb-kpi-value">' + esc(String(newCount)) + '</span><span class="eb-kpi-label">Nieuwe aanvragen</span></a>' +
        '<div class="eb-kpi is-muted"><span class="eb-kpi-value">—</span><span class="eb-kpi-label">Openstaande offertes</span></div>' +
        '<div class="eb-kpi is-muted"><span class="eb-kpi-value">—</span><span class="eb-kpi-label">Lopende projecten</span></div>' +
        '</section>';

    body.innerHTML =
      (sample
        ? '<p class="eb-sample">Voorbeeldweergave — cijfers en afspraken zijn illustratief.</p>'
        : '') +
      '<header class="eb-intro">' +
      '<div class="eb-intro-main">' +
      '<p class="eb-intro-company">' + esc(name) + '</p>' +
      '<h1>Overzicht</h1>' +
      '</div>' +
      '<button type="button" class="eb-period" id="ebPeriodBtn" aria-haspopup="listbox" aria-expanded="false">' +
      '<span>' + esc(periodLabel(now)) + '</span>' + chevron() +
      '</button>' +
      '</header>' +
      '<p class="eb-period-note" id="ebPeriodNote" hidden>Periodefilter volgt in een latere fase. De huidige maand blijft zichtbaar als referentie.</p>' +
      potentialPanel(sample) +
      metrics +
      '<section class="eb-day" aria-label="Vandaag">' +
      '<div class="eb-day-head"><h2>Vandaag</h2><span>' + esc(dayMeta) + '</span></div>' +
      '<div class="eb-day-list">' + dayRows + '</div>' +
      actionBanner +
      '</section>' +
      kpis +
      elyanMonthSection(sample) +
      '<section class="eb-manage" aria-label="Bedrijfsvoering">' +
      '<h2>Bedrijfsvoering</h2>' +
      '<div class="eb-manage-grid">' +
      shortcut('Planning', 'Afspraken en plaatsbezoeken', '/professionals/planning') +
      shortcut('Klanten', 'Klantendossiers en opvolging', '/professionals/mijn-klanten') +
      '</div></section>';

    var periodBtn = document.getElementById('ebPeriodBtn');
    var periodNote = document.getElementById('ebPeriodNote');
    if (periodBtn && periodNote) {
      periodBtn.addEventListener('click', function () {
        var open = periodNote.hidden;
        periodNote.hidden = !open;
        periodBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
  }

  function sample() {
    render({
      sample: true,
      now: new Date(),
      companyName: 'Dakwerken Van Hecke',
      newCount: 2,
      profileLabel: '',
      publicHref: '/vakmannen/demo'
    });
  }

  if (localSample()) {
    sample();
    return;
  }

  EP.requireSessionOrRedirect().then(async function (session) {
    if (!session || session.noMembership || session.error) {
      root.innerHTML = '<p class="prof-status is-error">Log in via uw uitnodigingslink.</p>';
      return;
    }
    var partnerId = session.memberships[0].partnerId || session.memberships[0].partner.id;
    var company = Shell.companyName(session);
    try {
      var dest = await EP.resolveProfessionalsHome(partnerId, null);
      if (dest !== '/professionals/workspace') {
        location.replace(dest);
        return;
      }
      var onboard = await EP.apiFetch('onboarding', { method: 'GET', query: { partnerId: partnerId } });
      var requests = await EP.apiFetch('partner-requests-list', { method: 'GET', query: { partnerId: partnerId } });
      var profile = onboard.ok && onboard.body && onboard.body.profile ? onboard.body.profile : {};
      var draft = onboard.ok && onboard.body && onboard.body.draft ? onboard.body.draft : {};
      var companyDraft = draft.company || {};
      var slug = profile.profileStatus === 'published' ? safeSlug(profile.slug) : '';
      var items = requests.ok && requests.body && requests.body.items ? requests.body.items : [];
      var fresh = items.filter(function (item) {
        return !item.responseStatus || item.responseStatus === 'pending';
      });
      render({
        now: new Date(),
        companyName: companyDraft.display_name || company || 'Uw bedrijf',
        newCount: fresh.length,
        profileLabel: profileLabel(profile.profileStatus),
        publicHref: slug ? '/vakmannen/' + slug : ''
      });
    } catch (e) {
      render({
        now: new Date(),
        companyName: company || 'Uw bedrijf',
        newCount: 0,
        profileLabel: 'Gegevens niet geladen',
        publicHref: ''
      });
    }
  });
})();
