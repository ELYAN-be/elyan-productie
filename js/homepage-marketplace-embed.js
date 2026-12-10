/**
 * Homepage marketplace showcase — `#vakbedrijven-bij-elyan` only.
 * Labeled demo contractors (not live supply). No hero/header/nav. No real requests.
 */
(function (global) {
  'use strict';

  var ROOT = '#vakbedrijven-bij-elyan';
  var MAX_CARDS = 8;
  var FAV_KEY = 'elyan.hpMp.favorites';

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
      visitLabel: 'Binnen 2 weken beschikbaar',
      topChoice: true,
      demoRating: { rating: 4.9, count: 31 },
      gallery: [COVERS.dak, COVERS.dak2, COVERS.dak3],
      features: ['Platte daken', 'Hellende daken', 'Dakisolatie'],
      priceLabel: 'Richtprijs per m²',
      priceLine: '€ 160 – € 230'
    },
    {
      slug: 'demo-atelier-badkamer',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Atelier Badkamer',
      primaryCategoryId: 'badkamer',
      city: 'Mechelen',
      province: 'Antwerpen',
      visitLabel: 'Vanaf oktober beschikbaar',
      demoRating: { rating: 4.8, count: 18 },
      gallery: [COVERS.bath, COVERS.bath2, COVERS.bath3],
      features: ['Totaalrenovatie', 'Inloopdouches', 'Sanitair'],
      priceLabel: 'Richtprijs per project',
      priceLine: '€ 6.500 – € 18.000'
    },
    {
      slug: 'demo-keukenhuis-rivier',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Keukenhuis Rivier',
      primaryCategoryId: 'keuken',
      city: 'Gent',
      province: 'Oost-Vlaanderen',
      visitLabel: 'Op aanvraag',
      demoRating: { rating: 4.7, count: 42 },
      gallery: [COVERS.kitchen, COVERS.kitchen2, COVERS.kitchen3],
      features: ['Maatwerk', 'Keukenrenovatie', 'Montage'],
      priceLabel: '',
      priceLine: 'Prijs op aanvraag'
    },
    {
      slug: 'demo-raam-en-vorm',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Raam & Vorm',
      primaryCategoryId: 'ramen-deuren',
      city: 'Leuven',
      province: 'Vlaams-Brabant',
      visitLabel: 'Op afspraak',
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
      visitLabel: 'Binnen 2 weken',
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
      visitLabel: 'Vanaf oktober',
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
      visitLabel: 'Direct beschikbaar',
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
      visitLabel: 'Op aanvraag',
      demoRating: { rating: 4.9, count: 36 },
      gallery: [COVERS.facade, COVERS.bath2],
      prefer: 'Binnen & buiten',
      strength: 'Strakke afwerking'
    }
  ];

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
    if (name === 'badge-check') {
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
    } else if (name === 'map-pin') {
      inner =
        '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"' + a + '/>' +
        '<circle cx="12" cy="10" r="3"' + a + '/>';
    } else if (name === 'heart') {
      inner =
        '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"' + a + '/>';
    } else if (name === 'briefcase') {
      inner =
        '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"' + a + '/>' +
        '<rect width="20" height="14" x="2" y="6" rx="2"' + a + '/>';
    } else {
      inner = '<circle cx="12" cy="12" r="9"' + a + '/>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  }

  function readFavorites() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(FAV_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  }

  function writeFavorites(list) {
    try {
      if (global.localStorage) global.localStorage.setItem(FAV_KEY, JSON.stringify(list));
    } catch (e) { /* ignore quota / private mode */ }
  }

  function isFavorite(slug) {
    return readFavorites().indexOf(slug) >= 0;
  }

  function toggleFavorite(slug) {
    var list = readFavorites();
    var i = list.indexOf(slug);
    if (i >= 0) list.splice(i, 1);
    else list.push(slug);
    writeFavorites(list);
    return list.indexOf(slug) >= 0;
  }

  function featureIcon(label) {
    var s = String(label || '').toLowerCase();
    if (s.indexOf('geverifieerd') >= 0) return lucide('badge-check');
    if (s.indexOf('ervaring') >= 0) return lucide('award');
    if (s.indexOf('team') >= 0) return lucide('users');
    return lucide('calendar-days');
  }

  function verifiedBadgeHtml() {
    return (
      '<span class="vk-verified" title="Geverifieerd" aria-label="Geverifieerd">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path fill="currentColor" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>' +
          '<path d="m9 12 2 2 4-4" fill="none" stroke="#fff" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
      '</span>'
    );
  }

  function availText(visit) {
    var original = String(visit || '').trim().replace(/\s+/g, ' ');
    var raw = original
      .replace(/^beschikbaar\s+/i, '')
      .toLowerCase();
    if (!raw) return '';
    if (/^binnen\s*2\s*weken(\s+beschikbaar)?$/.test(raw) || /^binnen\s*twee\s*weken(\s+beschikbaar)?$/.test(raw)) {
      return /beschikbaar/.test(raw) ? 'Binnen 2 weken beschikbaar' : 'Binnen 2 weken';
    }
    if (/^vanaf\s+oktober(\s+beschikbaar)?$/.test(raw)) {
      return /beschikbaar/.test(raw) ? 'Vanaf oktober beschikbaar' : 'Vanaf oktober';
    }
    if (/^op\s+aanvraag$/.test(raw)) return 'Op aanvraag';
    if (/^op\s+afspraak$/.test(raw)) return 'Op afspraak';
    if (/^direct/.test(raw)) return 'Direct beschikbaar';
    return original.charAt(0).toUpperCase() + original.slice(1);
  }

  function priceText(raw) {
    return String(raw == null ? '' : raw).replace(/\s*[–—-]\s*/g, '\u00a0–\u00a0').replace(/€\s+/g, '€\u00a0');
  }

  function featuresFor(def) {
    if (Array.isArray(def.features) && def.features.length) {
      return def.features.slice(0, 4);
    }
    var items = ['Geverifieerd'];
    if (def.prefer) items.push(def.prefer);
    if (def.yearsActive) items.push(def.yearsActive + ' j. ervaring');
    if (def.teamSize) items.push(def.teamSize);
    if (def.strength && items.indexOf(def.strength) < 0) items.push(def.strength);
    return items.slice(0, 4);
  }

  function cards() {
    return DEFS.slice(0, MAX_CARDS).map(function (def) {
      var priceRaw = Object.prototype.hasOwnProperty.call(def, 'priceLine')
        ? def.priceLine
        : (MARKET[def.primaryCategoryId] || 'Op aanvraag');
      var priceLabel = Object.prototype.hasOwnProperty.call(def, 'priceLabel')
        ? def.priceLabel
        : 'Richtprijs';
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
        priceLabel: priceLabel,
        priceLine: priceText(priceRaw)
      };
    });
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
          '<svg class="vk-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FFB000" d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z"/></svg>' +
          esc(String(r.rating).replace('.', ',')) +
        '</span>' +
        '<span class="vk-rating-count">(' + esc(String(r.count)) + ' reviews)</span>' +
      '</div>'
    );
  }

  function availOnPhotoHtml(avail) {
    if (!avail) return '';
    return (
      '<div class="vk-media-avail">' +
        '<p class="vk-avail">' +
          '<span class="vk-avail-icon" aria-hidden="true">' + lucide('calendar-days') + '</span>' +
          '<span class="vk-avail-text">' + esc(avail) + '</span>' +
        '</p>' +
      '</div>'
    );
  }

  function favoriteHtml(slug) {
    var on = isFavorite(slug);
    return (
      '<button type="button" class="vk-fav' + (on ? ' is-active' : '') + '" data-fav-slug="' + esc(slug) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' aria-label="' + (on ? 'Verwijder uit favorieten' : 'Bewaar als favoriet') + '">' +
        lucide('heart') +
      '</button>'
    );
  }

  function cardHtml(card) {
    var href = card.profilePath || '/vakbedrijf-demo';
    var trade = card.categoryLabel || '';
    var place = [card.city, card.province].filter(Boolean).join(' · ');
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
      return '<li><span>' + esc(f) + '</span></li>';
    }).join('');

    return (
      '<article class="vk-card is-illustrative' + (card.topChoice ? ' is-top-choice' : '') + '" data-slug="' + esc(card.slug) + '">' +
        '<div class="vk-card-shell">' +
          '<div class="vk-media' + (gallery.length > 1 ? ' has-carousel' : '') + '" data-card-carousel>' +
            '<div class="vk-slides">' + slides + '</div>' +
            nav + dots + badge +
            favoriteHtml(card.slug) +
            availOnPhotoHtml(avail) +
          '</div>' +
          '<div class="vk-body">' +
            '<div class="vk-body-main">' +
              '<div class="vk-title-block">' +
                /* Screen concept: naam → vak → plaats(+pin); beschikbaarheid op foto onderaan */
                '<h3 class="vk-name">' +
                  '<a class="vk-name-text" href="' + esc(href) + '">' + esc(card.displayName) + '</a>' +
                  verifiedBadgeHtml() +
                '</h3>' +
                (trade ? '<p class="vk-trade">' + esc(trade) + '</p>' : '') +
                (place
                  ? '<p class="vk-meta"><span class="vk-loc">' +
                      lucide('map-pin') +
                      '<span class="vk-loc-text">' + esc(place) + '</span>' +
                    '</span></p>'
                  : '') +
              '</div>' +
              ratingHtml(card) +
              (feats ? '<ul class="vk-features">' + feats + '</ul>' : '') +
            '</div>' +
            '<div class="vk-body-foot">' +
              '<div class="vk-foot-right">' +
                '<div class="vk-deal">' +
                  (card.priceLabel
                    ? '<span class="vk-deal-label">' + esc(card.priceLabel) + '</span>'
                    : '') +
                  '<span class="vk-deal-price">' + esc(card.priceLine) + '</span>' +
                '</div>' +
                '<a class="vk-profile-btn" href="' + esc(href) + '">' +
                  'Naar profiel' +
                  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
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

  function bindFavorites(root) {
    root.querySelectorAll('[data-fav-slug]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var slug = btn.getAttribute('data-fav-slug') || '';
        if (!slug) return;
        var on = toggleFavorite(slug);
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? 'Verwijder uit favorieten' : 'Bewaar als favoriet');
      });
    });
  }

  function setDemoChrome(on) {
    var section = document.querySelector(ROOT);
    if (!section) return;
    section.classList.toggle('is-mp-demo', !!on);

    var note = document.querySelector('#hpMpDemoNote');
    if (note) note.hidden = !on;

    var cats = document.querySelector('#hpMpCats');
    if (cats) {
      cats.hidden = true;
      if (!on) cats.innerHTML = '';
    }

    var compare = document.querySelector('#hpCompareBar');
    if (compare) compare.hidden = !!on;

    var count = document.querySelector('#hpCompareCount');
    if (count) {
      count.hidden = true;
      if (on) count.textContent = '';
    }

    var filtersBtn = document.querySelector('#hpCompareFilters');
    if (filtersBtn) filtersBtn.hidden = true;
    var sortHost = document.querySelector('#hpSortHost');
    if (sortHost) sortHost.hidden = true;

    var foot = document.querySelector('#hpProFoot');
    if (foot) foot.hidden = true;
  }

  function render() {
    var grid = document.querySelector('#hpProGrid');
    var loading = document.querySelector('#hpProLoading');
    var empty = document.querySelector('#hpProEmpty');
    var err = document.querySelector('#hpProError');
    var list = cards();

    setDemoChrome(true);
    if (loading) loading.hidden = true;
    if (empty) empty.hidden = true;
    if (err) err.hidden = true;
    if (grid) {
      grid.hidden = false;
      grid.classList.add('hp-mp-list');
      grid.innerHTML = list.map(cardHtml).join('');
      bindCarousel(grid);
      bindFavorites(grid);
    }
  }

  function mount() {
    if (!document.querySelector(ROOT)) return false;
    render();
    return true;
  }

  function unmount() {
    setDemoChrome(false);
    var compare = document.querySelector('#hpCompareBar');
    if (compare) compare.hidden = false;
    var grid = document.querySelector('#hpProGrid');
    if (grid) grid.classList.remove('hp-mp-list');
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
