#!/usr/bin/env node
/**
 * Structural lock for the frozen homepage hero (owner design freeze).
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

assert.ok(hero.indexOf('JOUW RENOVATIE BEGINT HIER') >= 0, 'frozen eyebrow');
assert.ok(hero.indexOf('Goed renoveren begint') >= 0, 'frozen H1 line 1');
assert.ok(hero.indexOf('met de juiste vakman.') >= 0, 'frozen H1 line 2');
assert.ok(
  hero.indexOf('Ontdek en vergelijk vakbedrijven voor jouw renovatieproject.') >= 0,
  'frozen subcopy'
);
assert.ok(hero.indexOf('Wat wil je renoveren?') >= 0, 'frozen category label');
assert.ok(hero.indexOf('Waar is je project?') >= 0, 'frozen location label');
assert.ok(hero.indexOf('Kies een vakgebied') >= 0, 'frozen category placeholder');
assert.ok(hero.indexOf('(optioneel)') < 0, 'location label has no (optioneel) suffix');
var locInput = (hero.match(/<input id="hpLocation"[^>]*>/) || [''])[0];
assert.ok(locInput, 'location input present');
assert.ok(!/\srequired[\s>=]/.test(locInput), 'location stays optional (no required attribute)');
assert.ok(hero.indexOf('Vind jouw vakman') >= 0, 'frozen CTA');
assert.ok(hero.indexOf('hp-hero-trust') >= 0, 'trust row present');
assert.ok(hero.indexOf('Vrijblijvend vergelijken') >= 0, 'trust line 1');
assert.ok(hero.indexOf('Lokale vakbedrijven') >= 0, 'trust line 2');
assert.ok(hero.indexOf('hp-hero-place') >= 0, 'photo place pill');

assert.ok(
  hero.indexOf('/assets/photos/elyan-hero-craftsman-desktop-now.jpg') >= 0,
  'frozen desktop hero asset'
);
assert.ok(
  hero.indexOf('/assets/photos/demo-kitchen-1.jpg') >= 0,
  'mobile kitchen hero asset'
);

assert.ok(css.indexOf('body.hp-v3 .hp-hero') >= 0, 'hero CSS namespace');
assert.ok(css.indexOf('body.hp-v3 .hp-hero-photo') >= 0, 'hero photo CSS');
assert.ok(css.indexOf('--hero-olive: #495640') >= 0, 'hero olive token');
assert.ok(css.indexOf('.hp-hero-trust') >= 0, 'trust CSS');
assert.ok(css.indexOf('.hp-hero-place') >= 0, 'place pill CSS');
assert.ok(js.indexOf('buildHeroSearch') >= 0, 'hero search builder present');
assert.ok(js.indexOf('initHeroReveal') >= 0, 'hero reveal present');
assert.ok(js.indexOf('Kies een vakgebied') >= 0, 'hero empty category label in JS');

// Guard: do not revive removed hero chrome inside the frozen region.
assert.ok(hero.indexOf('hp-hero-cue') < 0);
assert.ok(hero.indexOf('hp-hero-cats') < 0);
assert.ok(hero.indexOf('hp-trust-row') < 0);

console.log('OK  homepage-hero-freeze-check: protected hero markers intact');
