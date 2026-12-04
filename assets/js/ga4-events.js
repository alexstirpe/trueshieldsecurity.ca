/*
 * True Shield Security — custom GA4 events
 * Loaded on every page (defer) after the gtag.js config for G-ZZLZHQ95P4.
 * All events use GA4-recommended names where one exists. No personal
 * information is sent: never a phone number, email address, or form
 * field value — only categories such as service_name or property_type,
 * plus a has_email yes/no flag for the VAARS quiz.
 *
 * Already covered by Enhanced Measurement — do NOT duplicate here:
 *   page_view, scroll (90%), click (outbound links, incl. maps),
 *   form_start / form_submit for the native forms.
 *   After the Contact form is replugged into Microsoft Forms (an
 *   iframe), form_start / form_submit will stop firing for it; the
 *   Power Automate bridge should then send form_submit / generate_lead.
 *
 * Deliberately NOT tracked:
 *   - Hero video: autoplay, muted, loop. video_start would fire for
 *     every visitor on load and video_complete would never fire.
 *   - file_download: the site has no downloadable files.
 */
(function () {
  if (typeof gtag !== 'function') return;

  var SERVICE_NAMES = {
    vaars: 'V.A.A.R.S.',
    consulting: 'Security Consulting & Risk Assessment',
    concierge: 'Concierge & Front Desk',
    manned: 'Manned Guarding',
    mobile: 'Mobile Patrols',
    alarm: 'Loss Prevention',
    corporate: 'Corporate Security Agents'
  };

  function send(name, params) {
    params = params || {};
    params.page_path = window.location.pathname;
    gtag('event', name, params);
  }

  function text(el) {
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  // Service name from the card a link sits in, e.g. "Manned Guarding".
  // Used for Request-a-Quote buttons on services.html, which sit inside
  // <article class="card" id="manned"> … <h2>Manned Guarding</h2>.
  function cardServiceName(link) {
    var card = link.closest('article.card');
    if (card && card.id && SERVICE_NAMES[card.id]) return SERVICE_NAMES[card.id];
    if (card) {
      var h = card.querySelector('h2');
      if (h) return text(h);
    }
    return 'general';
  }

  // Service name from the card a Learn More link sits in.
  // NOTE: on index.html the href fragments are mismatched with the
  // card headings (e.g. the "Manned Guarding" card links to
  // #concierge), so the heading text — not the fragment — is the
  // source of truth for service_interest.
  function learnMoreServiceName(link) {
    var card = link.closest('.card') || link.parentElement;
    if (card) {
      var h = card.querySelector('h3');
      if (h) return text(h);
    }
    var hash = (link.getAttribute('href') || '').split('#')[1];
    if (hash && SERVICE_NAMES[hash]) return SERVICE_NAMES[hash];
    return 'general';
  }

  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!link) return;
    var href = link.getAttribute('href') || '';

    // 1. Phone — every page has tel:+16478947950. Do not send the number.
    if (href.indexOf('tel:') === 0) {
      send('phone_click', { contact_method: 'phone' });
      send('generate_lead', { method: 'phone' });
      return;
    }

    // 2. Email — every page has mailto:support@…. Do not send the address.
    if (href.indexOf('mailto:') === 0) {
      send('email_click', { contact_method: 'email' });
      send('generate_lead', { method: 'email' });
      return;
    }

    // 3. Directions — Contact page Google / Apple / Waze icons.
    if (link.classList.contains('map-cta-logo')) {
      var label = link.getAttribute('aria-label') || '';
      var provider = label.replace(/^Open\s+/i, '') || 'directions';
      send('directions_click', { provider: provider });
      return;
    }

    // 4. Service interest — "Learn More" on the home page, and
    // "Explore VAARS" on services.html. service_name is a parameter
    // (register it as an event-scoped custom dimension in GA4).
    if (link.classList.contains('learn-more')) {
      send('service_interest', { service_name: learnMoreServiceName(link) });
      return;
    }
    if (href === '/vaars.html' && text(link).indexOf('Explore VAARS') === 0) {
      send('service_interest', { service_name: 'V.A.A.R.S.' });
      return;
    }

    // 5. Request a Quote / Request this service — all links to
    // /contact.html with "Request" in the text. service_name is
    // 'general' for header/footer CTAs, the card service on
    // services.html (e.g. "Manned Guarding").
    if (href === '/contact.html' && text(link).indexOf('Request') === 0) {
      send('request_quote_click', {
        cta_text: text(link),
        service_name: cardServiceName(link)
      });
      return;
    }
  });

  // 6. VAARS quiz — native form, submit only fires once the required
  // selects are filled. property_type is a category, not PII.
  // The quiz posts to a Google Apps Script and shows the result
  // on-page; no email address is ever sent to GA4.
  var quiz = document.getElementById('vaarsQuiz');
  if (quiz) {
    quiz.addEventListener('submit', function () {
      var propertyType = '';
      var email = '';
      var pt = quiz.querySelector('[name="property_type"]');
      var em = quiz.querySelector('[name="email"]');
      if (pt) propertyType = pt.value || '';
      if (em) email = (em.value || '').trim();
      send('vaars_quiz_complete', {
        property_type: propertyType,
        has_email: email ? 'yes' : 'no'
      });
      if (email) send('generate_lead', { method: 'vaars_quiz' });
    });
  }
})();
