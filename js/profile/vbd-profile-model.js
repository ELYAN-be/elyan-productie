/**
 * ELYAN contractor public profile — modular data contract (v1).
 * Demo + live snapshots normalize into this shape. Empty optional sections stay hidden.
 */
(function (global) {
  'use strict';

  var FACILITY_CATALOG = [
    { id: 'free_quote', label: 'Gratis offerte' },
    { id: 'non_binding_quote', label: 'Vrijblijvende offerte' },
    { id: 'free_visit', label: 'Gratis plaatsbezoek' },
    { id: 'own_staff', label: 'Eigen personeel' },
    { id: 'subcontractors', label: 'Werkt met onderaannemers' },
    { id: 'showroom', label: 'Showroom' },
    { id: 'premium_guidance', label: 'Premiebegeleiding' },
    { id: 'financing', label: 'Financieringsmogelijkheden' },
    { id: 'aftercare', label: 'Dienst na verkoop' },
    { id: 'maintenance', label: 'Onderhoudsservice' },
    { id: 'urgent', label: 'Dringende interventies' },
    { id: 'fixed_contact', label: 'Vast aanspreekpunt' },
    { id: 'total_renovation', label: 'Totaalrenovaties' },
    { id: 'waste', label: 'Afvalverwerking' },
    { id: 'multilingual', label: 'Meertalige dienstverlening' },
    { id: 'residential', label: 'Particuliere projecten' },
    { id: 'business', label: 'Zakelijke projecten' }
  ];

  var AVAIL_STATUS = {
    immediate: { id: 'immediate', label: 'Direct beschikbaar' },
    limited: { id: 'limited', label: 'Beperkt beschikbaar' },
    from_date: { id: 'from_date', label: 'Beschikbaar vanaf' },
    full: { id: 'full', label: 'Momenteel volzet' },
    on_request: { id: 'on_request', label: 'Beschikbaarheid op aanvraag' }
  };

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function str(v) { return v == null ? '' : String(v).trim(); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function truthyList(list) {
    return arr(list).filter(function (x) { return x != null && str(x) !== ''; });
  }

  function normalizeFacilities(raw) {
    var ids = {};
    arr(raw).forEach(function (item) {
      if (typeof item === 'string') ids[item] = true;
      else if (isObj(item) && item.id) ids[item.id] = item.enabled !== false;
    });
    return FACILITY_CATALOG.filter(function (f) { return ids[f.id]; }).map(function (f) {
      return { id: f.id, label: f.label };
    });
  }

  function normalizeCategories(raw, fallbackLabel) {
    var out = [];
    arr(raw).forEach(function (c) {
      if (typeof c === 'string') out.push({ id: c, label: c });
      else if (isObj(c) && (c.label || c.id)) out.push({ id: str(c.id || c.label), label: str(c.label || c.id) });
    });
    if (!out.length && fallbackLabel) out.push({ id: 'primary', label: fallbackLabel });
    return out;
  }

  function normalizeServices(raw) {
    return arr(raw).map(function (s, i) {
      if (!isObj(s)) return null;
      var label = str(s.label || s.work || s.name);
      return {
        id: str(s.id) || ('svc-' + i),
        categoryId: str(s.categoryId || s.category || ''),
        label: label,
        /* legacy demo script keys */
        work: label,
        name: label,
        text: str(s.description || s.text),
        description: str(s.description || s.text),
        features: truthyList(s.features),
        photos: arr(s.photos),
        price: s.price != null ? s.price : true,
        availability: s.availability || null,
        areaNote: str(s.areaNote || '')
      };
    }).filter(function (s) { return s && s.label; });
  }

  function rateConditions(r) {
    var bits = [];
    if (r.materialsIncluded === true && r.installIncluded === true) bits.push('Incl. materiaal en plaatsing');
    else {
      if (r.materialsIncluded === true) bits.push('Incl. materiaal');
      if (r.materialsIncluded === false) bits.push('Excl. materiaal');
      if (r.installIncluded === true) bits.push('Incl. plaatsing');
      if (r.installIncluded === false) bits.push('Excl. plaatsing');
    }
    /* VAT shown separately via vat / vatIncluded in rate UI */
    if (r.minimumOrder) bits.push(str(r.minimumOrder));
    if (r.travelCost) bits.push(str(r.travelCost));
    if (r.onRequest || str(r.model || r.type) === 'on_request') bits.push('Prijs na beoordeling');
    return bits.join(' · ');
  }

  function normalizeRates(raw) {
    return arr(raw).map(function (r, i) {
      if (!isObj(r)) return null;
      var model = str(r.model || r.type || 'from');
      if (model === 'on-request') model = 'on_request';
      var label = str(r.label || r.name || r.work || 'Dienst');
      var onRequest = !!(r.onRequest || model === 'on_request' || (!r.min && !r.max && !r.amount && model !== 'fixed' && model !== 'from' && model !== 'range'));
      if (onRequest) model = 'on_request';
      var unit = str(r.unit || '');
      /* Legacy rate UI expects unit like /m² */
      if (unit.indexOf('€/') === 0) unit = '/' + unit.slice(2);
      else if (unit.indexOf('€') === 0 && unit.indexOf('/') > 0) unit = unit.replace(/^€\s*/, '/').replace(/^\/\//, '/');
      var row = {
        id: str(r.id) || ('rate-' + i),
        serviceId: str(r.serviceId || ''),
        label: label,
        name: label,
        model: model,
        type: model,
        currency: str(r.currency || 'EUR'),
        min: num(r.min),
        max: num(r.max),
        amount: num(r.amount),
        unit: unit,
        vatIncluded: r.vatIncluded !== false,
        vat: r.vatIncluded === false ? 'excl' : 'incl',
        materialsIncluded: r.materialsIncluded,
        installIncluded: r.installIncluded,
        minimumOrder: str(r.minimumOrder || ''),
        travelCost: str(r.travelCost || ''),
        includes: truthyList(r.includes),
        excludes: truthyList(r.excludes),
        updatedAt: str(r.updatedAt || ''),
        onRequest: onRequest,
        conditions: str(r.conditions) || rateConditions(r),
        sheetCond: str(r.sheetCond || r.conditions) || rateConditions(r),
        text: str(r.text || '')
      };
      return row;
    }).filter(Boolean);
  }

  function normalizeProjects(raw) {
    return arr(raw).map(function (p, i) {
      if (!isObj(p)) return null;
      var photos = arr(p.photos).length ? arr(p.photos) : (p.src ? [{ src: p.src, alt: p.alt || '' }] : []);
      return {
        id: str(p.id) || ('proj-' + i),
        title: str(p.title || p.name || 'Project'),
        categoryId: str(p.categoryId || ''),
        categoryLabel: str(p.categoryLabel || p.category || ''),
        description: str(p.description || ''),
        place: str(p.place || p.location || ''),
        year: str(p.year || ''),
        area: str(p.area || p.size || ''),
        budgetLabel: str(p.budgetLabel || ''),
        duration: str(p.duration || ''),
        materials: truthyList(p.materials),
        photos: photos,
        beforeAfter: arr(p.beforeAfter),
        videoUrl: str(p.videoUrl || '')
      };
    }).filter(function (p) { return p && p.title; });
  }

  function normalizeReviews(raw) {
    if (!isObj(raw)) return null;
    var rating = num(raw.rating);
    var count = num(raw.count);
    if (rating == null || count == null || count < 1) return null;
    var reviews = arr(raw.reviews).map(function (r) {
      if (!isObj(r)) return null;
      var name = str(r.name || r.author);
      var text = str(r.text);
      if (!name || !text) return null;
      return {
        name: name,
        stars: num(r.stars) || num(r.rating) || 0,
        text: text,
        date: str(r.date || ''),
        category: str(r.category || r.renovationType || ''),
        source: str(r.source || raw.source || 'elyan'),
        verified: !!r.verified,
        photos: arr(r.photos),
        reply: str(r.reply || ''),
        dimensions: isObj(r.dimensions) ? r.dimensions : null
      };
    }).filter(Boolean);
    return {
      rating: rating,
      count: count,
      source: str(raw.source || 'example'),
      distribution: arr(raw.distribution).length === 5 ? raw.distribution : null,
      example: raw.source === 'example' || raw.example === true,
      reviews: reviews
    };
  }

  function normalizeAvailability(raw) {
    var a = isObj(raw) ? raw : {};
    var statusId = str(a.statusId || a.status || 'limited');
    if (!AVAIL_STATUS[statusId]) statusId = 'limited';
    return {
      statusId: statusId,
      statusLabel: str(a.statusLabel) || AVAIL_STATUS[statusId].label,
      nextVisitLabel: str(a.nextVisitLabel || a.firstVisit || ''),
      workStartLabel: str(a.workStartLabel || a.startTerm || a.startMonthLabel || ''),
      responseTimeLabel: str(a.responseTimeLabel || ''),
      durationHint: str(a.durationHint || ''),
      updatedAt: str(a.updatedAt || ''),
      visitFree: a.visitFree,
      visitNote: str(a.visitNote || 'Een aanvraag is nog geen bevestigde afspraak.')
    };
  }

  function normalize(input) {
    var raw = isObj(input) ? input : {};
    var displayName = str(raw.displayName || raw.name) || 'Vakbedrijf';
    var categories = normalizeCategories(raw.categories || raw.categoryLabels, str(raw.category || raw.primaryCategoryLabel));
    var facilities = normalizeFacilities(raw.facilities || raw.facilityIds);
    var services = normalizeServices(raw.services);
    var rates = normalizeRates(raw.rates || raw.pricing);
    var projects = normalizeProjects(raw.projects || raw.portfolio);
    var reviews = normalizeReviews(raw.reviews || raw.googleReviews || null);
    var stats = isObj(raw.stats) ? raw.stats : {};
    var contact = isObj(raw.contact) ? raw.contact : {};
    var verification = isObj(raw.verification) ? raw.verification : {};
    var process = arr(raw.process || raw.workflow).map(function (step, i) {
      if (typeof step === 'string') return { title: step, text: '' };
      if (!isObj(step)) return null;
      return { title: str(step.title || step.label), text: str(step.text || step.description) };
    }).filter(function (s) { return s && s.title; });

    var model = {
      schemaVersion: 1,
      slug: str(raw.slug),
      displayName: displayName,
      legalName: str(raw.legalName || ''),
      logoUrl: str(raw.logoUrl || ''),
      website: str(raw.website || contact.website || ''),
      categories: categories,
      verified: !!(raw.verified || raw.elyanVerified || verification.badge),
      place: str(raw.place || (raw.location && (raw.location.gemeente || raw.location.city)) || ''),
      countryCode: str(raw.countryCode || (raw.location && raw.location.countryCode) || 'BE'),
      locale: str(raw.locale || 'nl-BE'),
      currency: str(raw.currency || 'EUR'),
      description: str(raw.description || (raw.story && raw.story.intro) || raw.tagline || ''),
      foundedYear: str(raw.foundedYear || ''),
      yearsActive: num(raw.yearsActive) || num(raw.story && raw.story.yearsActive),
      specialties: truthyList(raw.specialties),
      strengths: truthyList(raw.strengths || raw.usps),
      clientTypes: truthyList(raw.clientTypes),
      serviceAreaText: str(raw.serviceAreaText || (raw.serviceArea && raw.serviceArea.publicText) || ''),
      languages: truthyList(raw.languages),
      stats: {
        employees: num(stats.employees || stats.teamSize),
        installTeams: num(stats.installTeams),
        advisors: num(stats.advisors),
        projectsCompleted: num(stats.projectsCompleted),
        branches: num(stats.branches),
        yearlyCapacity: num(stats.yearlyCapacity)
      },
      facilities: facilities,
      services: services,
      rates: rates,
      projects: projects,
      reviews: reviews,
      availability: normalizeAvailability(raw.availability || {
        nextVisitLabel: raw.nextVisitLabel,
        workStartLabel: raw.startTerm || raw.leadTimeLabel,
        statusId: raw.capacityId
      }),
      process: process,
      verification: {
        badge: !!(verification.badge || raw.verified),
        checked: truthyList(verification.checked),
        selfDeclared: truthyList(verification.selfDeclared),
        guarantees: truthyList(verification.guarantees)
      },
      branches: arr(raw.branches).filter(isObj),
      areas: arr(raw.areas).filter(isObj),
      contact: {
        commercialName: str(contact.commercialName || displayName),
        legalName: str(contact.legalName || raw.legalName || ''),
        companyNumber: str(contact.companyNumber || raw.kbo || ''),
        vatNumber: str(contact.vatNumber || raw.btw || ''),
        address: str(contact.address || ''),
        phone: str(contact.phone || ''),
        email: str(contact.email || ''),
        website: str(contact.website || raw.website || ''),
        hours: str(contact.hours || ''),
        languages: truthyList(contact.languages || raw.languages),
        social: isObj(contact.social) ? contact.social : {}
      },
      photos: arr(raw.photos),
      exampleData: !!(raw.exampleData || raw.isDemo)
    };

    model.sections = sectionFlags(model);
    return model;
  }

  function hasStats(stats) {
    return !!(stats.employees || stats.installTeams || stats.advisors ||
      stats.projectsCompleted || stats.branches || stats.yearlyCapacity);
  }

  function sectionFlags(m) {
    return {
      overview: !!(m.description || m.yearsActive || m.specialties.length || m.strengths.length || hasStats(m.stats)),
      facilities: m.facilities.length > 0,
      services: m.services.length > 0,
      rates: m.rates.length > 0,
      projects: m.projects.length > 0,
      reviews: !!(m.reviews && m.reviews.count > 0),
      process: m.process.length > 0,
      verification: !!(m.verification.badge || m.verification.checked.length || m.verification.guarantees.length),
      area: !!(m.serviceAreaText || m.branches.length || m.areas.length),
      contact: !!(m.contact.phone || m.contact.email || m.contact.website || m.contact.companyNumber || m.contact.address)
    };
  }

  function fromLegacyVbd(co) {
    if (!isObj(co)) return normalize({});
    return normalize(co);
  }

  global.ElyanProfileModel = {
    FACILITY_CATALOG: FACILITY_CATALOG,
    AVAIL_STATUS: AVAIL_STATUS,
    normalize: normalize,
    fromLegacyVbd: fromLegacyVbd,
    sectionFlags: sectionFlags
  };
})(typeof window !== 'undefined' ? window : globalThis);
