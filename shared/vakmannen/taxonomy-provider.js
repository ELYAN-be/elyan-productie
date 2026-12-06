/**
 * ELYAN TaxonomyProvider — shared adapter over Category Intelligence.
 *
 * Single read path for category/service catalogues used by search.
 * Does NOT define a second catalogue. Does NOT invent id mappings.
 *
 * Browser + Node. No DOM / window APIs.
 *
 * @typedef {{ id: string, label: string, plural?: string }} TaxonomyCategory
 * @typedef {{ id: string, label: string, sharedId?: string|null, unitHint?: string|null }} TaxonomyService
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./intelligence'));
  } else {
    var EV = root.ElyanVakmannen = root.ElyanVakmannen || {};
    EV.TaxonomyProvider = factory(EV.Intelligence);
  }
})(typeof self !== 'undefined' ? self : this, function (Intelligence) {
  'use strict';

  function engine() {
    if (!Intelligence || !Intelligence.PartnerOnboardingEngine) {
      throw new Error('TaxonomyProvider: Category Intelligence unavailable');
    }
    return Intelligence.PartnerOnboardingEngine;
  }

  /**
   * @returns {TaxonomyCategory[]}
   */
  function listCategories() {
    return engine().listCategories().map(function (c) {
      return { id: c.id, label: c.label, plural: c.plural };
    });
  }

  /**
   * @param {string} categoryId
   * @returns {TaxonomyCategory|null}
   */
  function getCategory(categoryId) {
    var id = String(categoryId || '').trim();
    if (!id) return null;
    var c = engine().getCategory(id);
    if (!c) return null;
    return { id: c.id, label: c.label, plural: c.plural };
  }

  /**
   * @param {string} categoryId
   * @returns {boolean}
   */
  function isCategoryId(categoryId) {
    return !!getCategory(categoryId);
  }

  /**
   * Services for a category (CI service ids — stable).
   * @param {string} categoryId
   * @returns {TaxonomyService[]}
   */
  function listServices(categoryId) {
    if (!isCategoryId(categoryId)) return [];
    return engine()
      .getServices(categoryId)
      .map(function (s) {
        return {
          id: s.id,
          label: s.label,
          sharedId: s.sharedId || null,
          unitHint: s.unitHint || null
        };
      });
  }

  /**
   * @param {string} categoryId
   * @param {string} serviceId
   * @returns {TaxonomyService|null}
   */
  function getService(categoryId, serviceId) {
    var sid = String(serviceId || '').trim();
    if (!sid || !isCategoryId(categoryId)) return null;
    var list = listServices(categoryId);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === sid) return list[i];
    }
    return null;
  }

  /**
   * @param {string} categoryId
   * @param {string} serviceId
   * @returns {boolean}
   */
  function isServiceId(categoryId, serviceId) {
    return !!getService(categoryId, serviceId);
  }

  /**
   * Known inconsistencies (documented, not auto-mapped):
   * - marketplace-ui.js maintains a parallel CATEGORY_IDS list (must stay in sync manually).
   * - categories.js uses research "subtypes"; CI uses "services" — search must use CI ids.
   * - SHARED_SERVICES sharedId (e.g. roof_insulation) is NOT a search dienst id;
   *   partners select per-category service ids (e.g. dakwerken:isolatie).
   *
   * @returns {{ code: string, detail: string }[]}
   */
  function documentedInconsistencies() {
    return [
      {
        code: 'parallel_category_list',
        detail:
          'shared/vakmannen/marketplace-ui.js CATEGORY_IDS duplicates CI category ids for freeze labels/SEO; TaxonomyProvider is authoritative for search validation.'
      },
      {
        code: 'categories_js_subtypes',
        detail:
          'shared/vakmannen/categories.js subtypes are research/onboarding extras — not the search dienst id space.'
      },
      {
        code: 'shared_service_ids',
        detail:
          'Intelligence SHARED_SERVICES.*.id (e.g. roof_insulation) differs from per-category service ids (e.g. isolatie under dakwerken). Search uses per-category service ids only.'
      }
    ];
  }

  return {
    listCategories: listCategories,
    getCategory: getCategory,
    isCategoryId: isCategoryId,
    listServices: listServices,
    getService: getService,
    isServiceId: isServiceId,
    documentedInconsistencies: documentedInconsistencies
  };
});
