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
  'left brand glow locked (harder)'
);
assert.ok(css.indexOf('border: 0') >= 0, 'no full surround border');
assert.ok(css.indexOf('border-right: 1px solid #E5E5E5') >= 0, 'right hairline only');
assert.ok(css.indexOf('padding: 0 6px 0 0') >= 0, 'photo bleed shell padding');
assert.ok(css.indexOf('border-radius: 10px 0 0 10px') >= 0, 'photo left-edge radius');
assert.ok(css.indexOf('grid-template-columns: 34% minmax(0, 1fr)') >= 0, '34/66 media split');
assert.ok(css.indexOf('calc(100vw - 14px)') >= 0, 'mobile near-edge width');
assert.ok(css.indexOf('50% - 50vw + 10px') >= 0, 'mobile left inset for glow');
assert.ok(css.indexOf('--hp-mp-section: #F6F6F6') >= 0, 'section surface');
assert.ok(css.indexOf('min-height: 248px') >= 0, 'shipped card height');
assert.ok(css.indexOf('color: #2F7A3E') >= 0, 'availability clear green');
assert.ok(css.indexOf('justify-content: space-between') >= 0, 'breathing room between blocks');
assert.ok(css.indexOf('font-family: var(--font-display') >= 0, 'display font on titles/names');
assert.ok(css.indexOf('.vk-trade') >= 0, 'trade line chrome');
assert.ok(css.indexOf('.vk-loc') >= 0, 'place line chrome');
assert.ok(css.indexOf('flex-wrap: wrap') >= 0, 'specialty chips wrap');
assert.ok(css.indexOf('gap: 8px 10px') >= 0, 'specialty chip gap');
assert.ok(css.indexOf('#FFB000') >= 0, 'hard gold rating star');
assert.ok(css.indexOf('.vk-foot-right') >= 0, 'classic foot-right chrome');
assert.ok(css.indexOf('.vk-deal-price') >= 0, 'richtprijs deal chrome');
assert.ok(css.indexOf('flex-direction: row') >= 0, 'richtprijs label inline before price');
assert.ok(css.indexOf('.vk-deal { display: none') < 0, 'richtprijs not hidden');
assert.ok(css.indexOf('background: #5A6848') >= 0, 'soft rectangular CTA fill');
assert.ok(css.indexOf('border-radius: 6px') >= 0, 'rectangular CTA radius');
assert.ok(css.indexOf('.vk-meta-row') < 0, 'no meta-row divider layout');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Bekijk voorbeeld') >= 0, 'demo CTA copy');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('isSample: true') >= 0 || js.indexOf('illustrative: true') >= 0, 'demo labelling');
assert.ok(js.indexOf('verifiedBadgeHtml') >= 0 || js.indexOf('M3.85 8.62a4 4 0 0 1 4.78-4.77') >= 0, 'BadgeCheck verify mark');
assert.ok(js.indexOf("'Geverifieerd'") >= 0, 'Geverifieerd specialty retained');
assert.ok(js.indexOf('Binnen 2 weken') >= 0, 'short availability labels');
assert.ok(js.indexOf('Direct beschikbaar') >= 0, 'direct availability label');
assert.ok(js.indexOf('vk-meta') >= 0, 'meta line markup');
assert.ok(js.indexOf('vk-meta-dot') < 0, 'no meta dot with place+avail');
assert.ok(js.indexOf('vak-eyebrow') >= 0, 'locked eyebrow title concept');
assert.ok(js.indexOf('vk-avail-row') >= 0, 'availability own status row');
assert.ok(js.indexOf('vk-avail-label') < 0, 'no availability label markup');
assert.ok(js.indexOf('vk-avail-icon') >= 0, 'availability calendar icon');
assert.ok(js.indexOf("calendar-days") >= 0, 'calendar-days icon for availability');
assert.ok(js.indexOf("Beschikbaar</") < 0 && js.indexOf('>Beschikbaar<') < 0, 'no Beschikbaar label copy');
assert.ok(/availHtml\(avail\)[\s\S]*vk-features/.test(js), 'availability between head and specialties');
assert.ok(css.indexOf('text-transform: uppercase') >= 0, 'vak eyebrow uppercase');
assert.ok(css.indexOf('border-left: 2px solid #2F7A3E') < 0, 'no availability left accent bar');
assert.ok(css.indexOf('.vk-avail-icon') >= 0, 'avail icon chrome');
assert.ok(css.indexOf('.vk-avail-row') >= 0, 'avail row chrome');
assert.ok(css.indexOf('.vk-avail-label') < 0, 'no avail label chrome');
assert.ok(css.indexOf('color: #2F7A3E') >= 0, 'availability clear green');
assert.ok(js.indexOf('vk-foot-right') >= 0, 'foot-right markup retained');
assert.ok(js.indexOf('vk-deal-price') >= 0, 'richtprijs markup retained');
assert.ok(js.indexOf('Richtprijs') >= 0, 'richtprijs label retained');
assert.ok(js.indexOf('vk-meta-row') < 0, 'no meta-row markup');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
