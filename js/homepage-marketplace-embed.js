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
      visitLabel: 'Binnen 2 weken',
      topChoice: true,
      demoRating: { rating: 4.9, count: 31 },
      gallery: [COVERS.dak, COVERS.dak2, COVERS.dak3],
      features: ['Platte daken', 'Dakgoten', 'Isolatie'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 160 – € 230 / m²'
    },
    {
      slug: 'demo-atelier-badkamer',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Atelier Badkamer',
      primaryCategoryId: 'badkamer',
      city: 'Mechelen',
      visitLabel: 'Vanaf oktober',
      featured: true,
      demoRating: { rating: 4.8, count: 18 },
      gallery: [COVERS.bath, COVERS.bath2, COVERS.bath3],
      features: ['Volledige renovatie', 'Tegelwerk', 'Sanitair'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 6.500 – € 18.000'
    },
    {
      slug: 'demo-keukenhuis-rivier',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Keukenhuis Rivier',
      primaryCategoryId: 'keuken',
      city: 'Gent',
      visitLabel: 'Op aanvraag',
      demoRating: { rating: 4.7, count: 42 },
      gallery: [COVERS.kitchen, COVERS.kitchen2, COVERS.kitchen3],
      features: ['Maatwerk', 'Plaatsing', 'Apparatuur'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 8.000 – € 22.000'
    },
    {
      slug: 'demo-raam-en-vorm',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Raam & Vorm',
      primaryCategoryId: 'ramen-deuren',
      city: 'Leuven',
      visitLabel: 'Momenteel volzet',
      demoRating: { rating: 4.9, count: 12 },
      gallery: [COVERS.residence, COVERS.facade],
      features: ['PVC & aluminium', 'Deuren', 'Plaatsing'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 600 – € 1.200 / m²'
    },
    {
      slug: 'demo-therma-isolatie',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Therma Isolatie',
      primaryCategoryId: 'isolatie',
      city: 'Hasselt',
      visitLabel: 'Binnen 2 weken',
      demoRating: { rating: 4.8, count: 24 },
      gallery: [COVERS.facade, COVERS.residence],
      features: ['Spouwmuur', 'Dakisolatie', 'Vloer'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 25 – € 120 / m²'
    },
    {
      slug: 'demo-warmte-atelier',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Warmte Atelier',
      primaryCategoryId: 'verwarming',
      city: 'Brugge',
      visitLabel: 'Vanaf oktober',
      demoRating: { rating: 4.8, count: 27 },
      gallery: [COVERS.residence, COVERS.kitchen2],
      features: ['Warmtepomp', 'Vloerverwarming', 'CV'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 15.000 – € 25.000'
    },
    {
      slug: 'demo-volt-en-woning',
      profilePath: '/vakbedrijf-demo',
      displayName: 'Volt & Woning',
      primaryCategoryId: 'elektriciteit',
      city: 'Aalst',
      visitLabel: 'Direct',
      demoRating: { rating: 4.6, count: 15 },
      gallery: [COVERS.kitchen3, COVERS.residence],
      features: ['Renovatie', 'Keuring', 'Domotica'],
      priceLabel: 'Richtprijs',
      priceLine: 'Op aanvraag'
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
      features: ['Binnen', 'Buiten', 'Behang'],
      priceLabel: 'Richtprijs',
      priceLine: '€ 18 – € 45 / m²'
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
    } catch (e) { /* ignore */ }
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

  /**
   * Marketplace toont alleen geverifieerde vakbedrijven → icoon standaard op elke kaart.
   * Optioneel uitzetten met verified: false / isVerified: false.
   */
  function isVerifiedFlag(def) {
    if (!def) return true;
    if (def.verified === false || def.isVerified === false) return false;
    var status = String(def.verificationStatus || def.verifyStatus || '').toLowerCase();
    if (status === 'unverified' || status === 'niet-geverifieerd' || status === 'rejected') return false;
    return true;
  }

  function verifiedBadgeHtml(verified) {
    if (!verified) return '';
    return (
      '<span class="vk-verified" title="Geverifieerd vakbedrijf" aria-label="Geverifieerd">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path fill="currentColor" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/>' +
          '<path d="m9 12 2 2 4-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
      '</span>'
    );
  }

  /** Always returns { label, tone, kind } — never empty. */
  function availInfo(visit) {
    var original = String(visit || '').trim().replace(/\s+/g, ' ');
    var raw = original
      .replace(/^beschikbaar\s+/i, '')
      .toLowerCase();

    if (!raw || /^onbekend/.test(raw)) {
      return { label: 'Beschikbaarheid onbekend', tone: 'muted', kind: 'unknown' };
    }
    if (/^binnen\s*(\d+|twee)\s*weken/.test(raw)) {
      var weekMatch = raw.match(/^binnen\s*(\d+|twee)\s*weken/);
      var weeks = weekMatch && weekMatch[1] === 'twee' ? '2' : (weekMatch ? weekMatch[1] : '2');
      return { label: 'Binnen ' + weeks + ' weken', tone: 'open', kind: 'weeks' };
    }
    if (/^vanaf\s+/.test(raw)) {
      var month = original
        .replace(/^beschikbaar\s+/i, '')
        .replace(/^vanaf\s+/i, '')
        .toLowerCase();
      return { label: 'Beschikbaar vanaf ' + month, tone: 'open', kind: 'from' };
    }
    if (/^direct/.test(raw)) {
      return { label: 'Direct beschikbaar', tone: 'open', kind: 'direct' };
    }
    if (/volzet/.test(raw)) {
      return { label: 'Momenteel volzet', tone: 'muted', kind: 'full' };
    }
    if (/tijdelijk\s+niet|niet\s+beschikbaar/.test(raw)) {
      return { label: 'Tijdelijk niet beschikbaar', tone: 'muted', kind: 'unavailable' };
    }
    if (/^op\s+aanvraag/.test(raw) || /^op\s+afspraak/.test(raw)) {
      return { label: 'Op aanvraag', tone: 'muted', kind: 'ask' };
    }
    return {
      label: original.replace(/^./, function (c) { return c.toUpperCase(); }),
      tone: 'open',
      kind: 'other'
    };
  }

  function priceText(raw) {
    return String(raw == null ? '' : raw).replace(/\s*[–—-]\s*/g, '\u00a0–\u00a0').replace(/€\s+/g, '€\u00a0');
  }

  function featuresFor(def) {
    if (Array.isArray(def.features) && def.features.length) {
      return def.features.slice(0, 3);
    }
    var items = [];
    if (def.prefer) items.push(def.prefer);
    if (def.strength && items.indexOf(def.strength) < 0) items.push(def.strength);
    return items.slice(0, 3);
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
        featured: !!def.featured,
        verified: isVerifiedFlag(def),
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
    if (!(r && r.rating != null && r.count != null)) return '';
    var countLabel = esc(String(r.count));
    var n = Number(r.count);
    var reviewCopy = n === 1 ? '1 review' : countLabel + ' reviews';
    return (
      '<span class="vk-rating" title="' + reviewCopy + '">' +
        '<span class="vk-rating-main">' +
          '<svg class="vk-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z"/></svg>' +
          '<strong>' + esc(String(r.rating).replace('.', ',')) + '</strong>' +
        '</span>' +
        '<span class="vk-rating-n">' + reviewCopy + '</span>' +
      '</span>'
    );
  }

  function placeOnPhotoHtml(city) {
    if (!city) return '';
    return (
      '<p class="vk-place-on-photo">' +
        lucide('map-pin') +
        '<span>' + esc(city) + '</span>' +
      '</p>'
    );
  }

  function categoryHtml(label) {
    if (!label) return '';
    return '<p class="vk-trade">' + esc(String(label).toUpperCase()) + '</p>';
  }

  function featuresHtml(features, trade) {
    var tradeNorm = String(trade || '').trim().toLowerCase();
    var parts = (features || [])
      .filter(Boolean)
      .filter(function (f) {
        return String(f).trim().toLowerCase() !== tradeNorm;
      })
      .slice(0, 3)
      .map(esc);
    if (!parts.length) return '';
    return (
      '<p class="vk-specs" aria-label="Specialisaties">' +
        parts.join('<span class="vk-dot-sep" aria-hidden="true"> · </span>') +
      '</p>'
    );
  }

  function availHtml(visit) {
    var info = availInfo(visit);
    return (
      '<p class="vk-avail is-' + info.tone + ' is-' + info.kind + '">' +
        '<span class="vk-avail-dot" aria-hidden="true"></span>' +
        '<span>' + esc(info.label) + '</span>' +
      '</p>'
    );
  }

  var PRICE_BASIS =
    'Richtprijs ter indicatie, geen gegarandeerde eindprijs. Kan verschillen naargelang btw-regime, materialen en werkzaamheden.';

  function priceHtml(card) {
    var raw = String(card.priceLine || '').trim();
    var isAsk = !raw || /^op\s+aanvraag$/i.test(raw) || /^prijs\s+op\s+aanvraag$/i.test(raw);
    var label = card.priceLabel || 'Richtprijs';
    var display = isAsk ? 'Prijs op aanvraag' : raw;
    return (
      '<div class="vk-deal' + (isAsk ? ' is-ask' : '') + '" title="' + esc(PRICE_BASIS) + '">' +
        '<span class="vk-deal-label">' + esc(label) + '</span>' +
        '<span class="vk-deal-price">' + esc(display) + '</span>' +
        '<span class="vk-sr-only">' + esc(PRICE_BASIS) + '</span>' +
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
    var rating = ratingHtml(card);
    var mark = card.illustrative && window.EYShowroom && window.EYShowroom.mark(card.primaryCategoryId, card);
    var score = mark && rating ? '<span class="hp-photo-score" title="' + esc(String(card.demoRating.count)) + ' reviews"><span aria-hidden="true">★</span> ' +
      esc(String(card.demoRating.rating).replace('.', ',')) + ' <small>(' + esc(String(card.demoRating.count)) + ')</small></span>' : '';

    return (
      '<article class="vk-card" data-slug="' + esc(card.slug) + '" data-profile-href="' + esc(href) + '">' +
        '<a class="vk-card-hit" href="' + esc(href) + '" aria-label="' + esc(card.displayName) + ': bekijk profiel"></a>' +
        '<div class="vk-card-shell">' +
          '<div class="vk-media' + (gallery.length > 1 ? ' has-carousel' : '') + '" data-card-carousel>' +
            '<div class="vk-slides">' + slides + '</div>' +
            nav + dots + score +
            placeOnPhotoHtml(card.city) +
            favoriteHtml(card.slug) +
          '</div>' +
          '<div class="vk-body">' +
            '<div class="vk-title-row">' +
              categoryHtml(trade) +
              '<h3 class="vk-name">' +
                '<a class="vk-name-text" href="' + esc(href) + '">' + esc(card.displayName) + '</a>' +
                verifiedBadgeHtml(card.verified) +
              '</h3>' +
              (mark ? '<span class="hp-company-logo">' + mark + '</span>' : '') + rating +
            '</div>' +
            featuresHtml(card.features, trade) +
            availHtml(card.visitLabel) +
            '<div class="vk-body-foot">' +
              priceHtml(card) +
              '<a class="vk-profile-link" href="' + esc(href) + '">Bekijk profiel <span aria-hidden="true">→</span></a>' +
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

  function listNavIcon(dir) {
    var path = dir < 0
      ? '<path d="M14.5 6.5 9 12l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M9.5 6.5 15 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
  }

  function bindListNav(grid) {
    var host = grid && grid.parentElement;
    if (!host) return;

    host.querySelectorAll('[data-mp-list-nav]').forEach(function (el) {
      el.parentNode.removeChild(el);
    });

    var prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'hp-mp-list-nav hp-mp-list-nav--prev';
    prev.setAttribute('data-mp-list-nav', 'prev');
    prev.setAttribute('aria-label', 'Vorige vakbedrijven');
    prev.innerHTML = listNavIcon(-1);

    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'hp-mp-list-nav hp-mp-list-nav--next';
    next.setAttribute('data-mp-list-nav', 'next');
    next.setAttribute('aria-label', 'Volgende vakbedrijven');
    next.innerHTML = listNavIcon(1);

    host.appendChild(prev);
    host.appendChild(next);

    function step() {
      var card = grid.querySelector('.vk-card');
      if (!card) return Math.max(200, Math.round(grid.clientWidth * 0.85));
      return Math.round(card.getBoundingClientRect().width + 12);
    }

    function sync() {
      var max = Math.max(0, grid.scrollWidth - grid.clientWidth);
      var atStart = grid.scrollLeft <= 4;
      var atEnd = grid.scrollLeft >= max - 4;
      prev.disabled = atStart;
      next.disabled = atEnd;
      prev.classList.toggle('is-disabled', atStart);
      next.classList.toggle('is-disabled', atEnd);
      var canScroll = max > 8;
      prev.hidden = !canScroll;
      next.hidden = !canScroll;
    }

    prev.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      grid.scrollBy({ left: -step(), behavior: 'smooth' });
    });
    next.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      grid.scrollBy({ left: step(), behavior: 'smooth' });
    });
    grid.addEventListener('scroll', sync, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(sync);
      ro.observe(grid);
    }
    sync();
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

  var stopRotation;
  function bindRotation(grid) {
    var head = document.querySelector(ROOT + ' .hp-featured-head');
    if (!head || !window.IntersectionObserver) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'hp-rotation';
    button.setAttribute('aria-controls', grid.id);
    head.appendChild(button);
    head.classList.add('has-rotation');
    var motion = matchMedia('(prefers-reduced-motion: reduce)');
    var mobile = matchMedia('(max-width:767px)');
    var playing = !motion.matches, visible = false, direction = 1, timer;
    var items = Array.from(grid.querySelectorAll('.vk-card'));
    function spotlight() {
      var index = 0, best = 0;
      var frame = grid.getBoundingClientRect();
      items.forEach(function (item,i) {
        var box = item.getBoundingClientRect();
        var width = Math.min(box.right,frame.right)-Math.max(box.left,frame.left);
        if (width > best) { best = width; index = i; }
      });
      items.forEach(function (item,i) { item.classList.toggle('hp-lit',index===i); });
    }
    grid.addEventListener('scroll',spotlight,{passive:true});
    window.addEventListener('resize',spotlight);
    spotlight();
    function advance() {
      var cards = grid.querySelectorAll('.vk-card');
      if (cards.length < 2) return;
      var max = grid.scrollWidth - grid.clientWidth;
      var x = grid.scrollLeft;
      if (x >= max - 3) direction = -1;
      if (x <= 3) direction = 1;
      var step = cards[1].offsetLeft - cards[0].offsetLeft;
      var target = direction > 0 ? (Math.floor((x+3)/step)+1)*step : (Math.ceil((x-3)/step)-1)*step;
      grid.scrollTo({left: Math.min(max, Math.max(0,target)), behavior: motion.matches ? 'instant' : 'smooth'});
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (playing && visible && mobile.matches && !document.hidden) timer = setTimeout(advance,3000);
    }
    function update() {
      button.setAttribute('aria-label', playing ? 'Automatisch schuiven pauzeren' : 'Automatisch schuiven starten');
      button.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="' +
        (playing ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M4 2L14 8L4 14Z') + '"/></svg>';
      schedule();
    }
    function pause() { if (playing) { playing = false; update(); } }
    button.onclick = function () { playing = !playing; update(); };
    // Lock the gesture direction only after the finger moves beyond tap jitter.
    var start = null;
    function clearTouch() { start = null; }
    function checkSwipe(point) {
      if (!start || !point || point.identifier !== start.id) return;
      var dx = Math.abs(point.clientX - start.x);
      var dy = Math.abs(point.clientY - start.y);
      if (Math.max(dx,dy) < 12) return;
      if (dx > dy * 1.3) pause();
      clearTouch();
    }
    var actions = {
      touchstart: function(e) {
        var t = e.touches[0];
        start = e.touches.length === 1 ? {x:t.clientX,y:t.clientY,id:t.identifier} : null;
      },
      touchmove: function(e) {
        if (e.touches.length === 1) checkSwipe(e.touches[0]);
        else clearTouch();
      },
      touchend: function(e) { checkSwipe(e.changedTouches[0]); clearTouch(); },
      touchcancel: clearTouch,
      wheel: function(e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.ctrlKey) pause(); },
      focusin: function(e) { if (e.target.matches(':focus-visible')) pause(); },
      keydown: pause
    };
    var events = Object.keys(actions);
    events.forEach(function (name) { grid.addEventListener(name,actions[name],{passive:true,capture:true}); });
    var observer = new IntersectionObserver(function (entries) {
      visible = entries[entries.length-1].intersectionRatio >= 0.25;
      schedule();
    },{threshold:0.25});
    observer.observe(grid);
    document.addEventListener('visibilitychange',schedule);
    mobile.addListener(schedule);
    motion.addListener(pause);
    update();
    stopRotation = function () {
      playing = false;
      clearTimeout(timer);
      observer.disconnect();
      grid.removeEventListener('scroll',spotlight);
      window.removeEventListener('resize',spotlight);
      events.forEach(function (name) { grid.removeEventListener(name,actions[name],true); });
      document.removeEventListener('visibilitychange',schedule);
      mobile.removeListener(schedule);
      motion.removeListener(pause);
      button.remove();
      head.classList.remove('has-rotation');
    };
  }

  function render() {
    if (stopRotation) stopRotation();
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
      bindListNav(grid);
      bindRotation(grid);
    }
  }

  function mount() {
    if (!document.querySelector(ROOT)) return false;
    render();
    return true;
  }

  function unmount() {
    if (stopRotation) stopRotation();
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
