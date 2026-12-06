#!/usr/bin/env node
/**
 * Detects the recurring unstyled partner-registration preview.
 * A stylesheet response must be 200 text/css. An HTML body, a missing
 * content type, or a dropped tunnel response fails this check.
 *
 * Local:  npm run test:onboarding-preview-styles
 * Remote: PREVIEW_ORIGIN=https://example.trycloudflare.com npm run test:onboarding-preview-styles
 */
'use strict';

var http = require('http');
var https = require('https');
var assert = require('assert');

var origin = (process.env.PREVIEW_ORIGIN || 'http://127.0.0.1:4182').replace(/\/$/, '');
var pagePath = '/professionals/onboarding?voorbeeld=1';
var requiredCss = [
  '/css/styles.css',
  '/css/partner-lab.css',
  '/css/professionals.css',
  '/css/elyan-onboarding.css'
];

function get(url) {
  return new Promise(function (resolve, reject) {
    var lib = url.indexOf('https:') === 0 ? https : http;
    var req = lib.get(url, { headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } }, function (res) {
      var chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        resolve({
          status: res.statusCode,
          type: String(res.headers['content-type'] || ''),
          body: Buffer.concat(chunks)
        });
      });
    });
    req.setTimeout(20000, function () { req.destroy(new Error('timeout ' + url)); });
    req.on('error', reject);
  });
}

function text(res) {
  return res.body.toString('utf8');
}

(async function () {
  var page = await get(origin + pagePath);
  assert.strictEqual(page.status, 200, origin + pagePath + ' status ' + page.status);
  assert.ok(page.type.indexOf('text/html') === 0, 'page content-type ' + page.type);
  var html = text(page);
  requiredCss.forEach(function (href) {
    assert.ok(html.indexOf('href="' + href + '"') >= 0, 'missing stylesheet link ' + href);
  });
  assert.ok(html.indexOf('<header class="ob-top">') >= 0, 'frozen header');
  assert.ok(html.indexOf('Partnerregistratie') >= 0, 'header label');
  assert.ok(html.indexOf('Uw onderneming.') >= 0 && html.indexOf('Uw expertise.') >= 0 && html.indexOf('Uw profiel.') >= 0, 'approved copy');
  assert.ok(html.indexOf('/assets/photos/elyan-business-exterior.jpg') >= 0, 'approved photo');
  assert.ok(html.indexOf('settleRegistrationScroll') === -1, 'scroll fix stays in the script, not the markup');
  var script = await get(origin + '/js/professionals/onboarding.js?check=' + Date.now());
  assert.strictEqual(script.status, 200, 'onboarding script status ' + script.status);
  assert.ok(script.type.indexOf('javascript') >= 0, 'onboarding script content-type ' + script.type);
  assert.ok(text(script).indexOf('function settleRegistrationScroll') >= 0, 'scroll reset missing');

  for (var i = 0; i < requiredCss.length; i++) {
    var href = requiredCss[i];
    var css = await get(origin + href + '?check=' + Date.now());
    assert.strictEqual(css.status, 200, href + ' status ' + css.status + ' type ' + css.type);
    assert.ok(css.type.indexOf('text/css') === 0, href + ' content-type ' + (css.type || '(missing)'));
    var head = text(css).slice(0, 40).trim();
    assert.ok(head.charAt(0) !== '<', href + ' returned HTML instead of CSS: ' + head);
    assert.ok(css.body.length > 1000, href + ' too small');
  }

  var onboard = text(await get(origin + '/css/elyan-onboarding.css?check=' + Date.now()));
  assert.ok(onboard.indexOf('background: #1c2127;') >= 0, 'frozen header colour');
  assert.ok(onboard.indexOf('fill: #6c7c3b;') >= 0, 'frozen logo colour');

  var photo = await get(origin + '/assets/photos/elyan-business-exterior.jpg?check=' + Date.now());
  assert.strictEqual(photo.status, 200, 'photo status ' + photo.status);
  assert.ok(photo.type.indexOf('image/jpeg') === 0, 'photo content-type ' + photo.type);

  console.log('onboarding preview styles ok ' + origin);
})().catch(function (err) {
  console.error(err && err.stack || err);
  process.exit(1);
});
