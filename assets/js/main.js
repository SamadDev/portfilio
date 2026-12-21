/* Samad Shukr portfolio — page behaviour
   1. Mobile menu   2. Header + back-to-top on scroll   3. Active nav link
   4. Reveal on scroll   5. App filters + show more   6. Footer year
   7. Fallback for app icons that fail to load   8. Clickable project cards */

/* 0. Text in the page's language (English, Arabic, Kurdish Sorani)
   ----------------------------------------------------------------------- */
const TEXT = {
  en: {
    openMenu: 'Open menu', closeMenu: 'Close menu',
    showAll: (n) => `Show all ${n} projects`, showFewer: 'Show fewer projects',
    appStore: (name) => `${name} on the App Store`, googlePlay: (name) => `${name} on Google Play`,
  },
  ar: {
    openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة',
    showAll: (n) => `عرض كل المشاريع (${n})`, showFewer: 'عرض أقل',
    appStore: (name) => `${name} على App Store`, googlePlay: (name) => `${name} على Google Play`,
  },
  ckb: {
    openMenu: 'کردنەوەی لیست', closeMenu: 'داخستنی لیست',
    showAll: (n) => `پیشاندانی هەموو پرۆژەکان (${n})`, showFewer: 'کەمتر پیشان بدە',
    appStore: (name) => `${name} لە App Store`, googlePlay: (name) => `${name} لە Google Play`,
  },
};
const t = TEXT[document.documentElement.lang] || TEXT.en;

/* 1. Mobile menu
   ----------------------------------------------------------------------- */
const navMenu = document.getElementById('nav-menu');
const navToggle = document.getElementById('nav-toggle');

function setMenu(open) {
  navMenu.classList.toggle('nav__menu--open', open);
  document.body.classList.toggle('menu-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? t.closeMenu : t.openMenu);
  navToggle.querySelector('i').className = open ? 'ri-close-line' : 'ri-menu-3-line';
}

navToggle.addEventListener('click', () => {
  setMenu(!navMenu.classList.contains('nav__menu--open'));
});

navMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

/* 2. Header + back-to-top on scroll
   ----------------------------------------------------------------------- */
const header = document.getElementById('header');
const toTop = document.getElementById('to-top');
const onScroll = () => {
  header.classList.toggle('header--scroll', window.scrollY > 20);
  toTop?.classList.toggle('is-visible', window.scrollY > 800);
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* 3. Active nav link — highlights the section currently in view
   ----------------------------------------------------------------------- */
// Every section is observed, so sections without a nav link (hero, blog)
// clear the highlight instead of leaving the previous link active.
const navLinks = [...document.querySelectorAll('.nav__link')];
const sections = [...document.querySelectorAll('main section[id]')];

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`);
    });
  });
}, { rootMargin: '-45% 0px -50% 0px' });

sections.forEach((section) => sectionObserver.observe(section));

/* 4. Reveal on scroll
   ----------------------------------------------------------------------- */
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -8% 0px' });

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* 5. Project filters + show more
   Cards are already ordered in the HTML: featured first, then by downloads.
   Filters show one group (featured or a role); "show all" expands past the
   first rows.
   ----------------------------------------------------------------------- */
(() => {
  const grid = document.getElementById('app-grid');
  const moreButton = document.getElementById('apps-more');
  const filters = [...document.querySelectorAll('.filter')];
  if (!grid || !moreButton) return;

  const apps = [...grid.querySelectorAll('.app')];
  let activeFilter = 'all';
  let expanded = false;

  const inGroup = (app, group) => {
    if (group === 'all') return true;
    if (group === 'featured') return app.dataset.featured === 'true';
    return app.dataset.role === group;
  };

  // Show whole rows: 3 rows on wide screens, 6 cards on phones.
  const initialCount = () => {
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    return columns === 1 ? 6 : columns * 3;
  };

  filters.forEach((button) => {
    const group = button.dataset.filter;
    button.querySelector('.filter__count').textContent = apps.filter((app) => inGroup(app, group)).length;
  });

  function render() {
    const visible = apps.filter((app) => inGroup(app, activeFilter));
    const limit = initialCount();
    apps.forEach((app) => { app.hidden = true; });
    visible.forEach((app, index) => { app.hidden = !expanded && index >= limit; });

    moreButton.hidden = visible.length <= limit;
    moreButton.setAttribute('aria-expanded', String(expanded));
    moreButton.querySelector('span').textContent = expanded ? t.showFewer : t.showAll(visible.length);
    moreButton.querySelector('i').className = expanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line';
  }

  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { if (!expanded) render(); });
  });

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.filter;
      expanded = false;
      filters.forEach((b) => {
        const active = b === button;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render();
    });
  });

  moreButton.addEventListener('click', () => {
    expanded = !expanded;
    render();
    if (!expanded) document.getElementById('projects').scrollIntoView({ behavior: 'smooth' });
  });

  render();
})();

/* 6. Footer year
   ----------------------------------------------------------------------- */
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

/* 7. Fallback for app icons that fail to load
   Store icons are hot-linked and sometimes disappear; show the app's
   initials instead of a broken image.
   ----------------------------------------------------------------------- */
(() => {
  const ICONS = '.app__icon';

  const initialsFor = (img) => {
    const name = img.closest('.app')?.querySelector('.app__name')?.firstChild?.textContent.trim() || '';
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join('') || '?';
  };

  const replaceWithInitials = (img) => {
    if (!img.isConnected) return;
    const fallback = document.createElement('span');
    fallback.className = `${img.className} icon-fallback`;
    fallback.setAttribute('aria-hidden', 'true');
    fallback.textContent = initialsFor(img);
    img.replaceWith(fallback);
  };

  // Catch images that fail from now on (error events don't bubble, so capture).
  document.addEventListener('error', (event) => {
    if (event.target instanceof HTMLImageElement && event.target.matches(ICONS)) {
      replaceWithInitials(event.target);
    }
  }, true);

  // Catch images that already failed before this script ran.
  document.querySelectorAll(ICONS).forEach((img) => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) replaceWithInitials(img);
  });
})();

/* 8. Clickable project cards
   Clicking anywhere on a card opens the store for the visitor's device:
   the App Store on iPhone, iPad and Mac, Google Play everywhere else
   (or whichever store the app is in). The app name becomes a real link
   stretched over the card, so keyboard, middle-click and "open in new tab"
   all work; the "App Store" / "Google Play" links still work on their own.
   ----------------------------------------------------------------------- */
(() => {
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

  document.querySelectorAll('.app').forEach((card) => {
    const storeLinks = [...card.querySelectorAll('.app__links a')];
    if (!storeLinks.length) return; // private projects have no public link

    const appStore = storeLinks.find((a) => a.hostname === 'apps.apple.com');
    const googlePlay = storeLinks.find((a) => a.hostname === 'play.google.com');
    const target = (isApple ? appStore || googlePlay : googlePlay || appStore) || storeLinks[0];

    const title = card.querySelector('.app__name');
    const nameNode = title?.firstChild;
    if (!nameNode || nameNode.nodeType !== Node.TEXT_NODE) return;

    const link = document.createElement('a');
    link.className = 'app__main-link';
    link.href = target.href;
    link.target = '_blank';
    link.rel = 'noreferrer';
    link.textContent = nameNode.textContent.trim();
    link.setAttribute('aria-label', target === appStore ? t.appStore(link.textContent) : t.googlePlay(link.textContent));
    nameNode.replaceWith(link, ' ');
    card.classList.add('app--link');
  });
})();
