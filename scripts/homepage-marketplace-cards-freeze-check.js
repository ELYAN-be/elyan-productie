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
assert.ok(css.indexOf('flex-direction: column') >= 0, 'vertical card shell');
assert.ok(css.indexOf('box-shadow: 0 8px 28px') >= 0, 'soft card elevation');
assert.ok(css.indexOf('box-shadow: -12px 0 16px') < 0, 'no left brand glow');
assert.ok(css.indexOf('grid-template-columns: 34%') < 0, 'no 34/66 media split');
assert.ok(css.indexOf('--hp-mp-section: #F6F6F6') >= 0, 'section surface');
assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart chrome');
assert.ok(css.indexOf('.vk-media-avail') >= 0, 'availability on photo chrome');
assert.ok(css.indexOf('bottom: 10px') >= 0, 'availability at photo bottom');
assert.ok(css.indexOf('color: #2F7A3E') >= 0, 'availability clear green');
assert.ok(css.indexOf('font-family: var(--font-display') >= 0, 'display font on titles/names');
assert.ok(css.indexOf('.vk-trade') >= 0, 'trade line chrome');
assert.ok(css.indexOf('.vk-loc') >= 0, 'place line chrome');
assert.ok(css.indexOf('flex-wrap: wrap') >= 0, 'specialty chips wrap');
assert.ok(css.indexOf('gap: 8px 10px') >= 0, 'specialty chip gap');
assert.ok(css.indexOf('#FFB000') >= 0, 'hard gold rating star');
assert.ok(css.indexOf('.vk-foot-right') >= 0, 'foot-right chrome');
assert.ok(css.indexOf('.vk-deal-price') >= 0, 'richtprijs deal chrome');
assert.ok(css.indexOf('background: #5A6848') >= 0, 'soft rectangular CTA fill');
assert.ok(css.indexOf('.vk-meta-row') < 0, 'no meta-row divider layout');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Naar profiel') >= 0, 'demo CTA copy');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('isSample: true') >= 0 || js.indexOf('illustrative: true') >= 0, 'demo labelling');
assert.ok(js.indexOf('verifiedBadgeHtml') >= 0 || js.indexOf('M3.85 8.62a4 4 0 0 1 4.78-4.77') >= 0, 'BadgeCheck verify mark');
assert.ok(js.indexOf("'Geverifieerd'") >= 0, 'Geverifieerd specialty retained');
assert.ok(js.indexOf('Binnen 2 weken') >= 0, 'availability labels');
assert.ok(js.indexOf('Direct beschikbaar') >= 0, 'direct availability label');
assert.ok(js.indexOf('vk-meta') >= 0, 'meta line markup');
assert.ok(js.indexOf('vk-fav') >= 0, 'favorite heart markup');
assert.ok(js.indexOf('bindFavorites') >= 0, 'favorite toggle wiring');
assert.ok(js.indexOf('vk-media-avail') >= 0, 'availability on photo markup');
assert.ok(js.indexOf('map-pin') >= 0, 'location map pin');
assert.ok(js.indexOf('heart') >= 0, 'heart icon');
assert.ok(js.indexOf('calendar-days') >= 0, 'calendar-days icon for availability');
assert.ok(js.indexOf('vak-eyebrow') < 0, 'no old vak-eyebrow-first concept');
assert.ok(js.indexOf('Screen concept: naam') >= 0, 'locked name-first screen concept');
assert.ok(js.indexOf('vk-foot-right') >= 0, 'foot-right markup retained');
assert.ok(js.indexOf('vk-deal-price') >= 0, 'richtprijs markup retained');
assert.ok(js.indexOf('Richtprijs') >= 0, 'richtprijs label retained');
assert.ok(js.indexOf('vk-meta-row') < 0, 'no meta-row markup');
assert.ok(css.indexOf('text-transform: uppercase') >= 0, 'vak uppercase');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
