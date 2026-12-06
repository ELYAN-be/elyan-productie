/* ============================================================
   ELYAN public Vakmannen surface — marketplace search (P3)
   Data: /api/public/v1/* — live API only; no seed / demo fallback.
   Search state: SearchUrl + SearchIntent + SortRegistry.
   ============================================================ */
(function () {
  'use strict';

  var EV = window.ElyanVakmannen;
  var UI = window.ElyanMarketplaceUi;
  if (!EV) {
    console.error('[ELYAN] Shared vakmannen modules missing');
    return;
  }

  var SearchIntent = EV.SearchIntent;
  var SearchUrl = EV.SearchUrl;
  var Taxonomy = EV.TaxonomyProvider;
  var SortRegistry = EV.SortRegistry;
  var FilterRegistry = EV.FilterRegistry;
  if (!SearchIntent || !SearchUrl || !Taxonomy || !SortRegistry || !FilterRegistry) {
    console.error('[ELYAN] Search modules missing (SearchIntent / SearchUrl / TaxonomyProvider / SortRegistry / FilterRegistry)');
    return;
  }

  var esc = EV.escapeHtml;
  var MARKETPLACE_PAGE_SIZE = SearchIntent.DEFAULT_PAGE_SIZE || 12;

  /**
   * Dev-only illustrative cards: ?d1cards=1 on safe preview hosts only.
   * Never substitutes sample profiles for real marketplace supply on production hosts.
   */
  function isSafeMarketplacePreviewHost() {
    try {
      var host = String(location.hostname || '').toLowerCase();
      if (host === 'localhost' || host === '127.0.0.1' || host === 'elyan.local') return true;
      if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
      if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
      if (/\.trycloudflare\.com$/i.test(host) || /\.loca\.lt$/i.test(host)) return true;
      return false;
    } catch (e) {
      return false;
    }
  }

  /** Latch at boot — SearchUrl sync may drop non-search params like d1cards. */
  var d1PreviewLatched = (function () {
    try {
      if (!isSafeMarketplacePreviewHost()) return false;
      return new URLSearchParams(location.search || '').get('d1cards') === '1';
    } catch (e) {
      return false;
    }
  })();

  function isExplicitD1Preview() {
    return d1PreviewLatched;
  }

  /** `?filters=1` (homepage "Filters" button) opens the filter sheet once after the first render. */
  var openSheetOnBoot = (function () {
    try {
      return new URLSearchParams(location.search || '').get('filters') === '1';
    } catch (e) {
      return false;
    }
  })();

  /** Capacity options exposed in the UI — real API states only (unknown capacity is never inferred). */
  var VISIBLE_CAPACITY = ['', 'available', 'limited'];

  var state = {
    mode: 'marketplace',
    applied: SearchIntent.emptyIntent(),
    draft: null,
    locationQuery: '',
    sheetOpen: false,
    sheetReturnFocus: null,
    results: [],
    resultsTotal: 0,
    resultsStatus: 'idle',
    resultsMessage: '',
    emptyKind: null,
    platformHasSupply: null,
    platformSupplyStatus: 'idle',
    profile: null,
    profileStatus: 'idle',
    profileMessage: '',
    galleryImages: [],
    galleryIndex: 0,
    aanvraagNote: false,
    draftPreviewTotal: null,
    draftPreviewStatus: 'idle',
    /** 'filters' = four refinement groups; 'search' = Vakgebied + Locatie editor (mobile summary bar). */
    sheetMode: 'filters',
    /** Unfiltered result set for this search (category + location only) → decides which filters/sorts make sense. */
    context: { cards: [], caps: null }
  };

  function sortCtx() {
    return {
      support: SortRegistry.supportFromCards(state.context.cards),
      caps: state.context.caps
    };
  }

  function filterSupport() {
    return FilterRegistry.supportFromCards(state.context.cards, state.applied, state.context.caps);
  }

  var lbScrollY = 0;
  var sheetScrollY = 0;
  var lbTouch = { active: false, x: 0, y: 0, moved: false };
  var lbBound = false;
  var lbIgnoreClose = false;
  var sheetEscBound = false;
  var sheetFocusBound = false;
  var bootDone = false;
  var navigatingHistory = false;
  var inertTargets = [];
  var draftCountGen = 0;
  var draftCountTimer = null;
  var draftCountController = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function safeUrl(raw) {
    var v = String(raw || '').trim();
    if (/^https:\/\//i.test(v)) return v;
    // Same-origin marketplace photos (illustrative preview + live CDN-relative paths).
    if (/^\/assets\/photos\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|avif)$/i.test(v)) return v;
    if (UI && UI.safeHttpsUrl) return UI.safeHttpsUrl(raw);
    return '';
  }

  function fetchJson(url) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    if (ctrl) {
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) { /* ignore */ } }, 12000);
    }
    return fetch(url, {
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('http_' + res.status);
      return res.json();
    }).finally(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function categoryLabel(id) {
    return cat(id).label || id || '';
  }

  function isTemporarilyFull(target) {
    if (!target) return false;
    if (target.atCapacity === true) return true;
    if (target.capacityId === 'full') return true;
    var avail = target.availability || {};
    if (avail.capacityId === 'full') return true;
    var label = String(target.availabilityLabel || avail.capacityLabel || '').toLowerCase();
    return label.indexOf('volzet') >= 0;
  }

  function hasPublicPricing(target) {
    if (!target) return false;
    if (target.hasPublicPricing === true) return true;
    return (target.pricing || []).some(function (row) {
      return row.priceSource === 'partner' && row.displayString && row.displayString !== 'Prijs op aanvraag';
    });
  }

  function cat(id) {
    var c = EV.getCategory(id);
    if (c) return c;
    if (Taxonomy && Taxonomy.getCategory) {
      var t = Taxonomy.getCategory(id);
      if (t) return { id: t.id, label: t.label, plural: t.plural || t.label, subtypes: Taxonomy.listServices(id) || [] };
    }
    if (UI && UI.labelFor) {
      return { id: id || '', label: UI.labelFor(id), plural: UI.labelFor(id), subtypes: [] };
    }
    return { id: id || '', label: 'Vakgebied', plural: 'Vakmannen', subtypes: [] };
  }

  function categoryList() {
    if (Taxonomy && Taxonomy.listCategories) return Taxonomy.listCategories();
    return EV.CATEGORY_LIST || [];
  }

  function listServicesFor(categoryId) {
    if (!categoryId) return [];
    if (Taxonomy && Taxonomy.listServices) return Taxonomy.listServices(categoryId);
    return cat(categoryId).subtypes || [];
  }

  function provinceSlugFor(name) {
    if (UI && UI.PROVINCE_TO_SLUG && UI.PROVINCE_TO_SLUG[name]) return UI.PROVINCE_TO_SLUG[name];
    var map = {
      Antwerpen: 'antwerpen',
      'Oost-Vlaanderen': 'oost-vlaanderen',
      'West-Vlaanderen': 'west-vlaanderen',
      Limburg: 'limburg',
      'Vlaams-Brabant': 'vlaams-brabant',
      'Brussels Hoofdstedelijk Gewest': 'brussel',
      Brussel: 'brussel'
    };
    return map[name] || null;
  }

  function provinceLabelFromSlug(slug) {
    if (UI && UI.provinceBySlug) {
      var p = UI.provinceBySlug(slug);
      return p ? p.label : null;
    }
    return null;
  }

  function hasLocationIntent(intent) {
    intent = intent || state.applied;
    return !!(intent && intent.location && intent.location.kind && intent.location.kind !== 'none');
  }

  function cloneDraftFromApplied(intent) {
    var draft = FilterRegistry.draftFromIntent(intent || state.applied);
    draft.locationQuery = locationQueryFromIntent(intent || state.applied);
    return draft;
  }

  function syncDraftFromApplied() {
    state.draft = cloneDraftFromApplied(state.applied);
  }

  function draftIsDirty() {
    var draft = state.draft || cloneDraftFromApplied(state.applied);
    return (
      FilterRegistry.isDraftDirty(draft, state.applied) ||
      String(draft.locationQuery || '').trim() !== locationQueryFromIntent(state.applied)
    );
  }

  function setBackgroundInert(on) {
    var sel = ['#siteHeader', '#main', '.site-footer', '#hpMobileNav'];
    if (!on) {
      inertTargets.forEach(function (el) {
        if (!el) return;
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      });
      inertTargets = [];
      return;
    }
    inertTargets = [];
    sel.forEach(function (s) {
      var el = $(s);
      if (!el) return;
      el.setAttribute('inert', '');
      el.setAttribute('aria-hidden', 'true');
      inertTargets.push(el);
    });
  }

  function focusableIn(root) {
    if (!root) return [];
    return $all('a[href], button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', root).filter(function (el) {
      return !el.hasAttribute('disabled') && el.offsetParent !== null;
    });
  }

  function trapSheetFocus(e) {
    if (!state.sheetOpen || e.key !== 'Tab') return;
    var panel = $('.lab-drawer-panel', $('#filtersDrawer'));
    var list = focusableIn(panel);
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first || !panel.contains(document.activeElement)) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function locationQueryFromIntent(intent) {
    intent = intent || state.applied;
    if (!intent || !intent.location) return '';
    if (intent.location.gemeente) return intent.location.gemeente;
    if (intent.location.postcode) return intent.location.postcode;
    if (intent.location.provincieId) {
      var slug = SearchIntent.provincieIdToRegioSlug(intent.location.provincieId);
      return provinceLabelFromSlug(slug) || intent.location.provincieId;
    }
    return '';
  }

  function intentToCreateInput(intent) {
    intent = intent || state.applied;
    return {
      categoryId: intent.work.categoryId || null,
      serviceId: intent.work.serviceId || null,
      postcode: intent.location.postcode || null,
      gemeente: intent.location.gemeente || null,
      provincieId: intent.location.provincieId || null,
      availability: intent.filters.availability || '',
      includeUnpriced: intent.filters.includeUnpriced !== false,
      minRating: intent.filters.minRating || '',
      freeVisit: intent.filters.freeVisit === true,
      sort: intent.sort || 'relevance',
      page: intent.page || 1,
      pageSize: intent.pageSize || MARKETPLACE_PAGE_SIZE
    };
  }

  function ensureMarketplacePaging(intent) {
    if (!intent.page || intent.page < 1) intent.page = 1;
    if (!intent.pageSize || intent.pageSize > MARKETPLACE_PAGE_SIZE) {
      intent.pageSize = MARKETPLACE_PAGE_SIZE;
    }
    return intent;
  }

  function coerceConsumerSort(intent) {
    if (!intent) return intent;
    var s = SortRegistry.toApiSort(intent.sort);
    if (s === 'newest' || s === 'distance') s = 'relevance';
    // New sorts stay valid in the URL until the first response tells which ones the data supports.
    if (state.context && state.context.loaded) s = SortRegistry.toConsumerSort(s, sortCtx());
    intent.sort = s;
    return intent;
  }

  /* —— Route: profile vs search —— */
  function parseRoute() {
    var path = location.pathname.replace(/\/$/, '') || '';
    var params = new URLSearchParams(location.search);
    if (params.get('slug')) {
      return { page: 'profile', slug: decodeURIComponent(params.get('slug')) };
    }
    var catMatch = path.match(/^\/vakmannen\/([^/]+)(?:\/([^/]+))?$/);
    if (catMatch) {
      var id = decodeURIComponent(catMatch[1]);
      if (Taxonomy.isCategoryId(id)) {
        return {
          page: 'search',
          categoryId: id,
          regioSlug: catMatch[2] ? decodeURIComponent(catMatch[2]) : null
        };
      }
      return { page: 'profile', slug: id };
    }
    if (path === '/vakmannen' || path === '/vakmannen.html') {
      return { page: 'search', categoryId: null, regioSlug: null };
    }
    return { page: 'search', categoryId: null, regioSlug: null };
  }

  function applyIntentFromUrl() {
    var intent = SearchUrl.parse(location.pathname, location.search);
    ensureMarketplacePaging(intent);
    coerceConsumerSort(intent);
    state.applied = intent;
    state.locationQuery = locationQueryFromIntent(intent);
    syncDraftFromApplied();
    return intent;
  }

  function syncAppliedUrl(replace) {
    if (navigatingHistory) return;
    var route = parseRoute();
    if (route.page === 'profile') return;
    var ser = SearchUrl.serialize(state.applied);
    var full = ser.href;
    if (d1PreviewLatched) {
      full += (full.indexOf('?') >= 0 ? '&' : '?') + 'd1cards=1';
    }
    var current = location.pathname + (location.search || '');
    if (full === current) return;
    if (replace) history.replaceState({ elyanSearch: true }, '', full);
    else history.pushState({ elyanSearch: true }, '', full);
  }

  function lockSheetScroll() {
    sheetScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.style.top = '-' + sheetScrollY + 'px';
    document.body.classList.add('lock-scroll', 'vk-sheet-open');
  }

  function unlockSheetScroll() {
    var y = sheetScrollY || 0;
    document.body.classList.remove('lock-scroll', 'vk-sheet-open');
    document.body.style.top = '';
    window.scrollTo(0, y);
    requestAnimationFrame(function () { window.scrollTo(0, y); });
  }

  function lockLightboxScroll() {
    lbScrollY = window.scrollY || window.pageYOffset || 0;
    document.body.style.top = '-' + lbScrollY + 'px';
    document.body.classList.add('lock-scroll', 'vk-lb-open');
  }
  function unlockLightboxScroll() {
    var y = lbScrollY || 0;
    document.body.classList.remove('lock-scroll', 'vk-lb-open');
    document.body.style.top = '';
    window.scrollTo(0, y);
    requestAnimationFrame(function () { window.scrollTo(0, y); });
  }

  function paintLightbox() {
    var imgs = state.galleryImages || [];
    var img = $('#labLightboxImg');
    var counter = $('#vkLbCounter');
    var prev = $('#vkLbPrev');
    var next = $('#vkLbNext');
    if (!imgs.length) return;
    if (img) {
      img.src = imgs[state.galleryIndex];
      img.alt = 'Projectfoto ' + (state.galleryIndex + 1) + ' van ' + imgs.length;
    }
    if (counter) {
      counter.hidden = false;
      counter.textContent = (state.galleryIndex + 1) + ' / ' + imgs.length;
    }
    if (prev) prev.hidden = imgs.length < 2;
    if (next) next.hidden = imgs.length < 2;
  }

  function openLightbox(images, index) {
    var box = $('#labLightbox');
    if (!box || !images || !images.length) return;
    state.galleryImages = images.slice();
    state.galleryIndex = Math.max(0, Math.min(index || 0, images.length - 1));
    paintLightbox();
    box.hidden = false;
    box.setAttribute('aria-hidden', 'false');
    lockLightboxScroll();
  }

  function closeLightbox() {
    var box = $('#labLightbox');
    if (!box || box.hidden) return;
    box.hidden = true;
    box.setAttribute('aria-hidden', 'true');
    unlockLightboxScroll();
  }

  function stepLightbox(delta) {
    var imgs = state.galleryImages || [];
    if (imgs.length < 2) return;
    state.galleryIndex = (state.galleryIndex + delta + imgs.length) % imgs.length;
    paintLightbox();
  }

  function bindLightboxOnce() {
    if (lbBound) return;
    lbBound = true;
    var box = $('#labLightbox');
    if (!box) return;
    var stage = $('#vkLbStage') || box;
    var prev = $('#vkLbPrev');
    var next = $('#vkLbNext');
    if (prev) prev.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); stepLightbox(-1); });
    if (next) next.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); stepLightbox(1); });
    $all('[data-close-lightbox]', box).forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (lbIgnoreClose) return;
        closeLightbox();
      });
    });
    function onSwipeStart(e) {
      if (box.hidden || !e.touches || !e.touches.length) return;
      if (e.target.closest && (e.target.closest('.vk-lb-nav') || e.target.closest('[data-close-lightbox]'))) return;
      lbTouch.active = true;
      lbTouch.moved = false;
      lbTouch.x = e.touches[0].clientX;
      lbTouch.y = e.touches[0].clientY;
    }
    function onSwipeMove(e) {
      if (!lbTouch.active || !e.touches || !e.touches.length) return;
      var dx = e.touches[0].clientX - lbTouch.x;
      var dy = e.touches[0].clientY - lbTouch.y;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
        lbTouch.moved = true;
        if (e.cancelable) e.preventDefault();
      }
    }
    function onSwipeEnd(e) {
      if (!lbTouch.active) return;
      var touch = (e.changedTouches && e.changedTouches[0]) || null;
      var dx = touch ? touch.clientX - lbTouch.x : 0;
      var dy = touch ? touch.clientY - lbTouch.y : 0;
      var didSwipe = lbTouch.moved && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy);
      lbTouch.active = false;
      if (!didSwipe) return;
      lbIgnoreClose = true;
      setTimeout(function () { lbIgnoreClose = false; }, 400);
      stepLightbox(dx < 0 ? 1 : -1);
    }
    stage.addEventListener('touchstart', onSwipeStart, { passive: true });
    stage.addEventListener('touchmove', onSwipeMove, { passive: false });
    stage.addEventListener('touchend', onSwipeEnd, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  function updateSeoMeta(opts) {
    opts = opts || {};
    var titleEl = document.querySelector('title');
    var canonicalEl = document.querySelector('link[rel="canonical"]');
    var robotsEl = document.querySelector('meta[name="robots"]');
    var descEl = document.querySelector('meta[name="description"]');
    if (opts.title && titleEl) titleEl.textContent = opts.title;
    if (opts.description && descEl) descEl.setAttribute('content', opts.description);
    if (opts.canonical && canonicalEl) canonicalEl.setAttribute('href', opts.canonical);
    if (opts.robots && robotsEl) robotsEl.setAttribute('content', opts.robots);
  }

  function trackAnalytics(event, payload) {
    try {
      if (window.ElyanAnalytics) window.ElyanAnalytics.track(event, payload || {});
    } catch (e) { /* ignore */ }
  }

  function trackAnalyticsOnce(key, event, payload) {
    try {
      if (window.ElyanAnalytics) window.ElyanAnalytics.trackOnce(key, event, payload || {});
    } catch (e) { /* ignore */ }
  }

  /* —— Google: live snapshot only (no demo) —— */
  function starsLive(g, opts) {
    opts = opts || {};
    if (!(g && g.show && g.status === 'live' && g.rating != null && g.count != null)) {
      return '';
    }
    return '<div class="lab-stars lab-stars-live" data-review-state="live">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-star"></use></svg> ' +
      esc(String(g.rating).replace('.', ',')) +
      ' <span>• ' + esc(String(g.count)) + ' Google-beoordelingen</span></div>';
  }

  function googleSection(g) {
    if (!(g && g.show && g.status === 'live' && g.rating != null && g.count != null)) return '';
    return (
      '<section class="lab-section"><h2>Google-beoordelingen</h2><div class="lab-google">' +
        '<div class="lab-google-head"><div><div class="lab-google-score">' + esc(String(g.rating).replace('.', ',')) + ' / 5</div>' +
        '<div class="lab-hint">' + esc(String(g.count)) + ' beoordelingen</div></div>' +
        (safeUrl(g.url) ? '<a class="btn btn-ghost btn-sm" href="' + esc(safeUrl(g.url)) + '" target="_blank" rel="noopener noreferrer">Bekijk op Google</a>' : '') +
        '</div>' +
        (g.reviews || []).map(function (r) {
          return '<div class="lab-review"><strong>' + esc(r.author || '') + '</strong>' + esc(r.text || '') + '</div>';
        }).join('') +
        (g.attribution ? '<p class="lab-attr">' + esc(g.attribution) + '</p>' : '') +
      '</div></section>'
    );
  }

  function googleCompareHtml(g) {
    if (!(g && g.show && g.status === 'live' && g.rating != null && g.count != null)) {
      return '<p class="vk-google is-missing">Nog geen reviews</p>';
    }
    return (
      '<p class="vk-google">' +
        '<svg class="vk-star" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path fill="currentColor" d="M12 17.3 6.2 20.5l1.6-6.5L3 9.8l6.6-.5L12 3.2l2.4 6.1 6.6.5-4.8 4.2 1.6 6.5z"/>' +
        '</svg>' +
        '<strong>' + esc(String(g.rating).replace('.', ',')) + '</strong>' +
        '<span>(' + esc(String(g.count)) + (Number(g.count) === 1 ? ' review' : ' reviews') + ')</span>' +
      '</p>'
    );
  }

  function visitCompareHtml(card) {
    var visit = String((card && card.visitLabel) || '').trim();
    if (!visit) {
      return (
        '<div class="vk-avail is-missing">' +
          '<span class="vk-avail-label">Eerste plaatsbezoek</span>' +
          '<span class="vk-avail-value">Niet opgegeven</span>' +
        '</div>'
      );
    }
    return (
      '<div class="vk-avail">' +
        '<span class="vk-avail-label">Eerste plaatsbezoek</span>' +
        '<span class="vk-avail-value">' + esc(visit.charAt(0).toUpperCase() + visit.slice(1)) + '</span>' +
      '</div>'
    );
  }

  function priceCompareHtml(card) {
    var line = String((card && card.priceLine) || '').trim() || 'Prijs op aanvraag';
    var onRequest = !hasPublicPricing(card) || /aanvraag/i.test(line);
    var unit = '';
    if (card && card.selectedPricing && card.selectedPricing.unitHint) {
      unit = String(card.selectedPricing.unitHint).trim();
    }
    if (card && card.illustrative) {
      unit = unit ? unit.replace(/\s*·\s*indicatie/i, '') + ' · voorbeeldprijs' : 'voorbeeldprijs';
    }
    if (onRequest) {
      return (
        '<div class="vk-price-block">' +
          '<span class="vk-price-label">Richtprijs</span>' +
          '<p class="vk-price is-fallback">Op aanvraag</p>' +
          '<span class="vk-price-unit">' +
          esc(card && card.illustrative ? 'geen publieke richtprijs · voorbeeld' : 'geen publieke richtprijs') +
          '</span>' +
        '</div>'
      );
    }
    return (
      '<div class="vk-price-block">' +
        '<span class="vk-price-label">Richtprijs</span>' +
        '<p class="vk-price">' + esc(line) + '</p>' +
        '<span class="vk-price-unit">' + esc(unit || 'indicatie · geen offerte') + '</span>' +
      '</div>'
    );
  }

  /**
   * Marketplace results card — compact horizontal listing.
   * Google only when live verified snapshot fields are present.
   * No fabricated ELYAN quality scores.
   */
  function rowHtml(card) {
    if (!card || !card.slug) return '';
    var href = '/vakmannen/' + encodeURIComponent(card.slug);
    var img = safeUrl(card.coverUrl);
    var media = img
      ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">'
      : '<span class="vk-media-ph" aria-hidden="true">ELYAN</span>';
    var trade = categoryLabel(card.primaryCategoryId) || 'Vakgebied';
    var area = String(card.serviceAreaText || '').trim() || 'Werkgebied niet opgegeven';
    var full = isTemporarilyFull(card);
    var illustrative = !!(card.illustrative || card.isSample || card.isExample);
    var meta = trade + ' · ' + area;
    return (
      '<a class="vk-card' +
        (full ? ' is-at-capacity' : '') +
        (illustrative ? ' is-illustrative' : '') +
        '" href="' +
        href +
        '">' +
        '<div class="vk-media">' +
        media +
        '</div>' +
        '<div class="vk-body">' +
          '<div class="vk-top">' +
            '<div class="vk-name-row">' +
              '<h3 class="vk-name">' +
              esc(card.displayName || 'Vakbedrijf') +
              '</h3>' +
              (illustrative
                ? '<span class="vk-sample-badge">Voorbeeldbedrijf</span>'
                : '') +
            '</div>' +
            '<p class="vk-meta">' +
            esc(meta) +
            '</p>' +
            googleCompareHtml(card.google) +
          '</div>' +
          '<div class="vk-compare">' +
            visitCompareHtml(card) +
            priceCompareHtml(card) +
          '</div>' +
          '<span class="vk-chevron" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 5 7 7-7 7"/></svg>' +
          '</span>' +
        '</div>' +
      '</a>'
    );
  }

  function draftSource() {
    return state.draft || cloneDraftFromApplied(state.applied);
  }

  /**
   * Intent used for filter applicability in the sheet.
   * Draft category + service are merged so specialization / priced_only update live.
   */
  function sheetIntentContext(draft) {
    draft = draft || draftSource();
    var base = state.applied;
    var categoryId;
    if (Object.prototype.hasOwnProperty.call(draft, 'categoryId')) {
      categoryId = draft.categoryId ? String(draft.categoryId) : null;
    } else {
      categoryId = (base.work && base.work.categoryId) || null;
    }
    var serviceId = draft.serviceId || null;
    if (!categoryId) serviceId = null;
    return {
      work: {
        kind: serviceId ? 'service' : categoryId ? 'category' : 'all',
        categoryId: categoryId,
        serviceId: serviceId
      },
      filters: base.filters,
      location: base.location
    };
  }

  function categoryOptions() {
    return [{ value: '', label: 'Alle vakgebieden' }].concat(
      categoryList()
        .filter(function (c) {
          return c && c.id && c.id !== 'all';
        })
        .map(function (c) {
          return { value: c.id, label: c.label || c.id };
        })
    );
  }

  /**
   * Accessible searchable single-select (WAI-ARIA combobox + listbox).
   * Inline list (not a popover) so it never clips inside the scrolling sheet on iOS.
   */
  function comboboxHtml(cfg) {
    var value = String(cfg.value || '');
    var selected = cfg.options.filter(function (o) {
      return String(o.value) === value;
    })[0];
    var shown = selected && selected.value ? selected.label : '';
    var listId = cfg.id + 'List';
    var items = cfg.options
      .map(function (o, i) {
        var on = String(o.value) === value;
        return (
          '<li role="option" class="vk-combo-option' + (on ? ' is-selected' : '') + '"' +
            ' id="' + esc(cfg.id + 'Opt' + i) + '"' +
            ' data-value="' + esc(o.value) + '"' +
            ' aria-selected="' + (on ? 'true' : 'false') + '">' +
            esc(o.label) +
          '</li>'
        );
      })
      .join('');
    return (
      '<div class="vk-combo" data-combo="' + esc(cfg.id) + '">' +
        '<label class="vk-sr-only" for="' + esc(cfg.id) + 'Input">' + esc(cfg.label) + '</label>' +
        '<div class="vk-combo-field">' +
          '<input type="text" id="' + esc(cfg.id) + 'Input" class="vk-combo-input" role="combobox"' +
            ' aria-expanded="false" aria-controls="' + esc(listId) + '" aria-autocomplete="list"' +
            ' autocomplete="off" autocapitalize="off" spellcheck="false"' +
            ' placeholder="' + esc(cfg.placeholder) + '"' +
            ' value="' + esc(shown) + '" data-selected-label="' + esc(shown) + '">' +
          '<button type="button" class="vk-combo-clear" data-combo-clear aria-label="' + esc(cfg.clearLabel) + '"' +
            (shown ? '' : ' hidden') + '>×</button>' +
        '</div>' +
        '<ul id="' + esc(listId) + '" class="vk-combo-list" role="listbox" aria-label="' + esc(cfg.label) + '" hidden>' +
          items +
        '</ul>' +
        '<input type="hidden" id="' + esc(cfg.id) + '" data-filter-id="' + esc(cfg.filterId) + '" value="' + esc(value) + '">' +
      '</div>'
    );
  }

  function filterSectionHtml(title, idPrefix, key, inner) {
    var titleId = idPrefix + key + 'Title';
    return (
      '<section class="vk-fsec" aria-labelledby="' + esc(titleId) + '">' +
        '<h3 class="vk-fsec-title vk-filter-group-title" id="' + esc(titleId) + '">' + esc(title) + '</h3>' +
        inner +
      '</section>'
    );
  }

  function locationFieldHtml(draft, idPrefix) {
    var q = String(draft.locationQuery || '');
    var id = idPrefix + 'Location';
    return (
      '<div class="vk-combo vk-loc-combo" data-loc-combo="' + esc(id) + '">' +
        '<label class="vk-sr-only" for="' + esc(id) + '">Gemeente of postcode</label>' +
        '<div class="vk-combo-field">' +
          '<input type="text" id="' + esc(id) + '" class="vk-combo-input" data-filter-id="location" role="combobox"' +
            ' aria-expanded="false" aria-controls="' + esc(id) + 'List" aria-autocomplete="list"' +
            ' autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text"' +
            ' placeholder="Gemeente of postcode" value="' + esc(q) + '">' +
          '<button type="button" class="vk-combo-clear" data-loc-clear aria-label="Wis locatie"' +
            (q ? '' : ' hidden') + '>×</button>' +
        '</div>' +
        '<ul id="' + esc(id) + 'List" class="vk-combo-list" role="listbox" aria-label="Locaties" hidden></ul>' +
        '<p class="vk-field-note vk-field-note--flush">Werkgebied van het vakbedrijf, geen exacte reisafstand.</p>' +
      '</div>'
    );
  }

  function checkHtml(id, filterId, checked, label) {
    return (
      '<label class="vk-check">' +
        '<input type="checkbox" id="' + esc(id) + '" data-filter-id="' + esc(filterId) + '"' + (checked ? ' checked' : '') + '>' +
        '<span>' + esc(label) + '</span>' +
      '</label>'
    );
  }

  function radiosHtml(name, ariaLabelledBy, current, options) {
    return (
      '<div class="vk-radio-list" role="radiogroup" aria-labelledby="' + esc(ariaLabelledBy) + '">' +
        options.map(function (o) {
          var on = String(o.value) === String(current || '');
          return (
            '<label class="vk-radio">' +
              '<input type="radio" name="' + esc(name) + '" value="' + esc(o.value) + '"' + (on ? ' checked' : '') + '>' +
              '<span>' + esc(o.label) + '</span>' +
            '</label>'
          );
        }).join('') +
      '</div>'
    );
  }

  /**
   * Approved visible filters (owner decision): Vakgebied, Locatie, Specialisatie (when the
   * category has services), Beschikbaarheid, Prijsinformatie. Desktop sidebar omits the first
   * two because they live in the search bar above the results.
   */
  function filterFieldsHtml(opts) {
    opts = opts || {};
    var draft = opts.draft || draftSource();
    var p = opts.idPrefix || 'filter';
    var ctx = sheetIntentContext(draft);
    var html = '<div class="vk-fields">';
    if (opts.searchOnly || opts.includeWork) {
      html += filterSectionHtml('Vakgebied', p, 'Category', comboboxHtml({
        id: p + 'Category',
        filterId: 'work_category',
        label: 'Vakgebied',
        placeholder: 'Alle vakgebieden',
        clearLabel: 'Wis vakgebied',
        options: categoryOptions(),
        value: ctx.work.categoryId || ''
      }));
      html += filterSectionHtml('Locatie', p, 'Loc', locationFieldHtml(draft, p));
      html += '</div>';
      return html;
    }

    /* Four core groups — each rendered only when it can genuinely refine the current search context
       (or is already active, so it can always be removed). Category / location are never repeated here. */
    var sup = filterSupport();
    var applied = state.applied.filters || {};
    var showPrice = sup.priced || !!draft.pricedOnly || applied.includeUnpriced === false;
    var showAvail = sup.availability || draft.availability === 'available' || applied.availability === 'available';
    var showRating = sup.rating || !!draft.minRating || !!applied.minRating;
    var showFree = sup.freeVisit || !!draft.freeVisit || applied.freeVisit === true;
    if (showPrice) {
      html += filterSectionHtml('Prijsinformatie', p, 'Price',
        checkHtml(p + 'PricedOnly', 'priced_only', !!draft.pricedOnly, FilterRegistry.get('priced_only').label));
    }
    if (showAvail) {
      html += filterSectionHtml('Beschikbaarheid', p, 'Avail',
        checkHtml(p + 'AvailNow', 'avail_capacity', draft.availability === 'available', 'Neemt nieuwe opdrachten aan'));
    }
    if (showRating) {
      var ratingTitleId = p + 'RatingTitle';
      html += filterSectionHtml('Klantbeoordelingen', p, 'Rating',
        radiosHtml(p + 'MinRating', ratingTitleId, draft.minRating || '', FilterRegistry.get('rating_min').enumValues));
    }
    if (showFree) {
      html += filterSectionHtml('Plaatsbezoek', p, 'Visit',
        checkHtml(p + 'FreeVisit', 'free_visit', !!draft.freeVisit, 'Gratis eerste plaatsbezoek'));
    }
    /* Category-specific decision filter (e.g. roof type) — only with real, differing provider data. */
    if (sup.category) {
      var catOpts = [{ value: '', label: sup.category.allLabel }].concat(sup.category.options);
      html += filterSectionHtml(sup.category.label, p, 'Cat',
        radiosHtml(p + 'CatService', p + 'CatTitle', draft.serviceId || '', catOpts));
    }
    html += '</div>';
    return html;
  }

  function filtersDesktopHtml() {
    return (
      '<div class="vk-desk-filters-head">' +
        '<h2 class="lab-filters-title">Filters</h2>' +
        (hasSheetFiltersActive(state.applied)
          ? '<button type="button" class="vk-text-btn" id="deskResetFilters">Wis alles</button>'
          : '') +
      '</div>' +
      filterFieldsHtml({ idPrefix: 'deskFilter', draft: cloneDraftFromApplied(state.applied) })
    );
  }

  function hasSheetFiltersActive(intent) {
    intent = intent || state.applied;
    return !!(
      (intent.work && intent.work.serviceId) ||
      (intent.filters && intent.filters.availability) ||
      (intent.filters && intent.filters.includeUnpriced === false) ||
      (intent.filters && intent.filters.minRating) ||
      (intent.filters && intent.filters.freeVisit)
    );
  }

  function capacityLabelFor(value) {
    var list = FilterRegistry.CAPACITY_VALUES || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].value) === String(value || '')) return list[i].label;
    }
    return value || '';
  }

  function serviceLabelFor(categoryId, serviceId) {
    if (!categoryId || !serviceId) return serviceId || '';
    var svcs = listServicesFor(categoryId);
    for (var i = 0; i < svcs.length; i++) {
      if (svcs[i].id === serviceId) return svcs[i].label || serviceId;
    }
    return serviceId;
  }

  /** Active additional-filter chips (not category/location). */
  function activeFilterChipsHtml() {
    if (!hasSheetFiltersActive(state.applied)) return '';
    var intent = state.applied;
    var chips = [];
    if (intent.work && intent.work.serviceId) {
      var svcLabel = serviceLabelFor(intent.work.categoryId, intent.work.serviceId);
      chips.push({
        key: 'service',
        label: svcLabel,
        aria: 'Verwijder specialisatie ' + svcLabel
      });
    }
    if (intent.filters && intent.filters.availability) {
      var capLabel = intent.filters.availability === 'available'
        ? 'Neemt nieuwe opdrachten aan'
        : capacityLabelFor(intent.filters.availability);
      chips.push({
        key: 'availability',
        label: capLabel,
        aria: 'Verwijder filter ' + capLabel
      });
    }
    if (intent.filters && intent.filters.includeUnpriced === false) {
      chips.push({
        key: 'priced',
        label: 'Met richtprijzen',
        aria: 'Verwijder filter Met richtprijzen'
      });
    }
    if (intent.filters && intent.filters.minRating) {
      var rl = intent.filters.minRating === '45' ? '4,5 en hoger' : '4,0 en hoger';
      chips.push({ key: 'rating', label: 'Beoordeling ' + rl, aria: 'Verwijder filter beoordeling ' + rl });
    }
    if (intent.filters && intent.filters.freeVisit) {
      chips.push({ key: 'freevisit', label: 'Gratis eerste plaatsbezoek', aria: 'Verwijder filter Gratis eerste plaatsbezoek' });
    }
    if (!chips.length) return '';
    return (
      '<div class="vk-active-filters" role="list" aria-label="Actieve filters">' +
        chips
          .map(function (c) {
            return (
              '<button type="button" class="vk-chip" role="listitem" data-remove-filter="' +
              esc(c.key) +
              '" aria-label="' +
              esc(c.aria) +
              '">' +
              '<span class="vk-chip-label">' +
              esc(c.label) +
              '</span>' +
              '<span class="vk-chip-x" aria-hidden="true">×</span>' +
              '</button>'
            );
          })
          .join('') +
      '</div>'
    );
  }

  function removeActiveFilter(key) {
    var input = intentToCreateInput(state.applied);
    if (key === 'service') {
      input.serviceId = null;
    } else if (key === 'availability') {
      input.availability = '';
    } else if (key === 'priced') {
      input.includeUnpriced = true;
    } else if (key === 'rating') {
      input.minRating = '';
    } else if (key === 'freevisit') {
      input.freeVisit = false;
    } else {
      return;
    }
    input.page = 1;
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncDraftFromApplied();
    syncAppliedUrl(false);
    loadResults();
  }

  /** Clears additional filters only — preserves category + location (primary search). */
  function clearOptionalFilters() {
    var input = intentToCreateInput(state.applied);
    input.serviceId = null;
    input.availability = '';
    input.includeUnpriced = true;
    input.minRating = '';
    input.freeVisit = false;
    input.page = 1;
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncDraftFromApplied();
    syncAppliedUrl(false);
    closeFilterSheet(false);
    loadResults();
  }

  function goToPage(page) {
    var next = Number(page);
    if (!isFinite(next) || next < 1) return;
    var input = intentToCreateInput(state.applied);
    input.page = next;
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncAppliedUrl(false);
    loadResults();
    try {
      var anchor = document.getElementById('vk-search');
      if (anchor && anchor.scrollIntoView) anchor.scrollIntoView({ block: 'start' });
    } catch (e) { /* ignore */ }
  }

  function paginationHtml() {
    if (state.resultsStatus !== 'ready') return '';
    var total = state.resultsTotal != null ? state.resultsTotal : 0;
    var pageSize = state.applied.pageSize || MARKETPLACE_PAGE_SIZE;
    var page = state.applied.page || 1;
    if (total <= pageSize) return '';
    var pages = Math.max(1, Math.ceil(total / pageSize));
    if (pages <= 1) return '';
    return (
      '<nav class="vk-pagination" aria-label="Resultaatpagina\'s">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="vkPagePrev"' +
          (page <= 1 ? ' disabled aria-disabled="true"' : '') +
          '>Vorige</button>' +
        '<span class="vk-page-indicator" aria-live="polite">Pagina ' +
          esc(String(page)) +
          ' van ' +
          esc(String(pages)) +
          '</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="vkPageNext"' +
          (page >= pages ? ' disabled aria-disabled="true"' : '') +
          '>Volgende</button>' +
      '</nav>'
    );
  }

  function clearLocationKeepWork() {
    var input = intentToCreateInput(state.applied);
    input.postcode = null;
    input.gemeente = null;
    input.provincieId = null;
    input.page = 1;
    if (input.sort === 'distance') input.sort = 'relevance';
    state.applied = ensureMarketplacePaging(SearchIntent.createIntent(input));
    state.locationQuery = '';
    syncDraftFromApplied();
    syncAppliedUrl(false);
    loadResults();
  }

  function goBrowseAll() {
    var input = {
      categoryId: null,
      serviceId: null,
      postcode: null,
      gemeente: null,
      provincieId: null,
      availability: '',
      includeUnpriced: true,
      sort: 'relevance',
      page: 1,
      pageSize: MARKETPLACE_PAGE_SIZE
    };
    state.applied = SearchIntent.createIntent(input);
    state.locationQuery = '';
    syncDraftFromApplied();
    syncAppliedUrl(false);
    closeFilterSheet(false);
    loadResults();
  }

  /** A — no published contractors on the platform at all. */
  function emptyPlatformHtml() {
    return (
      '<div class="vk-empty vk-empty--platform" data-empty="A">' +
        '<h2>Binnenkort ontdek je hier vakbedrijven.</h2>' +
        '<p>We bouwen ons netwerk zorgvuldig op.</p>' +
      '</div>'
    );
  }

  /** B — published supply exists, but none for this category and/or location. */
  function emptyLocationHtml() {
    var hasLoc = hasLocationIntent(state.applied);
    var hasCat = !!(state.applied.work && state.applied.work.categoryId);
    var what = hasCat && hasLoc
      ? 'voor dit vakgebied in deze regio'
      : hasLoc
        ? 'in deze regio'
        : 'voor dit vakgebied';
    return (
      '<div class="vk-empty vk-empty--location" data-empty="B">' +
        '<h2>Nog geen vakbedrijven ' + esc(what) + '</h2>' +
        '<p>Probeer een andere gemeente of bekijk alle vakbedrijven.</p>' +
        '<div class="vk-empty-actions">' +
          (hasLoc ? '<button type="button" class="btn btn-ghost btn-sm" id="emptyClearLocation">Locatie wissen</button>' : '') +
          '<button type="button" class="btn btn-ghost btn-sm" id="emptyBrowseAll">Alle vakbedrijven bekijken</button>' +
        '</div>' +
      '</div>'
    );
  }

  /** C — the category/location search has results; refinements exclude them all. */
  function emptyFilterHtml() {
    return (
      '<div class="vk-empty vk-empty--filter" data-empty="C">' +
        '<h2>Geen vakbedrijven met deze filters</h2>' +
        '<p>Voor je zoekopdracht zijn wel vakbedrijven beschikbaar. Pas je filters aan om ze te zien.</p>' +
        '<div class="vk-empty-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" id="clearFilters">Filters wissen</button>' +
          '<button type="button" class="btn btn-ghost btn-sm vk-only-mobile" id="emptyEditFilters">Filters aanpassen</button>' +
        '</div>' +
      '</div>'
    );
  }

  /** Neutral fallback when the baseline probe could not establish the cause. */
  function emptyGenericHtml() {
    return (
      '<div class="vk-empty" data-empty="neutral">' +
        '<h2>Geen vakbedrijven gevonden voor deze zoekopdracht.</h2>' +
        '<p>Pas je zoekopdracht aan of bekijk alle vakbedrijven.</p>' +
        '<div class="vk-empty-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="emptyBrowseAll">Alle vakbedrijven bekijken</button>' +
        '</div>' +
      '</div>'
    );
  }

  /** D — search API unavailable. */
  function errorStateHtml() {
    return (
      '<div class="vk-empty" data-empty="error">' +
        '<h2>Vakbedrijven kunnen nu niet geladen worden</h2>' +
        '<p>Probeer het zo meteen opnieuw.</p>' +
        '<button type="button" class="btn btn-primary btn-sm" id="retryResults">Opnieuw proberen</button>' +
      '</div>'
    );
  }

  function sortSelectHtml() {
    var ctx = sortCtx();
    var opts = SortRegistry.listOptions(ctx);
    if (!opts.length) return ''; // fewer than two meaningful options → no sort control
    return EV.SortPanel.html({
      options: opts,
      value: SortRegistry.toConsumerSort(state.applied.sort, ctx),
      id: 'vkSortPanel'
    });
  }

  function activeRefinementCount(intent) {
    intent = intent || state.applied;
    var n = 0;
    if (intent.work && intent.work.serviceId) n++;
    if (intent.filters && intent.filters.availability) n++;
    if (intent.filters && intent.filters.includeUnpriced === false) n++;
    if (intent.filters && intent.filters.minRating) n++;
    if (intent.filters && intent.filters.freeVisit) n++;
    return n;
  }

  /** Filters button is only useful when at least one group can refine, or a filter is active (so it can be removed). */
  function filtersAvailable() {
    var s = filterSupport();
    return !!(s.priced || s.availability || s.rating || s.freeVisit || s.category || activeRefinementCount(state.applied));
  }

  function searchSummaryParts() {
    var work = 'Alle vakgebieden';
    if (state.applied.work && state.applied.work.categoryId) {
      work = cat(state.applied.work.categoryId).label || state.applied.work.categoryId;
    }
    var loc = state.locationQuery || locationQueryFromIntent(state.applied);
    return { work: work, loc: loc };
  }

  /** Mobile: one compact bar instead of the full form; tapping it opens the filter screen. */
  function searchSummaryHtml() {
    var parts = searchSummaryParts();
    return (
      '<button type="button" class="vk-search-summary" id="vkSearchSummary" aria-haspopup="dialog" aria-controls="filtersDrawer"' +
        ' aria-label="Zoekopdracht wijzigen: ' + esc(parts.work) + (parts.loc ? ', ' + esc(parts.loc) : '') + '">' +
        '<svg class="vk-tool-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m13 13 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '<span class="vk-search-summary-text">' +
          '<span class="vk-search-summary-work">' + esc(parts.work) + '</span>' +
          '<span class="vk-search-summary-loc">' + esc(parts.loc || 'Alle locaties') + '</span>' +
        '</span>' +
        '<span class="vk-search-summary-edit" aria-hidden="true">Wijzig</span>' +
      '</button>'
    );
  }

  /** Desktop: Vakgebied + Locatie inline above the results. */
  function searchFormHtml() {
    var catId = state.applied.work.categoryId || '';
    var catOptions = '<option value="">Alle vakgebieden</option>' +
      categoryList().map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (c.id === catId ? ' selected' : '') + '>' + esc(c.label) + '</option>';
      }).join('');
    return (
      '<form class="lab-search vk-mp-search vk-search-desktop" id="vkSearch" autocomplete="off">' +
        '<label>Vakgebied<select name="category">' + catOptions + '</select></label>' +
        '<label class="lab-loc">Locatie' +
          '<input name="location" id="locInput" value="' + esc(state.locationQuery || '') + '" placeholder="Gemeente of postcode" aria-autocomplete="list" autocomplete="off">' +
          '<div class="lab-suggest" id="locSuggest" hidden></div>' +
        '</label>' +
        '<button type="submit" class="btn btn-primary">Zoeken</button>' +
      '</form>'
    );
  }

  function resultsContextHtml() {
    if (state.resultsStatus !== 'ready') return '';
    var total = state.resultsTotal != null ? state.resultsTotal : 0;
    return (
      '<p class="lab-hint vk-mp-context" data-results-total="' + total + '" aria-live="polite">' +
        '<strong>' + total + '</strong> ' +
        (total === 1 ? 'vakbedrijf' : 'vakbedrijven') +
      '</p>'
    );
  }

  function resultsBodyHtml() {
    var list = state.results || [];
    var status = state.resultsStatus;
    if (status === 'loading') {
      return '<div class="vk-empty"><p class="lab-hint">Vakbedrijven laden…</p></div>';
    }
    if (status === 'error') return errorStateHtml();
    if (!list.length) {
      if (state.emptyKind === 'A') return emptyPlatformHtml();
      if (state.emptyKind === 'B') return emptyLocationHtml();
      if (state.emptyKind === 'C') return emptyFilterHtml();
      return emptyGenericHtml();
    }
    return (
      '<div class="lab-list">' +
        list.map(rowHtml).join('') +
      '</div>' +
      paginationHtml()
    );
  }

  function renderMarketplace() {
    var n = activeRefinementCount(state.applied);
    var showFilters = state.resultsStatus === 'loading' ? !!state.filtersShown : filtersAvailable();
    state.filtersShown = showFilters;
    return (
      '<div class="lab-wrap vk-marketplace lab-results">' +
        '<header class="vk-mp-head" id="vk-search">' +
          '<h1>Vind een vakbedrijf voor je renovatie</h1>' +
          '<p class="lead">Zoek op vakgebied en de regio waar vakbedrijven werken.</p>' +
        '</header>' +
        searchSummaryHtml() +
        searchFormHtml() +
        '<div class="vk-mp-toolbar">' +
          resultsContextHtml() +
          '<div class="vk-mp-toolbar-actions">' +
            sortSelectHtml() +
            (showFilters
              ? '<button type="button" class="vk-tool-btn lab-mobile-filters" id="toggleFilters" aria-haspopup="dialog" aria-controls="filtersDrawer"' +
                (n ? ' aria-label="Filters, ' + n + ' actief"' : '') + '>' +
                '<svg class="vk-tool-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
                '<span>Filters</span>' +
                (n ? '<span class="vk-filter-count" aria-hidden="true">' + n + '</span>' : '') +
              '</button>'
              : '') +
          '</div>' +
        '</div>' +
        activeFilterChipsHtml() +
        '<div class="lab-results-layout' + (showFilters ? '' : ' lab-results-layout--solo') + '">' +
          (showFilters
            ? '<aside class="lab-filters lab-filters-desktop" aria-label="Aanvullende filters">' +
                filtersDesktopHtml() +
              '</aside>'
            : '') +
          '<div class="vk-results-col">' + resultsBodyHtml() + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function gallerySources(p) {
    var out = [];
    var seen = {};
    function push(url) {
      var safe = safeUrl(url);
      if (!safe || seen[safe]) return;
      seen[safe] = true;
      out.push(safe);
    }
    push(p.coverUrl);
    (p.assets || []).forEach(function (a) { push(a && a.url); });
    return out.slice(0, 5);
  }

  function galleryHtml(p) {
    var imgs = gallerySources(p);
    if (!imgs.length) return '';
    var desktop = '<div class="lab-gallery vk-gallery-desktop">' +
      imgs.slice(0, 3).map(function (src, i) {
        return '<button type="button" data-gallery-open="' + i + '"><img src="' + esc(src) + '" alt="Projectfoto ' + (i + 1) + '" loading="lazy"></button>';
      }).join('') +
      '</div>';
    var mobile = '<div class="vk-gallery-mobile" data-gallery-root>' +
      '<div class="vk-gallery-scroller" id="vkGalleryScroll">' +
        imgs.map(function (src, i) {
          return '<button type="button" data-gallery-open="' + i + '"><img src="' + esc(src) + '" alt="Projectfoto ' + (i + 1) + '" loading="lazy"></button>';
        }).join('') +
      '</div>' +
      '<div class="vk-gallery-bar">' +
        '<span class="vk-gallery-count" id="vkGalleryCount">1 / ' + imgs.length + '</span>' +
        '<button type="button" class="lab-link" id="vkGalleryAll">Bekijk alle foto’s</button>' +
      '</div></div>';
    return desktop + mobile;
  }

  function introText(p) {
    var story = p.story || {};
    if (story.whyChoose) return story.whyChoose;
    if (story.care) return story.care;
    if (p.specialtyLine) return (p.displayName || 'Dit vakbedrijf') + ' is gespecialiseerd in ' + p.specialtyLine + '.';
    return (p.displayName || 'Dit vakbedrijf') + ' is actief op ELYAN voor renovatieprojecten in de regio.';
  }

  function priceDisplay(p) {
    if (p.pricing && p.pricing.length && p.pricing[0].displayString) return p.pricing[0].displayString;
    return 'Prijs op aanvraag';
  }

  function partnerPriceSourceLabel(p, row) {
    if (row && row.priceSourceLabel) return row.priceSourceLabel;
    return 'Door het vakbedrijf aangeleverde prijsindicatie · geen offerte';
  }

  function servicesSection(p) {
    var services = (p.services || []).map(function (s) {
      return '<span class="lab-strength">' + esc(s.label || s.id) + '</span>';
    }).join('');
    if (!services) return '';
    return '<section class="lab-section"><h2>Diensten & specialisaties</h2><div class="lab-strengths">' + services + '</div></section>';
  }

  function requestCtaHtml(full) {
    if (full) {
      return (
        '<p class="vk-capacity-note" role="status"><strong>Tijdelijk volzet</strong> — dit vakbedrijf kan momenteel geen nieuwe aanvragen ontvangen.</p>' +
        '<button type="button" class="btn btn-ghost btn-block" disabled aria-disabled="true">Vraag via ELYAN aan</button>'
      );
    }
    return '<button type="button" class="btn btn-primary btn-block" id="startQuoteSide">Vraag via ELYAN aan <span aria-hidden="true">→</span></button>';
  }

  function renderProfile(p) {
    if (state.profileStatus === 'loading') {
      return '<div class="lab-wrap" style="padding:48px 20px;"><p class="lab-hint">Profiel laden…</p></div>';
    }
    if (state.profileStatus === 'error' || !p) {
      return '<div class="lab-wrap" style="padding:48px 20px;"><div class="vk-empty"><h2>Vakman niet gevonden</h2><p>' +
        esc(state.profileMessage || 'Dit profiel bestaat niet of is nog niet gepubliceerd.') +
        '</p><a class="btn btn-primary" href="/vakmannen">Naar vakmannen</a></div></div>';
    }

    document.title = (p.displayName || 'Vakman') + ' | ELYAN';
    var cover = safeUrl(p.coverUrl);
    var place = (p.location && (p.location.gemeente || p.location.provincieLabel)) || '';
    var area = (p.serviceArea && p.serviceArea.publicText) || '—';
    var start = (p.availability && p.availability.startMonthLabel) || 'Op aanvraag';
    var visit = (p.availability && p.availability.visitLabel) || 'Op afspraak';
    var capacity = (p.availability && p.availability.capacityLabel) || '';
    var full = isTemporarilyFull(p);
    var story = p.story || {};
    var strengths = [story.strength, story.prefer].filter(Boolean);
    var pricedRows = (p.pricing || []).filter(function (row) {
      return row.priceSource === 'partner' && row.displayString && row.displayString !== 'Prijs op aanvraag';
    });
    var priceRows = pricedRows.map(function (row) {
      return '<div class="lab-price-row"><span>' + esc(row.serviceLabel || row.serviceId || 'Dienst') +
        '</span><strong>' + esc(row.displayString || 'Op aanvraag') + '</strong></div>';
    }).join('');
    if (!priceRows) {
      priceRows = '<div class="lab-price-row"><span>Richtprijs</span><strong>Prijs op aanvraag</strong></div>';
    }
    var priceIntro = pricedRows.length
      ? '<p class="lab-hint vk-price-source">Indicatieve prijs van ' + esc(p.displayName || 'dit vakbedrijf') +
        ' · ' + esc(partnerPriceSourceLabel(p, pricedRows[0])) + '</p>'
      : '<p class="lab-hint">Geen publieke prijsindicatie beschikbaar voor dit profiel.</p>';
    var optionalFacts = '';
    if (story.yearsActive) {
      optionalFacts += '<div class="lab-fact"><span>Jaren actief</span><strong>' + esc(String(story.yearsActive)) + '</strong></div>';
    }
    if (story.teamSize) {
      optionalFacts += '<div class="lab-fact"><span>Team</span><strong>' + esc(String(story.teamSize)) + '</strong></div>';
    }
    var servicesHtml = (p.services || []).map(function (sv) { return '<span class="lab-strength">' + esc(sv.label || sv.id) + '</span>'; }).join('');
    var hasReviews = !!googleSection(p.google);
    var media = cover
      ? '<img src="' + esc(cover) + '" alt="">'
      : '<span class="lab-row-placeholder" aria-hidden="true">ELYAN</span>';

    return (
      '<div class="lab-wrap lab-profile">' +
        '<a class="lab-link vk-back" href="/vakmannen">← Terug naar vakmannen</a>' +
        '<header class="lab-identity">' +
          '<div class="lab-identity-copy">' +
            '<p class="lab-kicker">' + esc(categoryLabel(p.primaryCategoryId)) + '</p>' +
            '<h1>' + esc(p.displayName || 'Vakbedrijf') + '</h1>' +
            (p.specialtyLine ? '<p class="lab-identity-place">' + esc(p.specialtyLine) + '</p>' : '') +
            (place ? '<p class="lab-identity-place">' + esc(place) + '</p>' : '') +
            (capacity ? '<p class="vk-availability-pill' + (full ? ' is-full' : '') + '" role="status">' + esc(capacity) + '</p>' : '') +
            starsLive(p.google) +
          '</div>' +
          '<div class="lab-identity-actions">' +
            (full
              ? '<p class="vk-capacity-note" role="status"><strong>Tijdelijk volzet</strong></p>' +
                '<button type="button" class="btn btn-ghost" disabled aria-disabled="true">Vraag via ELYAN aan</button>'
              : '<button type="button" class="btn btn-primary" id="startQuote">Vraag via ELYAN aan <span aria-hidden="true">→</span></button>') +
          '</div>' +
        '</header>' +
        galleryHtml(p) +
        '<nav class="lab-subnav" id="labSubnav" aria-label="Secties van dit profiel">' +
          '<a href="#lab-overview" class="is-on" aria-current="true">Overzicht</a>' +
          '<a href="#lab-offer">Diensten &amp; prijzen</a>' +
          (hasReviews ? '<a href="#lab-reviews">Reviews</a>' : '') +
          '<a href="#lab-availability">Beschikbaarheid</a>' +
        '</nav>' +
        '<div class="lab-profile-grid"><div>' +
          '<section class="lab-section" id="lab-overview"><h2>Over ' + esc(p.displayName || 'dit vakbedrijf') + '</h2><p>' + esc(introText(p)) + '</p>' +
            (optionalFacts ? '<div class="lab-facts">' + optionalFacts + '</div>' : '') +
            (strengths.length
              ? '<div class="lab-strengths">' + strengths.map(function (s) { return '<span class="lab-strength">' + esc(s) + '</span>'; }).join('') + '</div>'
              : '') +
            '<div class="lab-glance">' +
              '<div><span>Werkgebied</span><strong>' + esc(area) + '</strong></div>' +
              '<div><span>Eerste mogelijke start</span><strong>' + esc(start) + '</strong></div>' +
              '<div class="is-price"><span>Prijsindicatie</span><strong>' + esc(priceDisplay(p)) + '</strong></div>' +
              '<div><span>Plaatsbezoek</span><strong>' + esc(visit) + '</strong></div>' +
            '</div>' +
          '</section>' +
          '<section class="lab-section" id="lab-offer"><h2>Diensten en prijzen</h2>' +
            (servicesHtml ? '<h3 class="lab-subhead">Diensten & specialisaties</h3><div class="lab-strengths">' + servicesHtml + '</div>' : '') +
            '<h3 class="lab-subhead" id="lab-prices">Prijzen</h3>' + priceIntro + '<div class="lab-price-table">' +
              priceRows +
            '</div></section>' +
          (hasReviews ? googleSection(p.google).replace('<section class="lab-section">', '<section class="lab-section" id="lab-reviews">') : '') +
          '<section class="lab-section" id="lab-availability"><h2>Beschikbaarheid</h2><div class="lab-facts">' +
            '<div class="lab-fact"><span>Eerste mogelijkheid</span><strong>' + esc(start) + '</strong></div>' +
            (capacity ? '<div class="lab-fact"><span>Beschikbaarheid</span><strong>' + esc(capacity) + '</strong></div>' : '') +
            '<div class="lab-fact"><span>Plaatsbezoek</span><strong>' + esc(visit) + '</strong></div>' +
          '</div></section>' +
        '</div>' +
        '<aside class="lab-side-sticky" id="vk-next-step">' +
          '<h3>Volgende stap</h3>' +
          '<p>Vertel wat je wilt laten uitvoeren. ELYAN begeleidt je aanvraag — zonder rechtstreeks contact met het vakbedrijf.</p>' +
          requestCtaHtml(full) +
          '<p class="lab-hint" id="vk-aanvraag-note" hidden>Je aanvraag loopt via ELYAN. Er wordt geen telefoon of e-mail van het vakbedrijf gedeeld.</p>' +
        '</aside></div></div>'
    );
  }

  function bindLoc() {
    var input = $('#locInput');
    var box = $('#locSuggest');
    if (!input || !box) return;
    function update() {
      var items = EV.suggestLocations ? EV.suggestLocations(input.value, 8) : [];
      if (UI && UI.filterVlaanderenBrussel) items = UI.filterVlaanderenBrussel(items);
      if (!items.length || document.activeElement !== input) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = items.map(function (l, i) {
        return '<button type="button" data-pick="' + i + '"><strong>' + esc(l.name) + '</strong><em>' + esc(l.postcode) + ' · ' + esc(l.province) + '</em></button>';
      }).join('');
      $all('[data-pick]', box).forEach(function (btn) {
        btn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          var item = items[Number(btn.getAttribute('data-pick'))];
          state.locationQuery = item.name;
          input.value = item.name;
          input.setAttribute('data-postcode', item.postcode || '');
          input.setAttribute('data-province', item.province || '');
          box.hidden = true;
        });
      });
    }
    input.addEventListener('input', update);
    input.addEventListener('focus', update);
    input.addEventListener('blur', function () { setTimeout(function () { box.hidden = true; }, 150); });
  }

  function readDraftFromRoot(root, idPrefix) {
    root = root || document;
    idPrefix = idPrefix || 'filter';
    var draft = state.draft ? Object.assign({}, state.draft) : cloneDraftFromApplied(state.applied);
    if (root !== document && idPrefix === 'deskFilter') draft = cloneDraftFromApplied(state.applied);
    var catEl = root.querySelector('#' + idPrefix + 'Category');
    var availEl = root.querySelector('#' + idPrefix + 'AvailNow');
    var pricedEl = root.querySelector('#' + idPrefix + 'PricedOnly');
    var ratingEl = root.querySelector('input[name="' + idPrefix + 'MinRating"]:checked');
    var freeEl = root.querySelector('#' + idPrefix + 'FreeVisit');
    var catSvcEl = root.querySelector('input[name="' + idPrefix + 'CatService"]:checked');
    var locEl = root.querySelector('#' + idPrefix + 'Location');
    // Fields absent from the current view (hidden group / other sheet mode) keep their draft value.
    if (catEl) draft.categoryId = String(catEl.value || '').trim();
    if (locEl) draft.locationQuery = String(locEl.value || '').trim();
    if (catEl && !String(catEl.value || '').trim()) draft.serviceId = '';
    if (catSvcEl) draft.serviceId = String(catSvcEl.value || '').trim();
    if (availEl) draft.availability = availEl.checked ? 'available' : '';
    if (pricedEl) draft.pricedOnly = !!pricedEl.checked;
    if (ratingEl) draft.minRating = String(ratingEl.value || '').trim();
    if (freeEl) draft.freeVisit = !!freeEl.checked;
    var catId = draft.categoryId || null;
    if (draft.serviceId && (!catId || !Taxonomy.isServiceId(catId, draft.serviceId))) {
      draft.serviceId = '';
    }
    if (!catId) draft.serviceId = '';
    return draft;
  }

  /** Maps a free-text location onto intent fields (same resolution as the search form). Returns the display label. */
  function resolveLocationInput(raw, input) {
    raw = String(raw || '').trim();
    if (!raw) {
      input.postcode = null;
      input.gemeente = null;
      input.provincieId = null;
      if (input.sort === 'distance') input.sort = 'relevance';
      return '';
    }
    var match = EV.suggestLocations ? EV.suggestLocations(raw, 1)[0] : null;
    if (match) {
      input.postcode = match.postcode || null;
      input.gemeente = match.name || null;
      var slug = provinceSlugFor(match.province);
      input.provincieId = slug ? SearchIntent.regioSlugToProvincieId(slug) : null;
      return match.name;
    }
    input.provincieId = null;
    if (/^[1-9][0-9]{3}$/.test(raw)) {
      input.postcode = raw;
      input.gemeente = null;
    } else {
      input.postcode = null;
      input.gemeente = raw;
    }
    return raw;
  }

  function inputFromDraft(draft, pageSize) {
    var fields = FilterRegistry.draftToIntentFields(draft, state.applied);
    var base = intentToCreateInput(state.applied);
    base.categoryId = fields.categoryId;
    base.serviceId = fields.serviceId;
    base.availability = fields.availability;
    base.includeUnpriced = fields.includeUnpriced;
    base.minRating = fields.minRating || '';
    base.freeVisit = fields.freeVisit === true;
    base.page = 1;
    base.pageSize = pageSize;
    if (!base.categoryId) base.serviceId = null;
    var appliedLoc = locationQueryFromIntent(state.applied);
    var locationQuery = state.locationQuery || appliedLoc;
    if (Object.prototype.hasOwnProperty.call(draft, 'locationQuery')) {
      var q = String(draft.locationQuery || '').trim();
      if (q !== appliedLoc) locationQuery = resolveLocationInput(q, base);
    }
    return { input: base, locationQuery: locationQuery };
  }

  function commitDraft(draft, opts) {
    opts = opts || {};
    var next = inputFromDraft(draft, MARKETPLACE_PAGE_SIZE);
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(next.input)));
    state.locationQuery = next.locationQuery;
    syncDraftFromApplied();
    syncAppliedUrl(opts.replace === true);
    if (opts.keepSheetOpen !== true) closeFilterSheet(false);
    loadResults();
  }

  /** "Wis alles" — draft-only reset (live results unchanged until Apply); keeps the applied category + location. */
  function resetDraftFilters() {
    var applied = cloneDraftFromApplied(state.applied);
    state.draft = {
      categoryId: applied.categoryId,
      serviceId: '',
      availability: '',
      pricedOnly: false,
      minRating: '',
      freeVisit: false,
      locationQuery: applied.locationQuery
    };
  }

  function cancelDraftCount() {
    if (draftCountTimer) {
      clearTimeout(draftCountTimer);
      draftCountTimer = null;
    }
    draftCountGen += 1;
    if (draftCountController) {
      try { draftCountController.abort(); } catch (e) { /* ignore */ }
      draftCountController = null;
    }
  }

  /** Only a count returned by the search API is shown — otherwise a neutral/loading line. */
  function sheetCountText() {
    var n = state.draftPreviewTotal;
    if (state.draftPreviewStatus === 'ready' && n != null && isFinite(n) && n >= 0) {
      if (n === 0) return 'Geen vakbedrijven gevonden';
      return n === 1 ? '1 vakbedrijf gevonden' : n + ' vakbedrijven gevonden';
    }
    if (state.draftPreviewStatus === 'loading') return 'Resultaten tellen…';
    return '';
  }

  function updateSheetCount() {
    var el = $('#sheetCount');
    if (!el) return;
    el.textContent = sheetCountText();
    el.classList.toggle('is-loading', state.draftPreviewStatus === 'loading');
    el.classList.toggle('is-zero', state.draftPreviewStatus === 'ready' && state.draftPreviewTotal === 0);
  }

  function intentFromDraftFilters(draft) {
    var next = inputFromDraft(draft, 1);
    return coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(next.input)));
  }

  function scheduleDraftCountPreview() {
    if (!state.sheetOpen) return;
    if (draftCountTimer) clearTimeout(draftCountTimer);
    // Invalidate in-flight previews so a slower response cannot overwrite a newer draft.
    draftCountGen += 1;
    if (draftCountController) {
      try { draftCountController.abort(); } catch (e0) { /* ignore */ }
      draftCountController = null;
    }
    state.draftPreviewStatus = 'loading';
    state.draftPreviewTotal = null;
    updateSheetCount();
    draftCountTimer = setTimeout(fetchDraftCountPreview, 320);
  }

  function fetchDraftCountPreview() {
    if (!state.sheetOpen) return;
    var gen = ++draftCountGen;
    var intent = intentFromDraftFilters(state.draft || cloneDraftFromApplied(state.applied));
    var q = SearchIntent.toApiQuery(intent);
    q.page = '1';
    q.pageSize = '1';
    var params = new URLSearchParams();
    Object.keys(q).forEach(function (k) {
      if (q[k] != null && q[k] !== '') params.set(k, String(q[k]));
    });
    if (draftCountController) {
      try { draftCountController.abort(); } catch (e1) { /* ignore */ }
    }
    draftCountController =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    fetch('/api/public/v1/search?' + params.toString(), {
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: draftCountController ? draftCountController.signal : undefined
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http_' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (gen !== draftCountGen || !state.sheetOpen) return;
        if (!data || !data.ok || data.total == null) throw new Error('bad_count');
        state.draftPreviewTotal = Number(data.total);
        state.draftPreviewStatus = 'ready';
        updateSheetCount();
      })
      .catch(function (err) {
        if (gen !== draftCountGen || !state.sheetOpen) return;
        if (err && err.name === 'AbortError') return;
        state.draftPreviewTotal = null;
        state.draftPreviewStatus = 'error';
        updateSheetCount();
      });
  }

  function closeFilterSheet(restoreFocus) {
    cancelDraftCount();
    var d = $('#filtersDrawer');
    if (d) {
      d.hidden = true;
      d.setAttribute('aria-hidden', 'true');
    }
    if (state.sheetOpen) {
      unlockSheetScroll();
      setBackgroundInert(false);
    }
    state.sheetOpen = false;
    document.body.classList.remove('vk-sheet-open');
    state.draftPreviewTotal = null;
    state.draftPreviewStatus = 'idle';
    if (restoreFocus !== false && state.sheetReturnFocus && state.sheetReturnFocus.focus) {
      try { state.sheetReturnFocus.focus(); } catch (e) { /* ignore */ }
    }
    state.sheetReturnFocus = null;
  }

  function normText(s) {
    s = String(s || '').toLowerCase();
    return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s;
  }

  /** Keyboard + touch behaviour for comboboxHtml(). onPick(value) fires after a selection or clear. */
  function bindCombobox(wrap, onPick) {
    var input = wrap.querySelector('.vk-combo-input');
    var list = wrap.querySelector('.vk-combo-list');
    var hidden = wrap.querySelector('input[type="hidden"]');
    var clear = wrap.querySelector('[data-combo-clear]');
    if (!input || !list || !hidden) return;
    var options = $all('[role="option"]', list);
    var active = -1;

    function visible() {
      return options.filter(function (o) { return !o.hidden; });
    }
    function setActive(i) {
      var vis = visible();
      options.forEach(function (o) { o.classList.remove('is-active'); });
      if (!vis.length) {
        active = -1;
        input.removeAttribute('aria-activedescendant');
        return;
      }
      active = (i + vis.length) % vis.length;
      vis[active].classList.add('is-active');
      input.setAttribute('aria-activedescendant', vis[active].id);
      try { vis[active].scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ }
    }
    function filter(q) {
      q = normText(q).trim();
      options.forEach(function (o) {
        o.hidden = !!q && normText(o.textContent).indexOf(q) < 0;
      });
      list.classList.toggle('is-empty', !visible().length);
    }
    function open() {
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      wrap.classList.add('is-open');
    }
    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      wrap.classList.remove('is-open');
      active = -1;
    }
    function restore() {
      input.value = input.getAttribute('data-selected-label') || '';
    }
    function pick(opt) {
      var v = opt.getAttribute('data-value') || '';
      var label = v ? opt.textContent : '';
      hidden.value = v;
      input.value = label;
      input.setAttribute('data-selected-label', label);
      if (clear) clear.hidden = !label;
      close();
      onPick(v);
    }

    input.addEventListener('focus', function () {
      try { input.select(); } catch (e) { /* ignore */ }
    });
    input.addEventListener('click', function () {
      if (list.hidden) {
        filter('');
        open();
      }
    });
    input.addEventListener('input', function () {
      filter(input.value);
      open();
      setActive(0);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (list.hidden) {
          filter('');
          open();
        }
        setActive(active + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) {
          filter('');
          open();
        }
        setActive(active < 0 ? -1 : active - 1);
      } else if (e.key === 'Enter') {
        if (list.hidden) return;
        e.preventDefault();
        var vis = visible();
        var target = active >= 0 ? vis[active] : vis.length === 1 ? vis[0] : null;
        if (target) pick(target);
      } else if (e.key === 'Escape') {
        if (list.hidden) return;
        e.preventDefault();
        e.stopPropagation();
        restore();
        close();
      } else if (e.key === 'Tab') {
        restore();
        close();
      }
    });
    input.addEventListener('blur', function () {
      setTimeout(function () {
        if (wrap.contains(document.activeElement)) return;
        restore();
        close();
      }, 120);
    });
    options.forEach(function (o) {
      o.addEventListener('mousedown', function (e) { e.preventDefault(); });
      o.addEventListener('click', function () { pick(o); });
    });
    if (clear) {
      clear.addEventListener('click', function () {
        hidden.value = '';
        input.value = '';
        input.setAttribute('data-selected-label', '');
        clear.hidden = true;
        close();
        onPick('');
        try { input.focus(); } catch (e) { /* ignore */ }
      });
    }
  }

  function locationSuggestions(q) {
    if (!String(q || '').trim() || !EV.suggestLocations) return [];
    var items = EV.suggestLocations(q, 6) || [];
    if (UI && UI.filterVlaanderenBrussel) items = UI.filterVlaanderenBrussel(items);
    return items;
  }

  /** Location field inside the filter screen; onChange(text) fires on typing, pick and clear. */
  function bindSheetLocation(root, idPrefix, onChange) {
    var wrap = root.querySelector('[data-loc-combo="' + idPrefix + 'Location"]');
    if (!wrap) return;
    var input = wrap.querySelector('.vk-combo-input');
    var list = wrap.querySelector('.vk-combo-list');
    var clear = wrap.querySelector('[data-loc-clear]');
    var items = [];
    var active = -1;

    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }
    function setActive(i) {
      var opts = $all('[role="option"]', list);
      opts.forEach(function (o) { o.classList.remove('is-active'); });
      if (!opts.length) return;
      active = (i + opts.length) % opts.length;
      opts[active].classList.add('is-active');
      input.setAttribute('aria-activedescendant', opts[active].id);
    }
    function pick(i) {
      var it = items[i];
      if (!it) return;
      input.value = it.name;
      if (clear) clear.hidden = false;
      close();
      onChange(it.name);
    }
    function update() {
      items = locationSuggestions(input.value);
      if (!items.length || document.activeElement !== input) {
        close();
        return;
      }
      list.innerHTML = items.map(function (l, i) {
        return (
          '<li role="option" class="vk-combo-option vk-loc-option" id="' + esc(idPrefix) + 'LocOpt' + i + '" data-pick="' + i + '" aria-selected="false">' +
            '<strong>' + esc(l.name) + '</strong>' +
            '<span>' + esc(l.postcode) + ' · ' + esc(l.province) + '</span>' +
          '</li>'
        );
      }).join('');
      $all('[data-pick]', list).forEach(function (li) {
        li.addEventListener('mousedown', function (e) { e.preventDefault(); });
        li.addEventListener('click', function () { pick(Number(li.getAttribute('data-pick'))); });
      });
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('input', function () {
      if (clear) clear.hidden = !input.value;
      update();
      onChange(input.value);
    });
    input.addEventListener('focus', update);
    input.addEventListener('keydown', function (e) {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive(active + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive(active - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        pick(active >= 0 ? active : 0);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    });
    input.addEventListener('blur', function () {
      setTimeout(close, 120);
    });
    if (clear) {
      clear.addEventListener('click', function () {
        input.value = '';
        clear.hidden = true;
        close();
        onChange('');
        try { input.focus(); } catch (e) { /* ignore */ }
      });
    }
  }

  /** Binds radios, checkbox and comboboxes for one filter root (mobile sheet or desktop aside). */
  function bindFilterControls(root, idPrefix, onStructural, onSoft) {
    var catWrap = root.querySelector('[data-combo="' + idPrefix + 'Category"]');
    if (catWrap) bindCombobox(catWrap, function () { onStructural('#' + idPrefix + 'CategoryInput'); });
    var svcWrap = root.querySelector('[data-combo="' + idPrefix + 'Service"]');
    if (svcWrap) bindCombobox(svcWrap, function () { onStructural('#' + idPrefix + 'ServiceInput'); });
    ['MinRating', 'CatService'].forEach(function (name) {
      $all('input[name="' + idPrefix + name + '"]', root).forEach(function (r) {
        r.addEventListener('change', function () { onSoft(); });
      });
    });
    ['PricedOnly', 'AvailNow', 'FreeVisit'].forEach(function (suffix) {
      var el = root.querySelector('#' + idPrefix + suffix);
      if (el) el.addEventListener('change', function () { onSoft(); });
    });
  }

  function paintFilterSheet(focusSel) {
    var body = $('#filtersDrawerBody');
    var foot = $('#filtersDrawerFoot');
    if (!body) return;
    if (!state.draft) state.draft = cloneDraftFromApplied(state.applied);
    var scrollTop = body.scrollTop;
    var searchMode = state.sheetMode === 'search';
    var inner = filterFieldsHtml({ idPrefix: 'filter', draft: state.draft, searchOnly: searchMode });
    if (inner.indexOf('vk-fsec') < 0) {
      inner = '<p class="vk-field-note">Er zijn geen aanvullende filters beschikbaar voor deze zoekopdracht.</p>';
    }
    body.innerHTML = inner;
    body.scrollTop = scrollTop;
    var titleEl = $('#filtersDrawerTitle');
    if (titleEl) titleEl.textContent = searchMode ? 'Zoekopdracht' : 'Filters';
    var resetBtn = $('#resetFilters');
    if (resetBtn) resetBtn.style.visibility = searchMode ? 'hidden' : '';
    if (foot) {
      foot.innerHTML =
        '<p class="vk-sheet-count" id="sheetCount" role="status" aria-live="polite"></p>' +
        '<button type="button" class="btn btn-primary btn-block vk-sheet-apply" id="applyFilters">Toon resultaten</button>';
      updateSheetCount();
      foot.querySelector('#applyFilters').addEventListener('click', function () {
        commitDraft(readDraftFromRoot(body, 'filter'), { replace: false });
      });
    }

    bindFilterControls(
      body,
      'filter',
      function (sel) {
        state.draft = readDraftFromRoot(body, 'filter');
        paintFilterSheet(sel);
        scheduleDraftCountPreview();
      },
      function () {
        state.draft = readDraftFromRoot(body, 'filter');
        scheduleDraftCountPreview();
      }
    );
    bindSheetLocation(body, 'filter', function (text) {
      if (!state.draft) state.draft = cloneDraftFromApplied(state.applied);
      state.draft.locationQuery = String(text || '').trim();
      scheduleDraftCountPreview();
    });

    if (focusSel) {
      var f = body.querySelector(focusSel);
      if (f) {
        try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
      }
    }
  }

  function bindSheetChromeOnce() {
    var d = $('#filtersDrawer');
    if (!d || d.getAttribute('data-chrome-bound') === '1') return;
    d.setAttribute('data-chrome-bound', '1');
    var reset = d.querySelector('#resetFilters');
    if (reset) {
      reset.addEventListener('click', function () {
        resetDraftFilters();
        paintFilterSheet();
        scheduleDraftCountPreview();
      });
    }
  }

  function openFilterSheet(mode) {
    var d = $('#filtersDrawer');
    var body = $('#filtersDrawerBody');
    if (!d || !body) return;
    state.sheetMode = mode === 'search' ? 'search' : 'filters';
    bindSheetChromeOnce();
    state.draft = cloneDraftFromApplied(state.applied);
    if (state.resultsStatus === 'ready' && state.resultsTotal != null) {
      state.draftPreviewTotal = Number(state.resultsTotal);
      state.draftPreviewStatus = 'ready';
    } else {
      state.draftPreviewTotal = null;
      state.draftPreviewStatus = 'idle';
    }
    state.sheetReturnFocus = document.activeElement;
    body.scrollTop = 0;
    paintFilterSheet();
    d.hidden = false;
    d.setAttribute('aria-hidden', 'false');
    state.sheetOpen = true;
    document.body.classList.add('vk-sheet-open');
    lockSheetScroll();
    setBackgroundInert(true);
    if (state.draftPreviewStatus !== 'ready') scheduleDraftCountPreview();
    var closeBtn = d.querySelector('.lab-drawer-head [data-close-drawer]');
    if (closeBtn) closeBtn.focus();
  }

  function cancelFilterSheet() {
    syncDraftFromApplied();
    closeFilterSheet(true);
  }

  function bindSheetEscOnce() {
    if (sheetEscBound) return;
    sheetEscBound = true;
    document.addEventListener('keydown', function (e) {
      if (!state.sheetOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelFilterSheet();
        return;
      }
      trapSheetFocus(e);
    });
    sheetFocusBound = true;
  }

  function applySearchFromForm(searchForm) {
    if (state.sheetOpen) return;
    var catVal = String(searchForm.category.value || '').trim();
    var locInput = $('#locInput');
    var locRaw = String((locInput && locInput.value) || '').trim();
    var input = intentToCreateInput(state.applied);
    input.categoryId = catVal || null;
    input.page = 1;
    input.pageSize = MARKETPLACE_PAGE_SIZE;

    if (input.serviceId && (!catVal || !Taxonomy.isServiceId(catVal, input.serviceId))) {
      input.serviceId = null;
    }
    state.locationQuery = resolveLocationInput(locRaw, input);

    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncDraftFromApplied();
    trackAnalyticsOnce('mp_search_' + (catVal || 'all'), 'marketplace_search', { category: catVal || 'all' });
    syncAppliedUrl(false);
    render();
    loadResults();
  }

  function applySort(sortId) {
    if (state.sheetOpen) return;
    var api = SortRegistry.toConsumerSort(sortId, sortCtx());
    var input = intentToCreateInput(state.applied);
    input.sort = api;
    input.page = 1;
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncAppliedUrl(false);
    loadResults();
  }

  function bindCommon() {
    var summary = $('#vkSearchSummary');
    if (summary) summary.addEventListener('click', function () { openFilterSheet('search'); });

    var search = $('#vkSearch');
    if (search) {
      search.addEventListener('submit', function (e) {
        e.preventDefault();
        applySearchFromForm(search);
      });
    }
    bindLoc();

    EV.SortPanel.bind(document.getElementById('vk-app') || document, applySort);

    var retry = $('#retryResults');
    if (retry) retry.addEventListener('click', function () { loadResults(); });

    var clearBtn = $('#clearFilters');
    if (clearBtn) clearBtn.addEventListener('click', clearOptionalFilters);

    $all('[data-remove-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        removeActiveFilter(btn.getAttribute('data-remove-filter'));
      });
    });

    var pagePrev = $('#vkPagePrev');
    if (pagePrev) {
      pagePrev.addEventListener('click', function () {
        if (pagePrev.disabled) return;
        goToPage((state.applied.page || 1) - 1);
      });
    }
    var pageNext = $('#vkPageNext');
    if (pageNext) {
      pageNext.addEventListener('click', function () {
        if (pageNext.disabled) return;
        goToPage((state.applied.page || 1) + 1);
      });
    }

    var emptyBrowse = $all('#emptyBrowseAll');
    emptyBrowse.forEach(function (btn) {
      btn.addEventListener('click', goBrowseAll);
    });
    var emptyLoc = $('#emptyClearLocation');
    if (emptyLoc) emptyLoc.addEventListener('click', clearLocationKeepWork);
    var emptyEdit = $('#emptyEditFilters');
    if (emptyEdit) emptyEdit.addEventListener('click', function () { openFilterSheet(); });

    var deskReset = $('#deskResetFilters');
    if (deskReset) {
      deskReset.addEventListener('click', function () {
        if (state.sheetOpen) return;
        clearOptionalFilters();
      });
    }

    /* Desktop sidebar applies each change immediately (no draft step). */
    var deskAside = $('.lab-filters-desktop');
    if (deskAside) {
      var applyDesktopFiltersImmediate = function () {
        if (state.sheetOpen) return;
        commitDraft(readDraftFromRoot(deskAside, 'deskFilter'), { replace: false, keepSheetOpen: true });
      };
      bindFilterControls(deskAside, 'deskFilter', applyDesktopFiltersImmediate, applyDesktopFiltersImmediate);
    }

    var toggle = $('#toggleFilters');
    if (toggle) {
      toggle.addEventListener('click', function () {
        openFilterSheet();
      });
    }
    $all('[data-close-drawer]').forEach(function (el) {
      el.addEventListener('click', function () {
        cancelFilterSheet();
      });
    });

    var routeNow = parseRoute();
    var profileGallery = [];
    if (routeNow.page === 'profile' && state.profile) {
      profileGallery = gallerySources(state.profile);
    }
    state.galleryImages = profileGallery.slice();
    $all('[data-gallery-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openLightbox(profileGallery, Number(btn.getAttribute('data-gallery-open')) || 0);
      });
    });
    var allBtn = $('#vkGalleryAll');
    if (allBtn) {
      allBtn.addEventListener('click', function (e) {
        e.preventDefault();
        openLightbox(profileGallery, 0);
      });
    }
    var scroller = $('#vkGalleryScroll');
    var countEl = $('#vkGalleryCount');
    if (scroller && countEl && profileGallery.length) {
      scroller.addEventListener('scroll', function () {
        var w = scroller.querySelector('button');
        if (!w) return;
        var idx = Math.round(scroller.scrollLeft / Math.max(1, w.offsetWidth + 10));
        idx = Math.max(0, Math.min(idx, profileGallery.length - 1));
        countEl.textContent = (idx + 1) + ' / ' + profileGallery.length;
      }, { passive: true });
    }

    function goAanvraag() {
      var slug = state.profile && state.profile.slug;
      if (!slug || isTemporarilyFull(state.profile)) return;
      var href = UI && UI.buildAanvraagPath
        ? UI.buildAanvraagPath(slug)
        : '/vakmannen/p/' + encodeURIComponent(slug) + '/aanvraag';
      window.location.href = href;
    }
    var sq = $('#startQuote');
    var sqs = $('#startQuoteSide');
    if (sq) sq.addEventListener('click', goAanvraag);
    if (sqs) sqs.addEventListener('click', goAanvraag);
  }

  /** Query keys come only from SearchIntent.toApiQuery: dienst, availability, includeUnpriced, location, sort, page, pageSize. */
  function buildSearchUrl(intentOverride, pageSizeOverride) {
    var intent = intentOverride || state.applied;
    var q = SearchIntent.toApiQuery(intent);
    // Only send what the backend advertises (default: relevance/availability/pricing) — never a misleading no-op key.
    var caps = state.context.caps;
    var wireSort = SortRegistry.toWireSort(intent.sort, caps);
    if (wireSort === 'relevance') delete q.sort; else q.sort = wireSort;
    if (q.minRating && !(caps && Array.isArray(caps.filters) && caps.filters.indexOf('minRating') >= 0)) delete q.minRating;
    if (q.gratisBezoek && !(caps && Array.isArray(caps.filters) && caps.filters.indexOf('freeFirstVisit') >= 0)) delete q.gratisBezoek;
    if (pageSizeOverride) { q.page = '1'; q.pageSize = String(pageSizeOverride); }
    if (!q.page) q.page = '1';
    if (!q.pageSize) q.pageSize = String(MARKETPLACE_PAGE_SIZE);
    var params = new URLSearchParams();
    Object.keys(q).forEach(function (k) {
      if (q[k] != null && q[k] !== '') params.set(k, String(q[k]));
    });
    return '/api/public/v1/search?' + params.toString();
  }

  function checkPlatformSupply() {
    state.platformSupplyStatus = 'loading';
    return fetchJson('/api/public/v1/search?page=1&pageSize=1&sort=relevance')
      .then(function (data) {
        var total = data && data.ok && data.total != null ? data.total : 0;
        state.platformHasSupply = total > 0;
        state.platformSupplyStatus = 'ready';
      })
      .catch(function () {
        state.platformHasSupply = null;
        state.platformSupplyStatus = 'error';
      });
  }

  function probeSearchTotal(input) {
    var intent = SearchIntent.createIntent(input);
    var q = SearchIntent.toApiQuery(intent);
    q.page = '1';
    q.pageSize = '1';
    var params = new URLSearchParams();
    Object.keys(q).forEach(function (k) {
      if (q[k] != null && q[k] !== '') params.set(k, String(q[k]));
    });
    return fetchJson('/api/public/v1/search?' + params.toString())
      .then(function (data) {
        return data && data.ok && data.total != null ? Number(data.total) : null;
      })
      .catch(function () {
        return null;
      });
  }

  /**
   * A = no published contractors at all.
   * B = supply exists, but nothing for this category and/or location.
   * C = category/location search has hits; refinements (specialisatie, capaciteit, richtprijs) remove them all.
   * null = cause could not be established (probe failed) → neutral copy, never blame filters.
   */
  function classifyEmpty(total) {
    state.emptyKind = null;
    if (total > 0) return Promise.resolve();

    var supplyReady = state.platformSupplyStatus === 'ready' ? Promise.resolve() : checkPlatformSupply();
    var base = intentToCreateInput(state.applied);
    var hasPrimary = !!base.categoryId || hasLocationIntent(state.applied);

    function classifyPrimary() {
      if (state.platformHasSupply !== true) return;
      state.emptyKind = hasPrimary ? 'B' : null;
    }

    return supplyReady.then(function () {
      if (state.platformHasSupply === false) {
        state.emptyKind = 'A';
        return;
      }
      if (!hasSheetFiltersActive(state.applied)) {
        classifyPrimary();
        return;
      }
      return probeSearchTotal({
        categoryId: base.categoryId || null,
        serviceId: null,
        postcode: base.postcode || null,
        gemeente: base.gemeente || null,
        provincieId: base.provincieId || null,
        availability: '',
        includeUnpriced: true,
        sort: 'relevance',
        page: 1,
        pageSize: 1
      }).then(function (t) {
        if (t == null) return;
        if (t > 0) {
          state.emptyKind = 'C';
          return;
        }
        classifyPrimary();
      });
    });
  }

  /**
   * Illustrative cards for localhost ?d1cards=1 only.
   * Must never inject into www.elyan.be / elyan.be search results.
   */
  function d1PreviewCards() {
    return [
      {
        slug: 'preview-noord-dakatelier',
        displayName: 'Noord Dakatelier',
        primaryCategoryId: 'dakwerken',
        coverUrl: '/assets/photos/editorial.jpg',
        serviceAreaText: 'Antwerpen e.o. · Antwerpen',
        priceLine: '€ 160 – € 230 / m²',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'per m²' },
        visitLabel: 'binnen 2 weken',
        illustrative: true,
        google: { show: true, status: 'live', rating: 4.9, count: 31 }
      },
      {
        slug: 'preview-atelier-badkamer',
        displayName: 'Atelier Badkamer',
        primaryCategoryId: 'badkamer',
        coverUrl: '/assets/photos/why.jpg',
        serviceAreaText: 'Gent e.o. · Oost-Vlaanderen',
        priceLine: '€ 9.500 – € 22.000',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'per badkamer' },
        visitLabel: 'binnen 1 week',
        illustrative: true,
        google: { show: true, status: 'live', rating: 4.9, count: 47 }
      },
      {
        slug: 'preview-keukenhuis-rivier',
        displayName: 'Keukenhuis Rivier',
        primaryCategoryId: 'keuken',
        coverUrl: '/assets/photos/about.jpg',
        serviceAreaText: 'Leuven e.o. · Vlaams-Brabant',
        priceLine: '€ 12.000 – € 28.000',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'per keuken' },
        visitLabel: 'binnen 3 weken',
        illustrative: true,
        google: { show: true, status: 'live', rating: 4.6, count: 18 }
      },
      {
        slug: 'preview-schilderwerken-demeester',
        displayName: 'BVBA Schilderwerken De Meester',
        primaryCategoryId: 'schilderwerken',
        coverUrl: '/assets/photos/editorial.jpg',
        serviceAreaText: 'Brussel · Vlaams-Brabant',
        priceLine: '€ 28 – € 45 / m²',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'per m²' },
        visitLabel: 'binnen 10 dagen',
        illustrative: true,
        google: { show: true, status: 'live', rating: 4.7, count: 42 }
      }
    ];
  }

  /** Active sheet filters (availability / pricing / rating) — decides whether a separate context request is needed. */
  function hasRefiningFilters(intent) {
    intent = intent || state.applied;
    return !!(
      (intent.work && intent.work.serviceId) ||
      (intent.filters && (intent.filters.availability || intent.filters.includeUnpriced === false || intent.filters.minRating || intent.filters.freeVisit))
    );
  }

  /** Context = same category + location, no refinements: tells which filters/sorts are meaningful. */
  function loadContext(data) {
    var caps = data && data.capabilities ? data.capabilities : null;
    if (!hasRefiningFilters(state.applied) && (!state.applied.page || state.applied.page === 1)) {
      state.context = { cards: data.results.slice(), caps: caps, loaded: true };
      return Promise.resolve();
    }
    var base = SearchIntent.createIntent(Object.assign(intentToCreateInput(state.applied), {
      serviceId: null, availability: '', includeUnpriced: true, minRating: '', freeVisit: false, sort: 'relevance', page: 1
    }));
    return fetchJson(buildSearchUrl(base, 24)).then(function (ctxData) {
      state.context = {
        cards: ctxData && ctxData.ok && Array.isArray(ctxData.results) ? ctxData.results : [],
        caps: (ctxData && ctxData.capabilities) || caps,
        loaded: true
      };
    }).catch(function () {
      state.context = { cards: [], caps: caps, loaded: true };
    });
  }

  function loadResults(retried) {
    state.resultsStatus = 'loading';
    state.resultsMessage = '';
    state.emptyKind = null;
    render();

    var sentUrl = buildSearchUrl();
    fetchJson(sentUrl)
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.results)) throw new Error('bad_payload');
        // First response teaches us the backend capabilities; re-ask once if that changes what we may send.
        if (!state.context.loaded && !retried && data.capabilities) {
          state.context = { cards: [], caps: data.capabilities, loaded: false };
          if (buildSearchUrl() !== sentUrl) { loadResults(true); return null; }
        }
        return loadContext(data).then(function () {
          // Drop sort / rating selections the context cannot honour (stale deep links) — never mislabel results.
          var before = state.applied.sort + '|' + state.applied.filters.minRating + '|' + state.applied.filters.freeVisit;
          coerceConsumerSort(state.applied);
          var cf = state.context.caps && state.context.caps.filters;
          if (!(Array.isArray(cf) && cf.indexOf('minRating') >= 0)) state.applied.filters.minRating = '';
          if (!(Array.isArray(cf) && cf.indexOf('freeFirstVisit') >= 0)) state.applied.filters.freeVisit = false;
          if (before !== state.applied.sort + '|' + state.applied.filters.minRating + '|' + state.applied.filters.freeVisit) {
            syncAppliedUrl(true);
            if (!retried) { loadResults(true); return null; }
          }
          return data;
        });
      })
      .then(function (data) {
        if (!data) return;
        state.results = data.results;
        state.resultsTotal = data.total != null ? data.total : data.results.length;
        state.resultsStatus = 'ready';
        if (state.platformSupplyStatus !== 'ready' && state.resultsTotal > 0) {
          state.platformHasSupply = true;
          state.platformSupplyStatus = 'ready';
        }
        // Safe-host illustrative preview (?d1cards=1) — never on production hosts.
        if (isExplicitD1Preview()) {
          state.results = d1PreviewCards();
          state.resultsTotal = state.results.length;
          state.emptyKind = null;
          state.resultsMessage = '';
          state.resultsStatus = 'ready';
          render();
          return;
        }
        return classifyEmpty(state.resultsTotal).then(function () {
          render();
          // ?filters=1 deep link: open only when there is something meaningful to refine.
          if (state.pendingSheet) {
            state.pendingSheet = false;
            if (filtersAvailable()) requestAnimationFrame(function () { openFilterSheet('filters'); });
          }
        });
      })
      .catch(function () {
        if (isExplicitD1Preview()) {
          state.results = d1PreviewCards();
          state.resultsTotal = state.results.length;
          state.resultsStatus = 'ready';
          state.resultsMessage = '';
          state.emptyKind = null;
          render();
          return;
        }
        state.results = [];
        state.resultsTotal = 0;
        state.resultsStatus = 'error';
        state.resultsMessage = 'Resultaten konden niet geladen worden.';
        render();
      });
  }

  function loadProfile(slug) {
    state.profileStatus = 'loading';
    state.profile = null;
    state.aanvraagNote = false;
    render();
    fetchJson('/api/public/v1/professionals/' + encodeURIComponent(slug))
      .then(function (data) {
        if (!data || !data.ok || !data.professional) throw new Error('not_found');
        state.profile = data.professional;
        state.profileStatus = 'ready';
        var pCat = data.professional.primaryCategoryId || data.professional.categoryId || 'all';
        trackAnalyticsOnce('profile_' + slug, 'profile_opened', { category: pCat });
        updateSeoMeta({
          title: (data.professional.displayName || 'Vakman') + ' | ELYAN',
          description: 'Bekijk dit ELYAN-nagekeken vakbedrijf: specialisatie, prijsindicatie, beschikbaarheid en projectaanvraag.',
          canonical: 'https://www.elyan.be/vakmannen/' + slug,
          robots: 'index, follow'
        });
        render();
      })
      .catch(function () {
        state.profile = null;
        state.profileStatus = 'error';
        state.profileMessage = 'Dit profiel bestaat niet of is nog niet gepubliceerd.';
        render();
      });
  }

  /* Profile section navigation: smooth scroll + active section. */
  function bindProfileNav() {
    var nav = document.getElementById('labSubnav');
    if (!nav || nav.getAttribute('data-bound') === '1') return;
    nav.setAttribute('data-bound', '1');
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (a) {
      var el = document.getElementById(a.getAttribute('href').slice(1));
      return el ? { a: a, el: el } : null;
    }).filter(Boolean);
    function setOn(a) {
      links.forEach(function (l) {
        l.classList.toggle('is-on', l === a);
        if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
    }
    function update() {
      var line = nav.getBoundingClientRect().bottom + 24;
      var cur = targets[0];
      targets.forEach(function (t) { if (t.el.getBoundingClientRect().top <= line) cur = t; });
      if (cur) setOn(cur.a);
    }
    var ticking = false;
    function onScroll() {
      if (!document.body.contains(nav)) { window.removeEventListener('scroll', onScroll); return; }
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    nav.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var el = document.getElementById(a.getAttribute('href').slice(1));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      setOn(a);
    });
    update();
  }

  function render() {
    var host = $('#vk-app');
    if (!host) return;
    var route = parseRoute();
    if (route.page === 'profile') {
      host.innerHTML = renderProfile(state.profile);
    } else {
      host.innerHTML = renderMarketplace();
    }
    bindLightboxOnce();
    bindCommon();
    if (route.page === 'profile') bindProfileNav();
  }

  function bootFromRoute(opts) {
    opts = opts || {};
    var route = parseRoute();
    if (route.page === 'profile') {
      closeFilterSheet(false);
      loadProfile(route.slug);
      return;
    }

    applyIntentFromUrl();
    ensureMarketplacePaging(state.applied);
    coerceConsumerSort(state.applied);

    // Canonicalize legacy / non-canonical URLs without a history loop (drops one-shot ?filters=1)
    var ser = SearchUrl.serialize(state.applied);
    var canonical = ser.href;
    var current = location.pathname + (location.search || '');
    if (canonical !== current && !opts.skipCanonicalize) {
      history.replaceState({ elyanSearch: true }, '', canonical);
    }

    state.mode = 'marketplace';
    var openSheet = openSheetOnBoot;
    openSheetOnBoot = false;
    checkPlatformSupply().then(function () {
      render();
      state.pendingSheet = !!openSheet;
      loadResults();
    });
  }

  window.addEventListener('popstate', function () {
    if (state.sheetOpen) closeFilterSheet(false);
    navigatingHistory = true;
    try {
      bootFromRoute({ skipCanonicalize: false });
    } finally {
      navigatingHistory = false;
    }
  });

  bindLightboxOnce();
  bindSheetEscOnce();
  bootFromRoute();
  trackAnalyticsOnce('landing_marketplace', 'landing_view', { surface: 'marketplace' });
  var bootParams = new URLSearchParams(location.search);
  if (bootParams.get('postcode') || bootParams.get('gemeente') || bootParams.get('pc') || bootParams.get('gem')) {
    updateSeoMeta({ robots: 'noindex, follow' });
  }
  if (location.hash === '#vk-search') {
    requestAnimationFrame(function () {
      var anchor = document.getElementById('vk-search');
      if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  bootDone = true;

  // Test hooks (non-production consumers may ignore)
  window.__elyanVakmannenSearch = {
    getApplied: function () { return state.applied; },
    getDraft: function () { return state.draft; },
    getResultsTotal: function () { return state.resultsTotal; },
    isSheetOpen: function () { return !!state.sheetOpen; },
    isDraftDirty: function () { return draftIsDirty(); },
    SortRegistry: SortRegistry,
    FilterRegistry: FilterRegistry,
    SearchUrl: SearchUrl,
    SearchIntent: SearchIntent
  };
})();
