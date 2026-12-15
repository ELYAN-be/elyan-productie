#!/usr/bin/env node
/**
 * Structural lock for the frozen homepage hero (owner design freeze).
 * Dark architectural marketplace hero — Dec 15, 2026 owner unlock.
 * Does not screenshot; fails if protected copy/assets/DOM markers drift.
 * Run: npm run test:homepage-hero-freeze
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(ROOT, 'css/homepage-v3.css'), 'utf8');
var js = fs.readFileSync(path.join(ROOT, 'js/homepage-v3.js'), 'utf8');

var start = html.indexOf('class="hp-hero"');
var end = html.indexOf('id="hp-categories"');
if (end < 0) end = html.indexOf('id="vakbedrijven-bij-elyan"');
assert.ok(start >= 0 && end > start, 'hero section bounds');
var hero = html.slice(start, end);

assert.ok(hero.indexOf('hp-hero-shell') >= 0);
assert.ok(hero.indexOf('hp-hero-stage') >= 0);
assert.ok(hero.indexOf('hp-hero-photo') >= 0);
assert.ok(hero.indexOf('hp-hero-copy') >= 0);
assert.ok(hero.indexOf('id="hpSearchForm"') >= 0);
assert.ok(hero.indexOf('id="hpCategory"') >= 0);
assert.ok(hero.indexOf('id="hpLocation"') >= 0);
assert.ok(hero.indexOf('hp-search-cta') >= 0);
assert.ok(hero.indexOf('hp-audience-tabs') < 0, 'no audience tabs in search');
assert.ok(hero.indexOf('hp-hero-cat-row') < 0, 'no hero category image row');
assert.ok(hero.indexOf('hp-hero-benefits') >= 0, 'benefits card');

assert.ok(hero.indexOf('De wereldwijde renovatiemarktplaats') < 0, 'eyebrow removed');
assert.ok(hero.indexOf('hp-hero-eyebrow') < 0, 'no eyebrow node');
assert.ok(hero.indexOf('Renovatie') >= 0, 'frozen H1 line 1');
assert.ok(hero.indexOf('begint hier.') >= 0, 'frozen H1 line 2');
assert.ok(hero.indexOf('hp-hero-lead') < 0, 'no separate lead line');
assert.ok(
  hero.indexOf('Vind, vergelijk en contacteer vakbedrijven voor jouw renovatie.') >= 0,
  'frozen subcopy'
);
assert.ok(hero.indexOf('Wat wil je renoveren?') >= 0, 'frozen category label');
assert.ok(hero.indexOf('Gemeente of postcode') >= 0, 'frozen location placeholder');
assert.ok(hero.indexOf('Waar? (stad, land of wereldwijd)') < 0, 'no international location copy in UI');
assert.ok(hero.indexOf('(optioneel)') < 0, 'location label has no (optioneel) suffix');
var locInput = (hero.match(/<input id="hpLocation"[^>]*>/) || [''])[0];
assert.ok(locInput, 'location input present');
assert.ok(!/\srequired[\s>=]/.test(locInput), 'location stays optional (no required attribute)');
assert.ok(hero.indexOf('Vakbedrijven ontdekken') >= 0, 'frozen CTA');
assert.ok(hero.indexOf('Ik wil renoveren') < 0, 'no homeowner tab in search');
assert.ok(hero.indexOf('Ik ben een vakbedrijf') < 0, 'no pro tab in search form');
assert.ok(hero.indexOf('hp-hero-trust') >= 0, 'trust row present');
assert.ok(hero.indexOf('Geverifieerde vakbedrijven') >= 0, 'trust line 1');
assert.ok(hero.indexOf('Echte reviews') >= 0, 'trust line 2');
assert.ok(hero.indexOf('Veilig &amp; transparant') >= 0 || hero.indexOf('Veilig & transparant') >= 0, 'trust line 3');
assert.ok(hero.indexOf('Wereldwijd platform') >= 0, 'benefit 1');
assert.ok(hero.indexOf('Betrouwbaar &amp; veilig') >= 0 || hero.indexOf('Betrouwbaar & veilig') >= 0, 'benefit 2');
assert.ok(hero.indexOf('Van idee tot realisatie') >= 0, 'benefit 3');

assert.ok(
  hero.indexOf('/assets/photos/elyan-hero-dark-arch.jpg') >= 0,
  'frozen dark architectural hero asset'
);

assert.ok(css.indexOf('body.hp-v3 .hp-hero') >= 0, 'hero CSS namespace');
assert.ok(css.indexOf('body.hp-v3 .hp-hero-photo') >= 0, 'hero photo CSS');
assert.ok(css.indexOf('--hero-olive: #3D4832') >= 0, 'hero olive token');
assert.ok(css.indexOf('.hp-hero-trust') >= 0, 'trust CSS');
assert.ok(css.indexOf('.hp-hero-benefits') >= 0, 'benefits CSS');
assert.ok(js.indexOf('buildHeroSearch') >= 0, 'hero search builder present');
assert.ok(html.indexOf('hp-nav-pro') >= 0, 'contractor menu entry');
assert.ok(html.indexOf('Ik ben een vakbedrijf') >= 0, 'contractor menu label');
assert.ok(js.indexOf('initHeroReveal') >= 0, 'hero reveal present');
assert.ok(js.indexOf('Wat wil je renoveren?') >= 0, 'hero empty category label in JS');

// Guard: do not revive removed light-hero chrome inside the frozen region.
assert.ok(hero.indexOf('hp-hero-cue') < 0);
assert.ok(hero.indexOf('JOUW RENOVATIE BEGINT HIER') < 0);
assert.ok(hero.indexOf('Vind jouw vakman') < 0);
assert.ok(hero.indexOf('hp-trust-row') < 0);

console.log('OK  homepage-hero-freeze-check: protected hero markers intact');
