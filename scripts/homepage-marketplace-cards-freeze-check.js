#!/usr/bin/env node
/**
 * Structural lock for frozen homepage marketplace cards (owner design freeze).
 * Premium vertical 4:3 cards — Dec 16, 2026 definitive card concept.
 * Run: npm run test:homepage-marketplace-cards-freeze
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(ROOT, 'css/homepage-marketplace-embed.css'), 'utf8');
var js = fs.readFileSync(path.join(ROOT, 'js/homepage-marketplace-embed.js'), 'utf8');

assert.ok(html.indexOf('id="vakbedrijven-bij-elyan"') >= 0, 'marketplace section present');
assert.ok(html.indexOf('Ontdek top vakbedrijven') >= 0, 'frozen section title');
assert.ok(html.indexOf('hp-mp-kicker') >= 0 && html.indexOf('Vakbedrijven') >= 0, 'section kicker');
assert.ok(html.indexOf('Bekijk alle') >= 0 && html.indexOf('→') >= 0, 'Bekijk alle → text link');
assert.ok(
  html.indexOf('Voorbeeldprofielen · Illustratieve bedrijfsgegevens') < 0,
  'no demo note under section title'
);
assert.ok(html.indexOf('id="hpMpDemoNote"') < 0, 'demo note node removed');
assert.ok(html.indexOf('homepage-marketplace-embed.css') >= 0, 'embed CSS linked');
assert.ok(html.indexOf('homepage-marketplace-embed.js') >= 0, 'embed JS linked');

assert.ok(css.indexOf('#vakbedrijven-bij-elyan .vk-card') >= 0, 'card CSS present');
assert.ok(css.indexOf('--hp-mp-section: #F5F5F4') >= 0, 'white-grey section surface');
assert.ok(html.indexOf('hp-mp-curve-top') >= 0, 'subtle outward curve SVG');
assert.ok(css.indexOf('.hp-mp-curve-top') >= 0, 'curve top styles');
assert.ok(css.indexOf('hp-mp-curve-h') >= 0, 'curve height token');
assert.ok(html.indexOf('hp-mp-lead') >= 0, 'section lead under title');
assert.ok(html.indexOf('Vind een vakbedrijf voor jouw renovatie.') >= 0, 'frozen section lead copy');
assert.ok(css.indexOf('padding-top: 18px') >= 0, 'tight band above section intro');
assert.ok(!/#vakbedrijven-bij-elyan::before\s*\{[\s\S]*?linear-gradient/.test(css), 'no gradient handoff strip');
assert.ok(css.indexOf('clip-path: url(#hpHeroBottomCurve)') < 0, 'no hero clip that squares off on scroll');
assert.ok(css.indexOf('aspect-ratio: 4 / 3') >= 0, '4:3 photo ratio');
assert.ok(css.indexOf('border-radius: 10px') >= 0, 'card radius ~10px (less rounded)');
assert.ok(css.indexOf('padding-bottom: clamp(2.75rem, 5.5vw, 4rem)') >= 0, 'breathing room under carousel into Professionals');
assert.ok(css.indexOf('.hp-mp-fill::after') < 0, 'no mid hairline between marketplace and Professionals');
assert.ok(css.indexOf('border: 1px solid var(--hp-mp-line)') >= 0, 'subtle card border');
assert.ok(css.indexOf('box-shadow: none') >= 0, 'no heavy card shadows');
assert.ok(css.indexOf('scroll-snap-type: x mandatory') >= 0, 'mobile horizontal swipe');
assert.ok(
  css.indexOf('width: 100vw !important') >= 0 &&
    css.indexOf('margin-left: calc(50% - 50vw)') >= 0,
  'carousel scrollport full-bleed to both screen edges'
);
assert.ok(css.indexOf('padding: 0.1rem 0 0.2rem var(--hp-mp-inline-pad)') >= 0, 'title-align padding inside scrollport');
assert.ok(/background:\s*transparent\s*!important/.test(css), 'carousel background transparent');
assert.ok(css.indexOf('.vk-name') >= 0 && css.indexOf('color: #3d3d3d') >= 0, 'company names dark grey not black');
assert.ok(css.indexOf('grid-template-columns: repeat(3, minmax(0, 1fr))') >= 0, 'desktop 3-col grid');
assert.ok(css.indexOf('grid-template-columns: repeat(4, minmax(0, 1fr))') >= 0, 'wide desktop 4-col grid');

assert.ok(css.indexOf('.vk-fav') >= 0, 'favorite heart on photo');
assert.ok(css.indexOf('.vk-card-hit') >= 0, 'full-card hit target');
assert.ok(css.indexOf('.vk-place-on-photo') >= 0, 'location on photo');
assert.ok(css.indexOf('rgba(20, 22, 18, 0.58)') >= 0, 'dark translucent place chip');
assert.ok(/#vakbedrijven-bij-elyan \.vk-demo-chip\s*\{[\s\S]*?display:\s*none\s*!important/.test(css), 'voorbeeld chip hidden');
assert.ok(css.indexOf('.vk-title-row') >= 0, 'name + rating row');
assert.ok(css.indexOf('.vk-trade') >= 0, 'category eyebrow');
assert.ok(css.indexOf('letter-spacing: 0.07em') >= 0, 'category letter-spacing');
assert.ok(css.indexOf('color: #4f5c38') >= 0, 'darker muted olive category');
assert.ok(css.indexOf('.vk-rating-main') >= 0, 'rating main cluster');
assert.ok(css.indexOf('.vk-specs') >= 0, 'middot specialties');
assert.ok(css.indexOf('-webkit-line-clamp: 2') >= 0, 'specialties wrap to two lines');
assert.ok(css.indexOf('width: 44px') >= 0 && css.indexOf('height: 44px') >= 0, 'fav 44px hit target');
assert.ok(css.indexOf('border-left: 2px solid rgba(108, 124, 59, 0.55)') >= 0, 'olive accent rule on price');
assert.ok(css.indexOf('rgba(108, 124, 59, 0.1)') < 0, 'no olive price fill');
assert.ok(js.indexOf('vk-deal-main') < 0, 'no split price main markup');
assert.ok(css.indexOf('.vk-avail') >= 0, 'subtle availability');
assert.ok(css.indexOf('.vk-body-foot') >= 0, 'price + profile foot');
assert.ok(css.indexOf('.vk-deal-price') >= 0, 'price range');
assert.ok(
  css.indexOf('font-family: var(--font-display, Inter, sans-serif)') >= 0 &&
    css.indexOf('font-variant-numeric: lining-nums tabular-nums') >= 0,
  'price figures use display font as one unit'
);
assert.ok(css.indexOf('.vk-profile-link') >= 0, 'Bekijk profiel link');
assert.ok(css.indexOf('color: #3D4832') >= 0, 'olive profile link');
assert.ok(css.indexOf('border-top: 1px solid var(--hp-mp-line)') >= 0, 'foot hairline');
assert.ok(js.indexOf('vk-deal-label') >= 0 && js.indexOf('vk-deal-price') >= 0, 'price label + range markup');

/* Mobile: no list/photo nav clutter; desktop photo nav present */
assert.ok(/#vakbedrijven-bij-elyan \.vk-media-nav\s*\{[\s\S]*?display:\s*none/.test(css), 'photo nav hidden by default (mobile)');
assert.ok(css.indexOf('@media (min-width: 768px)') >= 0, 'desktop breakpoint');

/* Removed chrome */
assert.ok(
  /#vakbedrijven-bij-elyan \.vk-card\s*\{[\s\S]*?box-shadow:\s*none/.test(css),
  'no card glow/shadow'
);
assert.ok(css.indexOf('rgba(61, 72, 50, 0.48)') < 0, 'no olive left glow pseudo');
assert.ok(css.indexOf('0 7px 18px -3px rgba(61, 72, 50') < 0, 'no olive bottom glow');
assert.ok(css.indexOf('grid-template-columns: 34%') < 0, 'no 34/66 media split');
assert.ok(css.indexOf('background: #3D4928') < 0, 'no dark olive CTA button');

assert.ok(js.indexOf('ElyanHomepageMarketplaceEmbed') >= 0, 'embed API present');
assert.ok(js.indexOf('Bekijk profiel') >= 0, 'profile link copy');
assert.ok(js.indexOf('Naar profiel') < 0, 'no Naar profiel CTA');
assert.ok(js.indexOf('/vakbedrijf-demo') >= 0, 'demo profile path');
assert.ok(js.indexOf('Noord Dakatelier') >= 0, 'card 1 name');
assert.ok(js.indexOf('placeOnPhotoHtml') >= 0, 'place on photo helper');
assert.ok(js.indexOf("lucide('map-pin')") >= 0, 'place uses map-pin');
assert.ok(js.indexOf('vk-demo-chip') < 0, 'no voorbeeld chip markup');
assert.ok(js.indexOf('Voorbeeld</span>') < 0, 'no Voorbeeld label copy');
assert.ok(js.indexOf('vk-title-row') >= 0, 'title row markup');
assert.ok(js.indexOf('categoryHtml') >= 0, 'category helper');
assert.ok(js.indexOf('vk-trade') >= 0, 'category markup');
assert.ok(js.indexOf('vk-rating-main') >= 0, 'rating main markup');
assert.ok(js.indexOf('vk-body-foot') >= 0, 'foot markup');
assert.ok(js.indexOf('priceHtml') >= 0, 'price helper');
assert.ok(js.indexOf('Prijs op aanvraag') >= 0, 'ask-price copy');
assert.ok(js.indexOf('PRICE_BASIS') >= 0 || js.indexOf('geen gegarandeerde eindprijs') >= 0, 'price basis accessibility');
assert.ok(js.indexOf('favoriteHtml(card.slug)') >= 0, 'favorite rendered on card');
assert.ok(js.indexOf('vk-card-hit') >= 0, 'card hit markup');
assert.ok(js.indexOf('vk-deal-price') >= 0, 'price markup');
assert.ok(js.indexOf('slice(0, 3)') >= 0, 'max three specialties');
assert.ok(js.indexOf('verifiedBadgeHtml(card.verified)') >= 0, 'verify badge on cards');
assert.ok(js.indexOf('isVerifiedFlag') >= 0, 'verify flag helper');
assert.ok(css.indexOf('.vk-verified') >= 0, 'verified icon styles');
assert.ok(js.indexOf('return true') >= 0, 'default verified for marketplace supply');
assert.ok(js.indexOf('Geverifieerd vakbedrijf') >= 0, 'verified title');
assert.ok(js.indexOf('bindListNav') >= 0, 'list carousel nav helper');
assert.ok(js.indexOf('availInfo') >= 0, 'availability always resolved');
assert.ok(js.indexOf("tone: 'muted'") >= 0, 'grey availability tone');
assert.ok(js.indexOf("tone: 'open'") >= 0, 'green availability tone');
assert.ok(js.indexOf('Beschikbaarheid onbekend') >= 0, 'unknown availability label');
assert.ok(js.indexOf('Momenteel volzet') >= 0, 'full availability label');
assert.ok(js.indexOf('Op aanvraag') >= 0, 'ask availability label');
assert.ok(css.indexOf('.vk-avail.is-open') >= 0, 'open avail style');
assert.ok(css.indexOf('.vk-avail.is-ask') >= 0, 'ask avail style');
assert.ok(css.indexOf('.vk-avail.is-full') >= 0, 'full avail style');
assert.ok(css.indexOf('.vk-avail.is-unknown') >= 0, 'unknown avail style');
assert.ok(js.indexOf('toLowerCase()') >= 0, 'month names lowercase');

// The owner approved this mobile-only refinement on Dec 29. All original
// structural, functional and desktop checks above remain active.
var mobileRefinement = css.slice(css.indexOf('/* Owner-approved mobile marketplace refinement'));
assert.ok(mobileRefinement.includes('@media(max-width:767px)'), 'mobile-only refinement');
assert.ok(mobileRefinement.includes('font-family: Montserrat, Inter, sans-serif'), 'approved typeface');
assert.ok(/#vakbedrijven-bij-elyan \.vk-card\s*\{\s*border-radius:\s*0;/.test(mobileRefinement), 'square mobile card');
assert.ok(!mobileRefinement.includes('.hp-hero'), 'no changes to protected hero');
assert.ok(html.includes('homepage-marketplace-embed.css?v=hp-mp-montserrat-20261229'), 'new marketplace cache version');

console.log('OK  homepage-marketplace-cards-freeze-check: protected card markers intact');
