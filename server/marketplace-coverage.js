/**
 * Public werkgebied coverage for profile pages.
 * Uses draft.service_area (same source as marketplace search) — never invents demo ranges.
 */
'use strict';

var Draft = require('../js/professionals/onboarding-draft');
var { normalizeLocation } = require('./marketplace-location');
var { geoFit, buildCoverageFromDraftArea, provinceById } = require('./marketplace-ranking');

function trimStr(v) {
  return v == null ? '' : String(v).trim();
}

function labelForEnum(list, id) {
  if (!id || !list) return null;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i].label;
  }
  return null;
}

function activityLabel(mode, provinces, regions) {
  if (mode === 'heel_belgie') return 'Landelijk actief vakbedrijf';
  if (mode === 'gewest') {
    if (regions && regions.length === 1) {
      var g = labelForEnum(Draft.GEWESTEN, regions[0]);
      return g ? 'Actief in ' + g : 'Regionaal actief vakbedrijf';
    }
    return 'Actief in meerdere gewesten';
  }
  if (mode === 'provincies') {
    if (provinces && provinces.length === 1) {
      var p = labelForEnum(Draft.PROVINCES, provinces[0]);
      return p ? 'Actief in ' + p : 'Regionaal actief vakbedrijf';
    }
    if (provinces && provinces.length > 1) return 'Actief in meerdere provincies';
  }
  return 'Regionaal actief vakbedrijf';
}

/** Rough BE postcode → provincieId for coverage checks when gazetteer seed misses. */
function inferProvincieIdFromPostcode(postcode) {
  var n = Number(String(postcode || '').replace(/\D/g, '').slice(0, 4));
  if (!n) return null;
  if (n >= 1000 && n <= 1299) return 'brussel';
  if (n >= 1300 && n <= 1499) return 'waals_brabant';
  if (n >= 1500 && n <= 1999) return 'vlaams_brabant';
  if (n >= 2000 && n <= 2999) return 'antwerpen';
  if (n >= 3000 && n <= 3499) return 'vlaams_brabant';
  if (n >= 3500 && n <= 3999) return 'limburg';
  if (n >= 4000 && n <= 4999) return 'luik';
  if (n >= 5000 && n <= 5999) return 'namen';
  if (n >= 6000 && n <= 6599) return 'henegouwen';
  if (n >= 6600 && n <= 6999) return 'luxemburg';
  if (n >= 7000 && n <= 7999) return 'henegouwen';
  if (n >= 8000 && n <= 8999) return 'west_vlaanderen';
  if (n >= 9000 && n <= 9999) return 'oost_vlaanderen';
  return null;
}

function partnerLocationFromCompany(company) {
  company = company || {};
  var norm = normalizeLocation({
    postcode: company.postcode || null,
    gemeente: company.gemeente || null
  });
  if (!norm.ok || !norm.location) {
    return {
      gemeente: trimStr(company.gemeente) || null,
      postcode: trimStr(company.postcode) || null,
      provincieId: inferProvincieIdFromPostcode(company.postcode),
      gewestId: company.gewest || null
    };
  }
  return {
    gemeente: norm.location.gemeente || trimStr(company.gemeente) || null,
    postcode: norm.location.postcode || trimStr(company.postcode) || null,
    provincieId: norm.location.provincieId || inferProvincieIdFromPostcode(norm.location.postcode || company.postcode),
    gewestId: norm.location.gewestId || company.gewest || null
  };
}

/**
 * Safe public summary derived from onboarding draft + snapshot display text.
 */
