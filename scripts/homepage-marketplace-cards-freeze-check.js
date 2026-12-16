#!/usr/bin/env node
/**
 * Structural lock for frozen homepage marketplace cards (owner design freeze).
 * Premium vertical 4:3 cards — Dec 16, 2026 redesign.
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
assert.ok(html.indexOf('Ontdek vakbedrijven') >= 0, 'frozen section title');
assert.ok(html.indexOf('Bekijk alle') >= 0 && html.indexOf('→') >= 0, 'Bekijk alle → text link');
assert.ok(
  html.indexOf('Voorbeeldprofielen · Illustratieve bedrijfsgegevens') >= 0,
  'frozen compact demo note'
);
assert.ok(html.indexOf('id="hpMpDemoNote"') >= 0, 'demo note node');
assert.ok(html.indexOf('homepage-marketplace-embed.css') >= 0, 'embed CSS linked');
assert.ok(html.indexOf('homepage-marketplace-embed.js') >= 0, 'embed JS linked');

assert.ok(css.indexOf('#vakbedrijven-bij-elyan .vk-card') >= 0, 'card CSS present');
assert.ok(css.indexOf('--hp-mp-section: #F7F7F4') >= 0, 'warm off-white section surface');
assert.ok(css.indexOf('#vakbedrijven-bij-elyan::before') >= 0, 'soft hero → section handoff');
assert.ok(css.indexOf('aspect-ratio: 4 / 3') >= 0, '4:3 photo ratio');
assert.ok(css.indexOf('border-radius: 14px') >= 0, 'card radius 12–16px band');
assert.ok(css.indexOf('border: 1px solid var(--hp-mp-line)') >= 0, 'subtle card border');
assert.ok(css.indexOf('box-shadow: none') >= 0, 'no heavy card shadows');
assert.ok(css.indexOf('scroll-snap-type: x mandatory') >= 0, 'mobile horizontal swipe');
assert.ok(css.indexOf('grid-template-columns: repeat(3, minmax(0, 1fr))') >= 0, 'desktop 3-col grid');
assert.ok(css.indexOf('grid-template-columns: repeat(4, minmax(0, 1fr))') >= 0, 'wide desktop 4-col grid');
assert.ok(css.indexOf('background: var(--hp-mp-white)') >= 0 || css.indexOf('background: #FFFFFF') >= 0, 'light card surface');

assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart on photo');
assert.ok(!/#vakbedrijven-bij-elyan \.vk-fav\s*\{[^}]*display:\s*none\s*!important/.test(css), 'favorite not force-hidden');
assert.ok(css.indexOf('.vk-card-hit') >= 0, 'full-card hit target');
assert.ok(css.indexOf('.vk-place') >= 0, 'location with icon in body');
assert.ok(css.indexOf('.vk-specs') >= 0, 'middot specialties');
assert.ok(css.indexOf('.vk-profile-link') >= 0, 'subtle profile text link');
assert.ok(css.indexOf('.vk-rating') >= 0, 'compact rating without pill');
assert.ok(css.indexOf('.vk-avail') >= 0, 'subtle availability');
assert.ok(css.indexOf('.vk-avail-dot') >= 0, 'availability status dot');
assert.ok(css.indexOf('background: #2F7A3E') >= 0, 'green avail status dot');
assert.ok(
  css.indexOf('.vk-demo-chip') >= 0 && /#vakbedrijven-bij-elyan \.vk-demo-chip[\s\S]*display:\s*none\s*!important/.test(css),
  'voorbeeld chip removed from cards'
);
assert.ok(js.indexOf('vk-demo-chip') < 0, 'no voorbeeld chip markup on homepage cards');

/* Removed horizontal chrome */
assert.ok(css.indexOf('box-shadow: -12px 0 16px') < 0, 'no left brand glow');
assert.ok(css.indexOf('grid-template-columns: 34%') < 0, 'no 34/66 media split');
assert.ok(css.indexOf('background: #3D4928') < 0, 'no dark olive CTA button');
assert.ok(css.indexOf('.vk-chip') >= 0 && /#vakbedrijven-bij-elyan \.vk-chip[\s\S]*display:\s*none\s*!important/.test(css), 'legacy chips hidden');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Bekijk profiel') >= 0, 'profile link copy');
assert.ok(js.indexOf('Naar profiel') < 0, 'no Naar profiel CTA');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('Noord Dakatelier') >= 0, 'card 1 name');
assert.ok(js.indexOf('Platte daken') >= 0, 'specialty copy');
assert.ok(js.indexOf('placeHtml') >= 0, 'place helper');
assert.ok(js.indexOf("lucide('map-pin')") >= 0, 'place uses map-pin');
assert.ok(js.indexOf('vk-fav') >= 0 && js.indexOf('favoriteHtml') >= 0, 'favorite helpers');
assert.ok(js.indexOf('favoriteHtml(card.slug)') >= 0, 'favorite rendered on card');
assert.ok(js.indexOf('vk-card-hit') >= 0, 'card hit markup');
assert.ok(js.indexOf('vk-profile-link') >= 0, 'profile text link markup');
assert.ok(js.indexOf('vk-specs') >= 0, 'specs middot markup');
assert.ok(js.indexOf('vk-dot-sep') >= 0, 'middot separator');
assert.ok(js.indexOf("lucide('calendar')") < 0, 'no calendar icon on homepage cards');
assert.ok(js.indexOf('vk-avail-pill') < 0, 'no avail pill class in markup');
assert.ok(js.indexOf('vk-place-on-photo') < 0, 'location not on photo');
assert.ok(js.indexOf('vk-score-corner') < 0, 'no score corner');
assert.ok(js.indexOf('vk-rating-pill') < 0, 'no rating pill');
assert.ok(js.indexOf('vk-deal-price') < 0, 'no price on homepage cards');
assert.ok(js.indexOf('featuresHtml') >= 0 && js.indexOf('availHtml') >= 0, 'specialty + avail helpers');
assert.ok(js.indexOf('slice(0, 3)') >= 0, 'max three specialties');
assert.ok(js.indexOf('verifiedBadgeHtml(card.verified)') >= 0, 'verify only when flagged');
assert.ok(
  js.indexOf("/^op\\s+aanvraag$/i.test(avail)") >= 0 || js.indexOf('op aanvraag') >= 0,
  'hides vague availability'
);
assert.ok(js.indexOf('bindListNav') >= 0, 'subtle list carousel nav');
assert.ok(css.indexOf('.hp-mp-list-nav') >= 0, 'list nav styles');
assert.ok(css.indexOf('margin-top: auto') >= 0, 'profile links share baseline');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
