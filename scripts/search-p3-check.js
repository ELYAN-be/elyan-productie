'use strict';

/**
 * P3 unit checks — SortRegistry + vakmannen search wiring contracts
 * (canonical URL, draft/applied filters, supported sorts, no demo fallback).
 * Node-only; no browser globals required for registry/URL tests.
 */
var assert = require('assert');
var fs = require('fs');
var path = require('path');

var SortRegistry = require('../shared/vakmannen/sort-registry');
var SearchIntent = require('../shared/vakmannen/search-intent');
var SearchUrl = require('../shared/vakmannen/search-url');

var ROOT = path.join(__dirname, '..');
var passed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('ok  ' + name);
  } catch (e) {
    console.error('FAIL ' + name);
    console.error(e && e.stack ? e.stack : e);
    process.exitCode = 1;
  }
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

/* —— SortRegistry —— */
test('SortRegistry exposes only production API sorts', function () {
  assert.deepStrictEqual(SortRegistry.API_BASE.slice().sort(), ['distance', 'newest', 'relevance'].sort());
  var labels = SortRegistry.OPTIONS.map(function (o) { return o.label; });
  assert.ok(labels.indexOf('Relevantie') >= 0);
  assert.ok(labels.indexOf('Afstand') >= 0);
  assert.ok(labels.indexOf('Beste locatiematch') < 0);
  assert.ok(labels.indexOf('Prijs: laag naar hoog') < 0);
  assert.deepStrictEqual(SortRegistry.listOptions({}).length, 0, 'no data → no unsupported option offered');
});

test('SortRegistry consumer menu: approved order, only with reliable data, hidden when single', function () {
  assert.deepStrictEqual(SortRegistry.listOptions({}), [], 'no data → hidden');
  var card = function (r, c) { return { google: { show: true, status: 'live', rating: r, count: c } }; };
  var support = SortRegistry.supportFromCards([card(4.9, 12), card(4.4, 30)]);
  assert.strictEqual(support.rating, true);
  assert.strictEqual(support.visit, false);
  assert.strictEqual(support.price, false);
  var base = SortRegistry.listOptions({ support: support, caps: { sorts: ['relevance', 'rating'] } });
  assert.deepStrictEqual(base.map(function (o) { return o.label; }), ['Relevantie', 'Beste beoordeling']);
  // backend does not advertise rating → not offered even with data
  assert.deepStrictEqual(SortRegistry.listOptions({ support: support }), []);
  // missing / identical data never counts
  assert.strictEqual(SortRegistry.supportFromCards([card(4.5, 3), {}]).rating, false);
  assert.strictEqual(SortRegistry.supportFromCards([card(4.5, 3), card(4.5, 9)]).rating, false);
  var labels = SortRegistry.OPTIONS.filter(function (o) { return o.consumerVisible !== false; }).map(function (o) { return o.label; });
  assert.deepStrictEqual(labels, ['Relevantie', 'Beste beoordeling', 'Snelst beschikbaar', 'Vroegste projectstart', 'Laagste prijs', 'Hoogste prijs', 'Afstand']);
});

test('SortRegistry never maps unsupported labels to unrelated API sorts', function () {
  assert.strictEqual(SortRegistry.toApiSort('price'), 'relevance');
  assert.strictEqual(SortRegistry.toApiSort('availability'), 'relevance');
  assert.strictEqual(SortRegistry.toApiSort('aanbevolen'), 'relevance');
  assert.strictEqual(SortRegistry.toApiSort('newest'), 'newest');
  assert.strictEqual(SortRegistry.isSupported('availability'), false);
  assert.strictEqual(SortRegistry.toConsumerSort('newest', {}), 'relevance');
  assert.strictEqual(SortRegistry.toConsumerSort('distance', {}), 'relevance');
  assert.strictEqual(SortRegistry.toConsumerSort('rating', {}), 'relevance');
  assert.strictEqual(SortRegistry.toWireSort('rating', null), 'relevance');
  assert.strictEqual(SortRegistry.toWireSort('rating', { sorts: ['relevance', 'rating'] }), 'rating');
});
/* —— Browse-all / category / service / location URL —— */
test('browse-all UI canonical URL', function () {
  var intent = SearchIntent.createIntent({ pageSize: 24 });
  var ser = SearchUrl.serialize(intent);
  assert.strictEqual(ser.pathname, '/vakmannen');
  var api = SearchIntent.toApiQuery(intent);
  assert.strictEqual(api.category, undefined);
});

