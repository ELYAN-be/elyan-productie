/**
 * ELYAN SortRegistry — one registry for every consumer sort (homepage discovery + /vakmannen).
 * Browser + Node. No DOM.
 *
 * An option is only offered when BOTH hold:
 *   1. the search backend advertises it (`capabilities.sorts`, default = API_BASE), and
 *   2. the current search context carries reliable data to order by (`supportFromCards`).
 * Missing data is never treated as zero / free / immediate.
 *
 * @typedef {{ id: string, apiValue: string, label: string, needs?: string, consumerVisible?: boolean }} SortOption
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    var EV = root.ElyanVakmannen = root.ElyanVakmannen || {};
    EV.SortRegistry = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Approved consumer order. `needs` = data support key from supportFromCards(). */
  /** @type {SortOption[]} */
  var OPTIONS = [
    { id: 'relevance', apiValue: 'relevance', label: 'Relevantie' },
    { id: 'rating', apiValue: 'rating', label: 'Beste beoordeling', needs: 'rating' },
    { id: 'visit', apiValue: 'visit', label: 'Snelst beschikbaar', needs: 'visit' },
    { id: 'start', apiValue: 'start', label: 'Vroegste projectstart', needs: 'start' },
    { id: 'price_asc', apiValue: 'price_asc', label: 'Laagste prijs', needs: 'price' },
    { id: 'price_desc', apiValue: 'price_desc', label: 'Hoogste prijs', needs: 'price' },
    // Offered when the search context carries a reliable location match signal.
    { id: 'distance', apiValue: 'distance', label: 'Afstand', needs: 'distance' },
    { id: 'newest', apiValue: 'newest', label: 'Nieuwste profielen', consumerVisible: false }
  ];

  var SUPPORTED_API = OPTIONS.map(function (o) { return o.apiValue; });
  /** Sorts the production search API accepts today (no capabilities advertised). */
  var API_BASE = ['relevance', 'distance', 'newest'];
  var CONSUMER_API = OPTIONS.filter(function (o) { return o.consumerVisible !== false; }).map(function (o) { return o.apiValue; });

  function finite(n) { return typeof n === 'number' && isFinite(n); }

  function reliableRating(card) {
    var g = card && card.google;
    if (!g || g.show !== true || g.status !== 'live') return null;
    var r = Number(g.rating);
    var c = Number(g.count);
    if (!finite(r) || !finite(c) || r <= 0 || c <= 0) return null;
    return { rating: r, count: c };
  }

  function dateMs(v) {
    if (!v) return null;
    var t = Date.parse(v);
    return isFinite(t) ? t : null;
  }

  function distinctCount(values) {
    var seen = {};
    var n = 0;
    values.forEach(function (v) {
      if (!seen[v]) { seen[v] = 1; n++; }
    });
    return n;
  }

  /**
   * Which orderings are backed by reliable data in this result set (unfiltered context).
   * @param {Array<object>} cards
   * @returns {{ rating: boolean, visit: boolean, start: boolean, price: boolean, distance: boolean }}
   */
  function supportFromCards(cards) {
    cards = Array.isArray(cards) ? cards : [];
    var ratings = [];
    var visits = [];
    var starts = [];
    var distances = [];
    var priceGroups = {};
    cards.forEach(function (c) {
      var rr = reliableRating(c);
      if (rr) ratings.push(rr.rating);
      var v = dateMs(c && c.earliestVisitAt);
      if (v != null) visits.push(v);
      var s = dateMs(c && c.earliestStartAt);
      if (s != null) starts.push(s);
      var d = c && (c.distanceKm != null ? c.distanceKm : c.distanceMeters != null ? Number(c.distanceMeters) / 1000 : null);
      if (finite(Number(d)) && Number(d) >= 0) distances.push(Number(d));
      var p = c && c.selectedPricing;
      if (p && p.comparisonKey && finite(Number(p.minPrice)) && (p.vat === 'incl' || p.vat === 'excl')) {
        var key = String(p.comparisonKey) + '|' + p.vat;
        priceGroups[key] = (priceGroups[key] || 0) + 1;
      }
    });
    // Only when every comparable offer in this context shares ONE service/unit/scope/VAT group (>= 2 offers).
    var groupKeys = Object.keys(priceGroups);
    var priceOk = groupKeys.length === 1 && priceGroups[groupKeys[0]] >= 2;
    return {
      rating: ratings.length >= 2 && distinctCount(ratings) >= 2,
      visit: visits.length >= 2 && distinctCount(visits) >= 2,
      start: starts.length >= 2 && distinctCount(starts) >= 2,
      price: priceOk,
      distance: distances.length >= 2 && distinctCount(distances) >= 2
    };
  }

  function sortsFromCaps(caps) {
    return caps && Array.isArray(caps.sorts) && caps.sorts.length ? caps.sorts : API_BASE;
  }

  function isOffered(opt, ctx) {
    if (opt.consumerVisible === false) return false;
    if (!opt.needs) return true;
    if (!ctx || !ctx.support || !ctx.support[opt.needs]) return false;
    return sortsFromCaps(ctx.caps).indexOf(opt.apiValue) >= 0;
  }

  /**
   * Consumer sort options in approved order. Returns [] when fewer than two are
   * meaningful — callers then hide the sort control entirely.
   * @param {{ support?: object, caps?: { sorts?: string[] } }} [ctx]
   * @returns {SortOption[]}
   */
  function listOptions(ctx) {
    var list = OPTIONS.filter(function (opt) { return isOffered(opt, ctx); });
    return list.length >= 2 ? list : [];
  }

  /**
   * Normalize a sort for the consumer UI: anything not currently offered → relevance.
   * @param {string} idOrApi
   * @param {{ support?: object, caps?: object }} [ctx]
   * @returns {string}
   */
  function toConsumerSort(idOrApi, ctx) {
    var s = toApiSort(idOrApi);
    for (var i = 0; i < OPTIONS.length; i++) {
      if (OPTIONS[i].apiValue === s) {
        return isOffered(OPTIONS[i], ctx) ? s : 'relevance';
      }
    }
    return 'relevance';
  }

  /**
   * @param {string} idOrApi
   * @returns {string} api sort value (always a known sort)
   */
  function toApiSort(idOrApi) {
    var s = String(idOrApi || '').trim().toLowerCase();
    if (s === 'match' || s === 'aanbevolen' || s === 'best_match') return 'relevance';
    if (SUPPORTED_API.indexOf(s) >= 0) return s;
    return 'relevance';
  }

  /** Sort value that may be sent on the wire given advertised backend capabilities. */
  function toWireSort(idOrApi, caps) {
    var s = toApiSort(idOrApi);
    return sortsFromCaps(caps).indexOf(s) >= 0 ? s : 'relevance';
  }

  function isSupported(raw) {
    return SUPPORTED_API.indexOf(String(raw || '').trim().toLowerCase()) >= 0;
  }

  function labelFor(id) {
    var api = toApiSort(id);
    for (var i = 0; i < OPTIONS.length; i++) {
      if (OPTIONS[i].apiValue === api) return OPTIONS[i].label;
    }
    return 'Beste match';
  }

  return {
    OPTIONS: OPTIONS.slice(),
    SUPPORTED_API: SUPPORTED_API.slice(),
    API_BASE: API_BASE.slice(),
    CONSUMER_API: CONSUMER_API.slice(),
    supportFromCards: supportFromCards,
    reliableRating: reliableRating,
    listOptions: listOptions,
    toApiSort: toApiSort,
    toWireSort: toWireSort,
    toConsumerSort: toConsumerSort,
    isSupported: isSupported,
    labelFor: labelFor
  };
});
