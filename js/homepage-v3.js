/**
 * Homepage V6 — search, mobile nav, featured professional rows, subtle motion.
 * Homepage-only. Does not touch Marketplace shell, calculator logic, or the frozen hero.
 *
 * When live discovery has no published supply and HP_MARKETPLACE_DEMO_EMBED is on,
 * the labeled marketplace demo embed mounts in #vakbedrijven-bij-elyan only.
 */
(function () {
  'use strict';

  var CATEGORIES = [
    { id: 'dakwerken', label: 'Dakwerken', icon: 'i-roof' },
    { id: 'badkamer', label: 'Badkamer', icon: 'i-bath' },
    { id: 'keuken', label: 'Keuken', icon: 'i-utensils' },
    { id: 'ramen-deuren', label: 'Ramen & deuren', icon: 'i-window' },
    { id: 'isolatie', label: 'Isolatie', icon: 'i-insulation' },
    { id: 'verwarming', label: 'Verwarming', icon: 'i-heat' },
    { id: 'elektriciteit', label: 'Elektriciteit', icon: 'i-bolt' },
    { id: 'gevel', label: 'Gevel', icon: 'i-facade' },
    { id: 'vloeren', label: 'Vloeren', icon: 'i-layers' },
    { id: 'schilderwerken', label: 'Schilderwerken', icon: 'i-roller' },
    { id: 'ventilatie', label: 'Ventilatie', icon: 'i-vent' },
    { id: 'zonnepanelen', label: 'Zonnepanelen', icon: 'i-solar' }
  ];

  /** Preview size for homepage discovery — not the full marketplace dataset. */
  var MAX_FEATURED = 4;
  var DISCOVERY_PAGE_SIZE = 4;

  var discoveryState = {
    categoryId: null,
    serviceId: null,
    /** { postcode?, gemeente?, provincieId?, label } resolved via resolveHeroLocation; null = everywhere */
    location: null,
    sort: 'relevance',
    total: 0,
    results: [],
    status: 'idle',
    workLabel: 'Alle vakgebieden'
  };
  var discoveryFetchGen = 0;

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isLocalPreviewHost() {
    var host = String((window.location && window.location.hostname) || '').toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function safeCoverUrl(raw) {
    var value = String(raw || '').trim();
    if (/^https:\/\//i.test(value)) return value;
    if (/^\/assets\/photos\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|avif)$/i.test(value)) return value;
    return '';
  }

  function searchModules() {
    var EV = window.ElyanVakmannen || {};
    return {
      EV: EV,
      Taxonomy: EV.TaxonomyProvider,
      SearchIntent: EV.SearchIntent,
      SearchUrl: EV.SearchUrl
    };
  }

  function isCategoryId(id) {
    var idStr = String(id || '').trim();
    if (!idStr) return false;
    var mods = searchModules();
    if (mods.Taxonomy && mods.Taxonomy.isCategoryId) {
      return mods.Taxonomy.isCategoryId(idStr);
    }
    return CATEGORIES.some(function (c) {
      return c.id === idStr;
    });
  }

  function listTaxonomyCategories() {
    var mods = searchModules();
    if (mods.Taxonomy && mods.Taxonomy.listCategories) {
      return mods.Taxonomy.listCategories();
    }
    return CATEGORIES.map(function (c) {
      return { id: c.id, label: c.label };
    });
  }

  function listTaxonomyServices(categoryId) {
    var mods = searchModules();
    if (!categoryId) return [];
    if (mods.Taxonomy && mods.Taxonomy.listServices) {
      return mods.Taxonomy.listServices(categoryId);
    }
    return [];
  }

  /**
   * Resolve free-text location into SearchIntent location fields.
   * Does not invent a municipality for unresolved text that looks like a bad postcode.
   * @returns {{ ok: true, postcode?: string, gemeente?: string, provincieId?: string }|{ ok: false, message: string }}
   */
  function resolveHeroLocation(locationRaw) {
    var loc = String(locationRaw || '').trim().replace(/\s+/g, ' ');
    if (!loc) return { ok: true };

    if (/^\d+$/.test(loc) && !/^[1-9][0-9]{3}$/.test(loc)) {
      return { ok: false, message: 'Gebruik een geldige Belgische postcode (4 cijfers).' };
    }

    var mods = searchModules();
    var suggest = mods.EV.suggestLocations;
    if (typeof suggest === 'function') {
      var hits = suggest(loc, 8) || [];
      var i;
      for (i = 0; i < hits.length; i++) {
        var h = hits[i];
        if (!h) continue;
        if (/^[1-9][0-9]{3}$/.test(loc) && String(h.postcode) === loc) {
          return {
            ok: true,
            postcode: String(h.postcode),
            gemeente: h.name || undefined,
            provincieId: undefined
          };
        }
        if (String(h.name || '').toLowerCase() === loc.toLowerCase()) {
          return {
            ok: true,
            postcode: h.postcode ? String(h.postcode) : undefined,
            gemeente: h.name,
            provincieId: undefined
          };
        }
      }
    }

    if (/^[1-9][0-9]{3}$/.test(loc)) {
      return { ok: true, postcode: loc };
    }

    return { ok: true, gemeente: loc };
  }

  /**
   * Canonical /vakmannen href via SearchIntent + SearchUrl.
   * All fields optional — empty → browse-all.
   * @param {{ categoryId?: string, serviceId?: string, locationRaw?: string }} opts
   * @returns {{ ok: true, href: string, intent: object }|{ ok: false, message: string, field?: string }}
   */
  function buildHeroSearch(opts) {
    opts = opts || {};
    var mods = searchModules();
    if (!mods.SearchIntent || !mods.SearchUrl) {
      return { ok: false, message: 'Zoekmodules niet geladen.', field: 'form' };
    }

    var categoryId = String(opts.categoryId || '').trim();
    var serviceId = String(opts.serviceId || '').trim();
    if (categoryId && !isCategoryId(categoryId)) {
      return { ok: false, message: 'Kies een geldig vakgebied.', field: 'category' };
    }
    if (serviceId && !categoryId) {
      serviceId = '';
    }
    if (serviceId && categoryId && mods.Taxonomy && !mods.Taxonomy.isServiceId(categoryId, serviceId)) {
      serviceId = '';
    }

    var locRes = resolveHeroLocation(opts.locationRaw);
    if (!locRes.ok) {
      return { ok: false, message: locRes.message, field: 'location' };
    }

    var input = {
      categoryId: categoryId || null,
      serviceId: serviceId || null,
      postcode: locRes.postcode || null,
      gemeente: locRes.gemeente || null,
      provincieId: locRes.provincieId || null
    };
    var intent = mods.SearchIntent.createIntent(input);
    var ser = mods.SearchUrl.serialize(intent);
    return { ok: true, href: ser.href, intent: intent };
  }

  /** @deprecated Use buildHeroSearch — kept for tests/compat; returns href string or null */
  function buildMarketplaceSearchUrl(categoryId, locationRaw, serviceId) {
    var built = buildHeroSearch({
      categoryId: categoryId,
      locationRaw: locationRaw,
      serviceId: serviceId
    });
    return built.ok ? built.href : null;
  }

  function setFieldInvalid(field, invalid, message) {
    if (!field) return;
    var isInvalid = !!invalid;
    field.classList.toggle('is-invalid', isInvalid);
    var err = $('.hp-field-error', field);
    if (err) {
      if (message) err.textContent = message;
      err.setAttribute('aria-hidden', isInvalid ? 'false' : 'true');
    }
    var control = $('select, input', field);
    if (control) {
      if (isInvalid) {
        control.setAttribute('aria-invalid', 'true');
        if (err && err.id) control.setAttribute('aria-describedby', err.id);
      } else {
        control.removeAttribute('aria-invalid');
        control.removeAttribute('aria-describedby');
      }
    }
  }

  function clearFieldInvalid(field) {
    setFieldInvalid(field, false);
  }

  function syncMenuLabels(btn, open) {
    var label = $('.hp-menu-label', btn);
    if (label) {
      var closed = label.getAttribute('data-label-closed') || 'Menu';
      var opened = label.getAttribute('data-label-open') || 'Sluiten';
      label.textContent = open ? opened : closed;
    }
    btn.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function initMobileNav() {
    var btn = $('#hpMenuBtn');
    var panel = $('#hpMobileNav');
    if (!btn || !panel) return;

    function close() {
      syncMenuLabels(btn, false);
      panel.classList.remove('is-open');
      btn.focus();
    }

    function open() {
      syncMenuLabels(btn, true);
      panel.classList.add('is-open');
      var first = panel.querySelector('a, .btn');
      if (first) first.focus();
    }

    syncMenuLabels(btn, false);

    btn.addEventListener('click', function () {
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      if (isOpen) close();
      else open();
    });

    $all('a, .btn', panel).forEach(function (el) {
      el.addEventListener('click', close);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') close();
    });
  }

  function populateCategoryControls() {
    var select = $('#hpCategory');
    var list = $('#hpCategoryList');
    if (!select || !list) return;
    var cats = listTaxonomyCategories();
    var emptyLabel = 'Wat wil je renoveren?';
    var selectHtml = '<option value="">' + emptyLabel + '</option>';
    var listHtml = '<li role="option" tabindex="-1" data-value="" aria-selected="true">' + emptyLabel + '</li>';
    cats.forEach(function (c) {
      selectHtml += '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.label) + '</option>';
      listHtml +=
        '<li role="option" tabindex="-1" data-value="' +
        escapeHtml(c.id) +
        '" aria-selected="false">' +
        escapeHtml(c.label) +
        '</li>';
    });
    select.innerHTML = selectHtml;
    list.innerHTML = listHtml;
  }

  function syncServiceField() {
    var cat = $('#hpCategory');
    var serviceField = $('#hpFieldService');
    var service = $('#hpService');
    var row = $('#hpSearchRow');
    if (!cat || !serviceField || !service) return;
    var categoryId = String(cat.value || '').trim();
    var prev = String(service.value || '').trim();
    var services = listTaxonomyServices(categoryId);
    if (!categoryId || !services.length) {
      service.innerHTML = '<option value="">Alle specialisaties</option>';
      service.value = '';
      serviceField.hidden = true;
      if (row) row.classList.remove('has-service');
      return;
    }
    var html = '<option value="">Alle specialisaties</option>';
    var keep = false;
    services.forEach(function (s) {
      html += '<option value="' + escapeHtml(s.id) + '">' + escapeHtml(s.label) + '</option>';
      if (s.id === prev) keep = true;
    });
    service.innerHTML = html;
    service.value = keep ? prev : '';
    serviceField.hidden = false;
    if (row) row.classList.add('has-service');
  }

  function initLocationSuggest() {
    var input = $('#hpLocation');
    var box = $('#hpLocSuggest');
    if (!input || !box) return;
    var mods = searchModules();
    if (typeof mods.EV.suggestLocations !== 'function') return;

    function hide() {
      box.hidden = true;
      box.innerHTML = '';
    }

    function update() {
      var q = String(input.value || '').trim();
      if (!q || document.activeElement !== input) {
        hide();
        return;
      }
      var items = mods.EV.suggestLocations(q, 6) || [];
      if (!items.length) {
        hide();
        return;
      }
      box.hidden = false;
      box.innerHTML = items
        .map(function (l, i) {
          return (
            '<button type="button" data-pick="' +
            i +
            '"><strong>' +
            escapeHtml(l.name) +
            '</strong><em>' +
            escapeHtml(l.postcode) +
            '</em></button>'
          );
        })
        .join('');
      $all('[data-pick]', box).forEach(function (btn) {
        btn.addEventListener('mousedown', function (e) {
          e.preventDefault();
          var item = items[Number(btn.getAttribute('data-pick'))];
          if (!item) return;
          input.value = item.name;
          hide();
          clearFieldInvalid($('#hpFieldLocation'));
        });
      });
    }

    input.addEventListener('input', update);
    input.addEventListener('focus', update);
    input.addEventListener('blur', function () {
      setTimeout(hide, 150);
    });
  }

  function initSearchForm() {
    var form = $('#hpSearchForm');
    if (!form) return;
    var catField = $('#hpFieldCategory');
    var locField = $('#hpFieldLocation');
    var cat = $('#hpCategory');
    var service = $('#hpService');
    var loc = $('#hpLocation');

    populateCategoryControls();
    clearFieldInvalid(catField);
    clearFieldInvalid(locField);
    syncServiceField();
    initLocationSuggest();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearFieldInvalid(catField);
      clearFieldInvalid(locField);

      var built = buildHeroSearch({
        categoryId: cat ? cat.value : '',
        serviceId: service ? service.value : '',
        locationRaw: loc ? loc.value : ''
      });

      if (!built.ok) {
        if (built.field === 'category') {
          setFieldInvalid(catField, true, built.message);
          var trigger = $('#hpCategoryTrigger');
          if (trigger) trigger.focus();
          else if (cat) cat.focus();
        } else if (built.field === 'location') {
          setFieldInvalid(locField, true, built.message);
          if (loc) loc.focus();
        }
        return;
      }

      window.location.href = built.href;
    });

    if (cat) {
      cat.addEventListener('change', function () {
        clearFieldInvalid(catField);
        syncServiceField();
      });
    }
    if (loc) {
      loc.addEventListener('input', function () {
        clearFieldInvalid(locField);
      });
    }

    initCategoryDropdown();
    initGeoButton();
  }

  function initGeoButton() {
    var btn = $('#hpGeoBtn');
    var loc = $('#hpLocation');
    if (!btn || !loc) return;
    btn.addEventListener('click', function () {
      loc.focus();
      if (!navigator.geolocation) return;
      btn.disabled = true;
      navigator.geolocation.getCurrentPosition(
        function () {
          btn.disabled = false;
          // Keep UX light: focus field; reverse-geocode is out of scope here.
        },
        function () {
          btn.disabled = false;
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
      );
    });
  }

  function initCategoryDropdown() {
    var field = $('#hpFieldCategory');
    var select = $('#hpCategory');
    var trigger = $('#hpCategoryTrigger');
    var list = $('#hpCategoryList');
    var triggerText = $('#hpCategoryTriggerText');
    if (!field || !select || !trigger || !list || !triggerText) return;

    var options = Array.prototype.slice.call(list.querySelectorAll('[role="option"]'));
    var activeIndex = -1;

    function syncDesktopMode() {
      select.setAttribute('aria-hidden', 'true');
      select.setAttribute('tabindex', '-1');
      trigger.removeAttribute('aria-hidden');
    }

    function setActiveIndex(index) {
      activeIndex = index;
      options.forEach(function (opt, i) {
        if (i === index) opt.classList.add('is-active');
        else opt.classList.remove('is-active');
      });
      if (index >= 0 && options[index]) {
        options[index].scrollIntoView({ block: 'nearest' });
      }
    }

    function syncFromSelect() {
      var value = String(select.value || '');
      var matched = null;
      options.forEach(function (opt) {
        var selected = (opt.getAttribute('data-value') || '') === value;
        opt.setAttribute('aria-selected', selected ? 'true' : 'false');
        if (selected) matched = opt;
      });
      var emptyLabel = 'Wat wil je renoveren?';
      triggerText.textContent = matched ? matched.textContent : emptyLabel;
      trigger.classList.toggle('has-value', !!(select.value));
      if (matched) setActiveIndex(options.indexOf(matched));
    }

    function openList() {
      list.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      var selectedIdx = options.findIndex(function (opt) {
        return opt.getAttribute('aria-selected') === 'true';
      });
      setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
      if (activeIndex >= 0 && options[activeIndex]) options[activeIndex].focus();
    }

    function closeList(focusTrigger) {
      list.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      options.forEach(function (opt) {
        opt.classList.remove('is-active');
      });
      if (focusTrigger) trigger.focus();
    }

    function chooseOption(opt) {
      if (!opt) return;
      var value = opt.getAttribute('data-value') || '';
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      syncFromSelect();
      clearFieldInvalid(field);
      closeList(true);
    }

    trigger.addEventListener('click', function () {
      if (list.hidden) openList();
      else closeList(true);
    });

    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openList();
      }
    });

    list.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeList(true);
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(Math.min(options.length - 1, activeIndex + 1));
        if (options[activeIndex]) options[activeIndex].focus();
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(Math.max(0, activeIndex - 1));
        if (options[activeIndex]) options[activeIndex].focus();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (activeIndex >= 0) chooseOption(options[activeIndex]);
        return;
      }
      if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(0);
        if (options[0]) options[0].focus();
        return;
      }
      if (e.key === 'End') {
        e.preventDefault();
        setActiveIndex(options.length - 1);
        if (options[activeIndex]) options[activeIndex].focus();
      }
    });

    options.forEach(function (opt, index) {
      opt.addEventListener('click', function () {
        chooseOption(opt);
      });
      opt.addEventListener('mousemove', function () {
        setActiveIndex(index);
      });
    });

    document.addEventListener('click', function (e) {
      if (!list.hidden && !field.contains(e.target)) closeList(false);
    });

    window.addEventListener('resize', syncDesktopMode);
    syncDesktopMode();
    syncFromSelect();
  }

  /**
   * Marketplace row for featured professionals.
   * Never invents price/rating for production API cards.
   * Demo ratings/availability only exist on is_demo fixtures.
   */
  function resolvePriceDisplay(card) {
    var rawLine = String((card && card.priceLine) || '').trim();
    var rawContext = String((card && card.priceContext) || '').trim();
    var rawLabel = String((card && card.priceLabel) || '').trim();
    var isDemo = !!(card && (card.is_demo || card._localPreview));
    if (!rawLabel) {
      var cat =
        String((card && card.primaryCategoryLabel) || '').trim() ||
        String((card && card.specialtyLine) || '')
          .split('·')[0]
          .trim();
      if (cat) rawLabel = 'Prijsindicatie voor ' + cat.toLowerCase();
    }

    if (isDemo && rawLine) {
      return {
        label: rawLabel || '',
        price: rawLine,
        context: rawContext || 'ELYAN marktindicatie · geen offerte'
      };
    }

    if (rawLine) {
      return {
        label: rawLabel || (rawLine === 'Prijs op aanvraag' ? '' : 'Prijsindicatie'),
        price: rawLine,
        context: rawContext || ''
      };
    }

    return { label: '', price: '', context: '' };
  }

  function isDiscoveryLive() {
    var flags = window.ElyanFeatureFlags;
    return !flags || flags.HP_DISCOVERY_LIVE !== false;
  }

  function marketplaceDemoEmbedEnabled() {
    var flags = window.ElyanFeatureFlags;
    return !!(flags && flags.HP_MARKETPLACE_DEMO_EMBED);
  }

  function mountMarketplaceDemoEmbed() {
    var embed = window.ElyanHomepageMarketplaceEmbed;
    if (!embed || typeof embed.mount !== 'function') return false;
    return !!embed.mount();
  }

  function unmountMarketplaceDemoEmbed() {
    var embed = window.ElyanHomepageMarketplaceEmbed;
    if (embed && typeof embed.unmount === 'function') embed.unmount();
  }

  /**
   * Local-only fixtures. Never on www.elyan.be / elyan.be / vercel production hosts.
   * Requires explicit ?d1cards=1 or ?demoProfessionals=1 on localhost.
   */
  function allowLocalDiscoveryFixtures() {
    try {
      var host = String(location.hostname || '').toLowerCase();
      if (
        host !== 'localhost' &&
        host !== '127.0.0.1' &&
        host !== 'elyan.local'
      ) {
        return false;
      }
      var sp = new URLSearchParams(location.search || '');
      return sp.get('d1cards') === '1' || sp.get('demoProfessionals') === '1';
    } catch (e) {
      return false;
    }
  }

  function discoveryWorkLabel() {
    return discoveryState.workLabel || 'Alle vakgebieden';
  }

  /** @returns {import('../shared/vakmannen/search-intent').SearchIntent|null} */
  function buildDiscoveryIntent() {
    var mods = searchModules();
    if (!mods.SearchIntent) return null;
    var sort = 'relevance';
    if (window.ElyanVakmannen && window.ElyanVakmannen.SortRegistry) {
      sort = window.ElyanVakmannen.SortRegistry.toApiSort(discoveryState.sort);
    } else if (discoveryState.sort === 'newest') {
      sort = 'newest';
    }
    var loc = discoveryState.location || {};
    return mods.SearchIntent.createIntent({
      categoryId: discoveryState.categoryId,
      serviceId: discoveryState.serviceId,
      postcode: loc.postcode || null,
      gemeente: loc.gemeente || null,
      provincieId: loc.provincieId || null,
      sort: sort,
      page: 1,
      pageSize: DISCOVERY_PAGE_SIZE
    });
  }

  function discoveryFullHref() {
    var mods = searchModules();
    var intent = buildDiscoveryIntent();
    if (!mods.SearchUrl || !intent) return '/vakmannen';
    // Full-results link uses marketplace default pageSize — not the preview size.
    var defaultSize =
      mods.SearchIntent && mods.SearchIntent.DEFAULT_PAGE_SIZE
        ? mods.SearchIntent.DEFAULT_PAGE_SIZE
        : 12;
    intent.pageSize = defaultSize;
    return mods.SearchUrl.serialize(intent).href;
  }

  function parseDiscoveryWorkValue(raw) {
    var value = String(raw || '').trim();
    if (!value) {
      return { categoryId: null, serviceId: null, label: 'Alle vakgebieden' };
    }
    var parts = value.split(':');
    if (parts.length === 1) {
      var catOnly = parts[0];
      if (!isCategoryId(catOnly)) {
        return { categoryId: null, serviceId: null, label: 'Alle vakgebieden' };
      }
      var cats = listTaxonomyCategories();
      var catMeta = cats.filter(function (c) { return c.id === catOnly; })[0];
      return {
        categoryId: catOnly,
        serviceId: null,
        label: (catMeta && catMeta.label) || catOnly
      };
    }
    var categoryId = parts[0];
    var serviceId = parts.slice(1).join(':');
    var mods = searchModules();
    if (!isCategoryId(categoryId)) {
      return { categoryId: null, serviceId: null, label: 'Alle vakgebieden' };
    }
    if (!mods.Taxonomy || !mods.Taxonomy.isServiceId(categoryId, serviceId)) {
      return {
        categoryId: categoryId,
        serviceId: null,
        label: categoryId
      };
    }
    var svc = listTaxonomyServices(categoryId).filter(function (s) {
      return s.id === serviceId;
    })[0];
    return {
      categoryId: categoryId,
      serviceId: serviceId,
      label: (svc && svc.label) || serviceId
    };
  }

  /** Canonical categories only — specialisation is chosen in the filters on /vakmannen. */
  function populateDiscoveryWorkSelect() {
    var select = $('#hpWorkSelect');
    if (!select) return;
    var html = '<option value="">Alle vakgebieden</option>';
    listTaxonomyCategories().forEach(function (c) {
      html +=
        '<option value="' +
        escapeHtml(c.id) +
        '">' +
        escapeHtml(c.label) +
        '</option>';
    });
    select.innerHTML = html;
  }

  /** Search context (category + location, no sort): decides which sorts / filters are meaningful. */
  var discoveryContext = { cards: [], caps: null };
  var discoveryContextGen = 0;

  function discoverySortCtx() {
    var SR = window.ElyanVakmannen && window.ElyanVakmannen.SortRegistry;
    return {
      support: SR ? SR.supportFromCards(discoveryContext.cards) : {},
      caps: discoveryContext.caps
    };
  }

  /** Custom sort panel (no native select). Hidden unless at least two orderings are backed by reliable data. */
  function renderDiscoverySort() {
    var host = $('#hpSortHost');
    var EV = window.ElyanVakmannen || {};
    var SR = EV.SortRegistry;
    var filtersBtn = $('#hpCompareFilters');
    if (host && SR && EV.SortPanel) {
      var ctx = discoverySortCtx();
      discoveryState.sort = SR.toConsumerSort(discoveryState.sort, ctx);
      var opts = SR.listOptions(ctx);
      host.innerHTML = EV.SortPanel.html({
        options: opts,
        value: discoveryState.sort,
        id: 'hpSortPanel',
        btnClass: 'hp-compare-tool hp-compare-sort-btn'
      });
      host.hidden = !opts.length;
      EV.SortPanel.bind(host, function (value) {
        discoveryState.sort = SR.toConsumerSort(value, discoverySortCtx());
        renderDiscoverySort();
        fetchDiscoveryPreview();
      });
    }
    if (filtersBtn) {
      var FR = EV.FilterRegistry;
      var intentForSupport = buildDiscoveryIntent();
      var sup = FR && intentForSupport
        ? FR.supportFromCards(discoveryContext.cards, intentForSupport, discoveryContext.caps)
        : null;
      filtersBtn.hidden = !(sup && (sup.priced || sup.availability || sup.rating || sup.freeVisit || sup.category));
    }
  }

  function fetchDiscoveryContext() {
    var mods = searchModules();
    if (!mods.SearchIntent || !isDiscoveryLive()) return;
    var gen = ++discoveryContextGen;
    var intent = buildDiscoveryIntent();
    if (!intent) return;
    intent.sort = 'relevance';
    var q = mods.SearchIntent.toApiQuery(intent);
    var params = new URLSearchParams();
    Object.keys(q).forEach(function (k) {
      if (q[k] != null && q[k] !== '') params.set(k, String(q[k]));
    });
    params.set('page', '1');
    params.set('pageSize', '24');
    fetch('/api/public/v1/search?' + params.toString(), {
      credentials: 'omit',
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http_' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (gen !== discoveryContextGen) return;
        var cards = data && data.ok && Array.isArray(data.results) ? data.results : [];
        discoveryContext = { cards: cards, caps: (data && data.capabilities) || null };
        renderDiscoverySort();
      })
      .catch(function () {
        if (gen !== discoveryContextGen) return;
        discoveryContext = { cards: [], caps: null };
        renderDiscoverySort();
      });
  }

  /** Category / location changed: the previous sort may no longer be backed by data. */
  function resetDiscoveryContext() {
    discoveryState.sort = 'relevance';
    discoveryContext = { cards: [], caps: null };
    renderDiscoverySort();
    fetchDiscoveryContext();
  }

  function googleCompareHtml(card) {
    var g = card && card.google;
    if (!(g && g.show && g.status === 'live' && g.rating != null && g.count != null)) {
      return '<p class="vk-google is-missing">Nog geen Google-beoordelingen</p>';
    }
    return (
      '<p class="vk-google">' +
      '<strong>' +
      escapeHtml(String(g.rating).replace('.', ',')) +
      '</strong> Google · ' +
      escapeHtml(String(g.count)) +
      (Number(g.count) === 1 ? ' review' : ' reviews') +
      '</p>'
    );
  }

  function visitCompareHtml(card) {
    var visit = String((card && card.visitLabel) || '').trim();
    if (!visit) {
      return '<p class="vk-avail is-missing">Plaatsbezoekdatum niet opgegeven</p>';
    }
    return (
      '<div class="vk-avail">' +
      '<span class="vk-avail-label">Eerste plaatsbezoek</span>' +
      '<span class="vk-avail-value">' + escapeHtml(visit.charAt(0).toUpperCase() + visit.slice(1)) + '</span>' +
      '</div>'
    );
  }

  function priceCompareHtml(card) {
    var line = String((card && card.priceLine) || '').trim() || 'Prijs op aanvraag';
    var onRequest = /aanvraag/i.test(line) || card.hasPublicPricing === false;
    var unit = '';
    if (card && card.selectedPricing && card.selectedPricing.unitHint) {
      unit = String(card.selectedPricing.unitHint).trim();
    }
    if (onRequest) {
      return (
        '<div class="vk-price-block">' +
        '<span class="vk-price-label">Prijs</span>' +
        '<p class="vk-price is-fallback">Op aanvraag</p>' +
        '<span class="vk-price-unit">geen publieke richtprijs</span>' +
        '</div>'
      );
    }
    return (
      '<div class="vk-price-block">' +
      '<span class="vk-price-label">Richtprijs</span>' +
      '<p class="vk-price">' +
      escapeHtml(line) +
      '</p>' +
      '<span class="vk-price-unit">' +
      escapeHtml(unit || 'indicatie · geen offerte') +
      '</span>' +
      '</div>'
    );
  }

  function categoryLabelForCard(card) {
    var id = card && card.primaryCategoryId;
    if (window.ElyanVakmannen && window.ElyanVakmannen.TaxonomyProvider && id) {
      var cat = window.ElyanVakmannen.TaxonomyProvider.getCategory(id);
      if (cat && cat.label) return cat.label;
    }
    var specialty = String((card && card.specialtyLine) || card.selectedServiceLabel || '').trim();
    if (specialty) return specialty.split('·')[0].trim();
    var work = discoveryWorkLabel();
    return work && work !== 'Alle vakgebieden' ? work : 'Vakgebied';
  }

  /** D1 V4 comparison card — same IA as /vakmannen (below hero only). */
  function cardHtml(card) {
    card = card || {};
    var slug = String(card.slug || '').trim();
    if (!slug) return '';
    var href = '/vakmannen/' + encodeURIComponent(slug);
    var name = escapeHtml(String(card.displayName || 'Vakbedrijf').trim());
    var trade = escapeHtml(categoryLabelForCard(card));
    var area = escapeHtml(String(card.serviceAreaText || '').trim() || 'Werkgebied niet opgegeven');
    var image = safeCoverUrl(card.coverUrl);
    var media = image
      ? '<img src="' +
        escapeHtml(image) +
        '" alt="" loading="lazy" decoding="async">'
      : '<span class="vk-media-ph" aria-hidden="true">ELYAN</span>';

    return (
      '<article class="hp-pro-card">' +
      '<a class="vk-card" href="' +
      escapeHtml(href) +
      '">' +
      '<div class="vk-media">' +
      media +
      '</div>' +
      '<div class="vk-body">' +
      '<div class="vk-top">' +
      '<div class="vk-id">' +
      '<h3 class="vk-name">' +
      name +
      '</h3>' +
      '<p class="vk-trade">' +
      trade +
      '</p>' +
      '<p class="vk-area">' +
      area +
      '</p>' +
      '</div>' +
      '<div class="vk-score">' +
      '<span class="vk-score-box is-empty" aria-hidden="true">—</span>' +
      '<span class="vk-score-label">Nog geen ELYAN-score</span>' +
      '</div>' +
      googleCompareHtml(card) +
      '</div>' +
      '<div class="vk-compare">' +
      visitCompareHtml(card) +
      priceCompareHtml(card) +
      '</div>' +
      '<div class="vk-action">' +
      '<span class="vk-cta">Bekijk profiel <span aria-hidden="true">→</span></span>' +
      '</div>' +
      '</div>' +
      '</a>' +
      '</article>'
    );
  }

  function d1PreviewCards() {
    return [
      {
        slug: 'preview-noord-dakatelier',
        displayName: 'Noord Dakatelier',
        primaryCategoryId: 'dakwerken',
        coverUrl: '/assets/photos/editorial.jpg',
        serviceAreaText: 'Antwerpen e.o.',
        priceLine: '€ 160 – € 230 / m²',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'per m² · indicatie' },
        visitLabel: 'binnen 2 weken',
        google: { show: true, status: 'live', rating: 4.9, count: 31 }
      },
      {
        slug: 'preview-atelier-badkamer',
        displayName: 'Atelier Badkamer',
        primaryCategoryId: 'badkamer',
        coverUrl: '/assets/photos/why.jpg',
        serviceAreaText: 'Gent · Oost-Vlaanderen',
        priceLine: '€ 6.500 – € 18.000',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'project · indicatie' },
        visitLabel: 'vanaf 6 oktober',
        google: null
      },
      {
        slug: 'preview-keukenhuis-rivier',
        displayName: 'Keukenhuis Rivier',
        primaryCategoryId: 'keuken',
        coverUrl: null,
        serviceAreaText: 'Leuven e.o.',
        priceLine: 'Prijs op aanvraag',
        hasPublicPricing: false,
        visitLabel: 'binnen 3 weken',
        google: { show: true, status: 'live', rating: 4.6, count: 18 }
      },
      {
        slug: 'preview-schilderwerken-demeester',
        displayName: 'BVBA Schilderwerken De Meester',
        primaryCategoryId: 'schilderwerken',
        coverUrl: '/assets/photos/about.jpg',
        serviceAreaText: 'Brussel · Vlaams-Brabant',
        priceLine: '€ 28 – € 45 / m²',
        hasPublicPricing: true,
        selectedPricing: { unitHint: 'per m² · indicatie' },
        visitLabel: null,
        google: { show: true, status: 'live', rating: 4.7, count: 42 }
      }
    ];
  }

  function setDemoFlag(visible) {
    var flag = $('#hpDemoFlag');
    if (flag) flag.hidden = !visible;
    // Never inject a DEMO flag for production discovery.
    if (visible) return;
  }

  function setFeaturedSectionVisible(visible) {
    var block = $('.hp-featured');
    if (block) block.hidden = !visible;
  }

  function setFootVisible(visible) {
    var foot = $('#hpProFoot');
    if (foot) foot.hidden = !visible;
  }

  function setEmptyVisible(visible) {
    var empty = $('#hpProEmpty');
    if (empty) empty.hidden = !visible;
  }

  function setErrorVisible(visible) {
    var err = $('#hpProError');
    if (err) err.hidden = !visible;
  }

  function showProState(section, state, html) {
    var loading = $('#hpProLoading', section);
    var grid = $('#hpProGrid', section);
    if (loading) loading.hidden = state !== 'loading';
    if (grid) {
      grid.hidden = state !== 'ready';
      if (state === 'ready') grid.innerHTML = html || '';
      else grid.innerHTML = '';
    }
    setEmptyVisible(state === 'empty');
    setErrorVisible(state === 'error');
    setDemoFlag(false);
    setFootVisible(state === 'ready' || state === 'empty');
    setFeaturedSectionVisible(true);
  }

  function setFeaturedFootHref(href, total) {
    var link = document.querySelector('#hpProAllLink') || document.querySelector('#hpProFoot .hp-market-pros-link');
    if (!link) return;
    if (href) link.setAttribute('href', href);
    if (total != null && total > 0) {
      link.innerHTML =
        'Toon alle ' +
        escapeHtml(String(total)) +
        ' vakbedrijven <span aria-hidden="true">→</span>';
    } else {
      link.innerHTML = 'Toon alle vakbedrijven <span aria-hidden="true">→</span>';
    }
  }

  function setDiscoveryCount(shown, total) {
    var el = $('#hpCompareCount');
    if (!el) return;
    if (total == null || total < 1) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.hidden = false;
    var n = shown != null ? shown : 0;
    el.textContent =
      n +
      ' van ' +
      total +
      (total === 1 ? ' vakbedrijf' : ' vakbedrijven');
  }

  function applyDiscoveryWorkFromSelect() {
    var workSelect = $('#hpWorkSelect');
    var parsed = parseDiscoveryWorkValue(workSelect ? workSelect.value : '');
    discoveryState.categoryId = parsed.categoryId;
    discoveryState.serviceId = parsed.serviceId;
    discoveryState.workLabel = parsed.label;
  }

  function renderFeaturedCards(cards, total, href) {
    var section = $('#hpProfessionals');
    if (!section) return;
    var list = (cards || []).slice(0, MAX_FEATURED);
    discoveryState.results = list;
    discoveryState.total = total != null ? total : list.length;
    discoveryState.status = list.length ? 'ready' : 'empty';
    setFeaturedFootHref(href || '/vakmannen', discoveryState.total > 0 ? discoveryState.total : null);
    setDiscoveryCount(list.length, discoveryState.total);
    if (!list.length) {
      showProState(section, 'empty');
      return;
    }
    showProState(section, 'ready', list.map(cardHtml).filter(Boolean).join(''));
  }

  var DISCOVERY_EMPTY_COPY = {
    A: ['Binnenkort ontdek je hier vakbedrijven.', 'We bouwen ons netwerk zorgvuldig op.'],
    B: ['Nog geen vakbedrijven voor deze zoekopdracht', 'Kies een ander vakgebied of een andere gemeente, of bekijk alle vakbedrijven.'],
    neutral: ['Geen vakbedrijven gevonden', 'Pas je zoekopdracht aan of bekijk alle vakbedrijven.']
  };

  function setDiscoveryEmptyCopy(kind) {
    var copy = DISCOVERY_EMPTY_COPY[kind] || DISCOVERY_EMPTY_COPY.neutral;
    var title = $('#hpProEmptyTitle');
    var text = $('#hpProEmptyText');
    var box = $('#hpProEmpty');
    if (title) title.textContent = copy[0];
    if (text) text.textContent = copy[1];
    if (box) box.setAttribute('data-empty', kind || 'neutral');
  }

  /**
   * A = no published contractors at all; B = supply exists but not for this category/location;
   * neutral = the baseline could not be established. Never invents a cause.
   */
  function classifyDiscoveryEmpty(total) {
    var hasCriteria = !!(discoveryState.categoryId || discoveryState.location);
    if (!hasCriteria) return Promise.resolve(total > 0 ? 'neutral' : 'A');
    return fetch('/api/public/v1/search?page=1&pageSize=1&sort=relevance', {
      credentials: 'omit',
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http_' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.ok || data.total == null) return 'neutral';
        return Number(data.total) > 0 ? 'B' : 'A';
      })
      .catch(function () {
        return 'neutral';
      });
  }

  function fetchDiscoveryPreview() {
    var section = $('#hpProfessionals');
    if (!section) return;

    var fullHref = discoveryFullHref();

    if (!isDiscoveryLive()) {
      if (allowLocalDiscoveryFixtures()) {
        unmountMarketplaceDemoEmbed();
        renderFeaturedCards(d1PreviewCards(), d1PreviewCards().length, '/vakmannen');
        return;
      }
      if (marketplaceDemoEmbedEnabled() && mountMarketplaceDemoEmbed()) {
        discoveryState.status = 'ready';
        discoveryState.results = [];
        discoveryState.total = 0;
        return;
      }
      discoveryState.status = 'empty';
      discoveryState.results = [];
      discoveryState.total = 0;
      setFeaturedFootHref('/vakmannen', null);
      showProState(section, 'empty');
      return;
    }

    var mods = searchModules();
    if (!mods.SearchIntent || !mods.SearchUrl) {
      if (allowLocalDiscoveryFixtures()) {
        renderFeaturedCards(d1PreviewCards(), d1PreviewCards().length, '/vakmannen');
        return;
      }
      discoveryState.status = 'error';
      setFeaturedFootHref('/vakmannen', null);
      showProState(section, 'error');
      return;
    }

    var gen = ++discoveryFetchGen;
    discoveryState.status = 'loading';
    showProState(section, 'loading');

    var intent = buildDiscoveryIntent();
    var q = mods.SearchIntent.toApiQuery(intent);
    // Only send a sort the backend advertises; anything else falls back to relevance.
    var SRwire = mods.EV && mods.EV.SortRegistry;
    var wireSort = SRwire ? SRwire.toWireSort(intent.sort, discoveryContext.caps) : 'relevance';
    if (wireSort === 'relevance') delete q.sort; else q.sort = wireSort;
    var params = new URLSearchParams();
    Object.keys(q).forEach(function (k) {
      if (q[k] != null && q[k] !== '') params.set(k, String(q[k]));
    });
    if (!params.get('page')) params.set('page', '1');
    if (!params.get('pageSize')) params.set('pageSize', String(DISCOVERY_PAGE_SIZE));

    setFeaturedFootHref(fullHref, null);

    fetch('/api/public/v1/search?' + params.toString(), {
      credentials: 'omit',
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('http_' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (gen !== discoveryFetchGen) return;
        if (!data || !data.ok || !Array.isArray(data.results)) throw new Error('bad_payload');

        // Never accept demo-marked cards from any source as live supply.
        var results = data.results.filter(function (card) {
          return card && card.slug && !card.is_demo && !card._localPreview;
        });
        var total = data.total != null ? Number(data.total) : results.length;
        results = results.slice(0, MAX_FEATURED);

        if (!results.length) {
          if (allowLocalDiscoveryFixtures()) {
            unmountMarketplaceDemoEmbed();
            var samples = d1PreviewCards().slice(0, MAX_FEATURED);
            renderFeaturedCards(samples, samples.length, '/vakmannen');
            return;
          }
          discoveryState.status = 'empty';
          discoveryState.results = [];
          discoveryState.total = isFinite(total) ? total : 0;
          setDiscoveryCount(0, 0);
          return classifyDiscoveryEmpty(discoveryState.total).then(function (kind) {
            if (gen !== discoveryFetchGen) return;
            // No live network yet: show labeled marketplace demo in this section only.
            if (kind === 'A' && marketplaceDemoEmbedEnabled() && mountMarketplaceDemoEmbed()) {
              discoveryState.status = 'ready';
              return;
            }
            unmountMarketplaceDemoEmbed();
            setDiscoveryEmptyCopy(kind);
            setFeaturedFootHref(kind === 'B' ? '/vakmannen' : fullHref || '/vakmannen', null);
            showProState(section, 'empty');
            if (kind === 'A') setFootVisible(false);
          });
        }
        unmountMarketplaceDemoEmbed();
        renderFeaturedCards(results, isFinite(total) ? total : results.length, fullHref);
      })
      .catch(function () {
        if (gen !== discoveryFetchGen) return;
        if (allowLocalDiscoveryFixtures()) {
          unmountMarketplaceDemoEmbed();
          var samples = d1PreviewCards().slice(0, MAX_FEATURED);
          renderFeaturedCards(samples, samples.length, '/vakmannen');
          return;
        }
        if (marketplaceDemoEmbedEnabled() && mountMarketplaceDemoEmbed()) {
          discoveryState.status = 'ready';
          discoveryState.results = [];
          discoveryState.total = 0;
          return;
        }
        discoveryState.status = 'error';
        discoveryState.results = [];
        discoveryState.total = 0;
        setFeaturedFootHref(fullHref || '/vakmannen', null);
        showProState(section, 'error');
      });
  }

  /** Optional location for discovery: suggestions, Enter/blur commit, clear. Searching without location stays possible. */
  function initDiscoveryLocation() {
    var input = $('#hpCompareLoc');
    var list = $('#hpCompareLocList');
    var clear = $('#hpCompareLocClear');
    if (!input || !list) return;
    var mods = searchModules();
    var items = [];
    var active = -1;
    var committed = '';

    function close() {
      list.hidden = true;
      list.innerHTML = '';
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }

    function commit(raw) {
      var text = String(raw || '').trim();
      if (text === committed) return;
      var res = resolveHeroLocation(text);
      if (!res.ok) {
        input.setAttribute('aria-invalid', 'true');
        return;
      }
      input.removeAttribute('aria-invalid');
      committed = text;
      discoveryState.location = text
        ? {
            postcode: res.postcode || null,
            gemeente: res.gemeente || null,
            provincieId: res.provincieId || null,
            label: res.gemeente || res.postcode || text
          }
        : null;
      if (clear) clear.hidden = !text;
      resetDiscoveryContext();
      fetchDiscoveryPreview();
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
      close();
      commit(it.name);
    }

    function update() {
      var q = String(input.value || '').trim();
      items = q && typeof mods.EV.suggestLocations === 'function' ? mods.EV.suggestLocations(q, 6) || [] : [];
      if (!items.length || document.activeElement !== input) {
        close();
        return;
      }
      list.innerHTML = items
        .map(function (l, i) {
          return (
            '<li role="option" id="hpCompareLocOpt' + i + '" data-pick="' + i + '" aria-selected="false">' +
            '<strong>' + escapeHtml(l.name) + '</strong>' +
            '<span>' + escapeHtml(l.postcode) + '</span>' +
            '</li>'
          );
        })
        .join('');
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
    });
    input.addEventListener('focus', update);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!list.hidden && active >= 0) pick(active);
        else {
          close();
          commit(input.value);
        }
      } else if (e.key === 'ArrowDown' && !list.hidden) {
        e.preventDefault();
        setActive(active + 1);
      } else if (e.key === 'ArrowUp' && !list.hidden) {
        e.preventDefault();
        setActive(active - 1);
      } else if (e.key === 'Escape' && !list.hidden) {
        e.preventDefault();
        close();
      }
    });
    input.addEventListener('blur', function () {
      setTimeout(function () {
        close();
        commit(input.value);
      }, 150);
    });
    if (clear) {
      clear.addEventListener('click', function () {
        input.value = '';
        clear.hidden = true;
        close();
        commit('');
        input.focus();
      });
    }
  }

  function initDiscoveryBar() {
    var form = $('#hpCompareBar');
    var workSelect = $('#hpWorkSelect');
    var retry = $('#hpProRetry');

    populateDiscoveryWorkSelect();

    if (workSelect) {
      applyDiscoveryWorkFromSelect();
      workSelect.addEventListener('change', function () {
        applyDiscoveryWorkFromSelect();
        resetDiscoveryContext();
        fetchDiscoveryPreview();
      });
    }
    renderDiscoverySort();
    fetchDiscoveryContext();

    initDiscoveryLocation();

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        applyDiscoveryWorkFromSelect();
        window.location.href = discoveryFullHref();
      });
    }

    var filtersBtn = $('#hpCompareFilters');
    if (filtersBtn) {
      filtersBtn.addEventListener('click', function () {
        applyDiscoveryWorkFromSelect();
        var href = discoveryFullHref();
        window.location.href = href + (href.indexOf('?') >= 0 ? '&' : '?') + 'filters=1';
      });
    }

    if (retry) {
      retry.addEventListener('click', function () {
        fetchDiscoveryPreview();
      });
    }

    fetchDiscoveryPreview();
  }

  function loadProfessionals() {
    initDiscoveryBar();
  }

  function initReportVisual() {
    var visual = $('#hpReportVisual');
    if (!visual) return;
    var imgs = $all('[data-hp-report-img]', visual);
    if (!imgs.length) {
      visual.hidden = true;
      return;
    }

    var pending = imgs.length;
    var failed = false;

    function finish() {
      if (failed) visual.hidden = true;
    }

    imgs.forEach(function (img) {
      function onDone(ok) {
        if (!ok) failed = true;
        pending -= 1;
        if (pending <= 0) finish();
      }
      if (img.complete) {
        onDone(img.naturalWidth > 0);
        return;
      }
      img.addEventListener('load', function () {
        onDone(img.naturalWidth > 0);
      });
      img.addEventListener('error', function () {
        onDone(false);
      });
    });
  }

  function initHeroParallax() {
    if (prefersReducedMotion()) return;
    var hero = $('.hp-hero');
    var photoImg = $('.hp-hero-photo img');
    if (!hero || !photoImg) return;
    if (window.matchMedia && !window.matchMedia('(min-width: 768px)').matches) return;

    var ticking = false;
    function update() {
      ticking = false;
      var rect = hero.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      var progress = Math.max(-1, Math.min(1, (window.innerHeight * 0.35 - rect.top) / window.innerHeight));
      var y = Math.round(progress * -8);
      hero.classList.add('is-parallax');
      hero.style.setProperty('--hp-parallax-y', y + 'px');
    }

    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  }

  function initHeroReveal() {
    var hero = $('.hp-hero');
    if (!hero) return;
    if (prefersReducedMotion()) {
      hero.classList.add('is-ready');
      return;
    }
    window.requestAnimationFrame(function () {
      hero.classList.add('is-ready');
    });
  }

  function initSectionReveal() {
    var nodes = $all('[data-hp-reveal]');
    if (!nodes.length) return;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      nodes.forEach(function (el) {
        el.classList.add('is-inview');
      });
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-inview');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    nodes.forEach(function (el) {
      io.observe(el);
    });
  }

  function initCalculatorDeepLink() {
    var flags = window.ElyanFeatureFlags;
    if (!flags || flags.PUBLIC_CALCULATORS_ENABLED !== true) return;
    if (location.pathname !== '/' && location.pathname !== '/index.html') return;
    var open = new URLSearchParams(location.search).get('open');
    if (!open) return;
    window.requestAnimationFrame(function () {
      if (open === 'renovatiecalculator') {
        var btn = document.querySelector('[data-action="start-calculator"]');
        if (btn) btn.click();
      } else if (open === 'woningproject') {
        var btn2 = document.querySelector('[data-action="start-calculator-2"]');
        if (btn2) btn2.click();
      }
      history.replaceState(null, '', location.pathname);
    });
  }

  function initFooterLang() {
    var footerBtn = $('#hpFooterLangBtn');
    var headerBtn = $('#hpLangBtn');
    if (!footerBtn || !headerBtn) return;
    footerBtn.addEventListener('click', function () {
      headerBtn.click();
    });
  }

  function init() {
    if (!document.body.classList.contains('hp-v3')) return;
    initMobileNav();
    initFooterLang();
    initSearchForm();
    initReportVisual();
    initHeroReveal();
    initSectionReveal();
    initCalculatorDeepLink();
    loadProfessionals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.ElyanHomepageV3 = {
    buildMarketplaceSearchUrl: buildMarketplaceSearchUrl,
    buildHeroSearch: buildHeroSearch,
    resolveHeroLocation: resolveHeroLocation,
    buildDiscoveryIntent: buildDiscoveryIntent,
    discoveryFullHref: discoveryFullHref,
    parseDiscoveryWorkValue: parseDiscoveryWorkValue,
    CATEGORIES: CATEGORIES,
    isLocalPreviewHost: isLocalPreviewHost,
    MAX_FEATURED: MAX_FEATURED,
    DISCOVERY_PAGE_SIZE: DISCOVERY_PAGE_SIZE,
    getDiscoveryState: function () {
      return {
        categoryId: discoveryState.categoryId,
        serviceId: discoveryState.serviceId,
        location: discoveryState.location,
        sort: discoveryState.sort,
        total: discoveryState.total,
        status: discoveryState.status,
        resultCount: (discoveryState.results || []).length
      };
    }
  };
})();
