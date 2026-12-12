#!/usr/bin/env node
/**
 * Structural lock for frozen homepage marketplace cards (owner design freeze).
 * Does not screenshot; fails if protected chrome markers drift.
 * Run: npm run test:homepage-marketplace-cards-freeze
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(ROOT, 'css/homepage-marketplace-embed.css'), 'utf8');
var js = fs.readFileSync(path.join(ROOT, 'js/homepage-marketplace-embed.js'), 'utf8');

assert.ok(html.indexOf('id="vakbedrijven-bij-elyan"') >= 0, 'marketplace section present');
assert.ok(html.indexOf('Ontdek jouw vakman') >= 0, 'frozen section title');
assert.ok(html.indexOf('Bekijk alle') >= 0, 'frozen Bekijk alle link');
assert.ok(
  html.indexOf('Voorbeeldprofielen · Illustratieve bedrijfsgegevens') >= 0,
  'frozen compact demo note'
);
assert.ok(html.indexOf('homepage-marketplace-embed.css') >= 0, 'embed CSS linked');
assert.ok(html.indexOf('homepage-marketplace-embed.js') >= 0, 'embed JS linked');

assert.ok(css.indexOf('border-radius: 14px') >= 0, 'card radius ~14px');
assert.ok(css.indexOf('0 2px 16px') >= 0, 'soft diffuse shadow');
assert.ok(css.indexOf('-12px 0 16px') < 0, 'no hard left brand glow');
assert.ok(css.indexOf('grid-template-columns: minmax(0, 48%)') >= 0, '~48% media split');
assert.ok(css.indexOf('padding: 10px 12px 10px 10px') >= 0, 'inset photo shell padding');
assert.ok(js.indexOf('(31 reviews)') >= 0 || js.indexOf(' reviews)') >= 0, 'review count parentheses');
assert.ok(css.indexOf('border-radius: 12px') >= 0, 'photo all-corner radius');
assert.ok(css.indexOf('border-radius: 10px 0 0 10px') < 0, 'no bleed-only left radius');
assert.ok(css.indexOf('background: #F0F0EE') >= 0, 'specialty chip fill');
assert.ok(css.indexOf('border-top: 1px solid #EEEEEC') >= 0, 'price zone hairline');
assert.ok(css.indexOf('background: #354323') >= 0, 'dark olive CTA');
assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart chrome');
assert.ok(css.indexOf('.vk-rating-badge') >= 0, 'rating badge chrome');
assert.ok(css.indexOf('.vk-meta-row') < 0, 'no meta-row divider layout');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Naar profiel') >= 0, 'demo CTA copy');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('Noord Dakatelier') >= 0, 'card 1 name');
assert.ok(js.indexOf('map-pin') >= 0, 'location pin');
assert.ok(js.indexOf('vk-fav') >= 0, 'favorite heart');
assert.ok(/vk-features[\s\S]*availHtml\(avail\)/.test(js), 'specialties before availability');
assert.ok(js.indexOf('is-muted') >= 0, 'muted avail');
assert.ok(js.indexOf('slice(0, 3)') >= 0, 'max three specialties');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
