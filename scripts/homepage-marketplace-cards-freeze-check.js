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
assert.ok(
  css.indexOf('box-shadow: -12px 0 16px -1px rgba(61, 72, 50, 0.82)') >= 0,
  'left brand glow locked'
);
assert.ok(css.indexOf('border-right: 1px solid rgba(255, 255, 255, 0.08)') >= 0, 'dark right hairline');
assert.ok(css.indexOf('padding: 0 8px 0 0') >= 0, 'shell padding');
assert.ok(css.indexOf('border-radius: 10px 0 0 10px') >= 0, 'photo left-edge radius');
assert.ok(css.indexOf('grid-template-columns: 34% minmax(0, 1fr)') >= 0, '34/66 media split');
assert.ok(css.indexOf('calc(100vw - 14px)') >= 0, 'mobile near-edge width');
assert.ok(css.indexOf('50% - 50vw + 10px') >= 0, 'mobile left inset for glow');
assert.ok(css.indexOf('--hp-mp-section: #F6F6F6') >= 0, 'section surface light');
assert.ok(css.indexOf('#vakbedrijven-bij-elyan::before') >= 0, 'hero dark fades through title then to light');
assert.ok(css.indexOf('min-height: 188px') >= 0, 'card height');
assert.ok(css.indexOf('background: #3D4928') >= 0, 'dark olive CTA');
assert.ok(css.indexOf('background: #1a1e18') >= 0, 'hero dark card surface');

/* Score-afdeling — hero dark theme */
assert.ok(css.indexOf('.vk-score-corner') >= 0, 'score corner');
assert.ok(css.indexOf('.vk-rating-pill') >= 0, 'score bubble');
assert.ok(css.indexOf('background: #2a2f28') >= 0, 'dark score pill');
assert.ok(css.indexOf('color: #F5B400') >= 0, 'gold star');
assert.ok(css.indexOf('color: #9B9B9B') >= 0, 'subtle review count color');
assert.ok(js.indexOf('vk-rating-pill') >= 0, 'rating pill markup');
assert.ok(js.indexOf('beoordelingen') >= 0, 'Dutch review count under score');

assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart on photo');
assert.ok(!/#vakbedrijven-bij-elyan \.vk-fav\s*\{[^}]*display:\s*none\s*!important/.test(css), 'favorite not force-hidden');
assert.ok(css.indexOf('.vk-card-hit') >= 0, 'full-card hit target');
assert.ok(css.indexOf('.vk-identity') >= 0, 'category+title identity stack');
assert.ok(css.indexOf('.vk-place-on-photo') >= 0, 'location overlaid on photo');
assert.ok(css.indexOf('.vk-features') >= 0, 'specialty list');
assert.ok(css.indexOf('.vk-chip') >= 0, 'specialty frames');
assert.ok(css.indexOf('background: rgba(255, 255, 255, 0.06)') >= 0, 'dark specialty fill');
assert.ok(css.indexOf('border: 1px solid rgba(255, 255, 255, 0.12)') >= 0, 'dark specialty border');
assert.ok(css.indexOf('color: rgba(255, 255, 255, 0.72)') >= 0, 'dark specialty text');
assert.ok(css.indexOf('.vk-avail') >= 0, 'availability under title');
assert.ok(css.indexOf('.vk-avail-dot') >= 0, 'availability status dot');
assert.ok(css.indexOf('background: #2F7A3E') >= 0, 'green avail status dot');
assert.ok(css.indexOf('color: #9aaa7a') >= 0, 'soft olive category accent');
assert.ok(js.indexOf('vk-place-on-photo') >= 0, 'place on photo markup');
assert.ok(js.indexOf("lucide('map-pin')") >= 0, 'place uses map-pin chip');
assert.ok(css.indexOf('border-radius: 999px') >= 0, 'place chip pill radius');
assert.ok(js.indexOf('vk-avail-dot') >= 0, 'avail dot markup');
assert.ok(js.indexOf('vk-chip') >= 0, 'specialty markup');
assert.ok(js.indexOf('vk-card-hit') >= 0, 'card hit markup');
assert.ok(js.indexOf('favoriteHtml(card.slug)') >= 0, 'favorite rendered on card');
assert.ok(js.indexOf("lucide('calendar')") < 0, 'no calendar icon on homepage cards');
assert.ok(js.indexOf('vk-avail-pill') < 0, 'no avail pill class in markup');
assert.ok(/placeHtml\(card\.city\)[\s\S]*<\/div>[\s\S]*vk-body/.test(js) || js.indexOf('placeHtml(card.city)') >= 0, 'place rendered in media');
assert.ok(css.indexOf('text-transform: uppercase') >= 0, 'category eyebrow uppercase');
assert.ok(css.indexOf('.vk-foot-right') < 0, 'no classic foot-right stack');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Naar profiel') >= 0, 'demo CTA copy');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('Noord Dakatelier') >= 0, 'card 1 name');
assert.ok(js.indexOf('Platte daken') >= 0, 'specialty copy');
assert.ok(js.indexOf('placeHtml') >= 0, 'place helper');
assert.ok(js.indexOf('vk-fav') >= 0 && js.indexOf('favoriteHtml') >= 0, 'favorite helpers');
assert.ok(js.indexOf('scoreCornerHtml') >= 0, 'score corner helper');
assert.ok(js.indexOf('is-muted') >= 0, 'muted avail for op aanvraag');
assert.ok(js.indexOf('featuresHtml') >= 0 && js.indexOf('availHtml') >= 0, 'specialty + avail helpers');
assert.ok(js.indexOf('featuresHtml(card.features)') >= 0, 'specialties rendered on card');
assert.ok(js.indexOf('vk-identity') >= 0, 'identity stack markup');
assert.ok(js.indexOf('vk-deal-price') >= 0, 'price markup retained');
assert.ok(js.indexOf('slice(0, 3)') >= 0, 'max three specialties');
assert.ok(/availHtml\(avail\)[\s\S]*featuresHtml\(card\.features\)/.test(js), 'avail → specialties on body');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
