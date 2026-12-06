/**
 * ELYAN Business — shared navigation for the contractor workspace.
 * Existing pages: Aanvragen, Beschikbaarheid, Mijn profiel, Mijn bedrijf.
 * Placeholders: Planning, Klanten, Projecten, Boekingslink, Instellingen.
 */
(function (root) {
  'use strict';

  var NAV = [
    { id: 'overzicht', href: '/professionals/workspace', label: 'Overzicht', icon: 'home', mobile: true },
    { id: 'aanvragen', href: '/professionals/dashboard', label: 'Aanvragen', icon: 'mail', mobile: true },
    { id: 'planning', href: '/professionals/planning', label: 'Planning', icon: 'cal', mobile: true },
    { id: 'klanten', href: '/professionals/mijn-klanten', label: 'Klanten', icon: 'people', mobile: true },
    { id: 'projecten', href: '/professionals/projecten', label: 'Projecten', icon: 'layers', mobile: true },
    { id: 'vakbedrijf', href: '/professionals/mijn-profiel', label: 'Mijn vakbedrijf', icon: 'shop', mobile: false },
    { id: 'boekingslink', href: '/professionals/boekingslink', label: 'Mijn boekingslink', icon: 'link', mobile: false },
    { id: 'instellingen', href: '/professionals/instellingen', label: 'Instellingen', icon: 'gear', mobile: false }
  ];

  var MORE = [
    { href: '/professionals/offertes', label: 'Offertes' },
    { href: '/professionals/financieel', label: 'Financieel inzicht' },
    { href: '/professionals/taken', label: 'Taken & meldingen' },
    { href: '/professionals/boekingslink', label: 'Mijn boekingslink' },
    { href: '/professionals/mijn-profiel', label: 'Mijn profiel' },
    { href: '/professionals/mijn-bedrijf', label: 'Mijn bedrijf' },
    { href: '/professionals/beschikbaarheid', label: 'Beschikbaarheid' },
    { href: '/professionals/instellingen', label: 'Instellingen' }
  ];

  var SAMPLE_COMPANY = 'Dakwerken Van Hecke';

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

  function isSamplePreview() {
    var host = typeof location !== 'undefined' ? location.hostname : '';
    var previewHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      privateLanHost(host) ||
      /\.loca\.lt$/i.test(host) ||
      /\.trycloudflare\.com$/i.test(host);
    var q = typeof location !== 'undefined' ? location.search : '';
    return previewHost && /(?:^|[?&])voorbeeld=1(?:&|$)/.test(q);
  }

  function sampleHref(href) {
    var base = String(href || '');
    if (!isSamplePreview()) return base;
    if (/[?&]voorbeeld=1(?:&|$)/.test(base)) return base;
    return base + (base.indexOf('?') >= 0 ? '&' : '?') + 'voorbeeld=1';
  }

  function icon(name) {
    var paths = {
      home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12v-9.5"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
      cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/>',
      people: '<path d="M8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3Z"/><path d="M3 19c.4-2.4 2.4-4 5-4s4.6 1.6 5 4"/><path d="M16 11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M16 15c1.8 0 3.4 1 4 3"/>',
      layers: '<path d="m4 14 8 4 8-4"/><path d="m4 10 8 4 8-4"/><path d="m4 6 8 4 8-4"/>',
      shop: '<path d="M4 10h16v10H4z"/><path d="m4 10 2-5h12l2 5"/><path d="M9 20v-6h6v6"/>',
      link: '<path d="M10 13a4 4 0 0 0 6 0l2-2a4 4 0 0 0-6-6l-1 1"/><path d="M14 11a4 4 0 0 0-6 0l-2 2a4 4 0 0 0 6 6l1-1"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
      menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
      homeSm: '<path d="M5 11.2 12 5l7 6.2"/><path d="M7 10.4V19h10v-8.6"/>',
      bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 18a2 2 0 0 0 4 0"/>',
      chevron: '<path d="m9 6 6 6-6 6"/>',
      trend: '<path d="M4 16 10 10l4 4 6-7"/><path d="M14 7h6v6"/>'
    };
    return '<svg class="eb-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      (paths[name] || '') + '</svg>';
  }

  function logo() {
    return '<p class="eb-logo" aria-label="ELYAN Business">' +
      '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="14" width="6" height="14"/><rect x="13" y="8" width="6" height="20"/><rect x="22" y="2" width="6" height="26"/></svg>' +
      '<span><strong>ELYAN</strong><small>BUSINESS</small></span></p>';
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'EB';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    var tail = parts.length >= 3 ? parts.slice(-2) : parts;
    return (tail[0].charAt(0) + tail[1].charAt(0)).toUpperCase();
  }

  function navLink(item, active) {
    var on = item.id === active;
    return '<a class="eb-nav-link' + (on ? ' is-active' : '') + '" href="' + esc(sampleHref(item.href)) + '"' +
      (on ? ' aria-current="page"' : '') + '>' + icon(item.icon) +
      '<span>' + esc(item.label) + '</span>' +
      (item.id === 'aanvragen' ? '<em class="eb-badge" id="ebRequestBadge" hidden></em>' : '') +
      '</a>';
  }

  function sampleBanner(text) {
    return '<p class="eb-sample" role="note">' + esc(text || 'Demo · illustratief — geen live accountgegevens.') + '</p>';
  }

  function mountShell(opts) {
    opts = opts || {};
    var host = opts.host;
    if (!host) return null;
    var active = opts.active || 'overzicht';
    var company = opts.companyName || (isSamplePreview() ? SAMPLE_COMPANY : 'Uw bedrijf');
    var activeNav = NAV.filter(function (item) { return item.id === active; })[0];
    var sectionLabel = opts.headerLabel || (activeNav && activeNav.label) ||
      (active === 'meer' ? 'Meer' : active === 'beschikbaarheid' ? 'Beschikbaarheid' : 'Werkruimte');
    var settingsHref = sampleHref('/professionals/instellingen');
    var showNotifyDot = !!opts.notifyDot || (opts.badge != null && Number(opts.badge) > 0) || isSamplePreview();

    host.innerHTML =
      '<div class="eb-app">' +
      '<header class="eb-biz-top">' +
      '<div class="eb-biz-brand">' +
      logo() +
      '<span class="eb-biz-rule" aria-hidden="true"></span>' +
      '<p class="eb-biz-label">' + esc(sectionLabel) + '</p>' +
      '</div>' +
      '<div class="eb-biz-tools">' +
      '<button type="button" class="eb-biz-icon' + (showNotifyDot ? ' has-dot' : '') + '" id="ebNotesBtn" aria-label="Meldingen" aria-expanded="false" aria-controls="ebNotes">' +
      icon('bell') + (showNotifyDot ? '<span class="eb-notify-dot" aria-hidden="true"></span>' : '') + '</button>' +
      '<a class="eb-biz-avatar" href="' + esc(settingsHref) + '" aria-label="Account">' + esc(initials(company)) + '</a>' +
      '</div></header>' +
      '<p class="eb-notes" id="ebNotes" hidden>Geen meldingen. Meldingen volgen in een latere fase.</p>' +
      '<div class="eb-app-frame">' +
      '<aside class="eb-side">' +
      '<p class="eb-company" id="ebCompany"><span class="eb-company-mark" aria-hidden="true">' + icon('homeSm') + '</span><span class="eb-company-name">' + esc(company) + '</span></p>' +
      '<nav class="eb-nav" aria-label="ELYAN Business">' +
      NAV.map(function (item) { return navLink(item, active); }).join('') +
      '</nav>' +
      '<p class="eb-side-note">Hulp nodig? Neem contact op met ELYAN via uw accountbeheerder.</p>' +
      '</aside>' +
      '<div class="eb-main">' +
      (opts.bare ? '' :
        '<header class="eb-page-head"><div><h1 class="eb-page-title">' + esc(opts.title || 'ELYAN Business') + '</h1>' +
        (opts.subtitle ? '<p class="eb-page-sub">' + esc(opts.subtitle) + '</p>' : '') +
        '</div></header>') +
      '<div id="profV1Body" class="eb-body"></div>' +
      '</div>' +
      '</div>' +
      '<nav class="eb-tabbar" aria-label="Mobiele navigatie">' +
      NAV.filter(function (item) { return item.mobile; }).map(function (item) {
        var on = item.id === active;
        return '<a class="' + (on ? 'is-active' : '') + '" href="' + esc(sampleHref(item.href)) + '"' +
          (on ? ' aria-current="page"' : '') + '>' + icon(item.icon) + '<span>' + esc(item.label) + '</span></a>';
      }).join('') +
      '<button type="button" id="ebMoreBtn"' + (active === 'meer' ? ' class="is-active"' : '') +
      ' aria-haspopup="dialog" aria-expanded="false" aria-controls="ebMore">' +
      icon('menu') + '<span>Meer</span></button>' +
      '</nav>' +
      '<div class="eb-more" id="ebMore" hidden>' +
      '<div class="eb-more-card" role="dialog" aria-label="Meer">' +
      '<p class="eb-more-title">Meer</p>' +
      MORE.map(function (item) {
        return '<a href="' + esc(sampleHref(item.href)) + '">' + esc(item.label) + '</a>';
      }).join('') +
      '<button type="button" id="ebMoreLogout">Uitloggen</button>' +
      '</div></div>' +
      '</div>';

    var moreBtn = document.getElementById('ebMoreBtn');
    var more = document.getElementById('ebMore');
    function openMore() {
      if (!more || !moreBtn) return;
      more.hidden = false;
      moreBtn.setAttribute('aria-expanded', 'true');
      moreBtn.classList.add('is-active');
    }
    function closeMore() {
      if (!more || !moreBtn) return;
      more.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
      if (active !== 'meer') moreBtn.classList.remove('is-active');
    }
    if (moreBtn && more) {
      moreBtn.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (more.hidden) openMore();
        else closeMore();
      });
      more.addEventListener('click', function (event) {
        if (event.target === more) closeMore();
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && more && !more.hidden) closeMore();
      });
    }
    var logout = document.getElementById('ebMoreLogout');
    if (logout) {
      logout.addEventListener('click', function () {
        if (isSamplePreview()) {
          closeMore();
          var note = document.getElementById('ebNotes');
          var notesBtn = document.getElementById('ebNotesBtn');
          if (note) {
            note.textContent = 'Uitloggen is niet beschikbaar in dit voorbeeld. Gebruik een echte account om uit te loggen.';
            note.hidden = false;
            if (notesBtn) notesBtn.setAttribute('aria-expanded', 'true');
          }
          return;
        }
        if (root.ElyanProfessionals) root.ElyanProfessionals.logout();
      });
    }
    var notesBtn = document.getElementById('ebNotesBtn');
    var notes = document.getElementById('ebNotes');
    if (notesBtn && notes) {
      notesBtn.addEventListener('click', function () {
        notes.hidden = !notes.hidden;
        notesBtn.setAttribute('aria-expanded', notes.hidden ? 'false' : 'true');
      });
    }
    if (opts.badge != null) setRequestBadge(opts.badge);
    return document.getElementById('profV1Body');
  }

  function setCompany(name) {
    var el = document.querySelector('.eb-company-name');
    if (el && name) el.textContent = name;
    var avatar = document.querySelector('.eb-biz-avatar');
    if (avatar && name) avatar.textContent = initials(name);
  }

  function setRequestBadge(count) {
    var badge = document.getElementById('ebRequestBadge');
    if (!badge) return;
    var n = Number(count);
    if (!isFinite(n) || n <= 0) {
      badge.hidden = true;
      badge.textContent = '';
      return;
    }
    badge.hidden = false;
    badge.textContent = n > 99 ? '99+' : String(n);
  }

  function companyName(session) {
    var m = session && session.memberships && session.memberships[0];
    var p = m && m.partner;
    return (p && (p.displayName || p.display_name)) || '';
  }

  root.ElyanProShell = {
    NAV: NAV,
    MORE: MORE,
    SAMPLE_COMPANY: SAMPLE_COMPANY,
    icon: icon,
    isSamplePreview: isSamplePreview,
    sampleHref: sampleHref,
    sampleBanner: sampleBanner,
    mountShell: mountShell,
    setCompany: setCompany,
    setRequestBadge: setRequestBadge,
    companyName: companyName
  };
})(typeof window !== 'undefined' ? window : global);
