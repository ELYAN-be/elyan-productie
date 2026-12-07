/**
 * Homepage marketplace showcase — `#vakbedrijven-bij-elyan` only.
 * Labeled demo contractors (not live supply). No hero/header/nav. No real requests.
 */
(function (global) {
  'use strict';

  var ROOT = '#vakbedrijven-bij-elyan';
  var MAX_CARDS = 8;

  var COVERS = {
    dak: '/assets/photos/demo-roof-1.jpg',
    dak2: '/assets/photos/demo-roof-2.jpg',
    dak3: '/assets/photos/demo-roof-3.jpg',
    bath: '/assets/photos/demo-bath-1.jpg',
    bath2: '/assets/photos/demo-bath-2.jpg',
    bath3: '/assets/photos/demo-bath-3.jpg',
    kitchen: '/assets/photos/demo-kitchen-1.jpg',
    kitchen2: '/assets/photos/demo-kitchen-2.jpg',
    kitchen3: '/assets/photos/demo-kitchen-3.jpg',
    facade: '/assets/photos/elyan-business-facade.jpg',
    residence: '/assets/photos/elyan-business-residence.jpg'
  };

  var MARKET = {
    dakwerken: '€ 160 – € 230 / m²',
    badkamer: '€ 6.500 – € 18.000',
    keuken: '€ 8.000 – € 22.000',
    'ramen-deuren': '€ 600 – € 1.200 / m²',
    isolatie: '€ 25 – € 120 / m²',
    verwarming: '€ 15.000 – € 25.000',
    elektriciteit: 'Op aanvraag',
    gevel: '€ 80 – € 220 / m²',
    vloeren: '€ 45 – € 140 / m²',
    schilderwerken: '€ 18 – € 45 / m²'
  };

  var CAT_LABELS = {
    dakwerken: 'Dakwerken',
    badkamer: 'Badkamer',
    keuken: 'Keuken',
    'ramen-deuren': 'Ramen & deuren',
    isolatie: 'Isolatie',
    verwarming: 'Verwarming',
    elektriciteit: 'Elektriciteit',
    gevel: 'Gevel',
    vloeren: 'Vloeren',
    schilderwerken: 'Schilderwerk'
  };

  var DEFS = [
    {
      slug: 'noord-dakatelier',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Noord Dakatelier',
      primaryCategoryId: 'dakwerken',
      city: 'Antwerpen',
      visitLabel: 'binnen 2 weken',
      topChoice: true,
      demoRating: { rating: 4.9, count: 31 },
      gallery: [COVERS.dak, COVERS.dak2, COVERS.dak3],
      yearsActive: 18,
      teamSize: 'Eigen team',
      prefer: 'Heldere planning',
      strength: 'Dakrenovatie'
    },
    {
      slug: 'demo-atelier-badkamer',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Atelier Badkamer',
      primaryCategoryId: 'badkamer',
      city: 'Mechelen',
      province: 'Antwerpen',
      visitLabel: 'vanaf oktober',
      demoRating: { rating: 4.8, count: 18 },
      gallery: [COVERS.bath, COVERS.bath2, COVERS.bath3],
      prefer: 'Nette afwerking',
      strength: 'Inloopdouches'
    },
    {
      slug: 'demo-keukenhuis-rivier',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Keukenhuis Rivier',
      primaryCategoryId: 'keuken',
      city: 'Gent',
      province: 'Oost-Vlaanderen',
      visitLabel: 'op aanvraag',
      demoRating: { rating: 4.7, count: 42 },
      gallery: [COVERS.kitchen, COVERS.kitchen2, COVERS.kitchen3],
      prefer: 'Montage inbegrepen',
      strength: 'Maatwerk'
    },
    {
      slug: 'demo-raam-en-vorm',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Raam & Vorm',
      primaryCategoryId: 'ramen-deuren',
      city: 'Leuven',
      province: 'Vlaams-Brabant',
      visitLabel: 'op afspraak',
      demoRating: { rating: 4.9, count: 12 },
      gallery: [COVERS.residence, COVERS.facade],
      prefer: 'Nette plaatsing'
    },
    {
      slug: 'demo-therma-isolatie',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Therma Isolatie',
      primaryCategoryId: 'isolatie',
      city: 'Hasselt',
      province: 'Limburg',
      visitLabel: 'binnen 2 weken',
      demoRating: { rating: 4.8, count: 24 },
      gallery: [COVERS.facade, COVERS.residence],
      prefer: 'Duidelijke stappen'
    },
    {
      slug: 'demo-warmte-atelier',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Warmte Atelier',
      primaryCategoryId: 'verwarming',
      city: 'Brugge',
      province: 'West-Vlaanderen',
      visitLabel: 'vanaf oktober',
      demoRating: { rating: 4.8, count: 27 },
      gallery: [COVERS.residence, COVERS.kitchen2],
      prefer: 'Woningrenovatie'
    },
    {
      slug: 'demo-volt-en-woning',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Volt & Woning',
      primaryCategoryId: 'elektriciteit',
      city: 'Aalst',
      province: 'Oost-Vlaanderen',
      visitLabel: 'op aanvraag',
      demoRating: { rating: 4.6, count: 15 },
      gallery: [COVERS.kitchen3, COVERS.residence],
      prefer: 'Keuring inbegrepen',
      strength: 'Laadpalen'
    },
    {
      slug: 'demo-lijn-schilderwerken',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Lijn Schilderwerken',
      primaryCategoryId: 'schilderwerken',
      city: 'Brussel',
      visitLabel: 'op aanvraag',
      demoRating: { rating: 4.9, count: 36 },
      gallery: [COVERS.facade, COVERS.bath2],
      prefer: 'Binnen & buiten',
      strength: 'Strakke afwerking'
    }
  ];

  var state = { categoryId: '', bound: false };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function lucide(name) {
    var a = ' fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"';
    var inner = '';
    if (name === 'wrench') {
      inner = '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"' + a + '/>';
    } else if (name === 'house') {
      inner = '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"' + a + '/><polyline points="9 22 9 12 15 12 15 22"' + a + '/>';
    } else if (name === 'radiator') {
      inner =
        '<path d="M2 12h20"' + a + '/><path d="M4 8v8"' + a + '/><path d="M8 6v12"' + a + '/>' +
        '<path d="M12 6v12"' + a + '/><path d="M16 6v12"' + a + '/><path d="M20 8v8"' + a + '/>';
    } else if (name === 'zap') {
      inner = '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"' + a + '/>';
    } else if (name === 'paint-roller') {
      inner =
        '<rect x="3" y="3" width="12" height="6" rx="1"' + a + '/><path d="M15 6h2a2 2 0 0 1 2 2v2"' + a + '/>' +
        '<path d="M9 11v8a1 1 0 0 0 1 1h1"' + a + '/>';
    } else if (name === 'badge-check') {
      inner =
        '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"' + a + '/>' +
        '<path d="m9 12 2 2 4-4"' + a + '/>';
    } else if (name === 'calendar-days') {
      inner =
        '<rect x="3" y="4" width="18" height="18" rx="2"' + a + '/><path d="M16 2v4M8 2v4M3 10h18"' + a + '/>';
    } else if (name === 'award') {
      inner =
        '<circle cx="12" cy="8" r="6"' + a + '/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"' + a + '/>';
    } else if (name === 'users') {
      inner =
        '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"' + a + '/><circle cx="9" cy="7" r="4"' + a + '/>' +
        '<path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"' + a + '/>';
    } else {
      inner = '<circle cx="12" cy="12" r="9"' + a + '/>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  }

  function chipIcon(id) {
    if (id === 'all') return lucide('wrench');
    if (id === 'isolatie') return lucide('house');
    if (id === 'verwarming') return lucide('radiator');
    if (id === 'elektriciteit') return lucide('zap');
    if (id === 'schilderwerken') return lucide('paint-roller');
    return lucide('wrench');
  }

  function featureIcon(label) {
    var s = String(label || '').toLowerCase();
    if (s.indexOf('geverifieerd') >= 0) return lucide('badge-check');
    if (s.indexOf('ervaring') >= 0) return lucide('award');
    if (s.indexOf('team') >= 0) return lucide('users');
    return lucide('calendar-days');
  }

  function availText(visit) {
    var core = String(visit || '').replace(/^beschikbaar\s+/i, '').trim();
    if (!core) return '';
    if (/^binnen\s/i.test(core)) return 'Beschikbaar ' + core.charAt(0).toLowerCase() + core.slice(1);
    return core.charAt(0).toUpperCase() + core.slice(1);
  }

  function priceText(catId) {
    var raw = MARKET[catId] || 'Op aanvraag';
    return String(raw).replace(/\s*[–—-]\s*/g, '\u00a0–\u00a0').replace(/€\s+/g, '€\u00a0');
  }

  function featuresFor(def) {
    var items = ['Geverifieerd'];
    if (def.prefer) items.push(def.prefer);
    if (def.yearsActive) items.push(def.yearsActive + ' j. ervaring');
    if (def.teamSize) items.push(def.teamSize);
    if (def.strength && items.indexOf(def.strength) < 0) items.push(def.strength);
    return items.slice(0, 4);
  }

  function cards() {
    return DEFS.map(function (def) {
      return {
        illustrative: true,
        isSample: true,
        slug: def.slug,
        profilePath: def.profilePath || '/vakbedrijf-demo',
        displayName: def.displayName,
        primaryCategoryId: def.primaryCategoryId,
        categoryLabel: CAT_LABELS[def.primaryCategoryId] || def.primaryCategoryId,
        city: def.city,
        province: def.province || '',
        visitLabel: def.visitLabel,
        topChoice: !!def.topChoice,
        demoRating: def.demoRating || null,
        gallery: def.gallery || [],
        features: featuresFor(def),
        priceLine: priceText(def.primaryCategoryId)
      };
    });
  }

  function filteredCards() {
    var all = cards();
    if (!state.categoryId) return all.slice(0, MAX_CARDS);
    return all.filter(function (c) { return c.primaryCategoryId === state.categoryId; }).slice(0, MAX_CARDS);
  }

  function ratingHtml(card) {
    var r = card.demoRating;
    if (!(r && r.rating != null && r.count != null)) {
      return (
        '<div class="vk-rating is-missing">' +
          '<span class="vk-rating-badge">Voorbeeld</span>' +
          '<span class="vk-rating-count">Illustratief</span>' +
        '</div>'
      );
    }
    return (
      '<div class="vk-rating">' +
        '<span class="vk-rating-badge">' +
          esc(String(r.rating).replace('.', ',')) +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z" fill="currentColor"/></svg>' +
        '</span>' +
        '<span class="vk-rating-count">' + esc(String(r.count)) + ' reviews</span>' +
      '</div>'
    );
  }

  function cardHtml(card) {
    var href = card.profilePath || '/vakbedrijf-demo';
    var loc = [card.categoryLabel, card.city, card.province].filter(Boolean).join(' · ');
    var avail = availText(card.visitLabel);
    var gallery = card.gallery || [];
    var slides = gallery.length
      ? gallery.map(function (src, i) {
          return (
            '<div class="vk-slide' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '">' +
              '<img src="' + esc(src) + '" alt="" loading="' + (i === 0 ? 'eager' : 'lazy') + '" decoding="async">' +
            '</div>'
          );
        }).join('')
      : '<div class="vk-slide is-active"><span class="vk-media-ph" aria-hidden="true">ELYAN</span></div>';
    var dots = gallery.length > 1
      ? '<div class="vk-dots" aria-hidden="true">' +
          gallery.map(function (_, i) {
            return '<span class="vk-dot' + (i === 0 ? ' is-active' : '') + '"></span>';
          }).join('') +
        '</div>'
      : '';
    var nav = gallery.length > 1
      ? (
          '<button type="button" class="vk-media-nav vk-media-prev" data-carousel-prev aria-label="Vorige foto">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>' +
          '<button type="button" class="vk-media-nav vk-media-next" data-carousel-next aria-label="Volgende foto">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>'
        )
      : '';
    var badge = card.topChoice
      ? '<span class="vk-media-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z"/></svg>Topkeuze</span>'
      : '<span class="vk-demo-chip">Voorbeeld</span>';
    var feats = (card.features || []).map(function (f) {
      return '<li>' + featureIcon(f) + '<span>' + esc(f) + '</span></li>';
    }).join('');

    return (
      '<article class="vk-card is-illustrative' + (card.topChoice ? ' is-top-choice' : '') + '" data-slug="' + esc(card.slug) + '">' +
        '<div class="vk-card-shell">' +
          '<div class="vk-media' + (gallery.length > 1 ? ' has-carousel' : '') + '" data-card-carousel>' +
            '<div class="vk-slides">' + slides + '</div>' +
            nav + dots + badge +
          '</div>' +
          '<div class="vk-body">' +
            '<div class="vk-body-main">' +
              '<div class="vk-body-head">' +
                '<div class="vk-title-block">' +
                  '<h3 class="vk-name">' +
                    '<a class="vk-name-text" href="' + esc(href) + '">' + esc(card.displayName) + '</a>' +
                    '<span class="vk-verified" title="Voorbeeld · geverifieerd in demo" aria-label="Voorbeeld">' +
                      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m8.2 12.2 2.4 2.4 5.2-5.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                    '</span>' +
                  '</h3>' +
                  (loc ? '<p class="vk-loc">' + esc(loc) + '</p>' : '') +
                '</div>' +
                ratingHtml(card) +
              '</div>' +
              (feats ? '<ul class="vk-features">' + feats + '</ul>' : '') +
            '</div>' +
            '<div class="vk-body-foot">' +
              (avail
                ? '<p class="vk-avail">' + lucide('calendar-days') + '<span>' + esc(avail) + '</span></p>'
                : '<span class="vk-avail-spacer" aria-hidden="true"></span>') +
              '<div class="vk-foot-right">' +
                '<div class="vk-deal">' +
                  '<span class="vk-deal-label">Richtprijs</span>' +
                  '<span class="vk-deal-price">' + esc(card.priceLine) + '</span>' +
                '</div>' +
                '<a class="vk-profile-btn" href="' + esc(href) + '">' +
                  'Bekijk voorbeeld' +
                  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  function catsHtml() {
    var featured = [
      { id: '', label: 'Alle vakmannen', icon: 'all' },
      { id: 'isolatie', label: 'Isolatie', icon: 'isolatie' },
      { id: 'verwarming', label: 'Verwarming', icon: 'verwarming' },
      { id: 'elektriciteit', label: 'Elektriciteit', icon: 'elektriciteit' },
      { id: 'schilderwerken', label: 'Schilderwerk', icon: 'schilderwerken' }
    ];
    return (
      '<div class="vk-cats" role="tablist" aria-label="Voorbeeldvakgebieden">' +
        featured.map(function (t) {
          var selected = state.categoryId === t.id;
          return (
            '<button type="button" class="vk-cat-tile' + (selected ? ' is-selected' : '') + '" data-hp-mp-cat="' + esc(t.id) + '"' +
              (selected ? ' aria-current="true"' : '') + '>' +
              '<span class="vk-cat-ico">' + chipIcon(t.icon) + '</span>' +
              '<span class="vk-cat-label">' + esc(t.label) + '</span>' +
            '</button>'
          );
        }).join('') +
      '</div>'
    );
  }

  function bindCarousel(root) {
    root.querySelectorAll('[data-card-carousel]').forEach(function (media) {
      var slides = media.querySelectorAll('.vk-slide');
      if (slides.length < 2) return;
      var dots = media.querySelectorAll('.vk-dot');
      var i = 0;
      function show(n) {
        i = (n + slides.length) % slides.length;
        slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === i); });
        dots.forEach(function (d, idx) { d.classList.toggle('is-active', idx === i); });
      }
      var prev = media.querySelector('[data-carousel-prev]');
      var next = media.querySelector('[data-carousel-next]');
      if (prev) prev.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); show(i - 1); });
      if (next) next.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); show(i + 1); });
    });
  }

  function setDemoChrome(on) {
    var section = document.querySelector(ROOT);
    if (!section) return;
    section.classList.toggle('is-mp-demo', !!on);
    var banner = document.querySelector('#hpMpDemoBanner');
    if (banner) banner.hidden = !on;
    var cats = document.querySelector('#hpMpCats');
    if (cats) cats.hidden = !on;
    var compareWork = document.querySelector('#hpCompareBar .hp-compare-field--work');
    if (compareWork) compareWork.hidden = !!on;
    var filtersBtn = document.querySelector('#hpCompareFilters');
    if (filtersBtn) filtersBtn.hidden = true;
    var sortHost = document.querySelector('#hpSortHost');
    if (sortHost) sortHost.hidden = true;
  }

  function render() {
    var catsHost = document.querySelector('#hpMpCats');
    var grid = document.querySelector('#hpProGrid');
    var loading = document.querySelector('#hpProLoading');
    var empty = document.querySelector('#hpProEmpty');
    var err = document.querySelector('#hpProError');
    var foot = document.querySelector('#hpProFoot');
    var count = document.querySelector('#hpCompareCount');
    var list = filteredCards();

    setDemoChrome(true);
    if (loading) loading.hidden = true;
    if (empty) empty.hidden = true;
    if (err) err.hidden = true;
    if (catsHost) {
      catsHost.hidden = false;
      catsHost.innerHTML = catsHtml();
    }
    if (grid) {
      grid.hidden = false;
      grid.classList.add('hp-mp-list');
      grid.innerHTML = list.map(cardHtml).join('');
      bindCarousel(grid);
    }
    if (count) {
      count.hidden = false;
      count.textContent = list.length + ' voorbeeld' + (list.length === 1 ? '' : 'en') + ' · geen live vakbedrijven';
    }
    if (foot) {
      foot.hidden = false;
      var link = document.querySelector('#hpProAllLink');
      if (link) {
        link.setAttribute('href', '/vakbedrijf-demo');
        link.innerHTML = 'Bekijk volledig voorbeeldprofiel <span aria-hidden="true">→</span>';
      }
    }
  }

  function bind() {
    if (state.bound) return;
    state.bound = true;
    var section = document.querySelector(ROOT);
    if (!section) return;
    section.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-hp-mp-cat]');
      if (!btn || !section.contains(btn)) return;
      state.categoryId = btn.getAttribute('data-hp-mp-cat') || '';
      render();
    });
  }

  function mount() {
    if (!document.querySelector(ROOT)) return false;
    bind();
    render();
    return true;
  }

  function unmount() {
    setDemoChrome(false);
    var catsHost = document.querySelector('#hpMpCats');
    if (catsHost) {
      catsHost.hidden = true;
      catsHost.innerHTML = '';
    }
  }

  global.ElyanHomepageMarketplaceEmbed = {
    mount: mount,
    unmount: unmount,
    isActive: function () {
      var section = document.querySelector(ROOT);
      return !!(section && section.classList.contains('is-mp-demo'));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
