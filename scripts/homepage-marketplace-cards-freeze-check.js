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
assert.ok(css.indexOf('box-shadow: 0 2px 10px') >= 0, 'soft card shadow');
assert.ok(css.indexOf('border-radius: 12px') >= 0, 'card radius 12');
assert.ok(css.indexOf('padding: 8px 10px 8px 8px') >= 0, 'inset shell padding');
assert.ok(css.indexOf('border-radius: 10px') >= 0, 'inset photo radius');
assert.ok(css.indexOf('grid-template-columns: 38% minmax(0, 1fr)') >= 0, '38/62 media split');
assert.ok(css.indexOf('--hp-mp-section: #F6F6F6') >= 0, 'section surface');
assert.ok(css.indexOf('min-height: 188px') >= 0, 'card height');
assert.ok(css.indexOf('background: #F0F0F0') >= 0, 'chip/score grey fill');
assert.ok(css.indexOf('border-top: 1px solid #EEEEEE') >= 0, 'price zone hairline');
assert.ok(css.indexOf('background: #3D4928') >= 0, 'dark olive CTA');

/* Score-afdeling — exact referentie */
assert.ok(css.indexOf('.vk-score-corner') >= 0, 'score corner');
assert.ok(css.indexOf('.vk-rating-pill') >= 0, 'grey score bubble');
assert.ok(css.indexOf('background: #F0F0F0') >= 0, 'score pill #F0F0F0');
assert.ok(css.indexOf('color: #F5B400') >= 0, 'gold star');
assert.ok(css.indexOf('color: #9B9B9B') >= 0, 'subtle review count color');
assert.ok(css.indexOf('align-items: center') >= 0, 'reviews centered under pill');

assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart kept for later');
assert.ok(css.indexOf('.vk-identity') >= 0, 'category+title identity stack');
assert.ok(css.indexOf('.vk-place') >= 0, 'simple city place line');
assert.ok(css.indexOf('.vk-chip') >= 0, 'soft specialty chips');
assert.ok(css.indexOf('.vk-avail') >= 0, 'availability under place');
assert.ok(css.indexOf('text-transform: uppercase') >= 0, 'category eyebrow uppercase');
assert.ok(css.indexOf('.vk-foot-right') < 0, 'no classic foot-right stack');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Naar profiel') >= 0, 'demo CTA copy');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('Noord Dakatelier') >= 0, 'card 1 name');
assert.ok(js.indexOf('Geverifieerd') >= 0, 'reference chip copy');
assert.ok(js.indexOf('placeHtml') >= 0, 'place helper');
assert.ok(js.indexOf('vk-fav') >= 0 && js.indexOf('favoriteHtml') >= 0, 'favorite heart kept for later');
assert.ok(js.indexOf('scoreCornerHtml') >= 0, 'score corner helper');
assert.ok(js.indexOf('vk-rating-pill') >= 0, 'rating pill markup');
assert.ok(js.indexOf('calendar-days') >= 0, 'calendar-days icon for availability');
assert.ok(js.indexOf('is-muted') >= 0, 'muted avail for op aanvraag');
assert.ok(js.indexOf('featuresHtml') >= 0 && js.indexOf('availHtml') >= 0, 'chips + avail helpers');
assert.ok(js.indexOf('vk-identity') >= 0, 'identity stack markup');
assert.ok(js.indexOf('vk-chip') >= 0, 'chip markup');
assert.ok(js.indexOf('reviews') >= 0, 'subtle review count under score');
assert.ok(js.indexOf('vk-deal-price') >= 0, 'price markup retained');
assert.ok(js.indexOf('slice(0, 3)') >= 0, 'max three specialties');
assert.ok(/placeHtml\(card\.city\)[\s\S]*availHtml\(avail\)[\s\S]*featuresHtml/.test(js), 'place → avail → chips order');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
