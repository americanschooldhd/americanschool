/**
 * American School Dahod — Dynamic Website Renderer & Interactive Script
 * Loads live settings & content from api.php (GoDaddy PHP) or local preview/data/site-data.json.
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'asd_site_data_v1';
  let activeEmail = 'americanschool.dhd@gmail.com';
  let activeWhatsApp = '917303030080';
  let activePhone = '+91 73030 30080';
  let activeSiteData = null;
  let activeTriadMode = 'play';
  let currentLightboxItems = [];
  let currentLightboxIndex = 0;

  /* --------------------------------------------------------------------------
     1. Load Site Data & Apply Live Theme Customizer Settings
     -------------------------------------------------------------------------- */
  async function fetchSiteData() {
    try {
      const apiRes = await fetch(`api.php?action=public&t=${Date.now()}`);
      const text = await apiRes.text();
      const parsed = JSON.parse(text);
      if (parsed && parsed.ok && parsed.data) {
        return parsed.data;
      }
    } catch {
      // Fallback to browser preview or static JSON
    }

    try {
      const localRaw = localStorage.getItem(STORAGE_KEY);
      if (localRaw) {
        return JSON.parse(localRaw);
      }
    } catch {
      // ignore localStorage parse errors
    }

    const staticRes = await fetch(`data/site-data.json?t=${Date.now()}`);
    return staticRes.json();
  }

  function applyTheme(theme = {}) {
    const root = document.documentElement;
    if (theme.primaryColor) root.style.setProperty('--brand-primary', theme.primaryColor);
    if (theme.primaryContainerColor) root.style.setProperty('--brand-primary-container', theme.primaryContainerColor);
    if (theme.secondaryColor) root.style.setProperty('--brand-secondary', theme.secondaryColor);
    if (theme.secondaryHoverColor) root.style.setProperty('--brand-secondary-hover', theme.secondaryHoverColor);
    if (theme.accentColor) root.style.setProperty('--brand-accent', theme.accentColor);
    if (theme.bgColor) root.style.setProperty('--brand-bg', theme.bgColor);
    if (theme.surfaceColor) root.style.setProperty('--brand-surface', theme.surfaceColor);
    if (theme.surfaceLowColor) root.style.setProperty('--brand-surface-low', theme.surfaceLowColor);
    if (theme.textColor) root.style.setProperty('--brand-text', theme.textColor);
    if (theme.mutedColor) root.style.setProperty('--brand-muted', theme.mutedColor);

    const font = theme.fontFamily || 'Plus Jakarta Sans';
    root.style.setProperty('--brand-font', `'${font}', sans-serif`);
    const fontLink = document.getElementById('dynamic-google-font');
    if (fontLink) {
      const encoded = encodeURIComponent(font).replace(/%20/g, '+');
      fontLink.href = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;500;600;700;800&display=swap`;
    }

    const radiusMap = {
      sharp: { card: '0.5rem', btn: '0.25rem' },
      balanced: { card: '1rem', btn: '0.5rem' },
      playful: { card: '1.5rem', btn: '9999px' },
    };
    const r = radiusMap[theme.radiusScale] || radiusMap.balanced;
    root.style.setProperty('--brand-radius-card', r.card);
    root.style.setProperty('--brand-radius-btn', r.btn);

    const densityMap = {
      compact: '3rem',
      balanced: '4.5rem',
      airy: '6rem',
    };
    root.style.setProperty('--brand-section-py', densityMap[theme.sectionDensity] || '4.5rem');

    const navBar = document.getElementById('main-nav-bar');
    if (navBar) {
      if (theme.headerStyle === 'solid') {
        navBar.classList.remove('bg-surface-container-lowest/90', 'backdrop-blur-xl');
        navBar.classList.add('bg-surface-container-lowest');
      } else {
        navBar.classList.add('bg-surface-container-lowest/90', 'backdrop-blur-xl');
      }
    }
  }

  /* --------------------------------------------------------------------------
     2. Render Site Identity, Hero, Triad, Dynamic Lists & Visibility
     -------------------------------------------------------------------------- */
  function setText(id, val) {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.textContent = String(val);
  }

  function applyVisibility(vis = {}, data) {
    const hasItems = {
      campusSpaces: (data.campusSpaces || []).length > 0,
      events: (data.events || []).length > 0,
      notices: (data.notices || []).length > 0,
      highlights: (data.highlights || []).length > 0,
      testimonials: (data.testimonials || []).length > 0,
      team: (data.team || []).length > 0,
    };

    document.querySelectorAll('[data-section]').forEach((sec) => {
      const key = sec.dataset.section;
      const enabled = vis[key] !== false;
      const populated = Object.prototype.hasOwnProperty.call(hasItems, key) ? hasItems[key] : true;
      sec.hidden = !(enabled && populated);
    });

    const navSpaces = document.getElementById('nav-link-spaces');
    if (navSpaces) navSpaces.hidden = !(vis.campusSpaces !== false && hasItems.campusSpaces);
    const navEvents = document.getElementById('nav-link-events');
    if (navEvents) navEvents.hidden = !(vis.events !== false && hasItems.events);
    const navNotices = document.getElementById('nav-link-notices');
    if (navNotices) navNotices.hidden = !(vis.notices !== false && hasItems.notices);
    const navGallery = document.getElementById('nav-link-gallery');
    if (navGallery) navGallery.hidden = vis.gallery === false;
  }

  function renderIdentityAndHero(data) {
    const s = data.site || {};
    const h = data.hero || {};
    const f = data.forms || {};

    activeEmail = s.email || 'americanschool.dhd@gmail.com';
    activeWhatsApp = (s.whatsapp || '917303030080').replace(/\D/g, '');
    activePhone = s.phone || '+91 73030 30080';

    document.title = `${s.schoolName || 'American School'} ${s.cityTag || 'Dahod'} — ${s.motto || 'Play • Learn • Fun'}`;

    const topBar = document.getElementById('top-utility-bar');
    if (topBar) topBar.hidden = s.showTopBar === false;

    const logoUrl = s.logoUrl || 'assets/images/school-logo.png';
    ['header-logo', 'drawer-logo', 'hero-pill-logo', 'hero-brand-logo', 'form-logo', 'cta-logo', 'footer-logo'].forEach((id) => {
      const img = document.getElementById(id);
      if (img) img.src = logoUrl;
    });
    const fav = document.getElementById('site-favicon');
    if (fav) fav.href = logoUrl;

    setText('site-announcement-text', s.announcementText);
    setText('header-address', s.address);
    setText('status-bar-city', s.address);
    setText('header-phone-text', activePhone);
    setText('header-email-text', activeEmail);
    setText('brand-name', s.schoolName);
    setText('brand-city', s.cityTag);
    setText('brand-motto', s.motto);
    setText('drawer-brand-name', s.schoolName);
    setText('drawer-brand-motto', `${s.cityTag || 'Dahod'} • ${s.motto || ''}`);
    setText('drawer-wa-text', `WhatsApp: ${activePhone}`);

    setText('card-phone-text', activePhone);
    setText('cta-phone-text', activePhone);
    setText('cta-email-text', activeEmail);
    setText('cta-address-text', s.address);
    setText('footer-brand-name', s.schoolName);
    setText('footer-city', s.address);
    setText('footer-bio', s.footerBio);
    setText('footer-phone-text', activePhone);
    setText('footer-email-text', activeEmail);
    setText('footer-address-text', s.address);
    setText('footer-copyright', s.copyrightText);
    setText('footer-motto', s.motto);

    const telHref = `tel:${activePhone.replace(/\s+/g, '')}`;
    const mailHref = `mailto:${activeEmail}`;
    const waHref = `https://wa.me/${activeWhatsApp}?text=${encodeURIComponent(
      `Hello ${s.schoolName || 'American School'} ${s.cityTag || 'Dahod'}, I would like to enquire about admissions.`
    )}`;

    ['header-phone-link', 'card-call-link', 'cta-phone-link', 'footer-phone-link'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.href = telHref;
    });
    ['header-email-link', 'card-email-link', 'cta-email-link', 'footer-email-link'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.href = mailHref;
      if (el && id !== 'header-email-link' && id !== 'cta-email-link' && id !== 'footer-email-link') {
        el.textContent = activeEmail;
      }
    });
    ['header-wa-link', 'drawer-wa-link', 'card-wa-link', 'floating-wa-link'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.href = waHref;
    });

    const enquiryForm = document.getElementById('enquiry-form');
    if (enquiryForm) enquiryForm.action = `https://formsubmit.co/${activeEmail}`;

    // Hero
    setText('hero-badge-text', h.badgeText);
    setText('hero-headline-start', h.headlineStart);
    setText('hero-headline-highlight', h.headlineHighlight);
    setText('hero-headline-middle', h.headlineMiddle);
    setText('hero-headline-underline', h.headlineUnderline);
    setText('hero-subtitle-text', h.subtitle);
    setText('hero-primary-btn-text', h.primaryBtnText);
    setText('hero-secondary-btn-text', h.secondaryBtnText);
    setText('hero-photo-card-title', h.heroCardTitle);
    setText('hero-photo-card-sub', h.heroCardSubtitle);
    setText('hero-brand-card-title', h.heroCardTitle);
    setText('hero-brand-card-sub', h.heroCardSubtitle);

    const heroPhotoWrap = document.getElementById('hero-visual-photo-wrap');
    const heroPhoto = document.getElementById('hero-visual-photo');
    const heroBrandCard = document.getElementById('hero-visual-brand-card');
    if (h.heroImage) {
      heroPhoto.src = h.heroImage;
      heroPhotoWrap.hidden = false;
      heroBrandCard.hidden = true;
    } else {
      heroPhotoWrap.hidden = true;
      heroBrandCard.hidden = false;
    }

    // Forms copy
    setText('enquiry-section-heading', f.enquiryHeading);
    setText('enquiry-section-sub', f.enquirySubtitle);
    setText('enquiry-heading', f.formTitle);
    setText('enquiry-form-sub', f.formSubtitle);
    setText('visit-section-heading', f.visitHeading);
    setText('visit-section-sub', f.visitSubtitle);
    setText('cta-heading-text', f.ctaHeading);
    setText('cta-sub-text', f.ctaSubtitle);

    const transportFs = document.getElementById('transport-fieldset');
    if (transportFs) transportFs.hidden = f.showTransportOption === false;

    // Social links in footer
    const socialWrap = document.getElementById('footer-social-links');
    if (socialWrap) {
      socialWrap.innerHTML = '';
      const addIconLink = (href, icon, label) => {
        if (!href) return;
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', label);
        a.className = 'w-9 h-9 rounded-full bg-surface-container flex items-center justify-center hover:bg-primary hover:text-on-primary transition-colors';
        const sp = document.createElement('span');
        sp.className = 'material-symbols-outlined text-[18px]';
        sp.textContent = icon;
        a.appendChild(sp);
        socialWrap.appendChild(a);
      };
      addIconLink(waHref, 'chat', 'WhatsApp');
      addIconLink(s.social?.instagram, 'photo_camera', 'Instagram');
      addIconLink(s.social?.facebook, 'public', 'Facebook');
      addIconLink(s.social?.youtube, 'play_circle', 'YouTube');
    }
  }

  function renderTriadPanel(mode) {
    activeTriadMode = mode;
    const triad = activeSiteData?.triad;
    const container = document.getElementById('triad-panel-content');
    if (!triad || !container) return;

    setText('triad-eyebrow', triad.eyebrow);
    setText('triad-heading-text', triad.heading);
    setText('triad-sub-text', triad.subheading);

    const item = triad[mode] || triad.play;
    const iconMap = { play: 'sports_soccer', learn: 'psychology', fun: 'celebration' };

    container.innerHTML = '';
    const left = document.createElement('div');
    left.className = `${item.image ? 'lg:col-span-6' : 'lg:col-span-12 max-w-3xl mx-auto text-center items-center flex flex-col'} space-y-4`;

    const badge = document.createElement('div');
    badge.className = 'inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-[11px] font-bold uppercase w-fit';
    const bIcon = document.createElement('span');
    bIcon.className = 'material-symbols-outlined text-[16px]';
    bIcon.textContent = iconMap[mode] || 'star';
    const bText = document.createElement('span');
    bText.textContent = item.badge || mode.toUpperCase();
    badge.append(bIcon, bText);

    const h3 = document.createElement('h3');
    h3.className = 'text-2xl sm:text-3xl text-primary font-bold';
    h3.textContent = item.title || '';

    const p = document.createElement('p');
    p.className = 'text-base text-on-surface-variant leading-relaxed';
    p.textContent = item.description || '';

    left.append(badge, h3, p);
    container.appendChild(left);

    if (item.image) {
      const right = document.createElement('div');
      right.className = 'lg:col-span-6';
      const frame = document.createElement('div');
      frame.className = 'rounded-xl overflow-hidden shadow-lg h-72 sm:h-80';
      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.title || mode;
      img.loading = 'lazy';
      img.className = 'w-full h-full object-cover';
      frame.appendChild(img);
      right.appendChild(frame);
      container.appendChild(right);
    }
  }

  function renderApproachPathwayDomains(data) {
    // Approach
    const app = data.approach || {};
    setText('approach-eyebrow', app.eyebrow);
    setText('approach-heading', app.heading);
    setText('approach-sub', app.subheading);
    const appGrid = document.getElementById('approach-grid');
    if (appGrid) {
      appGrid.innerHTML = '';
      (app.items || []).forEach((item) => {
        const card = document.createElement('article');
        card.className = 'theme-card bg-surface-container-lowest p-6 border border-outline-variant/20 shadow-sm hover:shadow-md transition-all flex flex-col justify-between';
        const top = document.createElement('div');
        const iconBox = document.createElement('div');
        iconBox.className = 'w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center mb-4';
        const ic = document.createElement('span');
        ic.className = 'material-symbols-outlined text-[24px]';
        ic.textContent = item.icon || 'star';
        iconBox.appendChild(ic);

        const tag = document.createElement('span');
        tag.className = 'text-[11px] uppercase text-secondary font-bold tracking-wider';
        tag.textContent = item.tag || '';
        const h3 = document.createElement('h3');
        h3.className = 'text-lg text-primary font-bold mt-1';
        h3.textContent = item.title || '';
        const p = document.createElement('p');
        p.className = 'text-sm text-on-surface-variant mt-2 leading-relaxed';
        p.textContent = item.description || '';
        top.append(iconBox, tag, h3, p);

        const foot = document.createElement('div');
        foot.className = 'mt-6 bg-surface-container-low/80 rounded-lg p-3 text-[11px] text-primary font-semibold flex items-center gap-1.5';
        const ftIcon = document.createElement('span');
        ftIcon.className = 'material-symbols-outlined text-[16px]';
        ftIcon.textContent = 'done_all';
        const ftText = document.createElement('span');
        ftText.textContent = item.footer || '';
        foot.append(ftIcon, ftText);

        card.append(top, foot);
        appGrid.appendChild(card);
      });
    }

    // Pathway
    const pw = data.pathway || {};
    setText('pathway-eyebrow', pw.eyebrow);
    setText('pathway-heading', pw.heading);
    setText('pathway-sub', pw.subheading);
    const pwGrid = document.getElementById('pathway-grid');
    if (pwGrid) {
      pwGrid.innerHTML = '';
      (pw.items || []).forEach((item) => {
        const card = document.createElement('div');
        card.className = 'theme-card bg-surface-container-lowest p-5 border border-outline-variant/20 shadow-sm';
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between mb-3';
        const badge = document.createElement('span');
        badge.className = 'w-8 h-8 rounded-full bg-primary text-on-primary text-xs flex items-center justify-center font-bold';
        badge.textContent = item.step || '';
        const tag = document.createElement('span');
        tag.className = 'text-[11px] text-on-surface-variant uppercase font-bold';
        tag.textContent = item.tag || '';
        row.append(badge, tag);
        const h3 = document.createElement('h3');
        h3.className = 'text-primary font-bold text-[18px]';
        h3.textContent = item.title || '';
        const p = document.createElement('p');
        p.className = 'text-sm text-on-surface-variant mt-2 leading-relaxed';
        p.textContent = item.description || '';
        card.append(row, h3, p);
        pwGrid.appendChild(card);
      });
    }

    // Domains
    const dm = data.domains || {};
    setText('domains-eyebrow', dm.eyebrow);
    setText('domains-heading', dm.heading);
    setText('domains-sub', dm.subheading);
    const dmGrid = document.getElementById('domains-grid');
    if (dmGrid) {
      dmGrid.innerHTML = '';
      (dm.items || []).forEach((item) => {
        const card = document.createElement('div');
        card.className = 'theme-card bg-surface-container-lowest p-5 border border-outline-variant/20 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between';
        const top = document.createElement('div');
        const icBox = document.createElement('div');
        icBox.className = 'w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary mb-3';
        const ic = document.createElement('span');
        ic.className = 'material-symbols-outlined text-[22px]';
        ic.textContent = item.icon || 'auto_awesome';
        icBox.appendChild(ic);
        const h3 = document.createElement('h3');
        h3.className = 'text-primary font-bold text-[18px]';
        h3.textContent = item.title || '';
        const p = document.createElement('p');
        p.className = 'text-sm text-on-surface-variant mt-2';
        p.textContent = item.description || '';
        top.append(icBox, h3, p);
        const tag = document.createElement('span');
        tag.className = 'mt-4 inline-block text-[11px] text-secondary font-bold uppercase tracking-wider';
        tag.textContent = item.tag || '';
        card.append(top, tag);
        dmGrid.appendChild(card);
      });
    }
  }

  function renderCampusSpaces(spaces = []) {
    const grid = document.getElementById('spaces-grid');
    if (!grid) return;
    grid.innerHTML = '';
    spaces.forEach((sp) => {
      const card = document.createElement('article');
      card.className = 'theme-card bg-surface-container-lowest overflow-hidden border border-outline-variant/20 shadow-sm flex flex-col';
      if (sp.image) {
        const imgWrap = document.createElement('div');
        imgWrap.className = 'h-48 overflow-hidden relative';
        const img = document.createElement('img');
        img.src = sp.image;
        img.alt = sp.title || 'Campus Space';
        img.loading = 'lazy';
        img.className = 'w-full h-full object-cover';
        imgWrap.appendChild(img);
        if (sp.badge) {
          const b = document.createElement('span');
          b.className = 'absolute top-3 left-3 px-2.5 py-1 rounded bg-primary text-on-primary text-[11px] font-bold';
          b.textContent = sp.badge;
          imgWrap.appendChild(b);
        }
        card.appendChild(imgWrap);
      }
      const body = document.createElement('div');
      body.className = 'p-5 flex-grow flex flex-col justify-between';
      const top = document.createElement('div');
      const h3 = document.createElement('h3');
      h3.className = 'text-primary font-bold text-[17px]';
      h3.textContent = sp.title || '';
      const p = document.createElement('p');
      p.className = 'text-sm text-on-surface-variant mt-1.5';
      p.textContent = sp.description || '';
      top.append(h3, p);
      const tag = document.createElement('span');
      tag.className = 'text-on-surface-variant text-[11px] font-bold uppercase mt-4';
      tag.textContent = sp.tag || '';
      body.append(top, tag);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function renderGallery(photos = []) {
    const grid = document.getElementById('gallery-grid');
    const empty = document.getElementById('gallery-empty');
    const filters = document.getElementById('gallery-filters');
    if (!grid || !empty || !filters) return;

    grid.innerHTML = '';
    if (!photos.length) {
      empty.hidden = false;
      filters.hidden = true;
      return;
    }

    empty.hidden = true;
    filters.hidden = false;

    const catLabels = {
      spaces: 'Learning Spaces',
      play: 'Play & Sports',
      arts: 'Arts & Celebrations',
    };

    photos.forEach((photo) => {
      const fig = document.createElement('figure');
      fig.tabIndex = 0;
      fig.setAttribute('role', 'button');
      fig.className = 'gallery-card theme-card group bg-surface-container-lowest overflow-hidden border border-outline-variant/20 shadow-sm hover:shadow-lg transition-all flex flex-col';
      fig.dataset.category = photo.category || 'spaces';
      fig.dataset.lightboxGroup = 'campus-gallery';
      fig.dataset.badge = catLabels[photo.category] || 'Campus Photo';
      fig.dataset.title = photo.title || 'Campus Moment';
      fig.dataset.caption = photo.caption || '';

      const media = document.createElement('div');
      media.className = 'relative aspect-[4/3] overflow-hidden';
      const img = document.createElement('img');
      img.src = photo.url;
      img.alt = photo.title || 'American School Dahod Photo';
      img.loading = 'lazy';
      img.className = 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500';
      const zoom = document.createElement('span');
      zoom.className = 'absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/90 text-primary flex items-center justify-center shadow-sm';
      zoom.innerHTML = '<span class="material-symbols-outlined text-[18px]">zoom_in</span>';
      media.append(img, zoom);

      const cap = document.createElement('figcaption');
      cap.className = 'p-4 sm:p-5 flex items-center justify-between gap-3';
      const capLeft = document.createElement('div');
      const catSpan = document.createElement('span');
      catSpan.className = 'text-[11px] text-secondary uppercase font-bold';
      catSpan.textContent = fig.dataset.badge;
      const h3 = document.createElement('h3');
      h3.className = 'text-primary font-bold text-[16px] mt-0.5';
      h3.textContent = photo.title || 'Campus Moment';
      capLeft.append(catSpan, h3);

      const arrow = document.createElement('span');
      arrow.className = 'material-symbols-outlined text-on-surface-variant';
      arrow.textContent = 'arrow_outward';
      cap.append(capLeft, arrow);

      fig.append(media, cap);
      fig.addEventListener('click', () => openLightboxForElement(fig));
      fig.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightboxForElement(fig);
        }
      });

      grid.appendChild(fig);
    });
  }

  function renderEventsAndNotices(events = [], notices = []) {
    const evGrid = document.getElementById('events-grid');
    if (evGrid) {
      evGrid.innerHTML = '';
      events.forEach((ev) => {
        const card = document.createElement('article');
        card.className = 'theme-card bg-surface-container-lowest p-6 border border-outline-variant/20 shadow-sm flex flex-col justify-between';

        const top = document.createElement('div');
        const dateBadge = document.createElement('span');
        dateBadge.className = 'inline-block px-3 py-1 rounded bg-secondary text-on-secondary text-xs font-bold mb-3';
        dateBadge.textContent = ev.date || 'Upcoming';

        const h3 = document.createElement('h3');
        h3.className = 'text-primary font-bold text-[18px]';
        h3.textContent = ev.title || '';

        const p = document.createElement('p');
        p.className = 'text-sm text-on-surface-variant mt-2 leading-relaxed';
        p.textContent = ev.description || '';

        const loc = document.createElement('div');
        loc.className = 'mt-4 flex items-center gap-2 text-on-surface-variant text-[13px]';
        const locIc = document.createElement('span');
        locIc.className = 'material-symbols-outlined text-[18px]';
        locIc.textContent = 'pin_drop';
        const locTxt = document.createElement('span');
        locTxt.textContent = ev.venue || 'Campus';
        loc.append(locIc, locTxt);
        top.append(dateBadge, h3, p, loc);

        const foot = document.createElement('div');
        foot.className = 'mt-6 pt-4 border-t border-surface-container flex justify-end';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'theme-btn px-4 py-2 bg-primary text-on-primary text-xs font-bold hover:bg-primary-container';
        btn.textContent = 'Register / RSVP';
        btn.addEventListener('click', () => openEventModal(ev));
        foot.appendChild(btn);

        card.append(top, foot);
        evGrid.appendChild(card);
      });
    }

    const nList = document.getElementById('notices-list');
    if (nList) {
      nList.innerHTML = '';
      notices.forEach((nt) => {
        const row = document.createElement('div');
        row.className = 'p-4 rounded-xl bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3';
        const left = document.createElement('div');
        left.className = 'flex items-start gap-3.5';
        const icBox = document.createElement('div');
        icBox.className = 'w-10 h-10 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0';
        icBox.innerHTML = '<span class="material-symbols-outlined text-[20px]">campaign</span>';

        const txt = document.createElement('div');
        const titleRow = document.createElement('div');
        titleRow.className = 'flex flex-wrap items-center gap-2';
        const h3 = document.createElement('h3');
        h3.className = 'text-primary font-bold text-[16px]';
        h3.textContent = nt.title || '';
        const tag = document.createElement('span');
        tag.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-secondary text-on-secondary uppercase';
        tag.textContent = nt.tag || 'Notice';
        titleRow.append(h3, tag);

        const p = document.createElement('p');
        p.className = 'text-on-surface-variant text-[13px] mt-1';
        p.textContent = nt.details || '';
        txt.append(titleRow, p);
        left.append(icBox, txt);

        const right = document.createElement('div');
        right.className = 'flex items-center gap-3 shrink-0 self-end sm:self-center';
        const dt = document.createElement('span');
        dt.className = 'text-[11px] font-bold text-on-surface-variant';
        dt.textContent = nt.date || '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-3.5 py-2 rounded-lg bg-surface-container-lowest text-primary text-xs font-bold shadow-sm';
        btn.textContent = 'View';
        btn.addEventListener('click', () => openNoticeModal(nt));
        right.append(dt, btn);

        row.append(left, right);
        nList.appendChild(row);
      });
    }
  }

  function renderCommunity(data) {
    // Highlights
    const hlGrid = document.getElementById('highlights-grid');
    if (hlGrid) {
      hlGrid.innerHTML = '';
      (data.highlights || []).forEach((hl) => {
        const card = document.createElement('div');
        card.className = 'theme-card p-5 bg-surface-container-lowest border border-outline-variant/20 shadow-sm text-center flex flex-col items-center';
        const val = document.createElement('span');
        val.className = 'text-lg font-bold text-primary';
        val.textContent = hl.value || '';
        const lbl = document.createElement('p');
        lbl.className = 'text-[11px] text-on-surface-variant uppercase font-bold mt-1';
        lbl.textContent = hl.label || '';
        card.append(val, lbl);
        hlGrid.appendChild(card);
      });
    }

    // Testimonials
    const revGrid = document.getElementById('testimonials-grid');
    if (revGrid) {
      revGrid.innerHTML = '';
      (data.testimonials || []).forEach((rev) => {
        const card = document.createElement('article');
        card.className = 'theme-card bg-surface-container-lowest p-6 border border-outline-variant/20 shadow-sm flex flex-col justify-between';
        const quote = document.createElement('p');
        quote.className = 'text-base text-on-surface italic leading-relaxed';
        quote.textContent = `"${rev.quote || ''}"`;

        const foot = document.createElement('div');
        foot.className = 'mt-6 pt-4 border-t border-surface-container';
        const name = document.createElement('h3');
        name.className = 'text-primary font-bold text-[15px]';
        name.textContent = rev.name || '';
        const sub = document.createElement('p');
        sub.className = 'text-on-surface-variant text-xs';
        sub.textContent = rev.subtitle || '';
        foot.append(name, sub);

        card.append(quote, foot);
        revGrid.appendChild(card);
      });
    }

    // Team
    const teamGrid = document.getElementById('team-grid');
    if (teamGrid) {
      teamGrid.innerHTML = '';
      (data.team || []).forEach((m) => {
        const card = document.createElement('article');
        card.className = 'theme-card bg-surface-container-lowest overflow-hidden border border-outline-variant/20 shadow-sm flex flex-col';
        if (m.photo) {
          const img = document.createElement('img');
          img.src = m.photo;
          img.alt = m.name || 'Educator';
          img.loading = 'lazy';
          img.className = 'w-full h-60 object-cover object-top';
          card.appendChild(img);
        }
        const body = document.createElement('div');
        body.className = 'p-5 space-y-1.5';
        const h3 = document.createElement('h3');
        h3.className = 'text-primary font-bold text-[18px]';
        h3.textContent = m.name || '';
        const role = document.createElement('p');
        role.className = 'text-xs text-secondary font-bold';
        role.textContent = m.role || '';
        const bio = document.createElement('p');
        bio.className = 'text-on-surface-variant text-[13px] pt-1';
        bio.textContent = m.bio || '';
        body.append(h3, role, bio);
        card.appendChild(body);
        teamGrid.appendChild(card);
      });
    }
  }

  /* --------------------------------------------------------------------------
     3. Interactive UI: Clock, Triad Tabs, Filters, Lightbox, Modals, Drawer
     -------------------------------------------------------------------------- */
  function initLiveClock() {
    const ticker = document.getElementById('live-time-ticker');
    if (!ticker) return;
    const update = () => {
      ticker.textContent =
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }) + ' IST';
    };
    update();
    setInterval(update, 1000);
  }

  function initTriadTabs() {
    const tablist = document.getElementById('triad-tablist');
    if (!tablist) return;
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));

    function activate(targetTab, focusTab = false) {
      tabs.forEach((tab) => {
        const selected = tab === targetTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        tab.className = selected
          ? 'triad-btn px-6 py-2.5 rounded-lg text-sm font-bold transition-all bg-secondary text-on-secondary shadow-sm'
          : 'triad-btn px-6 py-2.5 rounded-lg text-sm font-bold transition-all text-on-surface-variant hover:text-primary';
      });
      renderTriadPanel(targetTab.dataset.triad);
      if (focusTab) targetTab.focus();
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          activate(tabs[(idx + dir + tabs.length) % tabs.length], true);
        }
      });
    });
  }

  function initGalleryFilters() {
    const container = document.getElementById('gallery-filters');
    if (!container) return;
    const buttons = Array.from(container.querySelectorAll('[data-filter]'));
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        document.querySelectorAll('.gallery-card').forEach((card) => {
          const cats = (card.dataset.category || '').split(/\s+/);
          card.hidden = !(filter === 'all' || cats.includes(filter));
        });
      });
    });
  }

  function openLightboxForElement(trigger) {
    const dialog = document.getElementById('gallery-dialog');
    if (!dialog) return;
    currentLightboxItems = Array.from(document.querySelectorAll('.gallery-card')).filter((el) => !el.hidden);
    currentLightboxIndex = Math.max(0, currentLightboxItems.indexOf(trigger));
    renderLightboxSlide(currentLightboxIndex);
    dialog.showModal();
  }

  function renderLightboxSlide(index) {
    if (!currentLightboxItems.length) return;
    currentLightboxIndex = (index + currentLightboxItems.length) % currentLightboxItems.length;
    const item = currentLightboxItems[currentLightboxIndex];
    const img = item.querySelector('img');
    document.getElementById('lightbox-img').src = img ? img.currentSrc || img.src : '';
    document.getElementById('lightbox-img').alt = img ? img.alt : 'Campus photo';
    document.getElementById('lightbox-badge').textContent = item.dataset.badge || 'Gallery';
    document.getElementById('lightbox-title').textContent = item.dataset.title || 'Campus Moment';
    document.getElementById('lightbox-caption').textContent = item.dataset.caption || '';
    document.getElementById('lightbox-counter').textContent = `${currentLightboxIndex + 1} / ${currentLightboxItems.length}`;
  }

  function initLightboxControls() {
    const dialog = document.getElementById('gallery-dialog');
    if (!dialog) return;
    document.getElementById('lightbox-prev')?.addEventListener('click', () => renderLightboxSlide(currentLightboxIndex - 1));
    document.getElementById('lightbox-next')?.addEventListener('click', () => renderLightboxSlide(currentLightboxIndex + 1));
    dialog.addEventListener('keydown', (e) => {
      if (!dialog.open) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); renderLightboxSlide(currentLightboxIndex - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); renderLightboxSlide(currentLightboxIndex + 1); }
    });
  }

  function openEventModal(ev) {
    const dialog = document.getElementById('event-dialog');
    if (!dialog) return;
    document.getElementById('event-dialog-title').textContent = ev.title || 'Campus Event';
    document.getElementById('event-dialog-meta').textContent = `${ev.date || ''} • ${ev.venue || ''}`;
    document.getElementById('event-name-input').value = `${ev.title || 'Event'} (${ev.date || ''})`;
    const st = document.getElementById('event-status');
    st.hidden = true;
    st.innerHTML = '';
    dialog.showModal();
  }

  function openNoticeModal(nt) {
    const dialog = document.getElementById('info-dialog');
    if (!dialog) return;
    document.getElementById('info-dialog-badge').textContent = nt.tag || 'Notice';
    document.getElementById('info-dialog-title').textContent = nt.title || 'Notice';
    document.getElementById('info-dialog-body').textContent = nt.details || '';
    dialog.showModal();
  }

  function initNavigationDrawer() {
    const drawer = document.getElementById('mobile-drawer');
    const openBtn = document.getElementById('drawer-open');
    const closeBtn = document.getElementById('drawer-close');
    if (!drawer || !openBtn || !closeBtn) return;

    const scroller = drawer.querySelector('.Drawer-scroller');
    const sheet = drawer.querySelector('.Drawer-sheet');

    async function openDrawer() {
      drawer.showModal();
      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      scroller.scrollTo({ left: 0, behavior: 'auto' });
    }
    function closeDrawer() {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
    }

    const threshold = 1 / Math.max(window.innerWidth, 320);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < threshold && drawer.open) {
          drawer.close();
          openBtn.setAttribute('aria-expanded', 'false');
        }
        if (entry.intersectionRatio >= 0.99) openBtn.setAttribute('aria-expanded', 'true');
      },
      { root: drawer, threshold: [threshold, 1] }
    );
    observer.observe(sheet);

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', (e) => { if (!sheet.contains(e.target)) closeDrawer(); });
    drawer.addEventListener('cancel', (e) => { if (e.cancelable) { e.preventDefault(); closeDrawer(); } });
    drawer.querySelectorAll('a[href^="#"], [data-close-drawer]').forEach((el) => el.addEventListener('click', closeDrawer));
  }

  function initDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, d) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((d) => {
      let downOutside = false;
      d.addEventListener('pointerdown', (e) => { downOutside = outside(e, d); });
      d.addEventListener('pointerup', (e) => { if (downOutside && outside(e, d)) d.close(); });
    });
  }

  /* --------------------------------------------------------------------------
     4. Accessible Form Validation & Dual Enquiry Submission (Email + WhatsApp)
     -------------------------------------------------------------------------- */
  function initAccessibleValidation() {
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const syncAria = (el) => {
      if (!el?.matches?.('.form-control')) return;
      const invalid = supportsUserInvalid ? el.matches(':user-invalid') : Boolean(dirtyState.get(el)?.hasBlurred && !el.validity.valid);
      if (!supportsUserInvalid && dirtyState.get(el)?.hasBlurred) {
        el.classList.toggle('user-invalid-fallback', !el.validity.valid);
        el.classList.toggle('user-valid-fallback', el.validity.valid);
      }
      el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
      linkError(el, invalid);
    };

    document.querySelectorAll('.form-control').forEach((el) => el.setAttribute('aria-invalid', 'false'));
    document.addEventListener('blur', (e) => {
      if (!e.target?.matches?.('.form-control')) return;
      const s = dirtyState.get(e.target) || {};
      s.hasBlurred = true;
      dirtyState.set(e.target, s);
      syncAria(e.target);
    }, true);
    document.addEventListener('input', (e) => { if (e.target?.matches?.('.form-control')) syncAria(e.target); });
    document.addEventListener('invalid', (e) => {
      if (!e.target?.matches?.('.form-control')) return;
      dirtyState.set(e.target, { hasBlurred: true });
      syncAria(e.target);
    }, true);
  }

  async function submitDualEnquiry({ subject, payload, whatsappLines, statusBox, submitBtn }) {
    const waUrl = `https://wa.me/${activeWhatsApp}?text=${encodeURIComponent(whatsappLines.filter(Boolean).join('\n'))}`;
    const mailtoUrl = `mailto:${activeEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(whatsappLines.filter(Boolean).join('\n'))}`;

    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    const popupOpened = Boolean(win);

    const orig = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="material-symbols-outlined text-[18px] animate-spin">progress_activity</span><span>Sending...</span>';

    let emailSent = false;
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${activeEmail}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: subject, _template: 'table', _captcha: 'false', ...payload }),
        keepalive: true,
      });
      emailSent = res.ok;
    } catch {
      emailSent = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = orig;
    }

    statusBox.hidden = false;
    statusBox.className = 'mt-4 p-4 rounded-xl border border-tertiary-fixed-dim bg-tertiary-fixed/20 text-primary space-y-3';
    statusBox.innerHTML = '';

    const msg = document.createElement('p');
    msg.className = 'text-sm font-semibold';
    msg.textContent = emailSent
      ? `Thank you! Sent to ${activeEmail}${popupOpened ? ` and opened WhatsApp (${activePhone}).` : '.'}`
      : `Thank you! Use the buttons below to send directly to ${activeEmail} or WhatsApp (${activePhone}).`;

    const btns = document.createElement('div');
    btns.className = 'flex flex-wrap gap-2.5';
    const waBtn = document.createElement('a');
    waBtn.href = waUrl;
    waBtn.target = '_blank';
    waBtn.rel = 'noopener noreferrer';
    waBtn.className = 'px-4 py-2 rounded-lg bg-[#168C48] text-white text-xs font-bold inline-flex items-center gap-1.5';
    waBtn.textContent = `Send on WhatsApp (${activePhone})`;

    const mailBtn = document.createElement('a');
    mailBtn.href = mailtoUrl;
    mailBtn.className = 'px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold inline-flex items-center gap-1.5';
    mailBtn.textContent = 'Send via Email App';

    btns.append(waBtn, mailBtn);
    statusBox.append(msg, btns);
  }

  function initForms() {
    const enquiryForm = document.getElementById('enquiry-form');
    if (enquiryForm) {
      enquiryForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!enquiryForm.checkValidity()) {
          enquiryForm.querySelector(':invalid')?.focus();
          return;
        }
        const fd = new FormData(enquiryForm);
        if (fd.get('_honey')) return;

        const childName = String(fd.get('child_name') || '').trim();
        const dob = String(fd.get('child_dob') || '').trim();
        const parentName = String(fd.get('parent_name') || '').trim();
        const phone = String(fd.get('phone') || '').trim();
        const email = String(fd.get('email') || '').trim() || 'Not provided';
        const city = String(fd.get('city') || '').trim() || 'Dahod';
        const transport = String(fd.get('transport') || 'Not specified');
        const notes = String(fd.get('notes') || '').trim() || 'None';

        await submitDualEnquiry({
          subject: `Admission Enquiry — ${childName} (${parentName})`,
          payload: { 'Child Name': childName, 'Date of Birth': dob, 'Parent Name': parentName, Mobile: phone, Email: email, City: city, Transport: transport, Notes: notes },
          whatsappLines: [
            '*New Admission Enquiry*',
            `• Child Name: ${childName}`,
            `• Date of Birth: ${dob}`,
            `• Parent Name: ${parentName}`,
            `• Mobile: ${phone}`,
            `• Email: ${email}`,
            `• City: ${city}`,
            `• Transport: ${transport}`,
            `• Notes: ${notes}`,
          ],
          statusBox: document.getElementById('enquiry-status'),
          submitBtn: document.getElementById('enquiry-submit-btn'),
        });
        enquiryForm.reset();
      });
    }

    const visitForm = document.getElementById('visit-form');
    if (visitForm) {
      let selectedDate = 'Friday';
      let selectedBatch = 'Morning Batch (09:30 AM - 11:00 AM)';
      const dateBtns = Array.from(document.querySelectorAll('[data-visit-date]'));
      dateBtns.forEach((b) => b.addEventListener('click', () => {
        selectedDate = b.dataset.visitDate;
        dateBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));
      const batchBtns = Array.from(document.querySelectorAll('[data-visit-batch]'));
      batchBtns.forEach((b) => b.addEventListener('click', () => {
        selectedBatch = b.dataset.visitBatch;
        batchBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));

      visitForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!visitForm.checkValidity()) {
          visitForm.querySelector(':invalid')?.focus();
          return;
        }
        const fd = new FormData(visitForm);
        const parentName = String(fd.get('visit_parent') || '').trim();
        const phone = String(fd.get('visit_phone') || '').trim();
        await submitDualEnquiry({
          subject: `Campus Visit Request — ${selectedDate} (${parentName})`,
          payload: { 'Booking Type': 'Campus Visit', Day: selectedDate, Time: selectedBatch, Parent: parentName, Mobile: phone },
          whatsappLines: ['*Campus Visit Request*', `• Day: ${selectedDate}`, `• Time: ${selectedBatch}`, `• Parent: ${parentName}`, `• Mobile: ${phone}`],
          statusBox: document.getElementById('visit-status'),
          submitBtn: document.getElementById('visit-submit-btn'),
        });
        visitForm.reset();
      });
    }

    const eventForm = document.getElementById('event-form');
    if (eventForm) {
      eventForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!eventForm.checkValidity()) {
          eventForm.querySelector(':invalid')?.focus();
          return;
        }
        const fd = new FormData(eventForm);
        const eventName = String(fd.get('event_name') || '').trim();
        const parentName = String(fd.get('event_parent') || '').trim();
        const phone = String(fd.get('event_phone') || '').trim();
        await submitDualEnquiry({
          subject: `Event RSVP — ${eventName} (${parentName})`,
          payload: { Event: eventName, Parent: parentName, Mobile: phone },
          whatsappLines: ['*Event Registration*', `• Event: ${eventName}`, `• Parent: ${parentName}`, `• Mobile: ${phone}`],
          statusBox: document.getElementById('event-status'),
          submitBtn: document.getElementById('event-submit-btn'),
        });
        eventForm.reset();
        document.getElementById('event-name-input').value = eventName;
      });
    }
  }

  /* --------------------------------------------------------------------------
     Boot Dynamic Website
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', async () => {
    initLiveClock();
    initNavigationDrawer();
    initDialogLightDismissFallback();
    initTriadTabs();
    initGalleryFilters();
    initLightboxControls();
    initAccessibleValidation();
    initForms();

    try {
      activeSiteData = await fetchSiteData();
      applyTheme(activeSiteData.theme);
      renderIdentityAndHero(activeSiteData);
      renderTriadPanel(activeTriadMode);
      renderApproachPathwayDomains(activeSiteData);
      renderCampusSpaces(activeSiteData.campusSpaces || []);
      renderGallery(activeSiteData.gallery || []);
      renderEventsAndNotices(activeSiteData.events || [], activeSiteData.notices || []);
      renderCommunity(activeSiteData);
      applyVisibility(activeSiteData.visibility || {}, activeSiteData);
    } catch (err) {
      console.error('Could not load site configuration:', err);
    }
  });
})();