test('category search URL', function () {
  var intent = SearchIntent.createIntent({ categoryId: 'dakwerken', pageSize: 24 });
  var href = SearchUrl.serialize(intent).href;
  assert.ok(href.indexOf('/vakmannen/dakwerken') === 0);
  assert.ok(href.indexOf('pageSize=24') >= 0);
  var defaultSize = SearchIntent.createIntent({ categoryId: 'dakwerken' });
  assert.strictEqual(SearchUrl.serialize(defaultSize).href, '/vakmannen/dakwerken');
});

test('service search URL', function () {
  var intent = SearchIntent.createIntent({
    categoryId: 'dakwerken',
    serviceId: 'isolatie',
    pageSize: 24
  });
  var ser = SearchUrl.serialize(intent);
  assert.ok(ser.href.indexOf('/vakmannen/dakwerken') === 0);
  assert.ok(ser.href.indexOf('dienst=isolatie') >= 0);
});

test('location search URL persistence', function () {
  var intent = SearchIntent.createIntent({
    categoryId: 'badkamer',
    postcode: '2000',
    gemeente: 'Antwerpen',
    sort: 'distance',
    pageSize: 24
  });
  var ser = SearchUrl.serialize(intent);
  assert.ok(ser.href.indexOf('postcode=2000') >= 0);
  assert.ok(ser.href.indexOf('gemeente=Antwerpen') >= 0);
  assert.ok(ser.href.indexOf('sort=distance') >= 0);
  var round = SearchUrl.parse(ser.pathname, ser.search);
  assert.strictEqual(round.location.postcode, '2000');
  assert.strictEqual(round.sort, 'distance');
});

test('sorting serialize/parse newest remains API-compatible', function () {
  var intent = SearchIntent.createIntent({ categoryId: 'schilderen', sort: 'newest', pageSize: 24 });
  var ser = SearchUrl.serialize(intent);
  assert.ok(ser.href.indexOf('sort=newest') >= 0);
  var again = SearchUrl.parse(ser.pathname, ser.search);
  assert.strictEqual(again.sort, 'newest');
  // Consumer marketplace coerces newest → relevance (O2 / D0.1).
  assert.strictEqual(SortRegistry.toConsumerSort(again.sort, { hasLocation: false }), 'relevance');
});

test('filter apply fields round-trip (availability + priced)', function () {
  var intent = SearchIntent.createIntent({
    categoryId: 'dakwerken',
    availability: 'available',
    includeUnpriced: false,
    pageSize: 24
  });
  var ser = SearchUrl.serialize(intent);
  assert.ok(ser.href.indexOf('availability=available') >= 0);
  assert.ok(ser.href.indexOf('includeUnpriced=false') >= 0);
  var again = SearchUrl.parse(ser.pathname, ser.search);
  assert.strictEqual(again.filters.availability, 'available');
  assert.strictEqual(again.filters.includeUnpriced, false);
});

test('filter reset clears optional filters only in model', function () {
  var intent = SearchIntent.createIntent({
    categoryId: 'dakwerken',
    serviceId: 'isolatie',
    postcode: '9000',
    gemeente: 'Gent',
    availability: 'limited',
    includeUnpriced: false,
    pageSize: 24
  });
  var cleared = SearchIntent.createIntent({
    categoryId: intent.work.categoryId,
    postcode: intent.location.postcode,
    gemeente: intent.location.gemeente,
    provincieId: intent.location.provincieId,
    sort: intent.sort,
    pageSize: 24,
    includeUnpriced: true
  });
  assert.strictEqual(cleared.work.serviceId, null);
  assert.strictEqual(cleared.filters.availability, '');
  assert.strictEqual(cleared.filters.includeUnpriced, true);
  assert.strictEqual(cleared.location.postcode, '9000');
});

test('legacy URL handling preserved via SearchUrl', function () {
  var intent = SearchUrl.parse('/vakmannen/dakwerken', 'pc=2000&gem=Antwerpen&beschikbaarheid=available&met_prijs=true&sort=match');
  var ser = SearchUrl.serialize(intent);
  assert.ok(ser.href.indexOf('postcode=2000') >= 0);
  assert.ok(ser.href.indexOf('gemeente=Antwerpen') >= 0);
  assert.ok(ser.href.indexOf('availability=available') >= 0);
  assert.ok(ser.href.indexOf('includeUnpriced=false') >= 0);
  assert.ok(ser.href.indexOf('sort=') < 0); // relevance omitted
  assert.ok(ser.href.indexOf('pc=') < 0);
  assert.ok(ser.href.indexOf('met_prijs') < 0);
});

