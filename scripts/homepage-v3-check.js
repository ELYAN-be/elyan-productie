'use strict';
var fs = require('fs');
var assert = require('assert');
var h = fs.readFileSync('index.html', 'utf8');
var css = fs.readFileSync('css/homepage-v3.css', 'utf8');
var js = fs.readFileSync('js/homepage-v3.js', 'utf8');
var demo = fs.readFileSync('js/demo-professionals.js', 'utf8');

assert.ok(h.indexOf('hp-hero-shell') >= 0, 'hero shell');
assert.ok(h.indexOf('hp-hero-cue') < 0, 'no price cue');
assert.ok(h.indexOf('hp-hero-cats') < 0, 'no legacy hp-hero-cats');
assert.ok(h.indexOf('hp-hero-cat-row') < 0, 'no hero category image row');
assert.ok(h.indexOf('Renovatiecalculator') < 0, 'no calc block');
assert.ok(h.indexOf('Bereken eerst je richtprijs') < 0, 'no floating hero calc link');
assert.ok(h.indexOf('hp-hero-secondary') < 0, 'no hero secondary');
assert.ok(h.indexOf('data-action="start-calculator"') >= 0, 'calc hook in insight');
assert.ok(h.indexOf('hp-h1-line') >= 0, 'H1 lines');
assert.ok(h.indexOf('Wat wil je renoveren?') >= 0, 'label category');
assert.ok(h.indexOf('Gemeente of postcode') >= 0, 'label location');
assert.ok(h.indexOf('Wat wil je renoveren?') >= 0, 'ph');
assert.ok(h.indexOf('Gemeente of postcode') >= 0, 'loc ph');
assert.ok(h.indexOf('taxonomy-provider.js') >= 0, 'taxonomy module');
assert.ok(h.indexOf('search-url.js') >= 0, 'search url module');
assert.ok(h.indexOf('hpFieldService') >= 0, 'optional service field');
assert.ok(h.indexOf('elyan-hero-natuursteen.webp') >= 0, 'dark hero asset');
assert.ok(h.indexOf('elyan-hero-natuursteen.webp') >= 0, 'hero asset');
assert.ok(h.indexOf('desktop-2x') < 0, 'no fake 2x');
assert.ok(h.indexOf('href="/" class="logo"') >= 0, 'logo');
assert.ok(h.indexOf('Over ELYAN') >= 0, 'nav about');
assert.ok(h.indexOf('professionals/login') >= 0, 'nav login');
assert.ok(css.indexOf('--hero-olive: #3D4832') >= 0, 'arch css');
assert.ok(css.indexOf('.hp-hero-photo::after') >= 0, 'photo overlay');
assert.ok(css.indexOf('is-ready #hpHeroTitle') >= 0, 'h1 reveal fix');
assert.ok(css.indexOf('.hp-search-unit') >= 0, 'search unit');
assert.ok(css.indexOf('min-height: 48px') >= 0, 'search control height');
assert.ok(js.indexOf('initHeroParallax();') < 0, 'parallax off');
assert.ok(js.indexOf('initHeroReveal') >= 0, 'reveal');
assert.ok(js.indexOf('initHeroCueRotate') < 0, 'no cue rotate');

