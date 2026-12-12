/**
 * ELYAN SortPanel — premium custom sort panel (no native <select>), shared by the homepage
 * discovery section and /vakmannen. Mobile: bottom sheet. Desktop: anchored popover.
 * Options always come from SortRegistry.listOptions(); an empty list renders nothing.
 */
(function (root, factory) {
  'use strict';
  var EV = root.ElyanVakmannen = root.ElyanVakmannen || {};
  EV.SortPanel = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ICON =
    '<svg class="vk-tool-ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v12m0 0-3-3m3 3 3-3M14 17V5m0 0-3 3m3-3 3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHECK =
    '<svg class="vk-sortpanel-check" viewBox="0 0 20 20" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var openBox = null;
  var globalBound = false;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /**
   * @param {{ options: Array<{apiValue:string,label:string}>, value: string, id?: string, btnClass?: string }} cfg
   * @returns {string} '' when there is nothing meaningful to sort
   */
  function html(cfg) {
    var options = (cfg && cfg.options) || [];
    if (options.length < 2) return '';
    var id = cfg.id || 'sortPanel';
    var current = cfg.value || 'relevance';
    var currentLabel = 'Relevantie';
    for (var i = 0; i < options.length; i++) {
      if (options[i].apiValue === current) {
        currentLabel = options[i].label || currentLabel;
        break;
      }
    }
    return (
      '<div class="vk-sortbox" data-sortbox>' +
        '<button type="button" class="' + esc(cfg.btnClass || 'vk-tool-btn vk-sort') + (current !== 'relevance' ? ' is-active' : '') + '"' +
          ' data-sort-open aria-haspopup="dialog" aria-expanded="false" aria-controls="' + esc(id) + '">' +
          '<span class="vk-sort-label">Sorteren op: <strong>' + esc(currentLabel) + '</strong></span>' +
        '</button>' +
        '<div class="vk-sortpanel" id="' + esc(id) + '" role="dialog" aria-modal="true" aria-label="Sorteren" hidden>' +
          '<div class="vk-sortpanel-backdrop" data-sort-close></div>' +
          '<div class="vk-sortpanel-sheet">' +
            '<div class="vk-sortpanel-head">' +
              '<span class="vk-sortpanel-title">Sorteren</span>' +
              '<button type="button" class="vk-sortpanel-x" data-sort-close aria-label="Sluiten">' +
                '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
              '</button>' +
            '</div>' +
            '<ul class="vk-sortpanel-list" role="listbox" aria-label="Sorteren">' +
              options.map(function (o) {
                var on = o.apiValue === current;
                return (
                  '<li role="presentation">' +
                    '<button type="button" role="option" class="vk-sortpanel-opt' + (on ? ' is-selected' : '') + '"' +
                      ' data-sort-value="' + esc(o.apiValue) + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
                      '<span>' + esc(o.label) + '</span>' + (on ? CHECK : '') +
                    '</button>' +
                  '</li>'
                );
              }).join('') +
            '</ul>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function close(box, restoreFocus) {
    if (!box) return;
    var panel = box.querySelector('.vk-sortpanel');
    var btn = box.querySelector('[data-sort-open]');
    if (panel) panel.hidden = true;
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) { try { btn.focus(); } catch (e) { /* ignore */ } }
    }
    box.classList.remove('is-open');
    document.documentElement.classList.remove('vk-sortpanel-lock');
    if (openBox === box) openBox = null;
  }

  function open(box) {
    if (openBox && openBox !== box) close(openBox, false);
    var panel = box.querySelector('.vk-sortpanel');
    var btn = box.querySelector('[data-sort-open]');
    if (!panel) return;
    panel.hidden = false;
    box.classList.add('is-open');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('vk-sortpanel-lock');
    openBox = box;
    var target = panel.querySelector('.vk-sortpanel-opt.is-selected') || panel.querySelector('.vk-sortpanel-opt');
    if (target) { try { target.focus(); } catch (e) { /* ignore */ } }
  }

  function bindGlobal() {
    if (globalBound) return;
    globalBound = true;
    document.addEventListener('keydown', function (e) {
      if (!openBox) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close(openBox, true);
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var opts = Array.prototype.slice.call(openBox.querySelectorAll('.vk-sortpanel-opt'));
        var i = opts.indexOf(document.activeElement);
        var next = e.key === 'ArrowDown' ? i + 1 : i - 1;
        if (next < 0) next = opts.length - 1;
        if (next >= opts.length) next = 0;
        e.preventDefault();
        if (opts[next]) opts[next].focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (openBox && !openBox.contains(e.target)) close(openBox, false);
    });
  }

  /**
   * @param {ParentNode} rootEl
   * @param {(apiValue: string) => void} onSelect
   */
  function bind(rootEl, onSelect) {
    bindGlobal();
    var boxes = (rootEl || document).querySelectorAll('[data-sortbox]');
    Array.prototype.forEach.call(boxes, function (box) {
      if (box.__sortBound) return;
      box.__sortBound = true;
      var btn = box.querySelector('[data-sort-open]');
      if (btn) {
        btn.addEventListener('click', function () {
          if (box.classList.contains('is-open')) close(box, true); else open(box);
        });
      }
      Array.prototype.forEach.call(box.querySelectorAll('[data-sort-close]'), function (el) {
        el.addEventListener('click', function () { close(box, true); });
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-sort-value]'), function (el) {
        el.addEventListener('click', function () {
          var v = el.getAttribute('data-sort-value');
          close(box, true);
          if (typeof onSelect === 'function') onSelect(v);
        });
      });
    });
  }

  function closeAll() { if (openBox) close(openBox, false); }

  return { html: html, bind: bind, closeAll: closeAll };
});
