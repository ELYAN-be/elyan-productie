/**
 * Honest placeholders for ELYAN Business sections that have no backend yet.
 * Also renders these screens in isolated ?voorbeeld=1 preview (no auth / no API).
 */
(function () {
  'use strict';
  var EP = window.ElyanProfessionals;
  var Shell = window.ElyanProShell;
  var root = EP.$('#profRoot');
  var page = document.body.getAttribute('data-eb-page') || '';

  var PAGES = {
    planning: {
      active: 'planning',
      title: 'Planning',
      subtitle: 'Plaatsbezoeken en afspraken.',
      text: 'Afspraakplanning is nog niet beschikbaar. Er worden geen afspraken getoond of opgeslagen.',
      moduleStatus: 'missing'
    },
    klanten: {
      active: 'klanten',
      title: 'Klanten',
      subtitle: 'Klanten van je bedrijf.',
      text: 'Klantenbeheer is nog niet beschikbaar. Marketplace-aanvragen blijven onder Aanvragen.',
      moduleStatus: 'missing'
    },
    boekingslink: {
      active: 'meer',
      headerLabel: 'Meer',
      title: 'Mijn boekingslink',
      subtitle: 'Een link voor je eigen klanten.',
      text: 'Een persoonlijke boekingslink is nog niet beschikbaar. Er wordt nog geen link aangemaakt.',
      moduleStatus: 'missing'
    },
    instellingen: {
      active: 'meer',
      headerLabel: 'Meer',
      title: 'Instellingen',
      subtitle: 'Account.',
      text: '',
      moduleStatus: 'partial'
    },
    projecten: {
      active: 'projecten',
      title: 'Projecten',
      subtitle: 'Lopende en afgeronde werven.',
      text: 'Projectbeheer is nog niet beschikbaar. Er worden geen projecten getoond of opgeslagen.',
      moduleStatus: 'missing'
    }
  };

  var spec = PAGES[page];
  if (!spec) return;
  if (window.__elyanDemoRendered) return;

  function renderPlaceholder(companyName) {
    var body = Shell.mountShell({
      host: root,
      active: spec.active,
      headerLabel: spec.headerLabel,
      companyName: companyName,
      title: spec.title,
      subtitle: spec.subtitle
    });
    if (page === 'instellingen') {
      var sample = Shell.isSamplePreview();
      body.innerHTML =
        (sample ? Shell.sampleBanner('Demo · illustratief — instellingen zonder live account.') : '') +
        '<div class="prof-card"><p>Wachtwoord wijzigen via de bestaande herstelpagina.</p>' +
        '<div class="prof-actions">' +
        (sample
          ? '<button type="button" class="btn" disabled title="Niet beschikbaar in voorbeeld">Wachtwoord herstellen</button>'
          : '<a class="btn btn-primary" href="/professionals/forgot-password">Wachtwoord herstellen</a>') +
        '<a class="btn" href="' + Shell.sampleHref('/professionals/beschikbaarheid') + '">Beschikbaarheid</a>' +
        '<a class="btn" href="' + Shell.sampleHref('/professionals/mijn-bedrijf') + '">Mijn bedrijf</a>' +
        '<button type="button" class="btn" id="ebLogout">Uitloggen</button></div>' +
        '<p class="lab-hint">Meldingen, boekingslink en klantenbeheer volgen later. Die onderdelen slaan nog niets op.</p></div>';
      var logout = document.getElementById('ebLogout');
      if (logout) {
        logout.addEventListener('click', function () {
          if (Shell.isSamplePreview()) {
            var status = document.getElementById('ebSettingsStatus');
            if (!status) {
              status = document.createElement('p');
              status.id = 'ebSettingsStatus';
              status.className = 'prof-status is-info';
              body.appendChild(status);
            }
            status.hidden = false;
            status.textContent = 'Uitloggen is niet beschikbaar in dit voorbeeld.';
            return;
          }
          EP.logout();
        });
      }
      return;
    }
    body.innerHTML =
      (Shell.isSamplePreview() ? Shell.sampleBanner('Demo · illustratief — module nog niet beschikbaar.') : '') +
      '<div class="prof-card"><p>' + spec.text + '</p>' +
      (spec.moduleStatus === 'missing'
        ? '<p class="lab-hint">Deze module bestaat als navigatiescherm, maar heeft nog geen werkende backend.</p>'
        : '') +
      '</div>';
  }

  if (Shell.isSamplePreview()) {
    renderPlaceholder(Shell.SAMPLE_COMPANY);
    return;
  }

  EP.requireSessionOrRedirect().then(function (session) {
    if (!session || session.noMembership || session.error) {
      root.innerHTML = '<p class="prof-status is-error">Log in via je uitnodigingslink.</p>';
      return;
    }
    renderPlaceholder(Shell.companyName(session));
  });
})();
