/**
 * ELYAN — Werkgebied map + postcode check UI (profile pages).
 * Session postcode key: elyan_werkgebied_postcode (sessionStorage).
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'elyan_werkgebied_postcode';
  var OLIVE_FILL = 'rgba(63, 74, 50, 0.22)';
  var OLIVE_STROKE = '#3F4A32';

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

  function nearbyLabels(center, provinceLabel, limit) {
    limit = limit || 4;
    var locs = (global.ElyanVakmannen && global.ElyanVakmannen.LOCATIONS) || [];
    var centerName = String(center || '').toLowerCase();
    var prov = String(provinceLabel || '').toLowerCase();
    var out = [];
    for (var i = 0; i < locs.length && out.length < limit; i++) {
      var l = locs[i];
      if (!l || !l.name) continue;
      if (centerName && l.name.toLowerCase() === centerName) continue;
      if (prov && String(l.province || '').toLowerCase().indexOf(prov) < 0) continue;
      out.push(l.name);
    }
    return out;
  }

  function mapSvg(coverage) {
    coverage = coverage || {};
    var mode = coverage.mode || '';
    var center = coverage.centerGemeente || 'Regio';
    var nearby = nearbyLabels(center, coverage.centerProvincieLabel || (coverage.provinceLabels && coverage.provinceLabels[0]), 4);
    var r = 78;
    if (mode === 'radius' && coverage.radiusKm) {
      r = Math.max(52, Math.min(110, 40 + Number(coverage.radiusKm) * 1.1));
    } else if (mode === 'provincies') {
      r = 100;
    } else if (mode === 'gewest' || mode === 'heel_belgie') {
      r = 118;
    }

    var labels = '';
    var positions = [
      { x: 70, y: 48 },
      { x: 250, y: 56 },
      { x: 62, y: 168 },
      { x: 248, y: 160 }
    ];
    nearby.forEach(function (name, i) {
      var p = positions[i];
      if (!p) return;
      labels +=
        '<text x="' +
        p.x +
        '" y="' +
        p.y +
        '" class="wg-map-town">' +
        esc(name) +
        '</text>';
    });

    var zoneLabel = esc(center);
    if (mode === 'heel_belgie') zoneLabel = 'België';
    else if (mode === 'gewest' && coverage.regionLabels && coverage.regionLabels[0]) {
      zoneLabel = esc(coverage.regionLabels[0]);
    } else if (mode === 'provincies' && coverage.provinceLabels && coverage.provinceLabels.length === 1) {
      zoneLabel = esc(coverage.provinceLabels[0]);
    }

    return (
      '<svg class="wg-map-svg" viewBox="0 0 320 200" role="img" aria-label="Schematische kaart van het werkgebied">' +
      '<defs>' +
      '<pattern id="wgGrid" width="16" height="16" patternUnits="userSpaceOnUse">' +
      '<path d="M16 0H0V16" fill="none" stroke="#d9d6cc" stroke-width="0.75"/>' +
      '</pattern>' +
      '</defs>' +
      '<rect width="320" height="200" fill="#f4f2ea"/>' +
      '<rect width="320" height="200" fill="url(#wgGrid)" opacity="0.7"/>' +
      '<path d="M0 148 C40 132, 80 158, 120 146 S200 128, 240 150 S290 170, 320 158 L320 200 L0 200 Z" fill="#c5d4e0" opacity="0.55"/>' +
      '<circle cx="160" cy="100" r="' +
      r +
      '" fill="' +
      OLIVE_FILL +
      '" stroke="' +
      OLIVE_STROKE +
      '" stroke-width="1.75" stroke-dasharray="5 4"/>' +
      '<circle cx="160" cy="100" r="3.2" fill="#1f211c"/>' +
      '<text x="160" y="92" text-anchor="middle" class="wg-map-center">' +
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
        '<h2 class="wg-title" id="' +
        esc(idPrefix + 'Title') +
        '">' +
        esc(title) +
        '</h2>' +
        '<p class="wg-muted">Dit vakbedrijf heeft nog geen publiek werkgebied ingesteld.</p>' +
        '</section>'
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
      '<div class="wg-map" aria-hidden="false">' +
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
      '</section>'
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
    sectionHtml: sectionHtml,
    mapSvg: mapSvg,
    bind: bind
  };

  global.ElyanWerkgebiedUi = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : global);
