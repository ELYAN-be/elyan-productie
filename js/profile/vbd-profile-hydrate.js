/**
 * Hydrate /vakbedrijf-demo modular sections from ElyanProfileModel.
 * Hides empty optional blocks. Keeps legacy booking/services scripts intact.
 */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function show(el, on) {
    if (!el) return;
    el.hidden = !on;
    if (on) el.style.display = '';
    else el.style.display = 'none';
  }
  function setText(sel, text) {
    var el = typeof sel === 'string' ? $(sel) : sel;
    if (el) el.textContent = text == null ? '' : String(text);
  }

  function formatMoney(n, currency) {
    if (n == null) return '';
    try {
      return new Intl.NumberFormat('nl-BE', { style: 'currency', currency: currency || 'EUR', maximumFractionDigits: 0 }).format(n);
    } catch (e) {
      return '€ ' + Math.round(n);
    }
  }

  function hydrateHeader(m) {
    $all('[data-vbd-company]').forEach(function (el) { el.textContent = m.displayName; });
    var cat = $('[data-vbd-category]');
    if (cat) {
      if (m.categories.length > 1) {
        cat.innerHTML = m.categories.map(function (c) {
          return '<span class="vbd-cat-chip">' + esc(c.label) + '</span>';
        }).join('');
        cat.classList.add('vbd-cat-multi');
      } else {
        cat.textContent = (m.categories[0] && m.categories[0].label) || '';
        cat.classList.remove('vbd-cat-multi');
      }
    }
    var web = $('#vbdWebsite');
    if (web) {
      if (m.website) {
        web.href = m.website;
        web.hidden = false;
      } else {
        web.hidden = true;
      }
    }
    var example = $('#vbdExampleBanner');
    show(example, !!m.exampleData);
    var mark = $('#vbdTrustOpen');
    if (mark) mark.hidden = !m.verified;
    if (typeof window.vbdPaintTrustRow === 'function') {
      window.vbdPaintTrustRow(m.reviews || window.__vbdReviewPack || null);
    }
  }

  function hydrateTrustPop(m) {
    var list = $('#vbdTrustCheckedList');
    var note = $('#vbdTrustNote');
    var explain = $('#vbdTrustExplain');
    if (list) {
      if (m.verification.checked.length) {
        list.innerHTML = m.verification.checked.map(function (t) {
          return '<li><span class="vbd-fact-check" aria-hidden="true">✓</span>' + esc(t) + '</li>';
        }).join('');
        show(list, true);
      } else {
        show(list, false);
      }
    }
    if (explain) {
      explain.textContent = m.verified
        ? 'ELYAN heeft onderstaande bedrijfsgegevens gecontroleerd. Vertrouwelijke documenten worden niet gepubliceerd.'
        : 'Dit profiel toont nog geen ELYAN-verificatiebadge.';
    }
    if (note) {
      note.textContent = m.exampleData
        ? 'Voorbeeldprofiel · illustratieve verificatiegegevens.'
        : 'Onderscheid: gecontroleerd door ELYAN versus eigen verklaringen van het vakbedrijf.';
    }
  }

  function hydrateAvailability(m) {
    var a = m.availability || {};
    setText('#vbdAvailStatus', a.statusLabel || '');
    setText('#vbdAvailNextVisit', a.nextVisitLabel || '');
    setText('#vbdAvailWorkStart', a.workStartLabel || '');
    setText('#vbdAvailResponse', a.responseTimeLabel || '');
    setText('#vbdAvailDuration', a.durationHint || '');
    setText('#vbdAvailUpdated', a.updatedAt ? ('Laatst bijgewerkt: ' + a.updatedAt) : '');
    setText('#vbdAvailVisitNote', a.visitNote || '');
    var free = $('#vbdAvailVisitFree');
    if (free) {
      if (a.visitFree === true) free.textContent = 'Plaatsbezoek: gratis (onder voorbehoud)';
      else if (a.visitFree === false) free.textContent = 'Plaatsbezoek: mogelijk betalend';
      else free.textContent = 'Plaatsbezoek: voorwaarden worden bevestigd';
    }
    var block = $('#vbdAvailExtra');
    show(block, !!(a.nextVisitLabel || a.workStartLabel || a.responseTimeLabel || a.durationHint || a.updatedAt));
  }

  function hydrateOverview(m) {
    var sec = $('#vbdOverview');
    show(sec, m.sections.overview);
    if (!m.sections.overview) return;
    setText('#vbdAboutLead', 'Over ' + m.displayName);
    setText('.vbd-about', m.description);
    var chips = $('#vbdFactChips');
    if (chips) {
      var bits = [];
      if (m.yearsActive) bits.push({ k: 'Ervaring', v: m.yearsActive + ' jaar' });
      if (m.foundedYear) bits.push({ k: 'Opgericht', v: m.foundedYear });
      if (m.place) bits.push({ k: 'Regio', v: m.place });
      chips.innerHTML = bits.map(function (b) {
        return '<li><span class="vbd-fact-check" aria-hidden="true">✓</span><strong>' + esc(b.v) + '</strong><em>' + esc(b.k) + '</em></li>';
      }).join('');
    }
    var meta = $('#vbdOverviewMeta');
    if (meta) {
      var rows = [];
      if (m.specialties.length) rows.push(['Specialisaties', m.specialties.join(' · ')]);
      if (m.strengths.length) rows.push(['Troeven', m.strengths.join(' · ')]);
      if (m.clientTypes.length) rows.push(['Klanten', m.clientTypes.join(' · ')]);
      if (m.serviceAreaText) rows.push(['Werkgebied', m.serviceAreaText]);
      if (m.languages.length) rows.push(['Talen', m.languages.join(', ')]);
      meta.innerHTML = rows.map(function (r) {
        return '<div class="vbd-meta-row"><span>' + esc(r[0]) + '</span><strong>' + esc(r[1]) + '</strong></div>';
      }).join('');
      show(meta, rows.length > 0);
    }
    var stats = $('#vbdStats');
    if (stats) {
      var s = m.stats;
      var items = [
        [s.employees, 'Medewerkers'],
        [s.installTeams, 'Installatieteams'],
        [s.advisors, 'Adviseurs'],
        [s.projectsCompleted, 'Projecten'],
        [s.branches, 'Vestigingen'],
        [s.yearlyCapacity, 'Projecten / jaar']
      ].filter(function (x) { return x[0] != null; });
      stats.innerHTML = items.map(function (x) {
        return '<li><strong>' + esc(String(x[0])) + '</strong><span>' + esc(x[1]) + '</span></li>';
      }).join('');
      show(stats, items.length > 0);
      show($('#vbdStatsWrap'), items.length > 0);
    }
  }

  function hydrateFacilities(m) {
    var sec = $('#vbdFacilities');
    show(sec, m.sections.facilities);
    if (!m.sections.facilities) return;
    var ul = $('#vbdFacilityList');
    if (!ul) return;
    ul.innerHTML = m.facilities.map(function (f) {
      return '<li class="vbd-facility"><span class="vbd-fact-check" aria-hidden="true">✓</span><span>' + esc(f.label) + '</span></li>';
    }).join('');
  }

  function openProjectSheet(p) {
    var sheet = $('#vbdProjectSheet');
    if (!sheet || !p) return;
    setText('#vbdProjectSheetTitle', p.title);
    setText('#vbdProjectSheetMeta', [p.categoryLabel, p.place, p.year].filter(Boolean).join(' · '));
    setText('#vbdProjectSheetBody', p.description || '');
    var media = $('#vbdProjectSheetMedia');
    if (media) {
      var img = (p.photos[0] && p.photos[0].src) || '';
      media.innerHTML = img
        ? '<img src="' + esc(img) + '" alt="' + esc((p.photos[0] && p.photos[0].alt) || p.title) + '">'
        : '';
    }
    var facts = $('#vbdProjectSheetFacts');
    if (facts) {
      var rows = [
        ['Oppervlakte', p.area],
        ['Budget', p.budgetLabel],
        ['Uitvoeringstermijn', p.duration],
        ['Materialen', (p.materials || []).join(', ')]
      ].filter(function (r) { return r[1]; });
      facts.innerHTML = rows.map(function (r) {
        return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
      }).join('');
      show(facts, rows.length > 0);
    }
    sheet.hidden = false;
    document.body.classList.add('vbd-project-sheet-open');
    requestAnimationFrame(function () { sheet.classList.add('is-open'); });
  }

  function closeProjectSheet() {
    var sheet = $('#vbdProjectSheet');
    if (!sheet || sheet.hidden) return;
    sheet.classList.remove('is-open');
    setTimeout(function () {
      if (!sheet.classList.contains('is-open')) {
        sheet.hidden = true;
        document.body.classList.remove('vbd-project-sheet-open');
      }
    }, 280);
  }

  function renderProjects(m, filterId) {
    var grid = $('#vbdRealGrid');
    if (!grid) return;
    var list = m.projects.filter(function (p) {
      return !filterId || filterId === 'all' || p.categoryId === filterId;
    });
    grid.innerHTML = list.map(function (p) {
      var img = (p.photos[0] && p.photos[0].src) || '';
      var meta = [p.place, p.year, p.area].filter(Boolean).join(' · ');
      return (
        '<button type="button" class="vbd-real-card" data-project-id="' + esc(p.id) + '" aria-label="' + esc(p.title) + '">' +
          (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : '') +
          '<span class="vbd-real-copy">' +
            '<span class="vbd-real-name">' + esc(p.title) + '</span>' +
            (meta ? '<span class="vbd-real-meta">' + esc(meta) + '</span>' : '') +
            (p.categoryLabel ? '<span class="vbd-real-cat">' + esc(p.categoryLabel) + '</span>' : '') +
          '</span>' +
        '</button>'
      );
    }).join('');
    $all('.vbd-real-card', grid).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-project-id');
        var proj = m.projects.filter(function (p) { return p.id === id; })[0];
        if (proj) openProjectSheet(proj);
      });
    });
    var count = $('#vbdRealCount');
    if (count) count.textContent = String(list.length);
  }

  function hydrateProjects(m) {
    var sec = $('#vbdRealisaties');
    var nav = $('a[href="#vbdRealisaties"]');
    show(sec, m.sections.projects);
    if (nav) show(nav, m.sections.projects);
    if (!m.sections.projects) return;

    var filters = $('#vbdRealFilters');
    var cats = {};
    m.projects.forEach(function (p) {
      if (p.categoryId) cats[p.categoryId] = p.categoryLabel || p.categoryId;
    });
    var catIds = Object.keys(cats);
    if (filters && catIds.length > 1) {
      filters.innerHTML =
        '<button type="button" class="vbd-real-filter is-on" data-cat="all">Alle</button>' +
        catIds.map(function (id) {
          return '<button type="button" class="vbd-real-filter" data-cat="' + esc(id) + '">' + esc(cats[id]) + '</button>';
        }).join('');
      show(filters, true);
      $all('.vbd-real-filter', filters).forEach(function (btn) {
        btn.addEventListener('click', function () {
          $all('.vbd-real-filter', filters).forEach(function (b) { b.classList.remove('is-on'); });
          btn.classList.add('is-on');
          renderProjects(m, btn.getAttribute('data-cat'));
        });
      });
    } else if (filters) {
      show(filters, false);
    }

    renderProjects(m, 'all');

    var closeBtn = $('#vbdProjectSheetClose');
    if (closeBtn && !closeBtn._bound) {
      closeBtn._bound = true;
      closeBtn.addEventListener('click', closeProjectSheet);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeProjectSheet();
      });
    }
  }

  function avgDim(reviews, key) {
    var vals = reviews.map(function (r) {
      return r.dimensions && r.dimensions[key] != null ? Number(r.dimensions[key]) : null;
    }).filter(function (n) { return n != null && isFinite(n); });
    if (!vals.length) return null;
    return Math.round((vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) * 10) / 10;
  }

  function paintReviewList(m, reviews) {
    var list = $('#vbdReviews .vbd-reviews-list');
    if (!list) return;
    list.innerHTML = reviews.slice(0, 6).map(function (r) {
      var sourceLabel = r.source === 'elyan' ? 'Via ELYAN' : (r.source === 'example' ? 'Voorbeeld' : 'Extern');
      return (
        '<article class="vbd-review">' +
          '<header class="vbd-review-meta">' +
            '<p class="vbd-review-name">' + esc(r.name) +
              (r.verified ? ' <span class="vbd-review-verified">Geverifieerd via ELYAN</span>' : '') +
            '</p>' +
            '<p class="vbd-review-stars" aria-label="' + esc(String(r.stars)) + ' van 5">' +
              '★ ' + esc(String(r.stars).replace('.', ',')) +
            '</p>' +
          '</header>' +
          '<p class="vbd-review-origin">' + esc(sourceLabel) + '</p>' +
          (r.category || r.date
            ? '<p class="vbd-review-sub">' + esc([r.category, r.date].filter(Boolean).join(' · ')) + '</p>'
            : '') +
          '<p class="vbd-review-text">' + esc(r.text) + '</p>' +
          (r.reply ? '<p class="vbd-review-reply"><strong>Reactie vakbedrijf:</strong> ' + esc(r.reply) + '</p>' : '') +
        '</article>'
      );
    }).join('');
  }

  function hydrateReviews(m) {
    var sec = $('#vbdReviews');
    var nav = $('a[href="#vbdReviews"]');
    var on = m.sections.reviews;
    show(sec, on);
    if (nav) show(nav, on);
    if (!on || !m.reviews) return;
    setText('#vbdReviewsTitle', 'Klantbeoordelingen');
    var numEl = $('.vbd-bk-score-num', sec);
    if (numEl) numEl.textContent = String(m.reviews.rating).replace('.', ',');
    setText('#vbdReviewsScoreLabel', m.reviews.rating >= 4.5 ? 'Uitstekend' : (m.reviews.rating >= 4 ? 'Zeer goed' : 'Goed'));
    setText('.vbd-reviews-source', m.reviews.count + ' beoordelingen' + (m.reviews.example ? ' · Voorbeelddata' : ''));

    var dist = $('#vbdReviewDist');
    if (dist && m.reviews.distribution) {
      var total = m.reviews.distribution.reduce(function (a, b) { return a + Number(b || 0); }, 0) || 1;
      dist.innerHTML = [5, 4, 3, 2, 1].map(function (star) {
        var n = Number(m.reviews.distribution[star - 1] || 0);
        var pct = Math.round((n / total) * 100);
        return (
          '<div class="vbd-dist-row" data-star="' + star + '">' +
            '<span>' + star + '★</span>' +
            '<span class="vbd-dist-track"><span style="width:' + pct + '%"></span></span>' +
            '<span>' + n + '</span>' +
          '</div>'
        );
      }).join('');
      show(dist, true);
    }

    var dims = $('#vbdReviewDims');
    if (dims) {
      var labels = [
        ['quality', 'Kwaliteit'],
        ['communication', 'Communicatie'],
        ['value', 'Prijs-kwaliteit'],
        ['reliability', 'Afspraken'],
        ['cleanliness', 'Netheid']
      ];
      var rows = labels.map(function (pair) {
        var v = avgDim(m.reviews.reviews, pair[0]);
        return v == null ? null : [pair[1], v];
      }).filter(Boolean);
      if (rows.length) {
        dims.innerHTML = rows.map(function (r) {
          return '<div class="vbd-dim-row"><span>' + esc(r[0]) + '</span><strong>' + esc(String(r[1]).replace('.', ',')) + '/5</strong></div>';
        }).join('');
        show(dims, true);
      } else {
        show(dims, false);
      }
    }

    var toolbar = $('#vbdReviewToolbar');
    var sortEl = $('#vbdReviewSort');
    var filterEl = $('#vbdReviewFilter');
    function applyReviewView() {
      var sort = sortEl ? sortEl.value : 'newest';
      var filter = filterEl ? filterEl.value : 'all';
      var rows = m.reviews.reviews.slice();
      if (filter === 'elyan') rows = rows.filter(function (r) { return r.source === 'elyan'; });
      if (filter === 'external') rows = rows.filter(function (r) { return r.source !== 'elyan' && r.source !== 'example'; });
      rows.sort(function (a, b) {
        if (sort === 'highest') return (b.stars || 0) - (a.stars || 0);
        if (sort === 'lowest') return (a.stars || 0) - (b.stars || 0);
        return String(b.date || '').localeCompare(String(a.date || ''));
      });
      paintReviewList(m, rows);
    }
    if (toolbar && m.reviews.reviews.length > 1) {
      show(toolbar, true);
      if (sortEl && !sortEl._bound) {
        sortEl._bound = true;
        sortEl.addEventListener('change', applyReviewView);
      }
      if (filterEl && !filterEl._bound) {
        filterEl._bound = true;
        filterEl.addEventListener('change', applyReviewView);
      }
    }
    applyReviewView();
    window.__vbdReviewPack = m.reviews;
    if (typeof window.vbdPaintTrustRow === 'function') {
      window.vbdPaintTrustRow(m.reviews);
    }
  }

  function hydrateProcess(m) {
    var sec = $('#vbdProcess');
    show(sec, m.sections.process);
    if (!m.sections.process) return;
    var ol = $('#vbdProcessList');
    if (!ol) return;
    ol.innerHTML = m.process.map(function (step, i) {
      return (
        '<li>' +
          '<span class="vbd-process-num">' + (i + 1) + '</span>' +
          '<div><strong>' + esc(step.title) + '</strong>' +
          (step.text ? '<p>' + esc(step.text) + '</p>' : '') +
          '</div>' +
        '</li>'
      );
    }).join('');
  }

  function hydrateVerification(m) {
    var sec = $('#vbdVerification');
    show(sec, m.sections.verification);
    if (!m.sections.verification) return;
    var checked = $('#vbdVerifyChecked');
    var declared = $('#vbdVerifyDeclared');
    var guarantees = $('#vbdVerifyGuarantees');
    if (checked) {
      checked.innerHTML = m.verification.checked.map(function (t) {
        return '<li><span class="vbd-fact-check">✓</span>' + esc(t) + '</li>';
      }).join('');
    }
    if (declared) {
      declared.innerHTML = m.verification.selfDeclared.map(function (t) {
        return '<li>' + esc(t) + '</li>';
      }).join('');
      show(declared.parentElement, m.verification.selfDeclared.length > 0);
    }
    if (guarantees) {
      guarantees.innerHTML = m.verification.guarantees.map(function (t) {
        return '<li>' + esc(t) + '</li>';
      }).join('');
      show(guarantees.parentElement, m.verification.guarantees.length > 0);
    }
  }

  function hydrateContact(m) {
    var sec = $('#vbdContactOfficial');
    show(sec, m.sections.contact);
    if (!m.sections.contact) return;
    var c = m.contact;
    var dl = $('#vbdContactFacts');
    if (!dl) return;
    var rows = [
      ['Commerciële naam', c.commercialName],
      ['Officiële naam', c.legalName],
      ['Ondernemingsnr.', c.companyNumber],
      ['Btw-nummer', c.vatNumber],
      ['Adres', c.address],
      ['Openingsuren', c.hours],
      ['Talen', (c.languages || []).join(', ')]
    ].filter(function (r) { return r[1]; });
    dl.innerHTML = rows.map(function (r) {
      return '<div><span>' + esc(r[0]) + '</span><strong>' + esc(r[1]) + '</strong></div>';
    }).join('');
    var phone = $('#vbdContactPhone');
    var email = $('#vbdContactEmail');
    var site = $('#vbdContactSite');
    if (phone) {
      if (c.phone) { phone.href = 'tel:' + c.phone.replace(/\s/g, ''); phone.textContent = c.phone; show(phone, true); }
      else show(phone, false);
    }
    if (email) {
      if (c.email) { email.href = 'mailto:' + c.email; email.textContent = c.email; show(email, true); }
      else show(email, false);
    }
    if (site) {
      if (c.website) { site.href = c.website; site.textContent = c.website.replace(/^https?:\/\//, ''); show(site, true); }
      else show(site, false);
    }
    var socialHost = $('#vbdContactSocial');
    if (!socialHost) {
      socialHost = document.createElement('div');
      socialHost.id = 'vbdContactSocial';
      socialHost.className = 'vbd-contact-social';
      var links = $('#vbdContactOfficial .vbd-contact-links');
      if (links) links.parentNode.insertBefore(socialHost, links.nextSibling);
    }
    if (socialHost) {
      var social = c.social || {};
      var socialRows = [
        ['Facebook', social.facebook],
        ['Instagram', social.instagram],
        ['LinkedIn', social.linkedin],
        ['YouTube', social.youtube]
      ].filter(function (r) { return r[1]; });
      socialHost.innerHTML = socialRows.map(function (r) {
        return '<a href="' + esc(r[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(r[0]) + '</a>';
      }).join('');
      show(socialHost, socialRows.length > 0);
    }
    if (c.phone) {
      $all('a[href^="tel:"]').forEach(function (a) {
        if (a.id === 'vbdContactPhone' || a.classList.contains('vbd-contact-bar-call') || a.id === 'vbdStickyCall' || a.classList.contains('vbd-expertise-urgent-link')) {
          a.href = 'tel:' + c.phone.replace(/\s/g, '');
        }
      });
    }
  }

  function hydrateArea(m) {
    if (m.serviceAreaText) setText('#vbdAreaRegion', m.serviceAreaText);
    var host = $('#vbdBranches');
    if (!host) {
      var area = $('#vbdArea');
      if (area && (m.branches.length || m.areas.length)) {
        host = document.createElement('div');
        host.id = 'vbdBranches';
        host.className = 'vbd-branches';
        var form = $('#vbdAreaForm');
        if (form) area.insertBefore(host, form);
        else area.appendChild(host);
      }
    }
    if (!host) return;
    var html = '';
    if (m.branches.length) {
      html += '<h3 class="vbd-sec-subtitle">Vestigingen</h3><ul class="vbd-branch-list">' +
        m.branches.map(function (b) {
          var line = [b.label || b.city, b.address].filter(Boolean).join(' — ');
          return '<li>' + esc(line) + (b.countryCode ? ' <span class="vbd-branch-cc">' + esc(b.countryCode) + '</span>' : '') + '</li>';
        }).join('') + '</ul>';
    }
    if (m.areas.length) {
      html += '<h3 class="vbd-sec-subtitle">Werkgebieden</h3><ul class="vbd-branch-list">' +
        m.areas.map(function (a) {
          var bits = [a.label];
          if (a.radiusKm) bits.push('± ' + a.radiusKm + ' km');
          if (a.countryCode) bits.push(a.countryCode);
          return '<li>' + esc(bits.filter(Boolean).join(' · ')) + '</li>';
        }).join('') + '</ul>';
    }
    host.innerHTML = html;
    show(host, !!html);
  }

  function hydrateRatesExtras(m) {
    var note = $('#vbdRatesCompareNote');
    if (note) {
      note.textContent = 'Richtprijzen helpen vergelijken. Maatwerk blijft mogelijk zonder vaste prijs. Laatste update waar bekend per regel.';
      show(note, m.sections.rates);
    }
  }

  function syncNav(m) {
    [
      ['#vbdOverview', m.sections.overview],
      ['#vbdRealisaties', m.sections.projects],
      ['#vbdReviews', m.sections.reviews]
    ].forEach(function (pair) {
      var a = $('a[href="' + pair[0] + '"]');
      if (a) show(a, !!pair[1]);
    });
  }

  function run() {
    if (!globalThis.ElyanProfileModel) return;
    var raw = globalThis.VBD_COMPANY || globalThis.ELYAN_PROFILE_DEMO || {};
    var m = globalThis.ElyanProfileModel.normalize(raw);
    globalThis.__elyanProfile = m;
    /* Keep legacy consumers on normalized rates/services aliases */
    if (globalThis.VBD_COMPANY) {
      globalThis.VBD_COMPANY.rates = m.rates;
      globalThis.VBD_COMPANY.services = m.services;
      globalThis.VBD_COMPANY.projects = m.projects;
    }
    hydrateHeader(m);
    hydrateTrustPop(m);
    hydrateAvailability(m);
    hydrateOverview(m);
    hydrateFacilities(m);
    hydrateProjects(m);
    hydrateReviews(m);
    hydrateProcess(m);
    hydrateVerification(m);
    hydrateContact(m);
    hydrateArea(m);
    hydrateRatesExtras(m);
    syncNav(m);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
