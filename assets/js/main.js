/**
 * American School Dahod — Interactive Client Script
 * Zero inline handlers; progressive enhancement with accessible fallbacks.
 */

(() => {
  'use strict';

  const SCHOOL_EMAIL = 'americanschool.dhd@gmail.com';
  const SCHOOL_WHATSAPP_NUMBER = '917303030080';
  const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${SCHOOL_EMAIL}`;

  /* --------------------------------------------------------------------------
     1. Live IST Clock Ticker
     -------------------------------------------------------------------------- */
  function initLiveClock() {
    const ticker = document.getElementById('live-time-ticker');
    if (!ticker) return;

    const update = () => {
      const now = new Date();
      ticker.textContent =
        now.toLocaleTimeString('en-IN', {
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

  /* --------------------------------------------------------------------------
     2. Play • Learn • Fun Interactive Triad Tabs
     -------------------------------------------------------------------------- */
  function initTriadTabs() {
    const tablist = document.getElementById('triad-tablist');
    if (!tablist) return;

    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    const panels = Array.from(document.querySelectorAll('.triad-panel'));

    function activateTab(targetTab, focusTab = false) {
      const mode = targetTab.dataset.triad;
      tabs.forEach((tab) => {
        const isSelected = tab === targetTab;
        tab.setAttribute('aria-selected', String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
        if (isSelected) {
          tab.className =
            'triad-btn px-6 py-2.5 rounded-lg font-label-lg text-label-lg font-bold transition-all bg-secondary text-on-secondary shadow-sm';
        } else {
          tab.className =
            'triad-btn px-6 py-2.5 rounded-lg font-label-lg text-label-lg font-bold transition-all text-on-surface-variant hover:text-primary';
        }
      });

      panels.forEach((panel) => {
        const show = panel.id === `panel-${mode}`;
        panel.classList.toggle('hidden', !show);
        panel.classList.toggle('grid', show);
      });

      if (focusTab) targetTab.focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const next = tabs[(index + dir + tabs.length) % tabs.length];
          activateTab(next, true);
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     3. Swipeable Mobile Navigation Drawer (<dialog class="Drawer">)
     -------------------------------------------------------------------------- */
  function initNavigationDrawer() {
    const drawer = document.getElementById('mobile-drawer');
    const openBtn = document.getElementById('drawer-open');
    const closeBtn = document.getElementById('drawer-close');
    if (!drawer || !openBtn || !closeBtn) return;

    const scroller = drawer.querySelector('.Drawer-scroller');
    const sheet = drawer.querySelector('.Drawer-sheet');
    if (!scroller || !sheet) return;

    async function openDrawer() {
      drawer.showModal();
      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r))
        );
      }
      scroller.scrollTo({ left: 0, behavior: 'auto' });
    }

    function closeDrawer() {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
    }

    if (!CSS.supports('animation-timeline: scroll()')) {
      scroller.addEventListener('scroll', () => {
        const width = sheet.offsetWidth || 1;
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      });
    }

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          openBtn.setAttribute('aria-expanded', 'false');
        }
        if (entry.intersectionRatio >= 0.99) {
          openBtn.setAttribute('aria-expanded', 'true');
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] }
    );
    observer.observe(sheet);

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);

    drawer.addEventListener('click', (event) => {
      if (!sheet.contains(event.target)) {
        closeDrawer();
      }
    });

    drawer.addEventListener('cancel', (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    });

    drawer.querySelectorAll('a[href^="#"], button[data-close-drawer]').forEach((el) => {
      el.addEventListener('click', () => {
        closeDrawer();
      });
    });
  }

  /* --------------------------------------------------------------------------
     4. Light-Dismiss Polyfill for Native <dialog closedby="any">
     -------------------------------------------------------------------------- */
  function initDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) {
          dialog.close();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     5. Category Filters (Student Life & Campus Photo Gallery)
     -------------------------------------------------------------------------- */
  function initFilterGroup(containerId, cardSelector) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const buttons = Array.from(container.querySelectorAll('[data-filter]'));
    const cards = Array.from(document.querySelectorAll(cardSelector));

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;

        buttons.forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-pressed', String(active));
        });

        cards.forEach((card) => {
          const categories = (card.dataset.category || '').split(/\s+/);
          const match = filter === 'all' || categories.includes(filter);
          card.hidden = !match;
        });
      });
    });
  }

  /* --------------------------------------------------------------------------
     6. Photo Gallery Lightbox (<dialog id="gallery-dialog">)
     -------------------------------------------------------------------------- */
  function initGalleryLightbox() {
    const dialog = document.getElementById('gallery-dialog');
    if (!dialog) return;

    const imgEl = document.getElementById('lightbox-img');
    const badgeEl = document.getElementById('lightbox-badge');
    const titleEl = document.getElementById('lightbox-title');
    const captionEl = document.getElementById('lightbox-caption');
    const counterEl = document.getElementById('lightbox-counter');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');

    let currentItems = [];
    let currentIndex = 0;

    function getVisibleItems(groupName) {
      return Array.from(
        document.querySelectorAll(`[data-lightbox-group="${groupName}"]`)
      ).filter((el) => !el.hidden);
    }

    function renderSlide(index) {
      if (!currentItems.length) return;
      currentIndex = (index + currentItems.length) % currentItems.length;
      const item = currentItems[currentIndex];
      const img = item.querySelector('img');

      imgEl.src = img ? img.currentSrc || img.src : '';
      imgEl.alt = img ? img.alt : item.dataset.title || 'Campus photo';
      badgeEl.textContent = item.dataset.badge || 'Campus Moment';
      titleEl.textContent = item.dataset.title || 'American School Dahod';
      captionEl.textContent = item.dataset.caption || '';
      counterEl.textContent = `${currentIndex + 1} / ${currentItems.length}`;
    }

    document.querySelectorAll('[data-lightbox-group]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const group = trigger.dataset.lightboxGroup;
        currentItems = getVisibleItems(group);
        const idx = currentItems.indexOf(trigger);
        renderSlide(idx >= 0 ? idx : 0);
        dialog.showModal();
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger.click();
        }
      });
    });

    prevBtn?.addEventListener('click', () => renderSlide(currentIndex - 1));
    nextBtn?.addEventListener('click', () => renderSlide(currentIndex + 1));

    dialog.addEventListener('keydown', (e) => {
      if (!dialog.open) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        renderSlide(currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        renderSlide(currentIndex + 1);
      }
    });
  }

  /* --------------------------------------------------------------------------
     7. Accessible Post-Interaction Form Validation (:user-invalid + ARIA)
     -------------------------------------------------------------------------- */
  function initAccessibleValidation() {
    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);
    let announceTimer;
    let announcedField;

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy
        .querySelectorAll('[role="img"][aria-label]')
        .forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 450);
    };

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const checkIsInvalid = (el) => {
      if (supportsUserInvalid) {
        return el.matches(':user-invalid');
      }
      const state = dirtyState.get(el);
      return Boolean(state?.hasBlurred && !el.validity.valid);
    };

    const syncAria = (el, announce = false) => {
      if (!el?.matches?.('.form-control')) return;

      const invalid = checkIsInvalid(el);
      if (!supportsUserInvalid && dirtyState.get(el)?.hasBlurred) {
        el.classList.toggle('user-invalid-fallback', !el.validity.valid);
        el.classList.toggle('user-valid-fallback', el.validity.valid);
      }

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    document.querySelectorAll('.form-control').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    document.addEventListener(
      'blur',
      (e) => {
        const el = e.target;
        if (!el?.matches?.('.form-control')) return;
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(el, state);
        syncAria(el, true);
      },
      true
    );

    document.addEventListener('input', (e) => {
      const el = e.target;
      if (!el?.matches?.('.form-control')) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
      if (el.hasAttribute('aria-invalid')) syncAria(el, false);
    });

    document.addEventListener(
      'change',
      (e) => {
        const el = e.target;
        if (!el?.matches?.('.form-control')) return;
        const state = dirtyState.get(el) || { hasInteracted: true, hasBlurred: true };
        state.hasBlurred = true;
        dirtyState.set(el, state);
        syncAria(el, true);
      },
      true
    );

    document.addEventListener(
      'invalid',
      (e) => {
        const el = e.target;
        if (!el?.matches?.('.form-control')) return;
        dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
        announced.add(el);
        syncAria(el, false);
      },
      true
    );

    document.addEventListener(
      'reset',
      (e) => {
        const form = e.target;
        setTimeout(() => {
          [...(form.elements || [])].forEach((el) => {
            dirtyState.delete(el);
            el.classList?.remove('user-invalid-fallback', 'user-valid-fallback');
            if (el.matches?.('.form-control')) syncAria(el, false);
          });
        });
      },
      true
    );
  }

  /* --------------------------------------------------------------------------
     8. Dual Submission Helper: Email (americanschool.dhd@gmail.com) + WhatsApp (+91 7303030080)
     -------------------------------------------------------------------------- */
  function buildWhatsAppUrl(lines) {
    const text = lines.filter(Boolean).join('\n');
    return `https://wa.me/${SCHOOL_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function buildMailtoUrl(subject, lines) {
    return `mailto:${SCHOOL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      lines.filter(Boolean).join('\n')
    )}`;
  }

  async function submitDualEnquiry({
    subject,
    payload,
    whatsappLines,
    statusBox,
    submitBtn,
    openWhatsAppNow = true,
  }) {
    const waUrl = buildWhatsAppUrl(whatsappLines);
    const mailtoUrl = buildMailtoUrl(subject, whatsappLines);

    // Trigger WhatsApp synchronously inside the user submit gesture to avoid popup blockers
    let popupOpened = false;
    if (openWhatsAppNow) {
      const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
      popupOpened = Boolean(win);
    }

    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML =
      '<span class="material-symbols-outlined text-[18px] animate-spin">progress_activity</span><span>Sending Enquiry...</span>';

    let emailSent = false;
    try {
      const res = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: subject,
          _template: 'table',
          _captcha: 'false',
          ...payload,
        }),
        keepalive: true,
      });
      emailSent = res.ok;
    } catch {
      emailSent = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }

    statusBox.hidden = false;
    statusBox.className =
      'mt-4 p-4 rounded-xl border border-tertiary-fixed-dim bg-tertiary-fixed/20 text-primary space-y-3';

    const emailNote = emailSent
      ? `Your enquiry has been sent to <strong>${SCHOOL_EMAIL}</strong>.`
      : `Please tap <strong>Send via Email App</strong> below if your browser is offline or blocked external email delivery.`;

    const waNote = popupOpened
      ? `WhatsApp chat for <strong>+91 73030 30080</strong> opened in a new tab.`
      : `Tap <strong>Send on WhatsApp (+91 73030 30080)</strong> below to complete your WhatsApp message.`;

    statusBox.innerHTML = `
      <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-tertiary-container text-[24px] shrink-0">check_circle</span>
        <div class="text-body-sm">
          <p class="font-bold text-primary text-[15px]">Thank you! Enquiry Prepared &amp; Submitted</p>
          <p class="text-on-surface-variant mt-1">${emailNote} ${waNote}</p>
        </div>
      </div>
      <div class="flex flex-wrap gap-2.5 pt-1">
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer"
           class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#168C48] text-white font-label-md font-bold hover:brightness-110 transition-all">
          <span class="material-symbols-outlined text-[16px]">chat</span>
          <span>Send on WhatsApp (+91 73030 30080)</span>
        </a>
        <a href="${mailtoUrl}"
           class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white font-label-md font-bold hover:bg-primary-container transition-all">
          <span class="material-symbols-outlined text-[16px]">mail</span>
          <span>Send via Email App</span>
        </a>
      </div>
    `;
    statusBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* --------------------------------------------------------------------------
     9. Wire Admission Enquiry Form, Campus Visit Form & Event Registration
     -------------------------------------------------------------------------- */
  function initEnquiryForm() {
    const form = document.getElementById('enquiry-form');
    const statusBox = document.getElementById('enquiry-status');
    const submitBtn = document.getElementById('enquiry-submit-btn');
    if (!form || !statusBox || !submitBtn) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        firstInvalid?.focus();
        return;
      }

      const data = new FormData(form);
      if (data.get('_honey')) return;

      const childName = String(data.get('child_name') || '').trim();
      const dob = String(data.get('child_dob') || '').trim();
      const parentName = String(data.get('parent_name') || '').trim();
      const phone = String(data.get('phone') || '').trim();
      const email = String(data.get('email') || '').trim() || 'Not provided';
      const city = String(data.get('city') || '').trim() || 'Dahod';
      const transport = String(data.get('transport') || 'Not specified');
      const notes = String(data.get('notes') || '').trim() || 'No extra notes';

      const lines = [
        '*New Admission Enquiry — American School Dahod*',
        `• Child's Name: ${childName}`,
        `• Date of Birth: ${dob}`,
        `• Parent / Guardian: ${parentName}`,
        `• Mobile / WhatsApp: ${phone}`,
        `• Email: ${email}`,
        `• City / Area: ${city}`,
        `• School Transport: ${transport}`,
        `• Message: ${notes}`,
      ];

      await submitDualEnquiry({
        subject: `New Admission Enquiry — ${childName} (${parentName})`,
        payload: {
          'Child Name': childName,
          'Date of Birth': dob,
          'Parent / Guardian': parentName,
          'Mobile / WhatsApp': phone,
          'Parent Email': email,
          'City / Area': city,
          'School Transport': transport,
          Message: notes,
        },
        whatsappLines: lines,
        statusBox,
        submitBtn,
      });

      form.reset();
    });
  }

  function initVisitBooking() {
    const form = document.getElementById('visit-form');
    const statusBox = document.getElementById('visit-status');
    const submitBtn = document.getElementById('visit-submit-btn');
    if (!form || !statusBox || !submitBtn) return;

    let selectedDate = 'Friday';
    let selectedBatch = 'Morning Batch (09:30 AM - 11:00 AM)';

    const dateButtons = Array.from(document.querySelectorAll('[data-visit-date]'));
    dateButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedDate = btn.dataset.visitDate;
        dateButtons.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
      });
    });

    const batchButtons = Array.from(document.querySelectorAll('[data-visit-batch]'));
    batchButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedBatch = btn.dataset.visitBatch;
        batchButtons.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        firstInvalid?.focus();
        return;
      }

      const data = new FormData(form);
      const parentName = String(data.get('visit_parent') || '').trim();
      const phone = String(data.get('visit_phone') || '').trim();

      const lines = [
        '*Campus Visit Request — American School Dahod*',
        `• Preferred Day: ${selectedDate}`,
        `• Time Window: ${selectedBatch}`,
        `• Parent Name: ${parentName}`,
        `• Contact Mobile: ${phone}`,
      ];

      await submitDualEnquiry({
        subject: `Campus Visit Booking — ${selectedDate} (${parentName})`,
        payload: {
          'Booking Type': 'Campus Visit Tour',
          'Preferred Day': selectedDate,
          'Time Window': selectedBatch,
          'Parent Name': parentName,
          'Mobile Number': phone,
        },
        whatsappLines: lines,
        statusBox,
        submitBtn,
      });

      form.reset();
    });
  }

  function initEventRegistration() {
    const dialog = document.getElementById('event-dialog');
    const titleEl = document.getElementById('event-dialog-title');
    const metaEl = document.getElementById('event-dialog-meta');
    const eventInput = document.getElementById('event-name-input');
    const form = document.getElementById('event-form');
    const statusBox = document.getElementById('event-status');
    const submitBtn = document.getElementById('event-submit-btn');
    if (!dialog || !form || !statusBox || !submitBtn) return;

    document.querySelectorAll('[data-event-title]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const title = btn.dataset.eventTitle || 'Campus Event';
        const date = btn.dataset.eventDate || '';
        const venue = btn.dataset.eventVenue || 'American School Dahod';
        titleEl.textContent = title;
        metaEl.textContent = `${date} • ${venue}`;
        eventInput.value = `${title} (${date})`;
        statusBox.hidden = true;
        statusBox.innerHTML = '';
        dialog.showModal();
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.querySelector(':invalid')?.focus();
        return;
      }

      const data = new FormData(form);
      const eventName = String(data.get('event_name') || '').trim();
      const parentName = String(data.get('event_parent') || '').trim();
      const phone = String(data.get('event_phone') || '').trim();

      const lines = [
        '*Campus Event Registration — American School Dahod*',
        `• Event: ${eventName}`,
        `• Parent / Guardian: ${parentName}`,
        `• Mobile / WhatsApp: ${phone}`,
      ];

      await submitDualEnquiry({
        subject: `Event Registration — ${eventName} (${parentName})`,
        payload: {
          'Registration Type': 'Campus Event',
          Event: eventName,
          'Parent / Guardian': parentName,
          'Mobile / WhatsApp': phone,
        },
        whatsappLines: lines,
        statusBox,
        submitBtn,
      });

      form.reset();
      eventInput.value = eventName;
    });
  }

  /* --------------------------------------------------------------------------
     10. Info / Notice / Portal Dialog Modal
     -------------------------------------------------------------------------- */
  function initInfoModal() {
    const dialog = document.getElementById('info-dialog');
    const badgeEl = document.getElementById('info-dialog-badge');
    const titleEl = document.getElementById('info-dialog-title');
    const bodyEl = document.getElementById('info-dialog-body');
    const ctaEl = document.getElementById('info-dialog-cta');
    if (!dialog || !badgeEl || !titleEl || !bodyEl || !ctaEl) return;

    const modalData = {
      'notice-admissions': {
        badge: 'Urgent Notice',
        title: 'Admissions Open — Welcoming Young Learners',
        body: 'We are welcoming new enquiries and campus visits for the upcoming academic session at American School Dahod. Families can book a guided campus walk or submit an admission enquiry online in under a minute.',
        ctaText: 'Go to Enquiry Form',
        ctaHref: '#admissions-roadmap',
      },
      'notice-showcase': {
        badge: 'Campus Highlight',
        title: 'Annual Joy of Learning & Activity Showcase',
        body: 'Our young learners are preparing art exhibitions, joyful stage performances, music recitals, and fun outdoor team games. Parents and families are warmly invited to visit and cheer!',
        ctaText: 'Book a Family Visit',
        ctaHref: '#book-visit',
      },
      'notice-transport': {
        badge: 'Transport Update',
        title: 'GPS-Enabled School Transport Across Dahod & Nearby Hubs',
        body: 'Safe, comfortable, GPS-monitored school buses with trained attendants serve Dahod, Jhalod, Limdi, and nearby neighborhoods. Contact our office on +91 73030 30080 for exact stop timings.',
        ctaText: 'Enquire About Bus Routes',
        ctaHref: '#admissions-roadmap',
      },
      'portal-connect': {
        badge: 'Parent Connect',
        title: 'Parent & Campus Assistance Desk',
        body: `Need quick updates on admissions, school timings, bus routes, or campus events? Reach our dedicated school office directly by phone/WhatsApp at +91 73030 30080 or email ${SCHOOL_EMAIL}.`,
        ctaText: 'Message on WhatsApp',
        ctaHref: `https://wa.me/${SCHOOL_WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello American School Dahod, I would like information from the Parent Connect Desk.')}`,
        external: true,
      },
      'privacy-policy': {
        badge: 'Privacy Policy',
        title: 'Family & Student Privacy Commitment',
        body: 'American School Dahod respects your family’s privacy. Information submitted through our online enquiry or campus visit forms is used solely by our admissions and parent relations team to respond to your request.',
        ctaText: 'Contact Admissions',
        ctaHref: '#admissions-roadmap',
      },
      'terms-enrollment': {
        badge: 'Enrollment Info',
        title: 'Simple & Transparent Admission Process',
        body: 'Submit an enquiry online, visit our child-friendly Dahod campus with your child, and complete interaction & verification with our welcoming academic team. No hidden steps.',
        ctaText: 'Start Enquiry',
        ctaHref: '#admissions-roadmap',
      },
    };

    document.querySelectorAll('[data-modal-key]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const key = trigger.dataset.modalKey;
        const info = modalData[key];
        if (!info) return;

        badgeEl.textContent = info.badge;
        titleEl.textContent = info.title;
        bodyEl.textContent = info.body;
        ctaEl.textContent = info.ctaText;
        ctaEl.href = info.ctaHref;
        if (info.external) {
          ctaEl.target = '_blank';
          ctaEl.rel = 'noopener noreferrer';
        } else {
          ctaEl.removeAttribute('target');
          ctaEl.removeAttribute('rel');
        }
        dialog.showModal();
      });
    });

    ctaEl.addEventListener('click', () => {
      if (!ctaEl.target) {
        dialog.close();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Initialize All Modules
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initLiveClock();
    initTriadTabs();
    initNavigationDrawer();
    initDialogLightDismissFallback();
    initFilterGroup('student-life-filters', '.life-card');
    initFilterGroup('gallery-filters', '.gallery-card');
    initGalleryLightbox();
    initAccessibleValidation();
    initEnquiryForm();
    initVisitBooking();
    initEventRegistration();
    initInfoModal();
  });
})();
