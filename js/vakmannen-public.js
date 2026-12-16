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
      if (new URLSearchParams(location.search || '').get('d1cards') === '1') return true;
      // Deep links into demo profile slugs keep the illustrative path without API supply.
      var m = String(location.pathname || '').match(/^\/vakmannen\/(preview-[^/]+)\/?$/i);
      return !!(m && m[1]);
    } catch (e) {
      return false;
    }
  })();

  function isExplicitD1Preview() {
    return d1PreviewLatched;
  }

  function withD1Query(href) {
    if (!isExplicitD1Preview()) return href;
    var s = String(href || '');
    if (/[?&]d1cards=1(?:&|$)/.test(s)) return s;
    return s + (s.indexOf('?') >= 0 ? '&' : '?') + 'd1cards=1';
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

  var FAV_STORAGE_KEY = 'elyan.vk.favorites.v1';
  var VIEW_STORAGE_KEY = 'elyan.vk.view.v1';

  function readFavoriteSlugs() {
    try {
      var raw = localStorage.getItem(FAV_STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(function (s) { return typeof s === 'string' && s; }) : [];
    } catch (e) {
      return [];
    }
  }

  function writeFavoriteSlugs(list) {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (e) { /* ignore */ }
  }

  function isFavoriteSlug(slug) {
    return readFavoriteSlugs().indexOf(slug) >= 0;
  }

  function toggleFavoriteSlug(slug) {
    if (!slug) return false;
    var list = readFavoriteSlugs();
    var i = list.indexOf(slug);
    if (i >= 0) list.splice(i, 1);
    else list.push(slug);
    writeFavoriteSlugs(list);
    return list.indexOf(slug) >= 0;
  }

  function readViewMode() {
    try {
      var v = sessionStorage.getItem(VIEW_STORAGE_KEY);
      if (v === 'list' || v === 'cards') return v;
    } catch (e) { /* ignore */ }
    return 'list';
  }

  var state = {
    mode: 'marketplace',
    applied: SearchIntent.emptyIntent(),
    draft: null,
    locationQuery: '',
    freeQuery: '',
    viewMode: readViewMode(),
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

  function specialtyLineHtml(card) {
    var parts = [];
    if (card && Array.isArray(card.serviceChips)) {
      card.serviceChips.forEach(function (c) {
        var t = String(c || '').trim();
        if (t) parts.push(t);
      });
    }
    if (!parts.length && card && card.specialtyLine) {
      String(card.specialtyLine)
        .split(/[·•|,]/)
        .forEach(function (p) {
          var t = String(p || '').trim();
          if (t) parts.push(t);
        });
    }
    if (!parts.length) {
      var trade = categoryLabel(card && card.primaryCategoryId);
      if (trade) parts.push(trade);
    }
    if (!parts.length) return '';
    return (
      '<p class="vk-specs">' +
      parts
        .slice(0, 4)
        .map(function (p) {
          return '<span>' + esc(p) + '</span>';
        })
        .join('<span class="vk-dot" aria-hidden="true">•</span>') +
      '</p>'
    );
  }

  function cardCategoryLabel(card) {
    return categoryLabel(card && card.primaryCategoryId) || 'Renovatie';
  }

  function cardLocationText(card) {
    var city = String((card && card.city) || '').trim();
    var province = String((card && card.province) || '').trim();
    if (city && province && city !== province) return city + ' · ' + province;
    if (city) return city;
    var area = String((card && card.serviceAreaText) || '').trim();
    return area || '';
  }

  function cardGalleryUrls(card) {
    var out = [];
    var seen = {};
    function push(url) {
      var safe = safeUrl(url);
      if (!safe || seen[safe]) return;
      seen[safe] = true;
      out.push(safe);
    }
    push(card && card.coverUrl);
    (card && card.gallery || []).forEach(push);
    (card && card.assets || []).forEach(function (a) { push(a && a.url); });
    return out.slice(0, 5);
  }

  function cardRatingHtml(card) {
    var g = card && card.google;
    var hasRating = !!(g && g.show && g.status === 'live' && g.rating != null && g.count != null);
    if (!hasRating) {
      return (
        '<div class="vk-rating is-missing">' +
          '<span class="vk-rating-badge">Nieuw</span>' +
          '<span class="vk-rating-count">Nog geen reviews</span>' +
        '</div>'
      );
    }
    return (
      '<div class="vk-rating">' +
        '<span class="vk-rating-badge">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z" fill="currentColor"/></svg>' +
          esc(String(g.rating).replace('.', ',')) +
        '</span>' +
        '<span class="vk-rating-count">' +
          esc(String(g.count)) + (Number(g.count) === 1 ? ' review' : ' reviews') +
        '</span>' +
      '</div>'
    );
  }

  function cardAvailValue(card) {
    var visit = String((card && card.visitLabel) || '').trim();
    if (!visit) return '';
    var core = visit.replace(/^beschikbaar\s+/i, '').trim();
    if (!core) return '';
    if (/^binnen\s/i.test(core)) {
      return 'Beschikbaar ' + core.charAt(0).toLowerCase() + core.slice(1);
    }
    return core.charAt(0).toUpperCase() + core.slice(1);
  }

  function cardPriceValue(card) {
    var raw = '';
    if (card && card.priceLine && String(card.priceLine).trim()) raw = String(card.priceLine).trim();
    else if (card && card.pricing && card.pricing[0] && card.pricing[0].displayString) {
      raw = String(card.pricing[0].displayString).trim();
    }
    if (!raw) return '';
    return raw
      .replace(/\s*[–—-]\s*/g, '\u00a0–\u00a0')
      .replace(/€\s+/g, '€\u00a0');
  }

  function shortenFeatureLabel(label) {
    var s = String(label || '').trim();
    if (s === 'Geverifieerd' || s === 'Geverifieerd vakman') return 'Geverifieerd';
    if (/^geverifieerde?\s+vakman$/i.test(s)) return 'Geverifieerd';
    if (/ jaar ervaring$/i.test(s)) return s.replace(' jaar ervaring', ' j. ervaring');
    if (/ j\. erv\.?$/i.test(s)) return s.replace(/ j\. erv\.?$/i, ' j. ervaring');
    return s;
  }

  function featureOverlapsCategory(label, cat) {
    var low = String(label || '').toLowerCase();
    if (!cat || !low) return false;
    if (low === cat || cat.indexOf(low) >= 0 || low.indexOf(cat) >= 0) return true;
    var stems = ['dak', 'bad', 'keuk', 'raam', 'rame', 'deur', 'isol', 'verw', 'warm', 'elek', 'gevel', 'vloer', 'parket', 'tegel', 'schild'];
    for (var i = 0; i < stems.length; i++) {
      var st = stems[i];
      if (cat.indexOf(st) >= 0 && low.indexOf(st) >= 0) return true;
    }
    return false;
  }

  function cardFeatureItems(card) {
    var items = [];
    var cat = String(cardCategoryLabel(card) || '').toLowerCase();
    function add(raw) {
      var label = shortenFeatureLabel(raw);
      if (!label) return;
      if (items.indexOf(label) >= 0) return;
      if (label !== 'Geverifieerd' && featureOverlapsCategory(label, cat)) return;
      items.push(label);
    }
    if (isPublishedVerified(card)) items.push('Geverifieerd');
    if (card && card.prefer) add(card.prefer);
    if (card && card.strength) add(card.strength);
    ((card && (card.serviceChips || card.specialisations)) || []).forEach(add);
    if (card && card.yearsActive && Number(card.yearsActive) > 0) {
      add(String(card.yearsActive) + ' j. ervaring');
    }
    if (card && card.teamSize) add(card.teamSize);
    return items.slice(0, 4);
  }

  /** Lucide-style outline icons (24×24, stroke 1.75) — one consistent set for card traits. */
  function lucideSvg(name) {
    var sw = '1.75';
    var a = ' fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"';
    var inner = '';
    switch (name) {
      case 'badge-check':
        inner =
          '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"' + a + '/>' +
          '<path d="m9 12 2 2 4-4"' + a + '/>';
        break;
      case 'shield-check':
        inner =
          '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"' + a + '/>' +
          '<path d="m9 12 2 2 4-4"' + a + '/>';
        break;
      case 'award':
        inner =
          '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"' + a + '/>' +
          '<circle cx="12" cy="8" r="6"' + a + '/>';
        break;
      case 'leaf':
        inner =
          '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"' + a + '/>' +
          '<path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"' + a + '/>';
        break;
      case 'zap':
        inner = '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"' + a + '/>';
        break;
      case 'wrench':
        inner =
          '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"' + a + '/>';
        break;
      case 'sprout':
        inner =
          '<path d="M7 20h10"' + a + '/>' +
          '<path d="M10 20c5.5-2.5.8-6.4 3-10"' + a + '/>' +
          '<path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"' + a + '/>' +
          '<path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"' + a + '/>';
        break;
      case 'users':
        inner =
          '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"' + a + '/>' +
          '<circle cx="9" cy="7" r="4"' + a + '/>' +
          '<path d="M22 21v-2a4 4 0 0 0-3-3.87"' + a + '/>' +
          '<path d="M16 3.13a4 4 0 0 1 0 7.75"' + a + '/>';
        break;
      case 'calendar-check':
        inner =
          '<path d="M8 2v4"' + a + '/>' +
          '<path d="M16 2v4"' + a + '/>' +
          '<rect width="18" height="18" x="3" y="4" rx="2"' + a + '/>' +
          '<path d="M3 10h18"' + a + '/>' +
          '<path d="m9 16 2 2 4-4"' + a + '/>';
        break;
      case 'calendar-days':
        inner =
          '<path d="M8 2v4"' + a + '/>' +
          '<path d="M16 2v4"' + a + '/>' +
          '<rect width="18" height="18" x="3" y="4" rx="2"' + a + '/>' +
          '<path d="M3 10h18"' + a + '/>' +
          '<path d="M8 14h.01"' + a + '/>' +
          '<path d="M12 14h.01"' + a + '/>' +
          '<path d="M16 14h.01"' + a + '/>' +
          '<path d="M8 18h.01"' + a + '/>' +
          '<path d="M12 18h.01"' + a + '/>' +
          '<path d="M16 18h.01"' + a + '/>';
        break;
      case 'sparkles':
        inner =
          '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"' + a + '/>' +
          '<path d="M20 2v4"' + a + '/>' +
          '<path d="M22 4h-4"' + a + '/>' +
          '<circle cx="4" cy="20" r="2"' + a + '/>';
        break;
      case 'ruler':
        inner =
          '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"' + a + '/>' +
          '<path d="m14.5 12.5 2-2"' + a + '/>' +
          '<path d="m11.5 9.5 2-2"' + a + '/>' +
          '<path d="m8.5 6.5 2-2"' + a + '/>' +
          '<path d="m17.5 15.5 2-2"' + a + '/>';
        break;
      case 'hammer':
        inner =
          '<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"' + a + '/>' +
          '<path d="m18 15 4-4"' + a + '/>' +
          '<path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586l.814.814"' + a + '/>';
        break;
      case 'house':
        inner =
          '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"' + a + '/>' +
          '<path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"' + a + '/>';
        break;
      case 'shower-head':
        inner =
          '<path d="m4 4 2.5 2.5"' + a + '/>' +
          '<path d="M13.5 6.5a4.95 4.95 0 0 0-7 7"' + a + '/>' +
          '<path d="M15 5 5 15"' + a + '/>' +
          '<path d="M14 17v.01"' + a + '/>' +
          '<path d="M10 16v.01"' + a + '/>' +
          '<path d="M13 13v.01"' + a + '/>' +
          '<path d="M16 10v.01"' + a + '/>' +
          '<path d="M11 20v.01"' + a + '/>' +
          '<path d="M17 14v.01"' + a + '/>' +
          '<path d="M20 11v.01"' + a + '/>';
        break;
      case 'paint-roller':
        inner =
          '<rect width="16" height="6" x="2" y="2" rx="2"' + a + '/>' +
          '<path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7"' + a + '/>' +
          '<path d="M14 18v2a2 2 0 0 1-2 2H8"' + a + '/>';
        break;
      case 'radiator':
        inner =
          '<path d="M2 12h20"' + a + '/>' +
          '<path d="M4 6v12"' + a + '/>' +
          '<path d="M8 6v12"' + a + '/>' +
          '<path d="M12 6v12"' + a + '/>' +
          '<path d="M16 6v12"' + a + '/>' +
          '<path d="M20 6v12"' + a + '/>' +
          '<path d="M6 4h.01"' + a + '/>' +
          '<path d="M10 4h.01"' + a + '/>' +
          '<path d="M14 4h.01"' + a + '/>' +
          '<path d="M18 4h.01"' + a + '/>';
        break;
      case 'grid-2x2':
        inner =
          '<rect width="18" height="18" x="3" y="3" rx="2"' + a + '/>' +
          '<path d="M3 12h18"' + a + '/>' +
          '<path d="M12 3v18"' + a + '/>';
        break;
      default:
        inner = '<path d="M20 6 9 17l-5-5"' + a + '/>';
    }
    return '<svg class="vk-feat-ico" viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  }

  function featureIconName(label) {
    var s = String(label || '').toLowerCase();
    if (/geverifieerd|verified|badge/.test(s)) return 'badge-check';
    if (/garantie|veilig|keuring|shield/.test(s)) return 'shield-check';
    if (/ervaring|jaar|award|j\.\s*erv/.test(s)) return 'award';
    if (/energie-expert|energie\b|leaf/.test(s)) return 'leaf';
    if (/inloop|douche|shower/.test(s)) return 'shower-head';
    if (/schilder|verf|paint/.test(s)) return 'paint-roller';
    if (/verwarming|warmtepomp|radiator|centrale verw/.test(s)) return 'radiator';
    if (/snelle|offerte|laadpa|zap|bliksem|elektr/.test(s)) return 'zap';
    if (/onderhoud|voeg|wrench|techniek/.test(s)) return 'wrench';
    if (/duurzaam|sprout|milieu|materiaal/.test(s)) return 'sprout';
    if (/eigen team|team|users|ploeg/.test(s)) return 'users';
    if (/planning|stappen|calendar-check|duidelijke/.test(s)) return 'calendar-check';
    if (/afwerking|nette|strakke|sparkle|plaatsing|werf/.test(s)) return 'sparkles';
    if (/maatwerk|ruler|parket|tegel/.test(s)) return 'ruler';
    if (/montage|hammer/.test(s)) return 'hammer';
    if (/domotica|woning|huis|binnen|buiten|renovatie/.test(s)) return 'house';
    if (/beschikbaar|calendar/.test(s)) return 'calendar-days';
    return 'check';
  }

  function cardFeaturesHtml(card) {
    var items = cardFeatureItems(card);
    if (!items.length) return '';
    return (
      '<ul class="vk-features">' +
        items.map(function (label) {
          return (
            '<li>' +
              lucideSvg(featureIconName(label)) +
              '<span>' + esc(label) + '</span>' +
            '</li>'
          );
        }).join('') +
      '</ul>'
    );
  }

  function isPublishedVerified(card) {
    if (!card) return false;
    if (card.elyanVerified === false || card.verified === false) return false;
    // Published marketplace supply is ELYAN-checked.
    // Illustrative ?d1cards=1 previews mirror the verified chrome for UI review only.
    if (card.illustrative || card.isSample || card.isExample) return isExplicitD1Preview();
    return true;
  }

  /**
   * Premium marketplace card — screenshot layout, ELYAN palette.
   * Fav + carousel independent. No invented ratings/prices/certs.
   * Topkeuze only when card.topChoice is explicitly set (demo chrome).
   */
  function rowHtml(card) {
    if (!card || !card.slug) return '';
    var href = card.profilePath
      ? card.profilePath
      : withD1Query('/vakmannen/' + encodeURIComponent(card.slug));
    var gallery = cardGalleryUrls(card);
    var illustrative = !!(card.illustrative || card.isSample || card.isExample);
    var topChoice = !!(card.topChoice && (illustrative || card.topChoice === true));
    var full = isTemporarilyFull(card);
    var favOn = isFavoriteSlug(card.slug);
    var verified = isPublishedVerified(card);
    var cat = cardCategoryLabel(card);
    var loc = cardLocationText(card);
    var avail = cardAvailValue(card);
    var price = cardPriceValue(card);
    var metaLine = loc || '';
    var slides = gallery.length
      ? gallery.map(function (src, i) {
          return (
            '<div class="vk-slide' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '">' +
              '<img src="' + esc(src) + '" alt="' + esc((card.displayName || 'Vakbedrijf') + ' — projectfoto ' + (i + 1)) + '" loading="' + (i === 0 ? 'eager' : 'lazy') + '" decoding="async">' +
            '</div>'
          );
        }).join('')
      : '<div class="vk-slide is-active"><span class="vk-media-ph" aria-hidden="true">ELYAN</span></div>';
    var dots = gallery.length > 1
      ? (
          '<div class="vk-dots" aria-hidden="true">' +
            gallery.map(function (_, i) {
              return '<span class="vk-dot' + (i === 0 ? ' is-active' : '') + '"></span>';
            }).join('') +
          '</div>'
        )
      : '';
    var mediaBadge = topChoice
      ? '<span class="vk-media-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3.2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.6 7.2 18.1l.9-5.4L4.2 8.9l5.4-.8L12 3.2z"/></svg>Topkeuze</span>'
      : (illustrative ? '<span class="vk-demo-chip">Voorbeeld</span>' : '');
    var mediaNav = gallery.length > 1
      ? (
          '<button type="button" class="vk-media-nav vk-media-prev" data-carousel-prev aria-label="Vorige foto">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>' +
          '<button type="button" class="vk-media-nav vk-media-next" data-carousel-next aria-label="Volgende foto">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>'
        )
      : '';
    return (
      '<article class="vk-card' +
        (full ? ' is-at-capacity' : '') +
        (illustrative ? ' is-illustrative' : '') +
        (topChoice ? ' is-top-choice' : '') +
        '" data-slug="' + esc(card.slug) + '">' +
        '<a class="vk-card-hit" href="' + href + '" aria-label="' + esc(card.displayName || 'Vakbedrijf') + ' — bekijk profiel"></a>' +
        '<div class="vk-card-shell">' +
          '<div class="vk-media' + (gallery.length > 1 ? ' has-carousel' : '') + '" data-card-carousel>' +
            '<div class="vk-slides">' + slides + '</div>' +
            mediaNav +
            dots +
            mediaBadge +
            '<button type="button" class="vk-fav' + (favOn ? ' is-on' : '') + '" data-fav-slug="' + esc(card.slug) + '"' +
              ' aria-pressed="' + (favOn ? 'true' : 'false') + '"' +
              ' aria-label="' + (favOn ? 'Verwijder uit favorieten' : 'Bewaar als favoriet') + '">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
                (favOn
                  ? '<path fill="currentColor" d="M12 20.3 4.7 13.7A5.2 5.2 0 0 1 12 5.6a5.2 5.2 0 0 1 7.3 8.1L12 20.3z"/>'
                  : '<path fill="none" stroke="currentColor" stroke-width="1.75" d="M12 20.3 4.7 13.7A5.2 5.2 0 0 1 12 5.6a5.2 5.2 0 0 1 7.3 8.1L12 20.3z"/>') +
              '</svg>' +
            '</button>' +
          '</div>' +
          '<div class="vk-body">' +
            '<div class="vk-body-main">' +
              '<div class="vk-body-head">' +
                '<div class="vk-title-block">' +
                  '<h3 class="vk-name">' +
                    '<a class="vk-name-text" href="' + href + '">' + esc(card.displayName || 'Vakbedrijf') + '</a>' +
                    (verified
                      ? '<span class="vk-verified" title="Geverifieerd op ELYAN" aria-label="Geverifieerd">' +
                          '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m8.2 12.2 2.4 2.4 5.2-5.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                        '</span>'
                      : '') +
                  '</h3>' +
                  (metaLine || cat
                    ? '<p class="vk-loc">' + esc(cat && metaLine ? (cat + ' · ' + metaLine) : (metaLine || cat)) + '</p>'
                    : '') +
                '</div>' +
                cardRatingHtml(card) +
              '</div>' +
              cardFeaturesHtml(card) +
            '</div>' +
            '<div class="vk-body-foot">' +
              (avail
                ? '<p class="vk-avail">' +
                    lucideSvg('calendar-days') +
                    '<span>' + esc(avail) + '</span>' +
                  '</p>'
                : '<span class="vk-avail-spacer" aria-hidden="true"></span>') +
              '<div class="vk-foot-right">' +
                '<div class="vk-deal">' +
                  '<span class="vk-deal-label">Richtprijs</span>' +
                  '<span class="vk-deal-price">' + esc(price || 'Op aanvraag') + '</span>' +
                '</div>' +
                '<a class="vk-profile-btn" href="' + href + '">' +
                  'Bekijk profiel' +
                  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
                '</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>'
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

  function chipIcon(id) {
    if (id === 'all') return lucideSvg('wrench');
    if (id === 'isolatie') return lucideSvg('house');
    if (id === 'verwarming') return lucideSvg('radiator');
    if (id === 'elektriciteit') return lucideSvg('zap');
    if (id === 'schilderwerken') return lucideSvg('paint-roller');
    if (id === 'dakwerken') return lucideSvg('house');
    if (id === 'meer') return lucideSvg('grid-2x2');
    return lucideSvg('wrench');
  }

  /** Horizontal category tiles — real taxonomy, selected state. */
  function categoryChipsHtml() {
    var active = (state.applied.work && state.applied.work.categoryId) || '';
    var n = activeRefinementCount(state.applied);
    var featured = ['isolatie', 'verwarming', 'elektriciteit', 'schilderwerken'];
    var tiles = [
      { id: '', label: 'Alle vakmannen', icon: 'all', selected: !active }
    ];
    featured.forEach(function (id) {
      var label = categoryLabel(id) || id;
      if (id === 'schilderwerken') label = 'Schilderwerk';
      tiles.push({ id: id, label: label, icon: id, selected: active === id });
    });
    return (
      '<div class="vk-cats" aria-label="Vakgebieden">' +
        tiles.map(function (t) {
          return (
            '<button type="button" class="vk-cat-tile' + (t.selected ? ' is-selected' : '') + '" data-cat-chip="' + esc(t.id) + '"' +
              (t.selected ? ' aria-current="true"' : '') + '>' +
              '<span class="vk-cat-ico">' + chipIcon(t.icon) + '</span>' +
              '<span class="vk-cat-label">' + esc(t.label) + '</span>' +
            '</button>'
          );
        }).join('') +
        '<button type="button" class="vk-cat-tile" id="vkCatMore" aria-haspopup="dialog">' +
          '<span class="vk-cat-ico">' + chipIcon('meer') + '</span>' +
          '<span class="vk-cat-label">Meer</span>' +
        '</button>' +
        '<button type="button" class="vk-cat-tile vk-cat-tile--filters" id="toggleFilters" aria-haspopup="dialog" aria-controls="filtersDrawer"' +
          (n ? ' aria-label="Filters, ' + n + ' actief"' : ' aria-label="Filters openen"') + '>' +
          '<span class="vk-cat-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg></span>' +
          '<span class="vk-cat-label">Filters' + (n ? ' (' + n + ')' : '') + '</span>' +
        '</button>' +
      '</div>'
    );
  }

  function marketplaceSearchBarHtml() {
    var q = state.freeQuery || '';
    var loc = state.locationQuery || '';
    return (
      '<form class="vk-find" id="vkFind" autocomplete="off" role="search">' +
        '<div class="vk-find-shell">' +
          '<label class="vk-find-field vk-find-field--q">' +
            '<span class="vk-sr">Zoeken</span>' +
            '<svg class="vk-find-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="m16 16 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>' +
            '<input id="vkFindInput" name="q" type="search" value="' + esc(q) + '" placeholder="Welke klus of vakman zoek je?" aria-label="Welke klus of vakman zoek je?" enterkeyhint="search">' +
          '</label>' +
          '<span class="vk-find-rule" aria-hidden="true"></span>' +
          '<label class="vk-find-field vk-find-field--loc">' +
            '<span class="vk-sr">Locatie</span>' +
            '<svg class="vk-find-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" fill="none" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="11" r="2.2" fill="none" stroke="currentColor" stroke-width="1.75"/></svg>' +
            '<input id="vkFindLoc" name="location" type="search" value="' + esc(loc) + '" placeholder="Locatie" enterkeyhint="search">' +
          '</label>' +
          '<button type="submit" class="vk-find-go">Zoeken</button>' +
        '</div>' +
        '<input type="hidden" id="locInput" value="' + esc(loc) + '">' +
      '</form>'
    );
  }

  function viewToggleHtml() {
    return '';
  }

  function resultsContextHtml() {
    if (state.resultsStatus !== 'ready') return '';
    var total = state.resultsTotal != null ? state.resultsTotal : 0;
    return (
      '<div class="vk-mp-toolbar-inner">' +
        '<h2 class="vk-section-title">Aanbevolen vakmannen</h2>' +
        '<a class="vk-mp-all" href="/vakmannen" data-results-total="' + total + '">Bekijk alle <span aria-hidden="true">→</span></a>' +
      '</div>'
    );
  }

  function marketplaceHeroHtml() {
    return (
      '<section class="vk-mp-hero" aria-label="Intro">' +
        '<div class="vk-mp-hero-media" aria-hidden="true">' +
          '<img src="/assets/photos/elyan-business-residence.jpg" alt="" width="1600" height="900" loading="eager" decoding="async" fetchpriority="high">' +
        '</div>' +
        '<div class="vk-mp-hero-shade" aria-hidden="true"></div>' +
        '<div class="vk-mp-hero-inner">' +
          '<div class="vk-mp-hero-copy">' +
            '<h1>Vind de perfecte vakman<br>voor jouw project</h1>' +
            '<ul class="vk-trust-list">' +
              '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Geverifieerde vakmannen</li>' +
              '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Echte reviews</li>' +
              '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Transparante prijzen</li>' +
            '</ul>' +
          '</div>' +
          marketplaceSearchBarHtml() +
        '</div>' +
      '</section>'
    );
  }

  function marketplaceBottomNavHtml() {
    return (
      '<nav class="vk-bnav" aria-label="Marketplace">' +
        '<a class="vk-bnav-item is-active" href="/vakmannen" aria-current="page">' +
          '<span class="vk-bnav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5h-5v5H4v-9.5z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg></span>' +
          '<span>Overzicht</span>' +
        '</a>' +
        '<a class="vk-bnav-item" href="/vakmannen#favorieten">' +
          '<span class="vk-bnav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3 4.7 13.7A5.2 5.2 0 0 1 12 5.6a5.2 5.2 0 0 1 7.3 8.1L12 20.3z" fill="none" stroke="currentColor" stroke-width="1.75"/></svg></span>' +
          '<span>Favorieten</span>' +
        '</a>' +
        '<a class="vk-bnav-item" href="/vakmannen-aanvraag">' +
          '<span class="vk-bnav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M8 3v4M16 3v4M4 10h16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg></span>' +
          '<span>Aanvragen</span>' +
        '</a>' +
        '<a class="vk-bnav-item" href="/berichten">' +
          '<span class="vk-bnav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5h15v9.5H9.2L4.5 19.5V6.5z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/></svg></span>' +
          '<span>Berichten</span>' +
        '</a>' +
        '<a class="vk-bnav-item" href="/professionals/login">' +
          '<span class="vk-bnav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="3.2" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M5.5 19.2c1.6-3 4-4.5 6.5-4.5s4.9 1.5 6.5 4.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg></span>' +
          '<span>Profiel</span>' +
        '</a>' +
        '<button type="button" class="vk-bnav-item" id="vkBnavMore" aria-haspopup="true">' +
          '<span class="vk-bnav-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.35" fill="currentColor"/><circle cx="12" cy="12" r="1.35" fill="currentColor"/><circle cx="18" cy="12" r="1.35" fill="currentColor"/></svg></span>' +
          '<span>Meer</span>' +
        '</button>' +
      '</nav>'
    );
  }

  function resultsSkeletonHtml() {
    return (
      '<div class="vk-list" aria-busy="true" aria-label="Vakbedrijven laden">' +
        [0, 1, 2].map(function () {
          return (
            '<div class="vk-card vk-card--skeleton" aria-hidden="true">' +
              '<div class="vk-card-shell">' +
                '<div class="vk-media vk-skel"></div>' +
                '<div class="vk-body">' +
                  '<div class="vk-skel vk-skel-line" style="width:34%"></div>' +
                  '<div class="vk-skel vk-skel-line" style="width:72%;height:18px"></div>' +
                  '<div class="vk-skel vk-skel-line" style="width:55%"></div>' +
                  '<div class="vk-skel vk-skel-line" style="width:40%;margin-top:auto"></div>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }

  function resultsBodyHtml() {
    var list = state.results || [];
    var status = state.resultsStatus;
    if (status === 'loading') return resultsSkeletonHtml();
    if (status === 'error') return errorStateHtml();
    if (!list.length) {
      if (state.emptyKind === 'A') return emptyPlatformHtml();
      if (state.emptyKind === 'B') return emptyLocationHtml();
      if (state.emptyKind === 'C') return emptyFilterHtml();
      return emptyGenericHtml();
    }
    return (
      '<div class="lab-list vk-list">' +
        list.map(function (card) { return rowHtml(card); }).join('') +
      '</div>' +
      paginationHtml()
    );
  }

  function matchCategoryFromQuery(raw) {
    var q = String(raw || '').trim().toLowerCase();
    if (!q) return null;
    if (q === 'afwerking' || q.indexOf('schilder') >= 0) return 'schilderwerken';
    var cats = categoryList();
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      if (!c || !c.id) continue;
      var label = String(c.label || '').toLowerCase();
      var plural = String(c.plural || '').toLowerCase();
      if (q === c.id || q === label || q === plural || label.indexOf(q) === 0) return c.id;
    }
    return null;
  }

  function renderMarketplace() {
    var showFilters = state.resultsStatus === 'loading' ? !!state.filtersShown : filtersAvailable();
    state.filtersShown = showFilters;
    return (
      '<div class="vk-marketplace lab-results">' +
        marketplaceHeroHtml() +
        '<div class="lab-wrap vk-mp-panel" id="vk-search">' +
          categoryChipsHtml() +
          '<div class="vk-mp-toolbar">' +
            resultsContextHtml() +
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
        '</div>' +
        marketplaceBottomNavHtml() +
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
    var cards = imgs.slice(0, 2).map(function (src, idx) {
      return (
        '<button type="button" class="vbd-real-card" data-gallery-open="' + idx + '" aria-label="Bekijk foto ' + (idx + 1) + '">' +
          '<img src="' + esc(src) + '" alt="" loading="' + (idx === 0 ? 'eager' : 'lazy') + '">' +
          '<span class="vbd-real-copy"><span class="vbd-real-name">Projectfoto ' + (idx + 1) + '</span></span>' +
        '</button>'
      );
    }).join('');
    return (
      '<section class="vbd-realisaties" id="lab-realisaties">' +
        '<div class="vbd-real-head">' +
          '<h2 class="vbd-real-title">Realisaties</h2>' +
          '<button type="button" class="vbd-real-all" data-gallery-open="0">Bekijk alle ' + imgs.length + ' →</button>' +
        '</div>' +
        '<div class="vbd-real-grid">' + cards + '</div>' +
      '</section>'
    );
  }

  function introText(p) {
    var story = p.story || {};
    if (story.intro) return String(story.intro).trim();
    if (story.whyChoose) return String(story.whyChoose).trim();
    if (story.care) return String(story.care).trim();
    return '';
  }

  function priceDisplay(p) {
    if (p.pricing && p.pricing.length && p.pricing[0].displayString) return p.pricing[0].displayString;
    return 'Prijs op aanvraag';
  }

  function profileMetaHtml(p) {
    var cells = [];
    var priced = (p.pricing || []).filter(function (row) {
      return row && row.priceSource === 'partner' && row.displayString && row.displayString !== 'Prijs op aanvraag';
    });
    if (priced.length) {
      var raw = String(priced[0].displayString || '').trim();
      var amount = raw;
      var unit = '';
      var m2 = raw.match(/^(.*?)(?:\s*\/\s*m²|\s*per\s*m²)\s*$/i);
      if (m2) {
        amount = m2[1].replace(/\s*–\s*/g, '–').replace(/\s+/g, ' ').trim();
        unit = 'per m²';
      }
      cells.push(
        '<div class="vbd-meta-cell">' +
          '<span class="vbd-meta-label">Richtprijs</span>' +
          '<strong class="vbd-meta-value"><span class="vbd-meta-amount">' + esc(amount) + '</span></strong>' +
          (unit ? '<span class="vbd-meta-sub">' + esc(unit) + '</span>' : '') +
        '</div>'
      );
    }

    var avail = p.availability || {};
    var start = String(
      avail.startTerm || avail.leadTimeLabel || avail.startMonthLabel || ''
    ).trim();
    var status = String(p.availabilityLabel || avail.capacityLabel || '').trim();
    var statusOpen = status && /beschikbaar|nieuwe projecten|mogelijk|direct/i.test(status) &&
      !/niet\s+beschikbaar|onbekend|volzet|aanvraag|afspraak/i.test(status);
    if (start || status) {
      var valueHtml = start
        ? '<strong class="vbd-meta-value">' + esc(start) + '</strong>'
        : '<strong class="vbd-meta-value' + (statusOpen ? ' is-avail' : '') + '">' +
          (statusOpen ? '<span class="vbd-meta-dot" aria-hidden="true"></span>' : '') +
          esc(status) + '</strong>';
      var subHtml = '';
      if (start && status) {
        subHtml = statusOpen
          ? '<span class="vbd-meta-sub is-avail"><span class="vbd-meta-dot" aria-hidden="true"></span>' + esc(status) + '</span>'
          : '<span class="vbd-meta-sub">' + esc(status) + '</span>';
      }
      cells.push(
        '<div class="vbd-meta-cell">' +
          '<span class="vbd-meta-label">' + (start ? 'Starttermijn' : 'Beschikbaarheid') + '</span>' +
          valueHtml +
          subHtml +
        '</div>'
      );
    }

    var years = p.story && p.story.yearsActive ? parseInt(String(p.story.yearsActive), 10) : NaN;
    if (isFinite(years) && years > 0) {
      cells.push(
        '<div class="vbd-meta-cell">' +
          '<span class="vbd-meta-label">Ervaring</span>' +
          '<strong class="vbd-meta-value">' + esc(String(years)) + ' jaar</strong>' +
          '<span class="vbd-meta-sub">Vakervaring</span>' +
        '</div>'
      );
    }
    if (!cells.length) return '';
    return '<div class="vbd-meta">' + cells.join('') + '</div>';
  }

  function profileTrustHtml(p, place) {
    var g = p.google;
    var hasRating = !!(g && g.show && g.status === 'live' && g.rating != null && Number(g.count) > 0);
    var parts = [];
    if (hasRating) {
      parts.push(
        '<a class="vbd-trust-item vbd-trust-rating" href="#lab-reviews">' +
          '<svg class="vbd-trust-star" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"></use></svg>' +
          '<strong>' + esc(String(g.rating).replace('.', ',')) + '</strong>' +
          (Number(g.count) > 0
            ? '<span class="vbd-trust-reviews">(' + esc(String(g.count)) + ')</span>'
            : '') +
        '</a>'
      );
    }
    if (place) {
      parts.push(
        '<span class="vbd-trust-item vbd-trust-place">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pin"></use></svg>' +
          '<span>' + esc(place) + '</span>' +
        '</span>'
      );
    }
    if (!hasRating && !place) {
      parts.push('<span class="vbd-trust-item vbd-trust-empty">Nog geen beoordelingen</span>');
    }
    var html = [];
    parts.forEach(function (part, i) {
      if (i) html.push('<span class="vbd-trust-pipe" aria-hidden="true"></span>');
      html.push(part);
    });
    return '<div class="vbd-trust-row">' + html.join('') + '</div>';
  }

  function profileLeadHtml(p) {
    var text = introText(p);
    if (!text) return '';
    return (
      '<div class="vbd-lead-wrap">' +
        '<p class="vbd-lead is-clamped">' + esc(text) + '</p>' +
        '<button type="button" class="vbd-lead-more" hidden>Lees meer</button>' +
      '</div>'
    );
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
    document.body.classList.add('vbd-profile-v12', 'hp-v3');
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
    var verified = !(p.elyanVerified === false || p.verified === false);
    if (p.illustrative || p.isSample || p.isExample) verified = isExplicitD1Preview();
    var logoUrl = safeUrl(p.logoUrl || p.avatarUrl || (p.brand && p.brand.logoUrl));
    var catLabel = categoryLabel(p.primaryCategoryId) || '';
    var logoTile = logoUrl
      ? '<div class="vbd-logo-tile"><img src="' + esc(logoUrl) + '" alt=""></div>'
      : '<div class="vbd-logo-tile" aria-hidden="true"><svg class="icon"><use href="#i-logo"></use></svg></div>';
    var placeOnly = (p.location && p.location.gemeente) || '';
    var metaHtml = profileMetaHtml(p);
    var trustRowHtml = profileTrustHtml(p, placeOnly);

    var imgs = gallerySources(p);
    var photoSlides = imgs.map(function (src, idx) {
      return (
        '<button type="button" class="vbd-photo-slide" data-gallery-open="' + idx + '" aria-label="Bekijk foto ' + (idx + 1) + '">' +
          '<img src="' + esc(src) + '" alt="Projectfoto ' + (idx + 1) + '"' +
          (idx === 0 ? ' fetchpriority="high"' : ' loading="lazy"') +
          ' decoding="async">' +
        '</button>'
      );
    }).join('');
    var photoStageHtml = imgs.length
      ? '<section class="vbd-photo-stage" aria-label="Projectfoto\'s">' +
          '<div class="vbd-photo-rail">' + photoSlides + '</div>' +
          '<button type="button" class="vbd-photo-count" data-gallery-open="0" aria-label="Bekijk alle foto\'s">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-photos"></use></svg>' +
            '<span>1 / ' + imgs.length + '</span>' +
          '</button>' +
        '</section>'
      : '';

    return (
      '<nav class="vbd-crumb" aria-label="Broodkruimelnavigatie">' +
        '<a class="vbd-crumb-back" href="' + esc(withD1Query('/vakmannen')) + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M15 6 9 12l6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          'Terug</a>' +
        '<span class="vbd-crumb-sep" aria-hidden="true">|</span>' +
        '<a class="vbd-crumb-link" href="' + esc(withD1Query('/vakmannen')) + '">Vakbedrijven</a>' +
        '<span class="vbd-crumb-chev" aria-hidden="true">›</span>' +
        '<span class="vbd-crumb-current">' + esc(p.displayName || 'Vakbedrijf') + '</span>' +
      '</nav>' +
      '<div class="lab-profile vk-pro vbd-shell">' +
        '<header class="vbd-identity">' +
          '<div class="vbd-identity-row">' +
            logoTile +
            '<div class="vbd-identity-main">' +
              '<div class="vbd-identity-top">' +
                (catLabel ? '<p class="vbd-cat">' + esc(catLabel) + '</p>' : '') +
                (verified
                  ? '<span class="vbd-verified-icon" aria-label="Geverifieerd bedrijf"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
                  : '') +
              '</div>' +
              '<h1 class="vbd-title">' + esc(p.displayName || 'Vakbedrijf') + '</h1>' +
              trustRowHtml +
            '</div>' +
            '<div class="vbd-identity-actions">' +
              '<button type="button" class="vbd-icon-btn" id="vkFav" data-slug="' + esc(p.slug || '') + '" aria-label="Bewaar als favoriet" aria-pressed="false">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M12 20.2 4.8 13.4a4.6 4.6 0 0 1 6.5-6.5L12 8l.7-1.1a4.6 4.6 0 0 1 6.5 6.5L12 20.2z"/></svg>' +
              '</button>' +
              '<button type="button" class="vbd-icon-btn" id="vkShare" aria-label="Deel dit profiel">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 14v4.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V14"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</header>' +
        metaHtml +
      '</div>' +
      photoStageHtml +
      '<div class="lab-profile vk-pro vbd-shell vbd-shell-after-photos">' +
        '<div class="vbd-cta-row" id="vbdCtaRow">' +
          '<button type="button" class="vbd-cta-primary" id="startQuoteTop">Contacteer vakbedrijf →</button>' +
          '<button type="button" class="vbd-cta-secondary" id="vkCompare" data-slug="' + esc(p.slug || '') + '">Vergelijk</button>' +
        '</div>' +
        '<nav class="lab-subnav vbd-subnav" id="labSubnav" aria-label="Secties van dit profiel">' +
          '<a href="#lab-overview" class="is-on" aria-current="true">Overzicht</a>' +
          '<a href="#lab-realisaties">Realisaties</a>' +
          '<a href="#lab-offer">Prijzen</a>' +
          (hasReviews ? '<a href="#lab-reviews">Reviews</a>' : '') +
          '<a href="#lab-overview">Over ons</a>' +
        '</nav>' +
        galleryHtml(p) +
        '<div class="lab-wrap vk-pro-body">' +
          '<div class="lab-profile-grid"><div>' +
            '<section class="lab-section" id="lab-overview">' +
              '<p class="vk-pro-section-kicker">Het vakbedrijf</p>' +
              '<h2>Over ' + esc(p.displayName || 'dit vakbedrijf') + '</h2>' +
              (introText(p) ? '<p class="vk-pro-lead">' + esc(introText(p)) + '</p>' : '') +
              (optionalFacts ? '<div class="lab-facts">' + optionalFacts + '</div>' : '') +
              (strengths.length
                ? '<div class="lab-strengths">' + strengths.map(function (s) { return '<span class="lab-strength">' + esc(s) + '</span>'; }).join('') + '</div>'
                : '') +
              '<div class="lab-glance">' +
                '<div><span>Werkgebied</span><strong>' + esc(area) + '</strong></div>' +
                '<div><span>Eerste start</span><strong>' + esc(start) + '</strong></div>' +
                '<div class="is-price"><span>Prijsindicatie</span><strong>' + esc(priceDisplay(p)) + '</strong></div>' +
                '<div><span>Plaatsbezoek</span><strong>' + esc(visit) + '</strong></div>' +
              '</div>' +
            '</section>' +
            '<section class="lab-section" id="lab-offer">' +
              '<p class="vk-pro-section-kicker">Aanbod</p>' +
              '<h2>Diensten en prijzen</h2>' +
              (servicesHtml ? '<h3 class="lab-subhead">Diensten & specialisaties</h3><div class="lab-strengths">' + servicesHtml + '</div>' : '') +
              '<h3 class="lab-subhead" id="lab-prices">Prijzen</h3>' + priceIntro +
              '<div class="lab-price-table">' + priceRows + '</div>' +
            '</section>' +
            (hasReviews ? googleSection(p.google).replace('<section class="lab-section">', '<section class="lab-section" id="lab-reviews"><p class="vk-pro-section-kicker">Vertrouwen</p>') : '') +
            '<section class="lab-section" id="lab-availability">' +
              '<p class="vk-pro-section-kicker">Planning</p>' +
              '<h2>Beschikbaarheid</h2>' +
              '<div class="lab-facts">' +
                '<div class="lab-fact"><span>Eerste mogelijkheid</span><strong>' + esc(start) + '</strong></div>' +
                (capacity ? '<div class="lab-fact"><span>Beschikbaarheid</span><strong>' + esc(capacity) + '</strong></div>' : '') +
                '<div class="lab-fact"><span>Plaatsbezoek</span><strong>' + esc(visit) + '</strong></div>' +
              '</div>' +
            '</section>' +
          '</div>' +
          '<aside class="lab-side-sticky" id="vk-next-step">' +
            '<p class="vk-pro-side-kicker">Via ELYAN</p>' +
            '<h3>Volgende stap</h3>' +
            '<p>Vertel wat je wilt laten uitvoeren. ELYAN begeleidt je aanvraag — zonder rechtstreeks contact met het vakbedrijf.</p>' +
            requestCtaHtml(full) +
            '<p class="lab-hint" id="vk-aanvraag-note" hidden>Je aanvraag loopt via ELYAN. Er wordt geen telefoon of e-mail van het vakbedrijf gedeeld.</p>' +
          '</aside></div>' +
        '</div>' +
      '</div>'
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
    var catVal = String((searchForm.category && searchForm.category.value) || '').trim();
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

  function applyFindQuery() {
    if (state.sheetOpen) return;
    var findInput = $('#vkFindInput');
    var locField = $('#vkFindLoc') || $('#locInput');
    var raw = String((findInput && findInput.value) || '').trim();
    var locRaw = String((locField && locField.value) || '').trim();
    state.freeQuery = raw;
    var input = intentToCreateInput(state.applied);
    input.page = 1;
    input.pageSize = MARKETPLACE_PAGE_SIZE;
    var matchedCat = matchCategoryFromQuery(raw);
    if (matchedCat) {
      input.categoryId = matchedCat;
      if (input.serviceId && !Taxonomy.isServiceId(matchedCat, input.serviceId)) input.serviceId = null;
    }
    state.locationQuery = resolveLocationInput(locRaw, input);
    if (!locRaw) {
      input.postcode = null;
      input.gemeente = null;
      input.provincieId = null;
      state.locationQuery = '';
    }
    var locHidden = $('#locInput');
    if (locHidden) locHidden.value = state.locationQuery || '';
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncDraftFromApplied();
    trackAnalyticsOnce('mp_find_' + ((state.applied.work && state.applied.work.categoryId) || 'all'), 'marketplace_search', {
      category: (state.applied.work && state.applied.work.categoryId) || 'all'
    });
    syncAppliedUrl(false);
    render();
    loadResults();
  }

  function applyCategoryChip(categoryId) {
    if (state.sheetOpen) return;
    var input = intentToCreateInput(state.applied);
    input.categoryId = categoryId || null;
    input.serviceId = null;
    input.page = 1;
    input.pageSize = MARKETPLACE_PAGE_SIZE;
    state.applied = coerceConsumerSort(ensureMarketplacePaging(SearchIntent.createIntent(input)));
    syncDraftFromApplied();
    syncAppliedUrl(false);
    render();
    loadResults();
  }

  function setViewMode(mode) {
    state.viewMode = mode === 'list' ? 'list' : 'cards';
    try {
      sessionStorage.setItem(VIEW_STORAGE_KEY, state.viewMode);
    } catch (e) { /* ignore */ }
    render();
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

  function syncFindPlaceholders() {
    var findInput = $('#vkFindInput');
    if (!findInput) return;
    var full = 'Welke klus of vakman zoek je?';
    var mid = 'Welke klus of vakman?';
    var short = 'Welke klus?';
    findInput.placeholder = full;
    var room = findInput.clientWidth || 0;
    var narrow = window.matchMedia('(max-width: 430px)').matches;
    if (narrow || (room > 0 && room < 180)) findInput.placeholder = mid;
    if (room > 0 && room < 128) findInput.placeholder = short;
  }

  function bindCommon() {
    var find = $('#vkFind');
    if (find) {
      find.addEventListener('submit', function (e) {
        e.preventDefault();
        applyFindQuery();
      });
    }
    syncFindPlaceholders();
    if (!window.__vkFindPhBound) {
      window.__vkFindPhBound = true;
      window.addEventListener('resize', syncFindPlaceholders);
    }

    $all('[data-cat-chip]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyCategoryChip(btn.getAttribute('data-cat-chip') || '');
      });
    });
    var moreCat = $('#vkCatMore');
    if (moreCat) {
      moreCat.addEventListener('click', function () {
        openFilterSheet('search');
      });
    }

    $all('[data-open-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-open-filter') || 'filters';
        if (mode === 'location') openFilterSheet('search');
        else if (mode === 'availability') openFilterSheet('filters');
        else openFilterSheet(mode);
      });
    });

    $all('[data-view-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setViewMode(btn.getAttribute('data-view-mode'));
      });
    });

    $all('[data-fav-slug]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var slug = btn.getAttribute('data-fav-slug');
        var on = toggleFavoriteSlug(slug);
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? 'Verwijder uit favorieten' : 'Bewaar als favoriet');
        btn.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          (on
            ? '<path fill="currentColor" d="M12 20.3 4.7 13.7A5.2 5.2 0 0 1 12 5.6a5.2 5.2 0 0 1 7.3 8.1L12 20.3z"/>'
            : '<path fill="none" stroke="currentColor" stroke-width="1.75" d="M12 20.3 4.7 13.7A5.2 5.2 0 0 1 12 5.6a5.2 5.2 0 0 1 7.3 8.1L12 20.3z"/>') +
          '</svg>';
      });
    });

    $all('[data-card-carousel]').forEach(function (root) {
      var slides = $all('.vk-slide', root);
      var dots = $all('.vk-dot', root);
      if (slides.length < 2) return;
      var idx = 0;
      var startX = 0;
      var swiped = false;
      function show(next) {
        idx = (next + slides.length) % slides.length;
        slides.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === idx); });
      }
      var prevBtn = root.querySelector('[data-carousel-prev]');
      var nextBtn = root.querySelector('[data-carousel-next]');
      if (prevBtn) {
        prevBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          show(idx - 1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          show(idx + 1);
        });
      }
      root.addEventListener('pointerdown', function (e) {
        if (e.target.closest && (e.target.closest('.vk-fav') || e.target.closest('.vk-media-nav'))) return;
        startX = e.clientX || 0;
        swiped = false;
      });
      root.addEventListener('pointerup', function (e) {
        if (e.target.closest && (e.target.closest('.vk-fav') || e.target.closest('.vk-media-nav'))) return;
        var dx = (e.clientX || 0) - startX;
        if (Math.abs(dx) < 36) return;
        swiped = true;
        e.preventDefault();
        e.stopPropagation();
        show(idx + (dx < 0 ? 1 : -1));
      });
      root.addEventListener('click', function (e) {
        if (!swiped) return;
        e.preventDefault();
        e.stopPropagation();
        swiped = false;
      });
    });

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

    var bnavMore = $('#vkBnavMore');
    if (bnavMore) {
      bnavMore.addEventListener('click', function () {
        var menuBtn = document.getElementById('hpMenuBtn');
        if (menuBtn) menuBtn.click();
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

    var shareBtn = $('#vkShare');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var url = window.location.href;
        var title = document.title || 'ELYAN';
        if (navigator.share) {
          navigator.share({ title: title, url: url }).catch(function () {});
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(function () {});
        }
      });
    }
    var favBtn = $('#vkFav');
    if (favBtn) {
      var FAV_KEY = 'elyan.hpMp.favorites';
      function readFavs() {
        try {
          var raw = window.localStorage && localStorage.getItem(FAV_KEY);
          var list = raw ? JSON.parse(raw) : [];
          return Array.isArray(list) ? list : [];
        } catch (e) { return []; }
      }
      function writeFavs(list) {
        try {
          if (window.localStorage) localStorage.setItem(FAV_KEY, JSON.stringify(list));
        } catch (e) {}
      }
      function syncFav() {
        var slug = favBtn.getAttribute('data-slug') || '';
        var on = readFavs().indexOf(slug) >= 0;
        favBtn.classList.toggle('is-on', on);
        favBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        favBtn.setAttribute('aria-label', on ? 'Verwijder uit favorieten' : 'Bewaar als favoriet');
      }
      syncFav();
      favBtn.addEventListener('click', function () {
        var slug = favBtn.getAttribute('data-slug') || '';
        if (!slug) return;
        var list = readFavs();
        var ix = list.indexOf(slug);
        if (ix >= 0) list.splice(ix, 1);
        else list.push(slug);
        writeFavs(list);
        syncFav();
      });
    }
    var menuBtn = $('#hpMenuBtn');
    var menuPanel = $('#hpMobileNav');
    if (menuBtn && menuPanel && !menuBtn.getAttribute('data-bound')) {
      menuBtn.setAttribute('data-bound', '1');
      menuBtn.addEventListener('click', function () {
        var open = menuBtn.getAttribute('aria-expanded') === 'true';
        menuBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
        menuPanel.classList.toggle('is-open', !open);
      });
    }
    var header = $('#siteHeader');
    if (header && !header.getAttribute('data-scroll-bound')) {
      header.setAttribute('data-scroll-bound', '1');
      window.addEventListener('scroll', function () {
        header.classList.toggle('scrolled', (window.scrollY || 0) > 8);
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
    var sqt = $('#startQuoteTop');
    if (sq) sq.addEventListener('click', goAanvraag);
    if (sqs) sqs.addEventListener('click', goAanvraag);
    if (sqt) sqt.addEventListener('click', goAanvraag);

    var compareBtn = $('#vkCompare');
    if (compareBtn && !compareBtn.getAttribute('data-bound')) {
      compareBtn.setAttribute('data-bound', '1');
      compareBtn.addEventListener('click', function () {
        try {
          var key = 'elyan.compare.slugs';
          var slug = compareBtn.getAttribute('data-slug') || '';
          if (!slug) return;
          var list = [];
          try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { list = []; }
          if (!Array.isArray(list)) list = [];
          if (list.indexOf(slug) === -1) list.push(slug);
          localStorage.setItem(key, JSON.stringify(list.slice(0, 4)));
          compareBtn.textContent = 'Toegevoegd';
        } catch (err) {}
      });
    }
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
   * Official demo contractors from js/demo-professionals.js
   * (same set used on elyan.be homepage demo + Noord Dakatelier profile).
   * Injected for localhost / safe-host ?d1cards=1 only — never on production hosts.
   */
  function d1OfficialDemoSeed() {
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
      elektriciteit: 'Prijs op aanvraag',
      gevel: '€ 80 – € 220 / m²',
      vloeren: '€ 45 – € 140 / m²',
      schilderwerken: '€ 18 – € 45 / m²'
    };
    var defs = [
      {
        slug: 'noord-dakatelier',
        profilePath: '/vakbedrijf-demo',
        displayName: 'Noord Dakatelier',
        primaryCategoryId: 'dakwerken',
        specialisations: ['Dakrenovatie', 'Platte daken'],
        city: 'Antwerpen',
        province: 'Antwerpen',
        visitLabel: 'binnen 2 weken',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        topChoice: true,
        demoRating: { rating: 4.9, count: 31 },
        coverUrl: COVERS.dak,
        gallery: [COVERS.dak, COVERS.dak2, COVERS.dak3],
        yearsActive: 18,
        teamSize: 'Eigen team',
        strength: 'Dakrenovatie',
        prefer: 'Heldere planning',
        intro: 'Noord Dakatelier is gespecialiseerd in dakrenovaties en dakisolatie in Antwerpen en omgeving. Met 18 jaar ervaring en een eigen team begeleiden ze projecten van de eerste inspectie tot de uiteindelijke oplevering.'
      },
      {
        slug: 'demo-atelier-badkamer',
        displayName: 'Atelier Badkamer',
        primaryCategoryId: 'badkamer',
        specialisations: ['Badkamerrenovatie', 'Inloopdouches'],
        city: 'Mechelen',
        province: 'Antwerpen',
        visitLabel: 'vanaf oktober',
        capacityLabel: 'Beperkt beschikbaar',
        capacityId: 'limited',
        demoRating: { rating: 4.8, count: 18 },
        coverUrl: COVERS.bath,
        gallery: [COVERS.bath, COVERS.bath2, COVERS.bath3],
        intro: 'Badkamerrenovaties met heldere keuzes in sanitair, betegeling en waterdichte afwerking.',
        strength: 'Inloopdouches',
        prefer: 'Nette afwerking'
      },
      {
        slug: 'demo-keukenhuis-rivier',
        displayName: 'Keukenhuis Rivier',
        primaryCategoryId: 'keuken',
        specialisations: ['Keukenrenovatie', 'Maatwerk'],
        city: 'Gent',
        province: 'Oost-Vlaanderen',
        visitLabel: 'op aanvraag',
        capacityLabel: 'Op aanvraag',
        capacityId: 'limited',
        demoRating: { rating: 4.7, count: 42 },
        coverUrl: COVERS.kitchen,
        gallery: [COVERS.kitchen, COVERS.kitchen2, COVERS.kitchen3],
        intro: 'Maatwerkkeukens en renovatieprojecten met aandacht voor indeling, materiaalkeuze en montage.',
        strength: 'Maatwerk',
        prefer: 'Montage inbegrepen'
      },
      {
        slug: 'demo-raam-en-vorm',
        displayName: 'Raam & Vorm',
        primaryCategoryId: 'ramen-deuren',
        specialisations: ['Ramen', 'Buitendeuren'],
        city: 'Leuven',
        province: 'Vlaams-Brabant',
        visitLabel: 'op afspraak',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: { rating: 4.9, count: 12 },
        coverUrl: COVERS.facade,
        gallery: [COVERS.facade, COVERS.residence, COVERS.dak2],
        intro: 'Vervanging en plaatsing van ramen en buitendeuren met focus op isolatie en afwerking.',
        strength: 'Isolerende ramen',
        prefer: 'Nette plaatsing'
      },
      {
        slug: 'demo-therma-isolatie',
        displayName: 'Therma Isolatie',
        primaryCategoryId: 'isolatie',
        specialisations: ['Dakisolatie', 'Muurisolatie'],
        city: 'Hasselt',
        province: 'Limburg',
        visitLabel: 'binnen 2 weken',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: null,
        coverUrl: COVERS.dak2,
        gallery: [COVERS.dak2, COVERS.dak3, COVERS.dak],
        intro: 'Isolatieprojecten voor dak en muren, gericht op comfortverbetering en duidelijke uitvoeringsstappen.',
        strength: 'Dakisolatie',
        prefer: 'Duidelijke stappen'
      },
      {
        slug: 'demo-warmte-atelier',
        displayName: 'Warmte Atelier',
        primaryCategoryId: 'verwarming',
        specialisations: ['Warmtepompen', 'Centrale verwarming'],
        city: 'Brugge',
        province: 'West-Vlaanderen',
        visitLabel: 'vanaf oktober',
        capacityLabel: 'Beperkt beschikbaar',
        capacityId: 'limited',
        demoRating: { rating: 4.8, count: 27 },
        coverUrl: COVERS.residence,
        gallery: [COVERS.residence, COVERS.facade, COVERS.kitchen2],
        intro: 'Installatie en vernieuwing van verwarmingssystemen, inclusief warmtepomptrajecten.',
        strength: 'Warmtepompen',
        prefer: 'Woningrenovatie'
      },
      {
        slug: 'demo-volt-en-woning',
        displayName: 'Volt & Woning',
        primaryCategoryId: 'elektriciteit',
        specialisations: ['Elektrische renovatie', 'Laadpalen'],
        city: 'Aalst',
        province: 'Oost-Vlaanderen',
        visitLabel: 'op aanvraag',
        capacityLabel: 'Op aanvraag',
        capacityId: 'limited',
        demoRating: { rating: 4.6, count: 15 },
        coverUrl: COVERS.residence,
        gallery: [COVERS.residence, COVERS.kitchen3, COVERS.facade],
        intro: 'Elektrische renovatie en laadinfra voor woningen, met aandacht voor keuring en veiligheid.',
        strength: 'Laadpalen',
        prefer: 'Keuring inbegrepen'
      },
      {
        slug: 'demo-gevelwerk-studio',
        displayName: 'Gevelwerk Studio',
        primaryCategoryId: 'gevel',
        specialisations: ['Gevelrenovatie', 'Voegwerken'],
        city: 'Sint-Niklaas',
        province: 'Oost-Vlaanderen',
        visitLabel: 'op afspraak',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: null,
        coverUrl: COVERS.facade,
        gallery: [COVERS.facade, COVERS.residence, COVERS.dak3],
        intro: 'Gevelrenovatie en voegwerken met zorg voor uitstraling, bescherming en nette werfafwerking.',
        strength: 'Voegwerken',
        prefer: 'Nette werf'
      },
      {
        slug: 'demo-vloer-en-materie',
        displayName: 'Vloer & Materie',
        primaryCategoryId: 'vloeren',
        specialisations: ['Tegelvloeren', 'Parket'],
        city: 'Kortrijk',
        province: 'West-Vlaanderen',
        visitLabel: 'binnen 2 weken',
        capacityLabel: 'Nieuwe projecten mogelijk',
        capacityId: 'available',
        demoRating: { rating: 4.7, count: 22 },
        coverUrl: COVERS.kitchen2,
        gallery: [COVERS.kitchen2, COVERS.bath2, COVERS.kitchen3],
        intro: 'Plaatsing van tegelvloeren en parket met focus op ondergrond, afwerking en duurzame materialen.',
        strength: 'Parket',
        prefer: 'Duurzame materialen'
      },
      {
        slug: 'demo-lijn-schilderwerken',
        displayName: 'Lijn Schilderwerken',
        primaryCategoryId: 'schilderwerken',
        specialisations: ['Binnenschilderwerk', 'Buitenschilderwerk'],
        city: 'Brussel',
        province: 'Brussel',
        visitLabel: 'op aanvraag',
        capacityLabel: 'Op aanvraag',
        capacityId: 'limited',
        demoRating: { rating: 4.9, count: 36 },
        coverUrl: COVERS.residence,
        gallery: [COVERS.residence, COVERS.facade, COVERS.kitchen],
        intro: 'Binnen- en buitenschilderwerk met nette voorbereiding, duurzame producten en strakke afwerking.',
        strength: 'Strakke afwerking',
        prefer: 'Binnen & buiten'
      }
    ];

    return defs.map(function (d) {
      var chips = (d.specialisations || []).slice();
      var priceLine = MARKET[d.primaryCategoryId] || 'Prijs op aanvraag';
      var google = null;
      if (d.demoRating && d.demoRating.rating != null && d.demoRating.count != null) {
        google = {
          show: true,
          status: 'live',
          rating: d.demoRating.rating,
          count: d.demoRating.count
        };
      }
      return {
        slug: d.slug,
        profilePath: d.profilePath || null,
        displayName: d.displayName,
        primaryCategoryId: d.primaryCategoryId,
        coverUrl: d.coverUrl,
        serviceChips: chips,
        serviceAreaText: d.city + (d.province ? ' · ' + d.province : ''),
        visitLabel: d.visitLabel,
        illustrative: true,
        isSample: true,
        topChoice: !!d.topChoice,
        google: google,
        city: d.city,
        province: d.province || '',
        intro: d.intro || '',
        strength: d.strength || '',
        prefer: d.prefer || '',
        yearsActive: d.yearsActive || null,
        teamSize: d.teamSize || null,
        capacityId: d.capacityId || 'available',
        capacityLabel: d.capacityLabel || 'Nieuwe projecten mogelijk',
        gallery: d.gallery || [d.coverUrl],
        priceLine: priceLine,
        pricing: priceLine === 'Prijs op aanvraag'
          ? [{ serviceLabel: 'Richtprijs', displayString: 'Prijs op aanvraag', priceSource: 'partner', priceSourceLabel: 'ELYAN marktindicatie · geen offerte' }]
          : [{ serviceLabel: 'Richtprijs', displayString: priceLine, priceSource: 'partner', priceSourceLabel: 'ELYAN marktindicatie · geen offerte' }],
        services: chips.map(function (label, i) {
          return { id: 'svc-' + i, label: label };
        })
      };
    });
  }

  function d1PreviewCards() {
    return d1OfficialDemoSeed();
  }

  function d1PreviewProfile(slug) {
    var key = String(slug || '');
    if (key === 'demo-noord-dakatelier') key = 'noord-dakatelier';
    var card = null;
    d1PreviewCards().some(function (c) {
      if (c.slug === key) {
        card = c;
        return true;
      }
      return false;
    });
    if (!card) return null;
    var chips = card.serviceChips || [];
    return {
      slug: card.slug,
      displayName: card.displayName,
      primaryCategoryId: card.primaryCategoryId,
      specialtyLine: chips.join(' • '),
      coverUrl: card.coverUrl,
      illustrative: true,
      isSample: true,
      location: { gemeente: card.city || '', provincieLabel: card.province || '' },
      serviceArea: { publicText: card.serviceAreaText },
      availability: {
        visitLabel: card.visitLabel,
        startMonthLabel: 'Op afspraak',
        capacityLabel: card.capacityLabel || 'Nieuwe projecten mogelijk',
        capacityId: card.capacityId || 'available'
      },
      story: {
        strength: card.strength || '',
        prefer: card.prefer || '',
        intro: card.intro || '',
        yearsActive: card.yearsActive || null,
        teamSize: card.teamSize || null
      },
      services: card.services || chips.map(function (label, i) {
        return { id: 'svc-' + i, label: label };
      }),
      pricing: card.pricing && card.pricing.length
        ? card.pricing
        : [{ serviceLabel: 'Richtprijs', displayString: 'Prijs op aanvraag', priceSource: 'partner' }],
      assets: (card.gallery || [card.coverUrl]).filter(Boolean).map(function (url) {
        return { url: url };
      }),
      google: card.google || null,
      profilePath: card.profilePath || null
    };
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

    // Safe-host illustrative profiles for ?d1cards=1 / official demo slugs only.
    if (isExplicitD1Preview()) {
      var demo = d1PreviewProfile(slug);
      if (demo && demo.profilePath) {
        window.location.replace(demo.profilePath);
        return;
      }
      if (demo) {
        state.profile = demo;
        state.profileStatus = 'ready';
        trackAnalyticsOnce('profile_demo_' + slug, 'profile_opened', {
          category: demo.primaryCategoryId || 'all',
          demo: true
        });
        updateSeoMeta({
          title: (demo.displayName || 'Vakman') + ' | ELYAN demo',
          description: 'Illustratief demoprofiel — geen live vakbedrijf.',
          canonical: 'https://www.elyan.be/vakmannen',
          robots: 'noindex, nofollow'
        });
        render();
        return;
      }
    }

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

  function bindLeadMore() {
    var wrap = document.querySelector('.vbd-lead-wrap');
    if (!wrap || wrap.getAttribute('data-bound') === '1') return;
    wrap.setAttribute('data-bound', '1');
    var lead = wrap.querySelector('.vbd-lead');
    var more = wrap.querySelector('.vbd-lead-more');
    if (!lead || !more) return;
    requestAnimationFrame(function () {
      var needsMore = lead.scrollHeight > lead.clientHeight + 2;
      more.hidden = !needsMore;
    });
    more.addEventListener('click', function () {
      var open = lead.classList.contains('is-clamped');
      lead.classList.toggle('is-clamped', !open);
      more.textContent = open ? 'Toon minder' : 'Lees meer';
    });
  }

  /* Profile section navigation: smooth scroll + active section. */
  function bindProfileNav() {
    bindLeadMore();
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
