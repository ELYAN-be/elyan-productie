/**
 * ELYAN — Werkgebied map + postcode check UI (profile pages).
 * Session postcode key: elyan_werkgebied_postcode (sessionStorage).
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'elyan_werkgebied_postcode';
  /* Light transparent olive — match mockup, not a heavy grey disc */
  var OLIVE_FILL = 'rgba(124, 136, 99, 0.28)';
  var OLIVE_STROKE = '#5a6748';
  var mapUid = 0;

  /** Districts / boroughs that should not appear as “omgeving” towns for that city. */
  var CITY_DISTRICTS = {
    antwerpen: ['berchem', 'borgerhout', 'deurne', 'wilrijk', 'merksem', 'hoboken', 'ekeren'],
    gent: ['sint-amandsberg', 'ledeberg'],
    brussel: [
      'schaerbeek',
      'ixelles',
      'anderlecht',
      'uccle',
      'molenbeek-saint-jean',
      'etterbeek',
      'woluwe-saint-lambert',
      'woluwe-saint-pierre',
      'forest',
      'jette'
    ],
    leuven: ['heverlee', 'kessel-lo'],
    brugge: ['assebroek']
  };

  /**
   * Preferred surrounding municipalities at local “en omgeving” scale.
   * Used when postcode distance alone would mix city districts with far towns.
   */
  var CITY_RING = {
    antwerpen: ['mortsel', 'edegem', 'kontich', 'hove', 'boechout', 'schoten', 'boom', 'lier'],
    mechelen: ['willebroek', 'sint-katelijne-waver', 'bonheiden', 'zemst', 'boom', 'rumst', 'niel'],
    gent: ['destelbergen', 'evergem', 'merelbeke', 'deinze', 'lochristi', 'wetteren'],
    brugge: ['oostkamp', 'zedelgem', 'damme', 'jabbeke'],
    leuven: ['herent', 'bertem', 'oud-heverlee', 'lubbeek', 'haacht'],
    hasselt: ['genk', 'diepenbeek', 'zonhoven', 'wellen'],
    kortrijk: ['waregem', 'menen', 'wevelgem', 'harelbeke']
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readSessionPostcode() {
    try {
      var v = sessionStorage.getItem(STORAGE_KEY) || '';
      v = String(v).replace(/\D/g, '').slice(0, 4);
      return v.length === 4 ? v : '';
    } catch (e) {
      return '';
    }
  }

  function writeSessionPostcode(code) {
    try {
      code = String(code || '').replace(/\D/g, '').slice(0, 4);
      if (code.length === 4) sessionStorage.setItem(STORAGE_KEY, code);
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* private mode */ }
  }

  function normName(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function findCenterLocation(center, provinceLabel) {
    var locs = (global.ElyanVakmannen && global.ElyanVakmannen.LOCATIONS) || [];
    var centerName = normName(center);
    var prov = String(provinceLabel || '').toLowerCase();
    var exact = null;
    var fallback = null;
    for (var i = 0; i < locs.length; i++) {
      var l = locs[i];
      if (!l || !l.name) continue;
      if (centerName && normName(l.name) === centerName) {
        exact = l;
        break;
      }
      if (!fallback && prov && String(l.province || '').toLowerCase().indexOf(prov) >= 0) {
        fallback = l;
      }
    }
    return exact || fallback || null;
  }

  function isDistrictOfCenter(placeName, centerName) {
    var key = normName(centerName);
    var districts = CITY_DISTRICTS[key];
    if (!districts) return false;
    var n = normName(placeName);
    for (var i = 0; i < districts.length; i++) {
      if (n === districts[i]) return true;
    }
    return false;
  }

  function locationByNormName(name) {
    var locs = (global.ElyanVakmannen && global.ElyanVakmannen.LOCATIONS) || [];
    var key = normName(name);
    for (var i = 0; i < locs.length; i++) {
      if (locs[i] && normName(locs[i].name) === key) return locs[i];
    }
    return null;
  }

  /**
   * Neighboring place names at local “omgeving” scale for the configured centre.
   * Prefer curated local ring when available; otherwise nearest same-province
   * municipalities by postcode (excluding city districts and distant towns).
   */
  function nearbyLabels(coverage, limit) {
    limit = limit || 4;
    coverage = coverage || {};
    var locs = (global.ElyanVakmannen && global.ElyanVakmannen.LOCATIONS) || [];
    var center = coverage.centerGemeente || '';
    var centerLoc = findCenterLocation(center, coverage.centerProvincieLabel);
    var centerPc = centerLoc ? parseInt(centerLoc.postcode, 10) : NaN;
    var centerName = String(center || '');
    var radiusKm = coverage.radiusKm != null ? Number(coverage.radiusKm) : 30;
    if (!isFinite(radiusKm) || radiusKm < 5) radiusKm = 30;

    var out = [];
    var seen = {};
    var ring = CITY_RING[normName(centerName)];
    if (ring && ring.length) {
      for (var r = 0; r < ring.length && out.length < limit; r++) {
        var hit = locationByNormName(ring[r]);
        if (!hit || seen[hit.name]) continue;
        seen[hit.name] = true;
        out.push(hit.name);
      }
      if (out.length >= limit) return out;
    }

    var minDist = 15;
    var maxDist = Math.max(280, Math.min(850, Math.round(radiusKm * 22)));
    var homeProv = '';
    if (centerLoc && centerLoc.province) homeProv = String(centerLoc.province).toLowerCase();
    else if (coverage.centerProvincieLabel) homeProv = String(coverage.centerProvincieLabel).toLowerCase();

    var allowedExtra = {};
    (coverage.provinceLabels || []).forEach(function (lab) {
      allowedExtra[String(lab).toLowerCase()] = true;
    });

    var scored = [];
    for (var i = 0; i < locs.length; i++) {
      var l = locs[i];
      if (!l || !l.name) continue;
      if (normName(l.name) === normName(centerName)) continue;
      if (isDistrictOfCenter(l.name, centerName)) continue;
      if (seen[l.name]) continue;

      var provName = String(l.province || '').toLowerCase();
      var sameProv =
        (homeProv && provName.indexOf(homeProv) >= 0) ||
        (homeProv && homeProv.indexOf(provName) >= 0) ||
        allowedExtra[provName];
      if (!sameProv && coverage.mode !== 'heel_belgie' && coverage.mode !== 'gewest') continue;

      var pc = parseInt(l.postcode, 10);
      var dist = isFinite(centerPc) && isFinite(pc) ? Math.abs(pc - centerPc) : 9999;
      if (isFinite(centerPc) && (dist < minDist || dist > maxDist)) continue;
      scored.push({ name: l.name, dist: dist });
    }

    scored.sort(function (a, b) {
      return a.dist - b.dist || a.name.localeCompare(b.name, 'nl');
    });
    for (var j = 0; j < scored.length && out.length < limit; j++) {
      if (seen[scored[j].name]) continue;
      seen[scored[j].name] = true;
      out.push(scored[j].name);
    }
    return out;
  }

  function zoneCenterLabel(coverage) {
    var mode = coverage.mode || '';
    if (mode === 'heel_belgie') return 'België';
    if (mode === 'gewest' && coverage.regionLabels && coverage.regionLabels[0]) {
      return coverage.regionLabels[0];
    }
    if (mode === 'provincies' && coverage.provinceLabels && coverage.provinceLabels.length === 1) {
      return coverage.provinceLabels[0];
    }
    return coverage.centerGemeente || 'Regio';
  }

  function mapSvg(coverage) {
    coverage = coverage || {};
    var mode = coverage.mode || '';
    var uid = 'wg' + ++mapUid;
    var nearby = nearbyLabels(coverage, 4);
    /* Smaller dashed circle like the mockup */
    var r = 58;
    if (mode === 'radius' && coverage.radiusKm) {
      r = Math.max(48, Math.min(68, 42 + Number(coverage.radiusKm) * 0.55));
    } else if (mode === 'provincies') {
      r = 64;
    } else if (mode === 'gewest' || mode === 'heel_belgie') {
      r = 72;
    }

    var cx = 160;
    var cy = 102;
    var zoneLabel = esc(zoneCenterLabel(coverage));

    /* Four muted labels around the circle — mockup compass placement */
    var positions = [
      { x: cx - 92, y: cy - 8, anchor: 'end' },
      { x: cx + 28, y: cy - 58, anchor: 'start' },
      { x: cx + 72, y: cy + 8, anchor: 'start' },
      { x: cx - 18, y: cy + 72, anchor: 'end' }
    ];
    var labels = '';
    nearby.forEach(function (name, i) {
      var p = positions[i];
      if (!p) return;
      labels +=
        '<text x="' +
        p.x +
        '" y="' +
        p.y +
        '" text-anchor="' +
        p.anchor +
        '" class="wg-map-town">' +
        esc(name) +
        '</text>';
    });

    return (
      '<svg class="wg-map-svg" viewBox="0 0 320 200" role="img" aria-label="Schematische kaart van het werkgebied">' +
      '<defs>' +
      '<pattern id="' +
      uid +
      'Grid" width="18" height="18" patternUnits="userSpaceOnUse">' +
      '<path d="M18 0H0V18" fill="none" stroke="#d8d5cb" stroke-width="0.8"/>' +
      '</pattern>' +
      '</defs>' +
      /* Warm beige field + light square grid (keep grid; no terrain blobs) */
      '<rect width="320" height="200" fill="#f3f0e6"/>' +
      '<rect width="320" height="200" fill="url(#' +
      uid +
      'Grid)"/>' +
      /* One smooth blue river/road band across the lower third */
      '<path d="M-10 152 C48 138, 96 168, 148 152 S220 128, 268 148 S310 168, 330 156" fill="none" stroke="#9eb6c9" stroke-width="10" stroke-linecap="round" opacity="0.55"/>' +
      '<path d="M-10 152 C48 138, 96 168, 148 152 S220 128, 268 148 S310 168, 330 156" fill="none" stroke="#b7c9d8" stroke-width="5" stroke-linecap="round" opacity="0.85"/>' +
      /* Active region — smaller light olive dashed circle */
      '<circle cx="' +
      cx +
      '" cy="' +
      cy +
      '" r="' +
      r +
      '" fill="' +
      OLIVE_FILL +
      '" stroke="' +
      OLIVE_STROKE +
      '" stroke-width="1.5" stroke-dasharray="4 3.5"/>' +
      '<circle cx="' +
      cx +
      '" cy="' +
      cy +
      '" r="2.6" fill="#1f211c"/>' +
      '<text x="' +
      cx +
      '" y="' +
      (cy - 8) +
      '" text-anchor="middle" class="wg-map-center">' +
      zoneLabel +
      '</text>' +
      labels +
      '</svg>'
    );
  }

  function sectionHtml(opts) {
    opts = opts || {};
    var coverage = opts.coverage || {};
    var idPrefix = opts.idPrefix || 'wg';
    var title = opts.title || 'Werkgebied';
    var region = coverage.publicText || 'Werkgebied niet opgegeven';
    var activity = coverage.activityLabel || 'Regionaal actief vakbedrijf';
    var saved = readSessionPostcode();
    var configured = coverage.configured !== false && !!(coverage.mode || coverage.publicText);
    var pin =
      '<svg class="wg-pin" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path fill="currentColor" d="M12 2c-3.3 0-6 2.6-6 5.8 0 4.3 6 11.4 6 11.4s6-7.1 6-11.4C18 4.6 15.3 2 12 2zm0 8.2a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8z"/>' +
      '</svg>';

    var sectionClass = opts.sectionClass || 'lab-section wg-section';

    if (!configured) {
      return (
        '<section class="' +
        esc(sectionClass) +
        '" id="' +
        esc(opts.sectionId || idPrefix + 'Area') +
        '" aria-labelledby="' +
        esc(idPrefix + 'Title') +
        '">' +
        '<div class="wg-card">' +
        '<h2 class="wg-title" id="' +
        esc(idPrefix + 'Title') +
        '">' +
        esc(title) +
        '</h2>' +
        '<p class="wg-muted">Dit vakbedrijf heeft nog geen publiek werkgebied ingesteld.</p>' +
        '</div></section>'
      );
    }

    return (
      '<section class="' +
      esc(sectionClass) +
      '" id="' +
      esc(opts.sectionId || idPrefix + 'Area') +
      '" aria-labelledby="' +
      esc(idPrefix + 'Title') +
      '" data-wg-root="1" data-wg-slug="' +
      esc(opts.slug || '') +
      '">' +
      '<div class="wg-card">' +
      '<h2 class="wg-title" id="' +
      esc(idPrefix + 'Title') +
      '">' +
      esc(title) +
      '</h2>' +
      '<div class="wg-region">' +
      pin +
      '<div class="wg-region-copy">' +
      '<p class="wg-region-name">' +
      esc(region) +
      '</p>' +
      '<p class="wg-region-meta">' +
      esc(activity) +
      '</p>' +
      '</div></div>' +
      '<div class="wg-map">' +
      mapSvg(coverage) +
      '<p class="wg-map-note">Schematische kaart op basis van het ingestelde werkgebied.</p>' +
      '</div>' +
      '<form class="wg-form" id="' +
      esc(idPrefix + 'Form') +
      '" novalidate>' +
      '<p class="wg-question">Werkt dit vakbedrijf bij jou?</p>' +
      '<label class="wg-sr" for="' +
      esc(idPrefix + 'Postcode') +
      '">Jouw postcode</label>' +
      '<div class="wg-row">' +
      '<input id="' +
      esc(idPrefix + 'Postcode') +
      '" class="wg-input" name="postcode" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="4" pattern="[0-9]{4}" placeholder="Jouw postcode" value="' +
      esc(saved) +
      '" required>' +
      '<button type="submit" class="wg-check">Controleer</button>' +
      '</div>' +
      '<p class="wg-result" id="' +
      esc(idPrefix + 'Result') +
      '" role="status" aria-live="polite" hidden></p>' +
      '</form>' +
      '</div></section>'
    );
  }

  function showResult(el, ok, text) {
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.classList.toggle('is-ok', !!ok);
    el.classList.toggle('is-no', !ok);
  }

  function bind(root, opts) {
    opts = opts || {};
    if (!root) return;
    var form = root.querySelector('.wg-form');
    var input = root.querySelector('.wg-input');
    var result = root.querySelector('.wg-result');
    if (!form || !input) return;
    if (form.getAttribute('data-wg-bound') === '1') return;
    form.setAttribute('data-wg-bound', '1');

    var slug = opts.slug || root.getAttribute('data-wg-slug') || '';
    var localCoverage = opts.coverage || null;
    var checkUrl =
      opts.checkUrl ||
      (slug ? '/api/public/v1/professionals/' + encodeURIComponent(slug) + '/coverage' : null);

    var saved = readSessionPostcode();
    if (saved && !input.value) input.value = saved;

    input.addEventListener('input', function () {
      input.value = String(input.value || '').replace(/\D/g, '').slice(0, 4);
      writeSessionPostcode(input.value);
      if (result && !result.hidden) {
        result.hidden = true;
        result.classList.remove('is-ok', 'is-no');
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = String(input.value || '').replace(/\D/g, '').slice(0, 4);
      input.value = code;
      writeSessionPostcode(code);
      if (code.length !== 4) {
        showResult(result, false, 'Vul een geldige Belgische postcode in (4 cijfers).');
        return;
      }

      if (checkUrl) {
        form.classList.add('is-loading');
        fetch(checkUrl + '?postcode=' + encodeURIComponent(code), {
          headers: { Accept: 'application/json' }
        })
          .then(function (r) {
            return r.json().then(function (body) {
              return { okHttp: r.ok, body: body };
            });
          })
          .then(function (pack) {
            form.classList.remove('is-loading');
            var body = pack.body || {};
            if (!pack.okHttp || !body.ok) {
              showResult(result, false, (body && body.message) || 'Controle mislukt. Probeer opnieuw.');
              return;
            }
            showResult(result, !!body.inArea, body.message || (body.inArea ? '✓ In werkgebied.' : 'Buiten werkgebied.'));
          })
          .catch(function () {
            form.classList.remove('is-loading');
            if (localCoverage && typeof opts.localCheck === 'function') {
              var local = opts.localCheck(code, localCoverage);
              showResult(result, !!local.inArea, local.message);
              return;
            }
            showResult(result, false, 'Controle tijdelijk niet beschikbaar.');
          });
        return;
      }

      if (typeof opts.localCheck === 'function') {
        var local = opts.localCheck(code, localCoverage);
        showResult(result, !!local.inArea, local.message);
        return;
      }
      showResult(result, false, 'Controle niet beschikbaar voor dit profiel.');
    });
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    readSessionPostcode: readSessionPostcode,
    writeSessionPostcode: writeSessionPostcode,
    nearbyLabels: nearbyLabels,
    sectionHtml: sectionHtml,
    mapSvg: mapSvg,
    bind: bind
  };

  global.ElyanWerkgebiedUi = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : global);
