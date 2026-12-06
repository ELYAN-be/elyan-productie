#!/usr/bin/env node
/**
 * Structural lock for the frozen ELYAN Business onboarding header.
 * Run: npm run test:onboarding-header-freeze
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(root, 'professionals/onboarding.html'), 'utf8');
var css = fs.readFileSync(path.join(root, 'css/elyan-onboarding.css'), 'utf8');

var start = html.indexOf('<header class="ob-top">');
var end = html.indexOf('</header>', start);
assert.ok(start >= 0 && end > start, 'onboarding header bounds');
var header = html.slice(start, end);

assert.ok(header.indexOf('aria-label="ELYAN Business"') >= 0, 'logo name');
assert.ok(header.indexOf('<strong>ELYAN</strong>') >= 0, 'ELYAN wordmark');
assert.ok(header.indexOf('<small>BUSINESS</small>') >= 0, 'BUSINESS wordmark');
assert.ok(header.indexOf('class="ob-brand-rule"') >= 0, 'divider');
assert.ok(header.indexOf('Partnerregistratie') >= 0, 'section label');
assert.ok(header.indexOf('id="obHelp"') >= 0, 'help control');
assert.ok(header.indexOf('>Hulp nodig?</button>') >= 0, 'help label');
assert.ok(header.indexOf('id="obMenu"') >= 0, 'hamburger');
assert.ok(header.indexOf('rect x="4" y="14"') >= 0, 'original three-bar symbol');
assert.ok(header.indexOf('rect x="13" y="8"') >= 0, 'original three-bar symbol');
assert.ok(header.indexOf('rect x="22" y="2"') >= 0, 'original three-bar symbol');

assert.ok(css.indexOf('background: #1c2127;') >= 0, 'charcoal header');
assert.ok(css.indexOf('fill: #6c7c3b;') >= 0, 'olive symbol');
assert.ok(css.indexOf('font-size: 15px;') >= 0, 'ELYAN size');
assert.ok(css.indexOf('letter-spacing: 0.12em;') >= 0, 'ELYAN tracking');
assert.ok(css.indexOf('font-size: 10px;') >= 0, 'BUSINESS size');
assert.ok(css.indexOf('letter-spacing: 0.16em;') >= 0, 'BUSINESS tracking');
assert.ok(css.indexOf('height: 22px;') >= 0, 'divider height');
assert.ok(css.indexOf('min-height: 56px;') >= 0, 'header height');
assert.ok(css.indexOf('body.page-ob .ob-help { display: none; }') >= 0, 'mobile hides help text');
assert.ok(css.indexOf('body.page-ob .ob-menu { display: inline-flex;') >= 0, 'mobile shows hamburger');

console.log('onboarding header freeze ok');
