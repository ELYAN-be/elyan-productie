/**
 * ELYAN canonical search URL parser / serializer + legacy normalization.
 *
 * Browser + Node. Uses only URL / URLSearchParams (available in Node 18+ and browsers).
 * No document / window / location globals required for parse/serialize APIs that take strings.
 *
 * Canonical:
 *   /vakmannen
 *   /vakmannen/{categoryId}
 *   /vakmannen/{categoryId}/{regioSlug}
 *   ?postcode=&gemeente=&provincie=&dienst=&availability=&sort=&page=&pageSize=&includeUnpriced=
 *
 * Legacy accepted (normalized away on serialize):
 *   cat, pc, gem, prov, beschikbaarheid, met_prijs, sort=match|availability|…
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./search-intent'), require('./taxonomy-provider'));
  } else {
    var EV = root.ElyanVakmannen = root.ElyanVakmannen || {};
    EV.SearchUrl = factory(EV.SearchIntent, EV.TaxonomyProvider);
  }
})(typeof self !== 'undefined' ? self : this, function (SearchIntent, Taxonomy) {
  'use strict';

  var BASE = 'https://elyan.local';

  /**
   * Flatten URLSearchParams to a plain object (first value wins for duplicates).
   * @param {URLSearchParams} sp
   * @returns {Record<string, string>}
   */
  function paramsToObject(sp) {
    var out = {};
    sp.forEach(function (value, key) {
      if (!Object.prototype.hasOwnProperty.call(out, key)) {
        out[key] = value;
      }
    });
    return out;
  }

  /**
   * Prefer canonical key; if both legacy and canonical present with different values, keep canonical and issue.
   *
   * @param {Record<string, string>} raw
   * @param {string} canonical
   * @param {string[]} legacyKeys
   * @param {object[]} issues
   * @returns {string}
   */
  function pickParam(raw, canonical, legacyKeys, issues) {
    var hasCanon = raw[canonical] != null && String(raw[canonical]).trim() !== '';
    var legacyHit = null;
    for (var i = 0; i < legacyKeys.length; i++) {
      var k = legacyKeys[i];
      if (raw[k] != null && String(raw[k]).trim() !== '') {
        legacyHit = { key: k, value: String(raw[k]).trim() };
        break;
      }
    }
    if (hasCanon && legacyHit && String(raw[canonical]).trim() !== legacyHit.value) {
      issues.push({
        code: 'conflicting_params',
        field: canonical,
        raw: legacyHit.key + '=' + legacyHit.value + ' vs ' + canonical + '=' + raw[canonical],
        message: 'Canonical parameter wins over legacy'
      });
    }
    if (hasCanon) return String(raw[canonical]).trim();
    if (legacyHit) return legacyHit.value;
    return '';
  }

  /**
   * Normalize raw query bag (legacy → canonical field names for createIntent).
   *
   * @param {Record<string, string>} raw
   * @returns {{ input: object, issues: object[] }}
   */
  function normalizeQueryToInput(raw) {
    raw = raw || {};
    var issues = [];
    var input = {};

    var cat = pickParam(raw, 'category', ['cat'], issues);
    // Path category applied separately; query cat is legacy fallback when path empty.
    if (cat) input.categoryId = cat;

    var dienst = pickParam(raw, 'dienst', ['service', 'serviceId'], issues);
    if (dienst) input.serviceId = dienst;

    var postcode = pickParam(raw, 'postcode', ['pc'], issues);
    if (postcode) input.postcode = postcode;

    var gemeente = pickParam(raw, 'gemeente', ['gem'], issues);
    if (gemeente) input.gemeente = gemeente;

    var provincie = pickParam(raw, 'provincie', ['prov', 'provincieId'], issues);
    if (provincie) input.provincieId = SearchIntent.normalizeProvincieId(provincie);

    var availability = pickParam(raw, 'availability', ['beschikbaarheid', 'avail'], issues);
    if (availability) input.availability = availability;

    var sort = pickParam(raw, 'sort', [], issues);
    if (sort) input.sort = sort;

    if (raw.page != null && String(raw.page).trim() !== '') input.page = raw.page;
    if (raw.pageSize != null && String(raw.pageSize).trim() !== '') input.pageSize = raw.pageSize;

    // met_prijs=true (legacy UI) → includeUnpriced false
    if (raw.met_prijs === 'true' || raw.met_prijs === '1') {
      input.includeUnpriced = false;
    }
    if (raw.includeUnpriced === 'false' || raw.includeUnpriced === '0') {
      input.includeUnpriced = false;
    }
    if (raw.minRating != null && String(raw.minRating).trim() !== '') input.minRating = raw.minRating;
    if (raw.gratisBezoek === '1' || raw.gratisBezoek === 'true') input.freeVisit = true;
    if (raw.includeUnpriced === 'true' || raw.includeUnpriced === '1') {
      input.includeUnpriced = true;
    }

    // Ignore presentation-only filters=1 (not search state)
    if (raw.filters != null) {
      issues.push({
        code: 'presentation_param_ignored',
        field: 'filters',
        raw: String(raw.filters),
        message: 'filters is presentation-only and is not part of SearchIntent'
      });
    }

    // Ignore demo q=
    if (raw.q != null) {
      issues.push({
        code: 'legacy_demo_param_ignored',
        field: 'q',
        raw: String(raw.q),
        message: 'Demo q parameter is not part of SearchIntent'
      });
    }

    return { input: input, issues: issues };
  }

  /**
   * Parse pathname + query into SearchIntent.
   *
   * @param {string} [pathname]
   * @param {string|URLSearchParams|Record<string,string>} [search]
   * @returns {import('./search-intent').SearchIntent}
   */
  function parse(pathname, search) {
    var path = String(pathname || '').replace(/\/+$/, '') || '';
    if (!path) path = '/vakmannen';

    var raw = {};
    if (typeof search === 'string') {
      var qs = search.charAt(0) === '?' ? search.slice(1) : search;
      raw = paramsToObject(new URLSearchParams(qs));
    } else if (search && typeof search.forEach === 'function') {
      raw = paramsToObject(search);
    } else if (search && typeof search === 'object') {
      Object.keys(search).forEach(function (k) {
        if (search[k] != null) raw[k] = String(search[k]);
      });
    }

    var norm = normalizeQueryToInput(raw);
    var input = norm.input;

    // Path: /vakmannen/:category?/:regio?
    var m = path.match(/^\/vakmannen(?:\/([^/]+))?(?:\/([^/]+))?$/);
    if (m) {
      var pathCat = m[1] ? decodeURIComponent(m[1]) : '';
      var pathRegio = m[2] ? decodeURIComponent(m[2]) : '';

      // Profile-like slugs that are not categories are not search routes — leave work empty + issue
      if (pathCat) {
        if (Taxonomy.isCategoryId(pathCat)) {
          // Path category wins over conflicting query cat
          if (input.categoryId && input.categoryId !== pathCat) {
            norm.issues.push({
              code: 'conflicting_params',
              field: 'categoryId',
              raw: 'path=' + pathCat + ' vs query=' + input.categoryId,
              message: 'Path category wins'
            });
          }
          input.categoryId = pathCat;
        } else {
          // Likely a profile slug under /vakmannen/:slug — not a search intent category
          norm.issues.push({
            code: 'path_not_category',
            field: 'pathname',
            raw: pathCat,
            message: 'Path segment is not a known category id (ignored for search work)'
          });
        }
      }

      if (pathRegio && Taxonomy.isCategoryId(pathCat)) {
        var provFromPath = SearchIntent.regioSlugToProvincieId(pathRegio);
        if (SearchIntent.isProvincieId(provFromPath)) {
          if (input.provincieId && input.provincieId !== provFromPath) {
            norm.issues.push({
              code: 'conflicting_params',
              field: 'provincieId',
              raw: 'pathRegio=' + pathRegio + ' vs query=' + input.provincieId,
              message: 'Path regio wins'
            });
          }
          input.provincieId = provFromPath;
        } else {
          norm.issues.push({
            code: 'invalid_path_regio',
            field: 'regio',
            raw: pathRegio,
            message: 'Unknown regio slug in path'
          });
        }
      }
    } else if (path !== '/vakmannen' && path.indexOf('/vakmannen') !== 0) {
      norm.issues.push({
        code: 'unrelated_path',
        field: 'pathname',
        raw: path,
        message: 'Path is not a /vakmannen search path'
      });
    }

    var intent = SearchIntent.createIntent(input);
    intent.issues = norm.issues.concat(intent.issues);
    return intent;
  }

  /**
   * Parse a full URL or path+query string.
   * @param {string} href
   * @returns {import('./search-intent').SearchIntent}
   */
  function parseHref(href) {
    var u = new URL(String(href || '/vakmannen'), BASE);
    return parse(u.pathname, u.searchParams);
  }

  /**
   * Deterministic serialize SearchIntent → path + query (no origin).
   * Omits defaults. Never emits unsupported sort values.
   *
   * @param {import('./search-intent').SearchIntent} intent
   * @returns {{ pathname: string, search: string, href: string }}
   */
  function serialize(intent) {
    intent = intent || SearchIntent.emptyIntent();
    var pathname = '/vakmannen';
    if (intent.work.categoryId && Taxonomy.isCategoryId(intent.work.categoryId)) {
      pathname += '/' + encodeURIComponent(intent.work.categoryId);
      if (intent.location.provincieId) {
        var slug = SearchIntent.provincieIdToRegioSlug(intent.location.provincieId);
        if (slug) pathname += '/' + encodeURIComponent(slug);
      }
    }

    var sp = new URLSearchParams();
    // Stable key order
    if (intent.work.serviceId) sp.set('dienst', intent.work.serviceId);
    if (intent.location.postcode) sp.set('postcode', intent.location.postcode);
    if (intent.location.gemeente) sp.set('gemeente', intent.location.gemeente);
    // provincie query when browse-all (no category path) OR when path has no regio
    if (intent.location.provincieId) {
      var hasRegioInPath =
        intent.work.categoryId && SearchIntent.provincieIdToRegioSlug(intent.location.provincieId);
      if (!hasRegioInPath) {
        sp.set('provincie', intent.location.provincieId);
      }
    }
    if (intent.filters.availability) sp.set('availability', intent.filters.availability);
    if (intent.filters.includeUnpriced === false) sp.set('includeUnpriced', 'false');
    if (intent.filters.minRating) sp.set('minRating', intent.filters.minRating);
    if (intent.filters.freeVisit) sp.set('gratisBezoek', '1');

    var sort =
      intent.sort && SearchIntent.SUPPORTED_SORTS.indexOf(intent.sort) >= 0
        ? intent.sort
        : 'relevance';
    if (sort !== 'relevance') sp.set('sort', sort);

    if (intent.page && intent.page !== SearchIntent.DEFAULT_PAGE) {
      sp.set('page', String(intent.page));
    }
    if (intent.pageSize && intent.pageSize !== SearchIntent.DEFAULT_PAGE_SIZE) {
      sp.set('pageSize', String(intent.pageSize));
    }

    var search = sp.toString();
    var href = pathname + (search ? '?' + search : '');
    return { pathname: pathname, search: search ? '?' + search : '', href: href };
  }

  /**
   * Convenience: parse then serialize (canonical form).
   * @param {string} pathname
   * @param {string|URLSearchParams|object} [search]
   * @returns {{ intent: object, href: string }}
   */
  function canonicalize(pathname, search) {
    var intent = parse(pathname, search);
    var ser = serialize(intent);
    return { intent: intent, href: ser.href, pathname: ser.pathname, search: ser.search };
  }

  return {
    parse: parse,
    parseHref: parseHref,
    serialize: serialize,
    canonicalize: canonicalize,
    normalizeQueryToInput: normalizeQueryToInput
  };
});
