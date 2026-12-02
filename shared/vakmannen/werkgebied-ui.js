/**
 * ELYAN — Werkgebied map + postcode check UI (profile pages).
 * Session postcode key: elyan_werkgebied_postcode (sessionStorage).
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'elyan_werkgebied_postcode';
  var OLIVE_FILL = 'rgba(63, 74, 50, 0.26)';
  var OLIVE_STROKE = '#3F4A32';
  var mapUid = 0;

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

  function findCenterLocation(center, provinceLabel) {
    var locs = (global.ElyanVakmannen && global.ElyanVakmannen.LOCATIONS) || [];
    var centerName = String(center || '').toLowerCase();
    var prov = String(provinceLabel || '').toLowerCase();
    var exact = null;
    var fallback = null;
    for (var i = 0; i < locs.length; i++) {
      var l = locs[i];
      if (!l || !l.name) continue;
      if (centerName && l.name.toLowerCase() === centerName) {
        exact = l;
        break;
      }
      if (!fallback && prov && String(l.province || '').toLowerCase().indexOf(prov) >= 0) {
        fallback = l;
      }
    }
    return exact || fallback || null;
  }

  /**
   * Neighboring place names from the configured work area:
   * same province (or listed provinces), nearest by postcode to the centre.
   */
  function nearbyLabels(coverage, limit) {
    limit = limit || 4;
    coverage = coverage || {};
    var locs = (global.ElyanVakmannen && global.ElyanVakmannen.LOCATIONS) || [];
    var center = coverage.centerGemeente || '';
    var centerLoc = findCenterLocation(center, coverage.centerProvincieLabel);
    var centerPc = centerLoc ? parseInt(centerLoc.postcode, 10) : NaN;
    var centerName = String(center || '').toLowerCase();

    var allowedProv = {};
    var pl = coverage.provinceLabels || [];
    for (var p = 0; p < pl.length; p++) allowedProv[String(pl[p]).toLowerCase()] = true;
    if (coverage.centerProvincieLabel) {
      allowedProv[String(coverage.centerProvincieLabel).toLowerCase()] = true;
    }
    if (centerLoc && centerLoc.province) {
      allowedProv[String(centerLoc.province).toLowerCase()] = true;
    }

    var mode = coverage.mode || '';
    var scored = [];
    for (var i = 0; i < locs.length; i++) {
      var l = locs[i];
      if (!l || !l.name) continue;
      if (centerName && l.name.toLowerCase() === centerName) continue;
      var provName = String(l.province || '').toLowerCase();
      var okProv = false;
      if (mode === 'heel_belgie' || mode === 'gewest') okProv = true;
      else {
        Object.keys(allowedProv).forEach(function (key) {
          if (key && provName.indexOf(key) >= 0) okProv = true;
          if (key && key.indexOf(provName) >= 0) okProv = true;
        });
        // Brussels Hoofdstedelijk Gewest ↔ brussel
        if (!okProv && allowedProv.brussel && provName.indexOf('brussel') >= 0) okProv = true;
      }
      if (!okProv && Object.keys(allowedProv).length) continue;
      var pc = parseInt(l.postcode, 10);
      var dist = isFinite(centerPc) && isFinite(pc) ? Math.abs(pc - centerPc) : 9999;
      scored.push({ name: l.name, dist: dist, postcode: l.postcode });
    }
    scored.sort(function (a, b) {
      return a.dist - b.dist || a.name.localeCompare(b.name, 'nl');
    });
    var out = [];
    var seen = {};
    for (var j = 0; j < scored.length && out.length < limit; j++) {
      var n = scored[j].name;
      if (seen[n]) continue;
      seen[n] = true;
      out.push(n);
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
    var r = 72;
    if (mode === 'radius' && coverage.radiusKm) {
      r = Math.max(56, Math.min(96, 48 + Number(coverage.radiusKm) * 0.85));
    } else if (mode === 'provincies') {
      r = 88;
    } else if (mode === 'gewest' || mode === 'heel_belgie') {
      r = 102;
    }

    var cx = 160;
    var cy = 108;
    var zoneLabel = esc(zoneCenterLabel(coverage));

    /* Place labels around the dashed circle (mockup-style compass points). */
    var positions = [
      { x: cx - 78, y: cy - 62, anchor: 'middle' },
      { x: cx + 82, y: cy - 54, anchor: 'middle' },
      { x: cx - 88, y: cy + 58, anchor: 'middle' },
      { x: cx + 86, y: cy + 52, anchor: 'middle' }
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
      '<svg class="wg-map-svg" viewBox="0 0 320 220" role="img" aria-label="Schematische kaart van het werkgebied">' +
      '<defs>' +
      '<linearGradient id="' +
      uid +
      'Sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#f7f5ee"/>' +
      '<stop offset="100%" stop-color="#efece3"/>' +
      '</linearGradient>' +
      '<linearGradient id="' +
      uid +
      'Water" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0%" stop-color="#b9c9d6" stop-opacity="0.35"/>' +
      '<stop offset="50%" stop-color="#9eb4c8" stop-opacity="0.7"/>' +
      '<stop offset="100%" stop-color="#b9c9d6" stop-opacity="0.4"/>' +
      '</linearGradient>' +
      '<filter id="' +
      uid +
      'Soft" x="-20%" y="-20%" width="140%" height="140%">' +
      '<feGaussianBlur stdDeviation="1.2"/>' +
      '</filter>' +
      '</defs>' +
      /* Soft terrain base */
      '<rect width="320" height="220" fill="url(#' +
      uid +
      'Sky)"/>' +
      /* Faint terrain patches (fields / parks) — not a grid */
      '<ellipse cx="58" cy="46" rx="54" ry="34" fill="#e4e7d8" opacity="0.55"/>' +
      '<ellipse cx="268" cy="52" rx="48" ry="30" fill="#e2e6d6" opacity="0.5"/>' +
      '<ellipse cx="48" cy="168" rx="46" ry="28" fill="#e6e9dc" opacity="0.45"/>' +
      '<ellipse cx="278" cy="170" rx="42" ry="26" fill="#e3e7d7" opacity="0.45"/>' +
      '<ellipse cx="160" cy="190" rx="90" ry="22" fill="#e8eadf" opacity="0.4"/>' +
      /* Soft hillside contours */
      '<path d="M12 78 C48 62, 86 90, 122 74 S178 58, 214 72 S268 88, 312 70" fill="none" stroke="#d5d2c6" stroke-width="1.1" opacity="0.55"/>' +
      '<path d="M8 128 C44 112, 90 140, 130 124 S190 108, 236 126 S286 142, 316 122" fill="none" stroke="#d5d2c6" stroke-width="1" opacity="0.4"/>' +
      /* Road / route curve */
      '<path d="M-4 156 C36 148, 70 168, 108 158 S168 140, 208 152 S268 172, 324 158" fill="none" stroke="#cfcab9" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>' +
      '<path d="M-4 156 C36 148, 70 168, 108 158 S168 140, 208 152 S268 172, 324 158" fill="none" stroke="#f4f1e8" stroke-width="0.9" stroke-linecap="round" opacity="0.9"/>' +
      /* River */
      '<path d="M-8 178 C42 166, 78 188, 118 176 S176 158, 220 174 S278 196, 328 180" fill="none" stroke="url(#' +
      uid +
      'Water)" stroke-width="7" stroke-linecap="round" filter="url(#' +
      uid +
      'Soft)"/>' +
      '<path d="M-8 178 C42 166, 78 188, 118 176 S176 158, 220 174 S278 196, 328 180" fill="none" stroke="#a8bfd0" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>' +
      /* Active region */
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
      '" stroke-width="1.6" stroke-dasharray="4.5 3.5"/>' +
      '<circle cx="' +
      cx +
      '" cy="' +
      cy +
      '" r="3" fill="#1f211c"/>' +
      '<text x="' +
      cx +
      '" y="' +
      (cy - 10) +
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
