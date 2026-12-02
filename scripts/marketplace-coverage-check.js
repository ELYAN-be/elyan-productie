/**
 * Unit checks for public werkgebied coverage helpers.
 */
'use strict';

var assert = require('assert');
var cov = require('../server/marketplace-coverage');

var draftRadius = {
  company: { gemeente: 'Antwerpen', postcode: '2000', gewest: 'vlaanderen' },
  service_area: {
    mode: 'radius',
    radius_km: 30,
    provinces: [],
    regions: [],
    public_text: 'Antwerpen en omgeving',
    exclusions: ''
  }
};

var draftProv = {
  company: { gemeente: 'Gent', postcode: '9000', gewest: 'vlaanderen' },
  service_area: {
    mode: 'provincies',
    radius_km: null,
    provinces: ['oost_vlaanderen'],
    regions: [],
    public_text: 'Oost-Vlaanderen',
    exclusions: ''
  }
};

var snap = {
  location: { gemeente: 'Antwerpen' },
  serviceArea: { publicText: 'Antwerpen en omgeving' }
};

var summary = cov.toPublicCoverage(draftRadius, snap);
assert.strictEqual(summary.configured, true);
assert.strictEqual(summary.mode, 'radius');
assert.strictEqual(summary.publicText, 'Antwerpen en omgeving');
assert.strictEqual(summary.centerGemeente, 'Antwerpen');
assert.strictEqual(summary.activityLabel, 'Regionaal actief vakbedrijf');
assert.strictEqual(summary.radiusKm, 30);

var okHome = cov.evaluateCoverage(draftRadius, snap, '2000');
assert.strictEqual(okHome.ok, true);
assert.strictEqual(okHome.inArea, true);

var okProvPeer = cov.evaluateCoverage(draftRadius, snap, '2800');
assert.strictEqual(okProvPeer.ok, true);
assert.strictEqual(okProvPeer.inArea, true, 'Mechelen (2800) shares Antwerpen province with radius vestiging');

var okKnownProv = cov.evaluateCoverage(draftRadius, snap, '3500');
assert.strictEqual(okKnownProv.ok, true);
assert.strictEqual(okKnownProv.inArea, false, 'Hasselt should be outside Antwerpen radius coverage');

var gent = cov.evaluateCoverage(draftProv, { location: { gemeente: 'Gent' }, serviceArea: { publicText: 'Oost-Vlaanderen' } }, '9000');
assert.strictEqual(gent.ok, true);
assert.strictEqual(gent.inArea, true);

var outside = cov.evaluateCoverage(draftProv, { location: { gemeente: 'Gent' }, serviceArea: { publicText: 'Oost-Vlaanderen' } }, '2000');
assert.strictEqual(outside.ok, true);
assert.strictEqual(outside.inArea, false);

var bad = cov.evaluateCoverage(draftRadius, snap, '0123');
assert.strictEqual(bad.ok, false);
assert.strictEqual(bad.code, 'location_invalid');

console.log('marketplace-coverage-check: ok');