var heroSlice = h.slice(h.indexOf('class="hp-hero"'), h.indexOf('id="vakbedrijven-bij-elyan"'));
assert.ok(heroSlice.indexOf('Gecontroleerde vakbedrijven') < 0, 'no trust1');
assert.ok(heroSlice.indexOf('Persoonlijke opvolging') < 0, 'no trust4');
assert.ok(heroSlice.indexOf('hp-trust-row') < 0, 'no trust row');
assert.ok(h.indexOf('id="categorieen"') < 0, 'no category navigator');
assert.ok(h.indexOf('Waar wil je aan werken?') < 0, 'no category heading');
assert.ok(h.indexOf('id="hpProTitle">Ontdek top vakbedrijven</h2>') >= 0, 'marketplace section title');
assert.ok(h.indexOf('Uitgelichte') < 0, 'no Uitgelichte wording');
assert.ok(h.indexOf('hp-final-band') < 0, 'no duplicate final CTA');
assert.ok(h.indexOf('id="controle-toelichting"') < 0, 'no separate trust section');
assert.ok(h.indexOf('Meer dan alleen een prijs.') >= 0, 'insight headline');
assert.ok(h.indexOf('page-summary.png') >= 0, 'real report page');
assert.ok(h.indexOf('hp-report-card') < 0, 'no fake report dashboard');
assert.ok(h.indexOf('hp-pro-empty') >= 0, 'empty state markup');
assert.ok(h.indexOf('id="hpProEmptyTitle"') >= 0, 'empty headline');
assert.ok(js.indexOf('Binnenkort ontdek je hier vakbedrijven.') >= 0, 'no-supply empty copy');
assert.ok(h.indexOf('hpProError') >= 0, 'error state');
assert.ok(h.indexOf('Toon alle vakbedrijven') >= 0, 'full results link');
assert.ok(h.indexOf('action="/vakmannen"') >= 0, 'discovery form → vakmannen');
assert.ok(h.indexOf('action="/ontdek-vakmannen-demo"') < 0, 'no demo form action');
assert.ok(js.indexOf('Bekijk profiel') >= 0, 'profile CTA');
assert.ok(js.indexOf('googleCompareHtml') >= 0, 'google compare line (live only)');
assert.ok(js.indexOf('class="vk-card"') >= 0, 'D1 V4 card shell on discovery');
assert.ok(js.indexOf("state === 'empty'") >= 0, 'empty state logic');
assert.ok(js.indexOf('fetchDiscoveryPreview') >= 0, 'production discovery fetch');
assert.ok(js.indexOf('/api/public/v1/search') >= 0, 'public search API');
assert.ok(js.indexOf('COMPARE_POOL.filter') < 0, 'no demo pool filter');
assert.ok(js.indexOf('slug: \'noord-dakatelier\'') < 0, 'no demo pool fixtures');
assert.ok(demo.indexOf('isSafeDemoHost') >= 0, 'safe demo host');
assert.ok(demo.indexOf('demoRating') >= 0, 'demo ratings');
assert.ok(demo.indexOf("DEMO_COUNT: DEMO_PROFESSIONALS.length") >= 0 || demo.indexOf('DEMO_COUNT') >= 0, 'demo count');
assert.ok(js.indexOf('MAX_FEATURED') >= 0, 'preview size constant');
assert.ok(css.indexOf('--hp-warm-sand') >= 0, 'warm sand token');
assert.ok(css.indexOf('--hp-warm-page') >= 0, 'warm page token');
assert.ok(css.indexOf('var(--hp-warm-sand)') >= 0, 'insight warm sand bg');
assert.ok(css.indexOf('hp-pros-band') >= 0 && css.indexOf('hp-pros-panel') >= 0, 'ELYAN Professionals panel');
assert.ok(css.indexOf('hp-pros-cta-btn') >= 0 && h.indexOf('Ontdek ELYAN Professionals') >= 0, 'professionals CTA');
assert.ok(h.indexOf('Gebouwd voor') >= 0 && h.indexOf('vakbedrijven.') >= 0, 'professionals title');
assert.ok(h.indexOf('elyan-professionals-arch.jpg') >= 0, 'professionals architectural photo');
assert.ok(css.indexOf('--hp-ft-bg: #272924') >= 0, 'dark charcoal footer');
assert.ok(h.indexOf('Renovatie begint hier.') >= 0, 'footer brand slogan');
assert.ok(h.indexOf('hpFooterLangBtn') >= 0 && h.indexOf('Made in Belgium') >= 0, 'footer lang + Belgium');
assert.ok(css.indexOf('content: none') >= 0 || css.indexOf('hp-insight::before') >= 0, 'insight haze disabled');

var SearchIntent = require('../shared/vakmannen/search-intent');
var SearchUrl = require('../shared/vakmannen/search-url');
var Taxonomy = require('../shared/vakmannen/taxonomy-provider');
var fn = new Function('window', 'document', js + '\n;return window.ElyanHomepageV3;');
var stubDoc = {
  body: { classList: { contains: function () { return false; } } },
  readyState: 'complete',
  addEventListener: function () {},
  querySelector: function () { return null; },
  querySelectorAll: function () { return []; }
};
var api = fn(
  {
    location: { hostname: 'elyan.be' },
    ElyanVakmannen: {
      TaxonomyProvider: Taxonomy,
      SearchIntent: SearchIntent,
      SearchUrl: SearchUrl,
      suggestLocations: function () { return []; }
    }
  },
  stubDoc
);
var badkamerUrl = api.buildMarketplaceSearchUrl('badkamer', '2000');
assert.ok(badkamerUrl.indexOf('/vakmannen/badkamer') === 0, 'category path');
assert.ok(badkamerUrl.indexOf('postcode=2000') >= 0, 'postcode param');
assert.strictEqual(api.buildMarketplaceSearchUrl('', ''), '/vakmannen');
assert.ok(api.buildHeroSearch({ categoryId: 'dakwerken', serviceId: 'isolatie' }).ok);
assert.strictEqual(api.discoveryFullHref(), '/vakmannen');
assert.strictEqual(api.parseDiscoveryWorkValue('dakwerken:isolatie').serviceId, 'isolatie');

console.log('OK  homepage-arch-hero checks passed');
