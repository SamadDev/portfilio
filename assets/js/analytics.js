/* Visitor analytics: Google Analytics 4 (visitors, sources, time on page,
   clicks) and Microsoft Clarity (heatmaps and session recordings).
   Each tool loads only when its ID below is filled in. */
const ANALYTICS = {
  googleAnalyticsId: 'G-BF3DSQCG8J', // analytics.google.com, property "Samad Shukr"
  clarityId: 'zm9hpsnv25',           // clarity.microsoft.com, project "Samad Shukr"
};

(() => {
  // Don't count visits while testing locally.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;

  if (ANALYTICS.googleAnalyticsId) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS.googleAnalyticsId}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ANALYTICS.googleAnalyticsId);
  }

  if (ANALYTICS.clarityId) {
    window.clarity = window.clarity || function clarity() { (window.clarity.q = window.clarity.q || []).push(arguments); };
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.clarity.ms/tag/${ANALYTICS.clarityId}`;
    document.head.appendChild(s);
  }

  // Name the clicks that matter, so the dashboards show them as events.
  const track = (name, params) => {
    if (window.gtag) window.gtag('event', name, params);
    if (window.clarity) window.clarity('event', name);
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    const filter = event.target.closest('.filter');
    if (filter) return track('filter_projects', { filter: filter.dataset.filter });
    if (!link) return;

    const href = link.getAttribute('href') || '';
    const app = link.closest('.app')?.querySelector('.app__name')?.textContent.trim().split(/\s{2,}/)[0];
    if (href.includes('apps.apple.com')) return track('store_click', { store: 'App Store', app });
    if (href.includes('play.google.com')) return track('store_click', { store: 'Google Play', app });
    if (href.includes('wa.me')) return track('contact_click', { method: 'WhatsApp' });
    if (href.startsWith('mailto:')) return track('contact_click', { method: 'Email' });
    if (href.includes('linkedin.com')) return track('profile_click', { site: 'LinkedIn' });
    if (href.includes('github.com')) return track('profile_click', { site: 'GitHub' });
    if (href.endsWith('cv.pdf')) return track('cv_download');
    if (href.endsWith('cv.html')) return track('cv_view');
    if (link.closest('.nav__langs')) return track('language_switch', { language: link.getAttribute('lang') });
  });
})();
