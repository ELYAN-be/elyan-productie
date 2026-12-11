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
assert.ok(html.indexOf('id="hpMpDemoNote"') >= 0, 'demo note node');
assert.ok(html.indexOf('homepage-marketplace-embed.css') >= 0, 'embed CSS linked');
assert.ok(html.indexOf('homepage-marketplace-embed.js') >= 0, 'embed JS linked');

assert.ok(css.indexOf('#vakbedrijven-bij-elyan .vk-card') >= 0, 'card CSS present');
assert.ok(css.indexOf('border-radius: 14px') >= 0, 'outer card radius ~14px');
assert.ok(css.indexOf('0 2px 14px') >= 0, 'subtle diffuse shadow');
assert.ok(css.indexOf('-12px 0 16px') < 0, 'no hard left brand glow');
assert.ok(css.indexOf('padding: 5px 10px 5px 5px') >= 0, 'inset photo shell padding');
assert.ok(css.indexOf('grid-template-columns: minmax(0, 40%)') >= 0, '~40% media split');
assert.ok(css.indexOf('min-height: 192px') >= 0, 'compact card height');
assert.ok(css.indexOf('border-radius: 10px') >= 0, 'photo all-corner radius');
assert.ok(css.indexOf('border-radius: 10px 0 0 10px') < 0, 'no bleed-only left radius');
assert.ok(css.indexOf('calc(100vw - 14px)') >= 0, 'mobile near-edge width');
assert.ok(css.indexOf('--hp-mp-section: #F6F6F6') >= 0, 'section surface');
assert.ok(css.indexOf('background: #F0F0EE') >= 0, 'specialty chip fill');
assert.ok(css.indexOf('border-top: 1px solid #EEEEEC') >= 0, 'price zone hairline');
assert.ok(css.indexOf('background: #3D4928') >= 0, 'dark olive CTA');
assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart chrome');
assert.ok(css.indexOf('.vk-rating-badge') >= 0, 'rating badge chrome');
assert.ok(css.indexOf('.vk-meta-row') < 0, 'no meta-row divider layout');
assert.ok(css.indexOf('.vk-foot-right') < 0, 'no classic foot-right stack');
assert.ok(css.indexOf('background: #5A6848') < 0, 'no soft-olive CTA fill');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Naar profiel') >= 0, 'demo CTA copy');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('isSample: true') >= 0 || js.indexOf('illustrative: true') >= 0, 'demo labelling');
assert.ok(js.indexOf('verifiedBadgeHtml') >= 0 || js.indexOf('M3.85 8.62a4 4 0 0 1 4.78-4.77') >= 0, 'BadgeCheck verify mark');
assert.ok(js.indexOf('Geverifieerd') >= 0, 'Geverifieerd verify label retained');
assert.ok(js.indexOf('Binnen 2 weken') >= 0, 'short availability labels');
assert.ok(js.indexOf('map-pin') >= 0, 'location pin icon');
assert.ok(js.indexOf('favoriteHtml') >= 0 || js.indexOf('vk-fav') >= 0, 'favorite heart markup');
assert.ok(js.indexOf('Noord Dakatelier') >= 0, 'card 1 name');
assert.ok(js.indexOf('Atelier Badkamer') >= 0, 'card 2 name');
assert.ok(js.indexOf('Keukenhuis Rivier') >= 0, 'card 3 name');
assert.ok(js.indexOf('Richtprijs per m²') >= 0, 'card 1 price label');
assert.ok(js.indexOf('Richtprijs per project') >= 0, 'card 2 price label');
assert.ok(js.indexOf('Prijs op aanvraag') >= 0, 'card 3 request price');
assert.ok(js.indexOf('vk-avail-row') >= 0, 'availability own status row');
assert.ok(js.indexOf('calendar-days') >= 0, 'calendar-days icon for availability');
assert.ok(js.indexOf('is-muted') >= 0, 'muted avail for op aanvraag');
assert.ok(/vk-features[\s\S]*availHtml\(avail\)/.test(js), 'specialties before availability');
assert.ok(css.indexOf('text-transform: uppercase') >= 0, 'category eyebrow uppercase');
assert.ok(js.indexOf('vk-deal-price') >= 0, 'price markup retained');
assert.ok(js.indexOf('slice(0, 3)') >= 0, 'max three specialties');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