test('unsupported sort=availability dropped (not remapped to relevance in URL issue)', function () {
  var intent = SearchUrl.parse('/vakmannen', 'sort=availability');
  assert.strictEqual(intent.sort, 'relevance');
  assert.ok((intent.issues || []).some(function (i) { return i.code === 'unsupported_sort'; }));
  var ser = SearchUrl.serialize(intent);
  assert.ok(ser.href.indexOf('sort=') < 0);
});

/* —— Production file wiring —— */
test('vakmannen.html loads shared P1/P3 modules before public JS', function () {
  var html = read('vakmannen.html');
  assert.ok(html.indexOf('taxonomy-provider.js') >= 0);
  assert.ok(html.indexOf('search-intent.js') >= 0);
  assert.ok(html.indexOf('search-url.js') >= 0);
  assert.ok(html.indexOf('sort-registry.js') >= 0);
  var idxTax = html.indexOf('taxonomy-provider.js');
  var idxPub = html.indexOf('vakmannen-public.js');
  assert.ok(idxTax > 0 && idxPub > idxTax);
  assert.ok(html.indexOf('filtersDrawerFoot') >= 0);
  assert.ok(html.indexOf('marketplace-category.js') < 0);
});

test('vakmannen-public.js uses SearchUrl / SortRegistry and draft sheet semantics', function () {
  var js = read('js/vakmannen-public.js');
  assert.ok(js.indexOf('SearchUrl.parse') >= 0);
  assert.ok(js.indexOf('SearchUrl.serialize') >= 0);
  assert.ok(js.indexOf('SearchIntent.toApiQuery') >= 0);
  assert.ok(js.indexOf('SortRegistry') >= 0);
  assert.ok(js.indexOf('commitDraft') >= 0);
  assert.ok(js.indexOf('cancelFilterSheet') >= 0);
  assert.ok(js.indexOf('Toon resultaten') >= 0);
  assert.ok(js.indexOf('popstate') >= 0);
  assert.ok(js.indexOf('pushState') >= 0);
  assert.ok(js.indexOf('coerceConsumerSort') >= 0);
  assert.ok(js.indexOf('toConsumerSort') >= 0);
  assert.ok(js.indexOf('Beste werkgebiedmatch') < 0); // label lives in SortRegistry
  assert.ok(js.indexOf('isExplicitD1Preview') >= 0);
  assert.ok(js.indexOf('var d1CardPreview = true') < 0);
  // No multi-category fan-out browse
  assert.ok(js.indexOf('pageSize=4&sort=relevance') < 0);
  assert.ok(js.indexOf('FALLBACK') < 0);
  assert.ok(js.indexOf('qa-seeds') < 0);
  // Must not emit unsupported API sort aliases
  assert.ok(js.indexOf("return 'availability'") < 0);
  assert.ok(js.indexOf("sort === 'beschikbaar'") < 0);
});

test('marketplace location copy avoids kilometre claims', function () {
  var js = read('js/vakmannen-public.js');
  assert.ok(js.indexOf('geen exacte reisafstand') >= 0);
  assert.ok(js.indexOf('Werkgebied') >= 0);
  assert.ok(js.indexOf('dichtstbij') < 0);
  assert.ok(js.indexOf('kilometer') < 0);
});

test('no Antwerpen default location injection', function () {
  var js = read('js/vakmannen-public.js');
  assert.ok(js.indexOf("name: 'Antwerpen', postcode: '2000'") < 0);
});

test('empty states A/B/C present', function () {
  var js = read('js/vakmannen-public.js');
  assert.ok(js.indexOf('data-empty="A"') >= 0);
  assert.ok(js.indexOf('data-empty="B"') >= 0);
  assert.ok(js.indexOf('data-empty="C"') >= 0);
  assert.ok(js.indexOf('data-empty="error"') >= 0);
});

console.log('\nP3 checks passed: ' + passed);
if (process.exitCode) process.exit(process.exitCode);