function toPublicCoverage(draft, snapshot) {
  draft = draft || {};
  snapshot = snapshot || {};
  var area = Draft.pickServiceArea(draft.service_area);
  var company = Draft.pickCompany(draft.company);
  var partnerLoc = partnerLocationFromCompany(company);
  var center =
    partnerLoc.gemeente ||
    (snapshot.location && snapshot.location.gemeente) ||
    null;
  var publicText =
    trimStr(area.public_text) ||
    (snapshot.serviceArea && snapshot.serviceArea.publicText) ||
    Draft.suggestPublicText(company, area) ||
    '';
  var mode = area.mode || '';
  var provinces = Array.isArray(area.provinces) ? area.provinces.slice() : [];
  var regions = Array.isArray(area.regions) ? area.regions.slice() : [];
  var radiusKm = area.radius_km != null && isFinite(Number(area.radius_km)) ? Number(area.radius_km) : null;

  var provinceLabels = provinces
    .map(function (id) {
      return labelForEnum(Draft.PROVINCES, id);
    })
    .filter(Boolean);
  var regionLabels = regions
    .map(function (id) {
      return labelForEnum(Draft.GEWESTEN, id);
    })
    .filter(Boolean);

  var configured = !!(publicText || mode);

  return {
    configured: configured,
    mode: mode || null,
    modeLabel: labelForEnum(Draft.AREA_MODES, mode),
    publicText: publicText || null,
    activityLabel: configured ? activityLabel(mode, provinces, regions) : null,
    radiusKm: mode === 'radius' ? radiusKm : null,
    centerGemeente: center,
    centerProvincieId: partnerLoc.provincieId || null,
    centerProvincieLabel: partnerLoc.provincieId
      ? labelForEnum(Draft.PROVINCES, partnerLoc.provincieId) ||
        (provinceById(partnerLoc.provincieId) && provinceById(partnerLoc.provincieId).label) ||
        null
      : null,
    provinces: provinces,
    provinceLabels: provinceLabels,
    regions: regions,
    regionLabels: regionLabels,
    exclusions: trimStr(area.exclusions) || null
  };
}

/**
 * Whether a visitor postcode falls in the partner's configured work area.
 * Reuses search geoFit; for radius mode also treats same-province as covered
 * so "en omgeving" checks match customer expectations (Phase-1 gazetteer gap).
 */
function evaluateCoverage(draft, snapshot, postcode) {
  var summary = toPublicCoverage(draft, snapshot);
  var area = Draft.pickServiceArea(draft && draft.service_area);
  var company = Draft.pickCompany(draft && draft.company);
  var partnerLoc = partnerLocationFromCompany(company);
  area._partnerGemeente =
    partnerLoc.gemeente || (snapshot && snapshot.location && snapshot.location.gemeente) || null;

  var locNorm = normalizeLocation({ postcode: postcode });
  if (!locNorm.ok || !locNorm.location) {
    return {
      ok: false,
      code: 'location_invalid',
      coverage: summary
    };
  }
  var searchLoc = locNorm.location;
  if (!searchLoc.provincieId) {
    searchLoc.provincieId = inferProvincieIdFromPostcode(searchLoc.postcode);
  }
  var coverageFlags = buildCoverageFromDraftArea(area, searchLoc);
  var G = geoFit(searchLoc, coverageFlags);
  var inArea = G > 0;

  if (!inArea && summary.mode === 'radius' && partnerLoc.provincieId && searchLoc.provincieId) {
    if (partnerLoc.provincieId === searchLoc.provincieId) inArea = true;
  }

  if (!inArea && summary.mode === 'provincies' && searchLoc.provincieId) {
    var provs = summary.provinces || [];
    if (provs.indexOf(searchLoc.provincieId) >= 0) {
      inArea = true;
      G = Math.max(G, 0.75);
    }
  }

  if (inArea && G === 0) G = 0.75;

  var message = inArea
    ? '✓ Dit vakbedrijf werkt in jouw regio.'
    : 'Dit vakbedrijf werkt niet in jouw postcodegebied.';

  return {
    ok: true,
    inArea: inArea,
    postcode: searchLoc.postcode,
    gemeente: searchLoc.gemeente || null,
    score: G,
    message: message,
    coverage: summary
  };
}

module.exports = {
  toPublicCoverage: toPublicCoverage,
  evaluateCoverage: evaluateCoverage,
  activityLabel: activityLabel,
  partnerLocationFromCompany: partnerLocationFromCompany,
  inferProvincieIdFromPostcode: inferProvincieIdFromPostcode
};
