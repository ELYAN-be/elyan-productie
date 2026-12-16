#!/usr/bin/env node
/**
 * Structural + normalize smoke for modular contractor profile contract.
 * Run: node scripts/contractor-profile-model-check.js
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');

function load(rel) {
  var code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  var sandbox = { window: {}, globalThis: {} };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox);
  return sandbox;
}

var html = fs.readFileSync(path.join(ROOT, 'vakbedrijf-demo.html'), 'utf8');
assert.ok(html.indexOf('vbd-profile-model.js') >= 0, 'model script linked');
assert.ok(html.indexOf('vbd-profile-demo-data.js') >= 0, 'demo data linked');
assert.ok(html.indexOf('vbd-profile-hydrate.js') >= 0, 'hydrate linked');
assert.ok(html.indexOf('elyan-profile-modules.css') >= 0, 'modules CSS linked');
assert.ok(html.indexOf('Klantbeoordelingen') >= 0, 'reviews title uses Klantbeoordelingen');
assert.ok(html.indexOf('id="vbdFacilities"') >= 0, 'facilities section');
assert.ok(html.indexOf('id="vbdProcess"') >= 0, 'process section');
assert.ok(html.indexOf('id="vbdProjectSheet"') >= 0, 'project detail sheet');
assert.ok(html.indexOf('id="vbdExampleBanner"') >= 0, 'example banner');
assert.ok(
  /href="#vbdOverview"[\s\S]*href="#vbdDiensten"[\s\S]*href="#vbdRates"[\s\S]*href="#vbdRealisaties"[\s\S]*href="#vbdReviews"[\s\S]*href="#vbdAboutCompany"[\s\S]*href="#vbdContact"/.test(html),
  'nav order Overzicht…Contact'
);

var modelCtx = load('js/profile/vbd-profile-model.js');
assert.ok(modelCtx.ElyanProfileModel, 'ElyanProfileModel exported');
assert.ok(modelCtx.ElyanProfileModel.FACILITY_CATALOG.length >= 17, 'facility catalog');

var demoCtx = load('js/profile/vbd-profile-demo-data.js');
/* model must load in same sandbox for normalize via fromLegacy */
var shared = { window: {}, globalThis: {} };
shared.window = shared;
shared.globalThis = shared;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/profile/vbd-profile-model.js'), 'utf8'), shared);
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/profile/vbd-profile-demo-data.js'), 'utf8'), shared);

var m = shared.ElyanProfileModel.normalize(shared.VBD_COMPANY);
assert.strictEqual(m.exampleData, true, 'demo marked exampleData');
assert.ok(m.categories.length >= 2, 'multi-category');
assert.ok(m.facilities.length >= 5, 'facilities hydrated');
assert.ok(m.rates.length >= 3, 'rates present');
assert.ok(m.rates.every(function (r) { return r.name && r.type; }), 'rates legacy name/type');
assert.ok(m.rates.some(function (r) { return r.type === 'on_request'; }), 'on_request rate allowed');
assert.ok(m.projects.length >= 2, 'projects');
assert.ok(m.reviews && m.reviews.rating <= 5, 'reviews on /5 scale');
assert.ok(m.sections.facilities && m.sections.projects && m.sections.process, 'section flags');
assert.ok(m.verification.checked.length, 'verification checked items');
assert.ok(m.contact.companyNumber, 'official contact');

var empty = shared.ElyanProfileModel.normalize({ displayName: 'Solo', description: 'Kort.' });
assert.strictEqual(empty.sections.facilities, false, 'empty facilities hidden');
assert.strictEqual(empty.sections.projects, false, 'empty projects hidden');
assert.strictEqual(empty.sections.reviews, false, 'empty reviews hidden');

var arch = fs.readFileSync(path.join(ROOT, 'docs/elyan-marketplace/CONTRACTOR-PROFILE-ARCHITECTURE.md'), 'utf8');
assert.ok(arch.indexOf('Live production bridge') >= 0, 'architecture docs dashboard gaps');

console.log('contractor-profile-model-check: ok');
