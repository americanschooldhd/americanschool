/**
 * American School Dahod — WordPress-Style Admin & Theme Customizer Script
 * Supports GoDaddy PHP backend (api.php) AND automatic local browser preview fallback.
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'asd_site_data_v1';
  const LOCAL_AUTH_KEY = 'asd_local_admin_auth_v1';

  const THEME_PRESETS = [
    {
      id: 'modern-navy',
      name: 'Modern Navy & Red',
      desc: 'Classic American School Dahod colors',
      primaryColor: '#002144',
      primaryContainerColor: '#19375c',
      secondaryColor: '#ba002d',
      secondaryHoverColor: '#e02641',
      accentColor: '#43b9b5',
      bgColor: '#f9f9ff',
      surfaceColor: '#ffffff',
      surfaceLowColor: '#f1f3ff',
      textColor: '#121b2e',
      mutedColor: '#43474e',
    },
    {
      id: 'sunny-sky',
      name: 'Sunny Sky & Coral',
      desc: 'Bright, cheerful kids-first palette',
      primaryColor: '#0b4f8a',
      primaryContainerColor: '#1565c0',
      secondaryColor: '#e65100',
      secondaryHoverColor: '#f57c00',
      accentColor: '#00acc1',
      bgColor: '#f5fbff',
      surfaceColor: '#ffffff',
      surfaceLowColor: '#e6f4fe',
      textColor: '#0f2537',
      mutedColor: '#475b6d',
    },
    {
      id: 'mint-berry',
      name: 'Playful Berry & Mint',
      desc: 'Warm playful plum with fresh teal',
      primaryColor: '#2d1e5f',
      primaryContainerColor: '#453185',
      secondaryColor: '#d81b60',
      secondaryHoverColor: '#ec407a',
      accentColor: '#00bfa5',
      bgColor: '#fbf9ff',
      surfaceColor: '#ffffff',
      surfaceLowColor: '#f2edff',
      textColor: '#1f1638',
      mutedColor: '#52496b',
    },
    {
      id: 'royal-emerald',
      name: 'Emerald & Warm Gold',
      desc: 'Calm nature green with warm amber',
      primaryColor: '#064e3b',
      primaryContainerColor: '#047857',
      secondaryColor: '#d97706',
      secondaryHoverColor: '#f59e0b',
      accentColor: '#14b8a6',
      bgColor: '#f6fdf9',
      surfaceColor: '#ffffff',
      surfaceLowColor: '#e8f8f0',
      textColor: '#0c2920',
      mutedColor: '#3f5f54',
    },
  ];

  const COLOR_FIELDS = [
    { key: 'primaryColor', label: 'Primary Color (Header & Headings)' },
    { key: 'primaryContainerColor', label: 'Primary Gradient / Dark Accent' },
    { key: 'secondaryColor', label: 'Accent / CTA Button Color' },
    { key: 'secondaryHoverColor', label: 'CTA Hover Color' },
    { key: 'accentColor', label: 'Highlight Glow / Focus Color' },
    { key: 'bgColor', label: 'Page Background' },
    { key: 'surfaceColor', label: 'Card Surface Background' },
    { key: 'surfaceLowColor', label: 'Alternate Section Background' },
    { key: 'textColor', label: 'Main Text Color' },
  ];

  const VISIBILITY_LABELS = [
    { key: 'hero', label: 'Hero Welcome Section' },
    { key: 'triad', label: 'Play • Learn • Fun Tabs' },
    { key: 'approach', label: 'Learning Approach Pillars' },
    { key: 'pathway', label: 'Growth Pathway Steps' },
    { key: 'domains', label: 'Explore Your World Domains' },
    { key: 'campusSpaces', label: 'Campus Spaces Showcase' },
    { key: 'gallery', label: 'Campus Photo Gallery' },
    { key: 'events', label: 'Upcoming Events' },
    { key: 'notices', label: 'Digital Notice Board' },
    { key: 'enquiry', label: 'Admission Enquiry Form' },
    { key: 'visit', label: 'Book a Campus Visit' },
    { key: 'highlights', label: 'School Highlights / Awards' },
    { key: 'testimonials', label: 'Parent Voices / Reviews' },
    { key: 'team', label: 'Educators & Leadership' },
    { key: 'ctaBanner', label: 'Bottom Call-To-Action Banner' },
  ];

  const state = {
    phpMode: false,
    needsSetup: false,
    csrfToken: '',
    username: 'admin',
    data: null,
    dirty: false,
  };

  /* --------------------------------------------------------------------------
     Utilities: Toast, Dirty State, Image Compression
     -------------------------------------------------------------------------- */
  function showToast(message, type = 'success') {
    const region = document.getElementById('toast-region');
    if (!region) return;

    const toast = document.createElement('div');
    toast.className = 'toast-item flex items-center justify-between gap-3';
    if ('popover' in HTMLElement.prototype) {
      toast.setAttribute('popover', 'manual');
    }

    const left = document.createElement('div');
    left.className = 'flex items-center gap-2.5 text-sm font-semibold';
    const icon = document.createElement('span');
    icon.className = `material-symbols-outlined text-[20px] ${
      type === 'error' ? 'text-red-600' : 'text-emerald-600'
    }`;
    icon.textContent = type === 'error' ? 'error' : 'check_circle';
    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    left.append(icon, msgSpan);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.className = 'w-7 h-7 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-500 shrink-0';
    closeBtn.innerHTML = '<span class="material-symbols-outlined text-[16px]">close</span>';
    closeBtn.addEventListener('click', () => {
      if (toast.hidePopover) {
        try { toast.hidePopover(); } catch { /* ignore */ }
      }
      toast.remove();
    });

    toast.append(left, closeBtn);
    region.appendChild(toast);
    if (toast.showPopover) {
      try { toast.showPopover(); } catch { /* ignore */ }
    }

    setTimeout(() => {
      if (toast.isConnected) {
        if (toast.hidePopover) {
          try { toast.hidePopover(); } catch { /* ignore */ }
        }
        toast.remove();
      }
    }, 4500);
  }

  function markDirty(isDirty = true) {
    state.dirty = isDirty;
    const pill = document.getElementById('unsaved-pill');
    if (pill) pill.hidden = !isDirty;
  }

  function resizeImageToDataUrl(file, maxWidth = 1400, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result));
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          resolve(canvas.toDataURL(outMime, quality));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
    }
    if (state.phpMode) {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('api.php?action=upload', {
        method: 'POST',
        headers: { 'X-CSRF-Token': state.csrfToken },
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Image upload failed.');
      }
      return json.url;
    }
    // Browser Preview fallback: compress nicely to fit localStorage cleanly
    return resizeImageToDataUrl(file, 1200, 0.82);
  }

  /* --------------------------------------------------------------------------
     Backend Detection, Auth & Data Load/Save
     -------------------------------------------------------------------------- */
  async function loadBaseJson() {
    const res = await fetch(`data/site-data.json?t=${Date.now()}`);
    if (!res.ok) throw new Error('Could not load data/site-data.json');
    return res.json();
  }

  async function checkBackendAndInit() {
    const modeBadge = document.getElementById('auth-mode-badge');
    const authTitle = document.getElementById('auth-title');
    const authSub = document.getElementById('auth-subtitle');
    const confirmWrap = document.getElementById('auth-confirm-wrap');
    const submitLabel = document.getElementById('auth-submit-label');

    try {
      const res = await fetch(`api.php?action=status&t=${Date.now()}`);
      const text = await res.text();
      const json = JSON.parse(text);
      if (json && json.phpBackend) {
        state.phpMode = true;
        state.needsSetup = Boolean(json.needsSetup);
        state.csrfToken = json.csrfToken || '';
        if (json.authenticated) {
          state.username = json.username || 'admin';
          await enterStudio();
          return;
        }
        if (state.needsSetup) {
          authTitle.textContent = 'First-Time Admin Setup';
          authSub.textContent = 'Create your private admin username & password';
          confirmWrap.hidden = false;
          submitLabel.textContent = 'Create Admin Account';
          modeBadge.textContent = 'GoDaddy PHP Server connected. Create your password once to lock the Admin Panel.';
        } else {
          modeBadge.textContent = 'GoDaddy PHP Server connected. Sign in to edit and publish live changes.';
        }
        return;
      }
    } catch {
      // No PHP backend running (static / local Node preview)
    }

    state.phpMode = false;
    const localAuthRaw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (!localAuthRaw) {
      state.needsSetup = true;
      authTitle.textContent = 'Studio Access Setup';
      authSub.textContent = 'Browser Preview Mode (No PHP server detected)';
      confirmWrap.hidden = false;
      submitLabel.textContent = 'Open Admin Studio';
      modeBadge.textContent =
        'Running in Local Browser Preview Mode. Changes preview immediately in this browser; upload to GoDaddy PHP hosting for live multi-device publishing.';
    } else {
      modeBadge.textContent =
        'Running in Local Browser Preview Mode. Sign in with your studio password to edit & export.';
    }
  }

  async function enterStudio() {
    if (state.phpMode) {
      const res = await fetch(`api.php?action=public&t=${Date.now()}`);
      const json = await res.json();
      state.data = json.data || (await loadBaseJson());
      document.getElementById('sync-mode-label').textContent = 'Live Server Sync (GoDaddy PHP)';
    } else {
      const localRaw = localStorage.getItem(STORAGE_KEY);
      state.data = localRaw ? JSON.parse(localRaw) : await loadBaseJson();
      document.getElementById('sync-mode-label').textContent = 'Browser Preview Mode (Export JSON)';
      const credCard = document.getElementById('php-credentials-card');
      if (credCard) credCard.hidden = true;
    }

    document.getElementById('auth-gate').hidden = true;
    document.getElementById('admin-app').hidden = false;
    markDirty(false);
    renderAllEditors();
  }

  async function saveAllData() {
    const saveBtn = document.getElementById('save-all-btn');
    saveBtn.disabled = true;
    try {
      if (state.phpMode) {
        const res = await fetch('api.php?action=save', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': state.csrfToken,
          },
          body: JSON.stringify({ data: state.data }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || 'Could not save site data.');
        }
        showToast('Published live to website!');
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
        showToast('Saved to browser preview! Open Live Site to view.');
      }
      markDirty(false);
    } catch (err) {
      showToast(err.message || 'Save failed.', 'error');
    } finally {
      saveBtn.disabled = false;
    }
  }

  /* --------------------------------------------------------------------------
     Auth Form & Password Toggle
     -------------------------------------------------------------------------- */
  function initAuthForm() {
    const form = document.getElementById('auth-form');
    const passInput = document.getElementById('auth-pass');
    const toggleBtn = document.getElementById('toggle-auth-pass');
    const errBox = document.getElementById('auth-error');

    toggleBtn.addEventListener('click', () => {
      const showing = passInput.type === 'text';
      passInput.type = showing ? 'password' : 'text';
      toggleBtn.setAttribute('aria-pressed', String(!showing));
      toggleBtn.textContent = showing ? 'Show password' : 'Hide password';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.classList.add('hidden');
      const username = document.getElementById('auth-user').value.trim();
      const password = passInput.value;
      const confirmPass = document.getElementById('auth-pass-confirm').value;

      if (username.length < 3) {
        errBox.textContent = 'Username must be at least 3 characters.';
        errBox.classList.remove('hidden');
        return;
      }
      if (password.length < 6) {
        errBox.textContent = 'Password must be at least 6 characters.';
        errBox.classList.remove('hidden');
        return;
      }
      if (state.needsSetup && password !== confirmPass) {
        errBox.textContent = 'Passwords do not match.';
        errBox.classList.remove('hidden');
        return;
      }

      if (state.phpMode) {
        try {
          const endpoint = state.needsSetup ? 'api.php?action=setup' : 'api.php?action=login';
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
          });
          const json = await res.json();
          if (!res.ok || !json.ok) {
            throw new Error(json.error || 'Authentication failed.');
          }
          state.csrfToken = json.csrfToken;
          state.username = json.username;
          await enterStudio();
        } catch (err) {
          errBox.textContent = err.message;
          errBox.classList.remove('hidden');
        }
      } else {
        if (state.needsSetup) {
          localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify({ username, password }));
        } else {
          const saved = JSON.parse(localStorage.getItem(LOCAL_AUTH_KEY) || '{}');
          if (saved.username !== username || saved.password !== password) {
            errBox.textContent = 'Invalid username or password for this browser.';
            errBox.classList.remove('hidden');
            return;
          }
        }
        state.username = username;
        await enterStudio();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Navigation & Mobile Admin Drawer
     -------------------------------------------------------------------------- */
  function initAdminNavigation() {
    const desktopNav = document.getElementById('desktop-admin-nav');
    const mobileNav = document.getElementById('mobile-admin-nav');
    const drawer = document.getElementById('admin-mobile-drawer');
    const openBtn = document.getElementById('admin-drawer-open');
    const closeBtn = document.getElementById('admin-drawer-close');

    // Mirror desktop nav buttons into mobile drawer cleanly
    mobileNav.innerHTML = desktopNav.innerHTML;

    function switchPanel(panelName) {
      document.querySelectorAll('.wp-panel').forEach((p) => {
        p.hidden = p.id !== `panel-${panelName}`;
      });
      document.querySelectorAll('.wp-nav-btn').forEach((btn) => {
        if (btn.dataset.panel === panelName) {
          btn.setAttribute('aria-current', 'page');
        } else {
          btn.removeAttribute('aria-current');
        }
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    document.querySelectorAll('.wp-nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchPanel(btn.dataset.panel);
        if (drawer.open) closeDrawer();
      });
    });

    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => switchPanel(btn.dataset.jump));
    });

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
        if (entry.intersectionRatio >= 0.99) {
          openBtn.setAttribute('aria-expanded', 'true');
        }
      },
      { root: drawer, threshold: [threshold, 1] }
    );
    observer.observe(sheet);

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', (e) => {
      if (!sheet.contains(e.target)) closeDrawer();
    });
    drawer.addEventListener('cancel', (e) => {
      if (e.cancelable) {
        e.preventDefault();
        closeDrawer();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Helpers to create tidy form inputs & cards safely
     -------------------------------------------------------------------------- */
  function createField(labelText, value, onChange, type = 'text', placeholder = '') {
    const wrap = document.createElement('div');
    const lbl = document.createElement('label');
    lbl.className = 'block text-xs font-bold text-slate-600 mb-1';
    lbl.textContent = labelText;

    let input;
    if (type === 'textarea') {
      input = document.createElement('textarea');
      input.rows = 2;
    } else {
      input = document.createElement('input');
      input.type = type;
    }
    input.className = 'wp-input text-sm';
    input.value = value ?? '';
    if (placeholder) input.placeholder = placeholder;
    input.addEventListener('input', () => {
      onChange(input.value);
      markDirty(true);
    });

    wrap.append(lbl, input);
    return wrap;
  }

  function createSelectField(labelText, value, options, onChange) {
    const wrap = document.createElement('div');
    const lbl = document.createElement('label');
    lbl.className = 'block text-xs font-bold text-slate-600 mb-1';
    lbl.textContent = labelText;

    const sel = document.createElement('select');
    sel.className = 'wp-input text-sm';
    options.forEach((opt) => {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (opt.value === value) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', () => {
      onChange(sel.value);
      markDirty(true);
    });
    wrap.append(lbl, sel);
    return wrap;
  }

  function createImageControl(currentUrl, onUrlChange, label = 'Upload Photo') {
    const box = document.createElement('div');
    box.className = 'flex items-center gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200';

    const thumb = document.createElement('img');
    thumb.className = 'w-16 h-16 rounded-lg object-cover bg-slate-200 shrink-0';
    thumb.alt = 'Preview';
    if (currentUrl) thumb.src = currentUrl;
    else thumb.hidden = true;

    const controls = document.createElement('div');
    controls.className = 'flex flex-wrap gap-2 items-center';

    const fileLabel = document.createElement('label');
    fileLabel.className = 'px-3 py-1.5 rounded-lg bg-[#2271b1] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1';
    fileLabel.innerHTML = `<span class="material-symbols-outlined text-[15px]">upload</span><span>${label}</span>`;
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.className = 'visually-hidden';
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const url = await uploadImageFile(file);
        onUrlChange(url);
        thumb.src = url;
        thumb.hidden = false;
        markDirty(true);
        showToast('Photo uploaded!');
      } catch (err) {
        showToast(err.message, 'error');
      }
      fileInput.value = '';
    });
    fileLabel.appendChild(fileInput);

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300';
    clearBtn.textContent = 'Remove';
    clearBtn.addEventListener('click', () => {
      onUrlChange('');
      thumb.src = '';
      thumb.hidden = true;
      markDirty(true);
    });

    controls.append(fileLabel, clearBtn);
    box.append(thumb, controls);
    return box;
  }

  /* --------------------------------------------------------------------------
     Render Editors
     -------------------------------------------------------------------------- */
  function renderDashboardStats() {
    const d = state.data;
    const stats = [
      { label: 'Gallery Photos', value: d.gallery.length, icon: 'photo_library', color: 'text-blue-600 bg-blue-50' },
      { label: 'Campus Spaces', value: d.campusSpaces.length, icon: 'apartment', color: 'text-teal-700 bg-teal-50' },
      { label: 'Events & Notices', value: d.events.length + d.notices.length, icon: 'campaign', color: 'text-rose-600 bg-rose-50' },
      { label: 'Team & Reviews', value: d.team.length + d.testimonials.length, icon: 'groups', color: 'text-amber-700 bg-amber-50' },
    ];
    const grid = document.getElementById('dashboard-stats');
    grid.innerHTML = '';
    stats.forEach((s) => {
      const card = document.createElement('div');
      card.className = 'wp-card flex items-center gap-3.5';
      card.innerHTML = `
        <div class="w-11 h-11 rounded-xl ${s.color} flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-[22px]">${s.icon}</span>
        </div>
        <div>
          <p class="text-2xl font-extrabold text-slate-900 leading-none">${s.value}</p>
          <p class="text-xs font-semibold text-slate-500 mt-1">${s.label}</p>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  function updateThemePreview() {
    const t = state.data.theme;
    const box = document.getElementById('theme-preview-box');
    const badge = document.getElementById('tp-badge');
    const title = document.getElementById('tp-title');
    const desc = document.getElementById('tp-desc');
    const btn1 = document.getElementById('tp-btn1');
    const btn2 = document.getElementById('tp-btn2');

    const radiusMap = { sharp: '0.35rem', balanced: '0.75rem', playful: '1.25rem' };
    const r = radiusMap[t.radiusScale] || '0.75rem';

    box.style.backgroundColor = t.bgColor;
    box.style.fontFamily = `'${t.fontFamily}', sans-serif`;
    box.style.borderRadius = r;
    badge.style.backgroundColor = t.surfaceLowColor;
    badge.style.color = t.primaryColor;
    title.style.color = t.primaryColor;
    desc.style.color = t.mutedColor;
    btn1.style.backgroundColor = t.secondaryColor;
    btn1.style.borderRadius = r;
    btn2.style.borderColor = t.primaryColor;
    btn2.style.color = t.primaryColor;
    btn2.style.backgroundColor = t.surfaceColor;
    btn2.style.borderRadius = r;
  }

  function renderThemeEditor() {
    const t = state.data.theme;
    const presetsWrap = document.getElementById('theme-presets');
    presetsWrap.innerHTML = '';
    THEME_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = t.presetId === preset.id;
      btn.className = `p-3.5 rounded-xl border-2 text-left transition-all ${
        active ? 'border-[#2271b1] bg-blue-50/50' : 'border-slate-200 hover:border-slate-300 bg-white'
      }`;
      btn.innerHTML = `
        <div class="flex items-center gap-1.5 mb-2">
          <span class="w-5 h-5 rounded-full border border-black/10" style="background:${preset.primaryColor}"></span>
          <span class="w-5 h-5 rounded-full border border-black/10" style="background:${preset.secondaryColor}"></span>
          <span class="w-5 h-5 rounded-full border border-black/10" style="background:${preset.accentColor}"></span>
          <span class="w-5 h-5 rounded-full border border-black/10" style="background:${preset.bgColor}"></span>
        </div>
        <p class="font-bold text-sm text-slate-900">${preset.name}</p>
        <p class="text-xs text-slate-500 mt-0.5">${preset.desc}</p>
      `;
      btn.addEventListener('click', () => {
        Object.assign(state.data.theme, {
          presetId: preset.id,
          primaryColor: preset.primaryColor,
          primaryContainerColor: preset.primaryContainerColor,
          secondaryColor: preset.secondaryColor,
          secondaryHoverColor: preset.secondaryHoverColor,
          accentColor: preset.accentColor,
          bgColor: preset.bgColor,
          surfaceColor: preset.surfaceColor,
          surfaceLowColor: preset.surfaceLowColor,
          textColor: preset.textColor,
          mutedColor: preset.mutedColor,
        });
        markDirty(true);
        renderThemeEditor();
      });
      presetsWrap.appendChild(btn);
    });

    const colorWrap = document.getElementById('theme-color-inputs');
    colorWrap.innerHTML = '';
    COLOR_FIELDS.forEach((cf) => {
      const row = document.createElement('div');
      row.className = 'p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3';
      const lbl = document.createElement('span');
      lbl.className = 'text-xs font-bold text-slate-700';
      lbl.textContent = cf.label;

      const right = document.createElement('div');
      right.className = 'flex items-center gap-2 shrink-0';
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.value = t[cf.key] || '#002144';
      picker.className = 'w-10 h-9 rounded cursor-pointer border border-slate-300 bg-white p-0.5';

      const hex = document.createElement('input');
      hex.type = 'text';
      hex.value = t[cf.key] || '#002144';
      hex.className = 'w-20 px-2 py-1 text-xs font-mono rounded border border-slate-300 bg-white';

      picker.addEventListener('input', () => {
        t[cf.key] = picker.value;
        t.presetId = 'custom';
        hex.value = picker.value;
        markDirty(true);
        updateThemePreview();
      });
      hex.addEventListener('input', () => {
        if (/^#[0-9a-f]{6}$/i.test(hex.value.trim())) {
          t[cf.key] = hex.value.trim();
          t.presetId = 'custom';
          picker.value = t[cf.key];
          markDirty(true);
          updateThemePreview();
        }
      });

      right.append(picker, hex);
      row.append(lbl, right);
      colorWrap.appendChild(row);
    });

    const fontSel = document.getElementById('theme-font');
    const radiusSel = document.getElementById('theme-radius');
    const densitySel = document.getElementById('theme-density');
    const headerSel = document.getElementById('theme-header');

    fontSel.value = t.fontFamily || 'Plus Jakarta Sans';
    radiusSel.value = t.radiusScale || 'balanced';
    densitySel.value = t.sectionDensity || 'balanced';
    headerSel.value = t.headerStyle || 'glass';

    fontSel.onchange = () => { t.fontFamily = fontSel.value; markDirty(true); updateThemePreview(); };
    radiusSel.onchange = () => { t.radiusScale = radiusSel.value; markDirty(true); updateThemePreview(); };
    densitySel.onchange = () => { t.sectionDensity = densitySel.value; markDirty(true); };
    headerSel.onchange = () => { t.headerStyle = headerSel.value; markDirty(true); };

    updateThemePreview();
  }

  function bindSimpleField(id, getter, setter, event = 'input') {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') {
      el.checked = Boolean(getter());
      el.onchange = () => { setter(el.checked); markDirty(true); };
    } else {
      el.value = getter() ?? '';
      el[`on${event}`] = () => { setter(el.value); markDirty(true); };
    }
  }

  function renderIdentityEditor() {
    const s = state.data.site;
    document.getElementById('logo-preview').src = s.logoUrl || 'assets/images/school-logo.png';
    const logoInput = document.getElementById('logo-upload-input');
    logoInput.onchange = async () => {
      const f = logoInput.files?.[0];
      if (!f) return;
      try {
        s.logoUrl = await uploadImageFile(f);
        document.getElementById('logo-preview').src = s.logoUrl;
        markDirty(true);
        showToast('School logo updated!');
      } catch (err) {
        showToast(err.message, 'error');
      }
      logoInput.value = '';
    };

    bindSimpleField('site-name', () => s.schoolName, (v) => (s.schoolName = v));
    bindSimpleField('site-city', () => s.cityTag, (v) => (s.cityTag = v));
    bindSimpleField('site-motto', () => s.motto, (v) => (s.motto = v));
    bindSimpleField('site-announcement', () => s.announcementText, (v) => (s.announcementText = v));
    bindSimpleField('site-show-topbar', () => s.showTopBar, (v) => (s.showTopBar = v), 'change');
    bindSimpleField('site-phone', () => s.phone, (v) => (s.phone = v));
    bindSimpleField('site-whatsapp', () => s.whatsapp, (v) => (s.whatsapp = v.replace(/\D/g, '')));
    bindSimpleField('site-email', () => s.email, (v) => (s.email = v));
    bindSimpleField('site-address', () => s.address, (v) => (s.address = v));
    bindSimpleField('site-maps', () => s.mapsUrl, (v) => (s.mapsUrl = v));
    bindSimpleField('site-copyright', () => s.copyrightText, (v) => (s.copyrightText = v));
    bindSimpleField('site-footer-bio', () => s.footerBio, (v) => (s.footerBio = v));
    bindSimpleField('social-ig', () => s.social.instagram, (v) => (s.social.instagram = v));
    bindSimpleField('social-fb', () => s.social.facebook, (v) => (s.social.facebook = v));
    bindSimpleField('social-yt', () => s.social.youtube, (v) => (s.social.youtube = v));
  }

  function renderHeroAndTriadEditor() {
    const h = state.data.hero;
    bindSimpleField('hero-badge', () => h.badgeText, (v) => (h.badgeText = v));
    bindSimpleField('hero-start', () => h.headlineStart, (v) => (h.headlineStart = v));
    bindSimpleField('hero-highlight', () => h.headlineHighlight, (v) => (h.headlineHighlight = v));
    bindSimpleField('hero-middle', () => h.headlineMiddle, (v) => (h.headlineMiddle = v));
    bindSimpleField('hero-underline', () => h.headlineUnderline, (v) => (h.headlineUnderline = v));
    bindSimpleField('hero-btn1', () => h.primaryBtnText, (v) => (h.primaryBtnText = v));
    bindSimpleField('hero-btn2', () => h.secondaryBtnText, (v) => (h.secondaryBtnText = v));
    bindSimpleField('hero-subtitle', () => h.subtitle, (v) => (h.subtitle = v));
    bindSimpleField('hero-card-title', () => h.heroCardTitle, (v) => (h.heroCardTitle = v));
    bindSimpleField('hero-card-sub', () => h.heroCardSubtitle, (v) => (h.heroCardSubtitle = v));

    const prevWrap = document.getElementById('hero-image-preview-wrap');
    const prevImg = document.getElementById('hero-image-preview');
    const syncHeroPrev = () => {
      if (h.heroImage) {
        prevImg.src = h.heroImage;
        prevWrap.hidden = false;
      } else {
        prevImg.src = '';
        prevWrap.hidden = true;
      }
    };
    syncHeroPrev();

    const heroUpload = document.getElementById('hero-image-upload');
    heroUpload.onchange = async () => {
      const f = heroUpload.files?.[0];
      if (!f) return;
      try {
        h.heroImage = await uploadImageFile(f);
        syncHeroPrev();
        markDirty(true);
        showToast('Hero photo updated!');
      } catch (err) {
        showToast(err.message, 'error');
      }
      heroUpload.value = '';
    };
    document.getElementById('hero-image-clear').onclick = () => {
      h.heroImage = '';
      syncHeroPrev();
      markDirty(true);
    };

    const tr = state.data.triad;
    bindSimpleField('triad-heading', () => tr.heading, (v) => (tr.heading = v));
    bindSimpleField('triad-sub', () => tr.subheading, (v) => (tr.subheading = v));

    const triadList = document.getElementById('triad-editor-list');
    triadList.innerHTML = '';
    ['play', 'learn', 'fun'].forEach((key) => {
      const item = tr[key];
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const title = document.createElement('h4');
      title.className = 'font-extrabold text-sm uppercase text-[#002144]';
      title.textContent = `${key} Tab`;
      card.append(
        title,
        createField('Badge', item.badge, (v) => (item.badge = v)),
        createField('Title', item.title, (v) => (item.title = v)),
        createField('Description', item.description, (v) => (item.description = v), 'textarea'),
        createImageControl(item.image, (v) => (item.image = v), 'Tab Photo')
      );
      triadList.appendChild(card);
    });
  }

  function renderLearningEditors() {
    // Approach
    const appWrap = document.getElementById('approach-editor-list');
    appWrap.innerHTML = '';
    state.data.approach.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Pillar ${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => {
        state.data.approach.items.splice(idx, 1);
        markDirty(true);
        renderLearningEditors();
      };
      head.appendChild(del);

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';
      grid.append(
        createField('Tag', item.tag, (v) => (item.tag = v)),
        createField('Title', item.title, (v) => (item.title = v)),
        createField('Footer Label', item.footer, (v) => (item.footer = v))
      );
      row.append(head, grid, createField('Description', item.description, (v) => (item.description = v), 'textarea'));
      appWrap.appendChild(row);
    });

    document.getElementById('add-approach-btn').onclick = () => {
      state.data.approach.items.push({
        icon: 'star',
        tag: `Pillar 0${state.data.approach.items.length + 1}`,
        title: 'New Learning Pillar',
        description: '',
        footer: 'Activity-Led',
      });
      markDirty(true);
      renderLearningEditors();
    };

    // Pathway
    const pathWrap = document.getElementById('pathway-editor-list');
    pathWrap.innerHTML = '';
    state.data.pathway.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Step ${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => {
        state.data.pathway.items.splice(idx, 1);
        markDirty(true);
        renderLearningEditors();
      };
      head.appendChild(del);
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';
      grid.append(
        createField('Number', item.step, (v) => (item.step = v)),
        createField('Tag', item.tag, (v) => (item.tag = v)),
        createField('Title', item.title, (v) => (item.title = v))
      );
      row.append(head, grid, createField('Description', item.description, (v) => (item.description = v), 'textarea'));
      pathWrap.appendChild(row);
    });

    document.getElementById('add-pathway-btn').onclick = () => {
      state.data.pathway.items.push({
        step: `0${state.data.pathway.items.length + 1}`,
        tag: 'Growth',
        title: 'New Step',
        description: '',
      });
      markDirty(true);
      renderLearningEditors();
    };

    // Domains
    const domWrap = document.getElementById('domains-editor-list');
    domWrap.innerHTML = '';
    state.data.domains.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Domain ${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => {
        state.data.domains.items.splice(idx, 1);
        markDirty(true);
        renderLearningEditors();
      };
      head.appendChild(del);
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
      grid.append(
        createField('Title', item.title, (v) => (item.title = v)),
        createField('Bottom Tag', item.tag, (v) => (item.tag = v))
      );
      row.append(head, grid, createField('Description', item.description, (v) => (item.description = v), 'textarea'));
      domWrap.appendChild(row);
    });

    document.getElementById('add-domain-btn').onclick = () => {
      state.data.domains.items.push({
        icon: 'auto_awesome',
        title: 'New Activity Domain',
        description: '',
        tag: 'Explore',
      });
      markDirty(true);
      renderLearningEditors();
    };
  }

  function renderGalleryEditor() {
    const list = document.getElementById('gallery-editor-list');
    list.innerHTML = '';

    if (!state.data.gallery.length) {
      const empty = document.createElement('div');
      empty.className = 'md:col-span-2 p-8 text-center rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-sm';
      empty.textContent = 'No photos uploaded yet. Tap "Upload Photos" above to add real campus images.';
      list.appendChild(empty);
    }

    state.data.gallery.forEach((photo, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';

      const top = document.createElement('div');
      top.className = 'flex items-start gap-3';
      const img = document.createElement('img');
      img.src = photo.url;
      img.alt = photo.title || 'Campus photo';
      img.className = 'w-24 h-20 rounded-lg object-cover bg-slate-200 shrink-0';

      const actions = document.createElement('div');
      actions.className = 'flex-grow flex items-center justify-between gap-2';
      const num = document.createElement('span');
      num.className = 'text-xs font-bold text-slate-500';
      num.textContent = `Photo #${idx + 1}`;
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100';
      delBtn.textContent = 'Delete';
      delBtn.onclick = () => {
        state.data.gallery.splice(idx, 1);
        markDirty(true);
        renderGalleryEditor();
        renderDashboardStats();
      };
      actions.append(num, delBtn);
      top.append(img, actions);

      card.append(
        top,
        createField('Photo Title', photo.title, (v) => (photo.title = v), 'text', 'e.g., Sunny Play Area'),
        createSelectField(
          'Category',
          photo.category || 'spaces',
          [
            { value: 'spaces', label: 'Learning Spaces' },
            { value: 'play', label: 'Play & Sports' },
            { value: 'arts', label: 'Arts & Celebrations' },
          ],
          (v) => (photo.category = v)
        ),
        createField('Caption (shown when enlarged)', photo.caption, (v) => (photo.caption = v), 'textarea')
      );
      list.appendChild(card);
    });

    async function handleFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
      if (!files.length) return;
      for (const file of files) {
        try {
          const url = await uploadImageFile(file);
          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
          state.data.gallery.unshift({
            id: `gal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            url,
            title: cleanName || 'Campus Moment',
            category: 'spaces',
            caption: '',
          });
          markDirty(true);
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
      renderGalleryEditor();
      renderDashboardStats();
      showToast(`${files.length} photo(s) added to gallery!`);
    }

    const uploadInput = document.getElementById('gallery-upload-input');
    uploadInput.onchange = async () => {
      await handleFiles(uploadInput.files);
      uploadInput.value = '';
    };

    const dropzone = document.getElementById('gallery-dropzone');
    dropzone.ondragover = (e) => {
      e.preventDefault();
      dropzone.classList.add('border-[#2271b1]', 'bg-blue-50');
    };
    dropzone.ondragleave = () => {
      dropzone.classList.remove('border-[#2271b1]', 'bg-blue-50');
    };
    dropzone.ondrop = async (e) => {
      e.preventDefault();
      dropzone.classList.remove('border-[#2271b1]', 'bg-blue-50');
      await handleFiles(e.dataTransfer?.files);
    };
  }

  function renderSpacesEditor() {
    const list = document.getElementById('spaces-editor-list');
    list.innerHTML = '';
    if (!state.data.campusSpaces.length) {
      list.innerHTML =
        '<div class="md:col-span-2 p-6 text-center rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-sm">No campus spaces added yet. Click "Add Campus Space" to showcase your real rooms &amp; facilities.</div>';
    }
    state.data.campusSpaces.forEach((sp, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Space #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => {
        state.data.campusSpaces.splice(idx, 1);
        markDirty(true);
        renderSpacesEditor();
        renderDashboardStats();
      };
      head.appendChild(del);

      card.append(
        head,
        createImageControl(sp.image, (v) => (sp.image = v), 'Space Photo'),
        createField('Title', sp.title, (v) => (sp.title = v)),
        createField('Badge', sp.badge, (v) => (sp.badge = v), 'text', 'e.g., Smart Room'),
        createField('Description', sp.description, (v) => (sp.description = v), 'textarea'),
        createField('Bottom Tag', sp.tag, (v) => (sp.tag = v), 'text', 'e.g., Safe & Bright')
      );
      list.appendChild(card);
    });

    document.getElementById('add-space-btn').onclick = () => {
      state.data.campusSpaces.push({
        image: '',
        badge: 'Campus Space',
        title: 'New Campus Space',
        description: '',
        tag: 'Child-Friendly',
      });
      markDirty(true);
      renderSpacesEditor();
      renderDashboardStats();
    };
  }

  function renderEventsAndNoticesEditor() {
    const evList = document.getElementById('events-editor-list');
    evList.innerHTML = '';
    if (!state.data.events.length) {
      evList.innerHTML = '<p class="text-sm text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">No events added yet. The Upcoming Events section stays hidden until you add an event.</p>';
    }
    state.data.events.forEach((ev, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Event #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => {
        state.data.events.splice(idx, 1);
        markDirty(true);
        renderEventsAndNoticesEditor();
        renderDashboardStats();
      };
      head.appendChild(del);

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';
      grid.append(
        createField('Title', ev.title, (v) => (ev.title = v)),
        createField('Date (e.g. 15 Jan)', ev.date, (v) => (ev.date = v)),
        createField('Venue', ev.venue, (v) => (ev.venue = v))
      );
      card.append(head, grid, createField('Description', ev.description, (v) => (ev.description = v), 'textarea'));
      evList.appendChild(card);
    });

    document.getElementById('add-event-btn').onclick = () => {
      state.data.events.push({ title: 'New Campus Event', date: 'Upcoming', venue: 'School Campus, Dahod', description: '' });
      markDirty(true);
      renderEventsAndNoticesEditor();
      renderDashboardStats();
    };

    const nList = document.getElementById('notices-editor-list');
    nList.innerHTML = '';
    if (!state.data.notices.length) {
      nList.innerHTML = '<p class="text-sm text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">No notices added yet. The Notice Board stays hidden until you add an announcement.</p>';
    }
    state.data.notices.forEach((nt, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Notice #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => {
        state.data.notices.splice(idx, 1);
        markDirty(true);
        renderEventsAndNoticesEditor();
        renderDashboardStats();
      };
      head.appendChild(del);
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-3 gap-3';
      grid.append(
        createField('Notice Title', nt.title, (v) => (nt.title = v)),
        createField('Tag (e.g. Important)', nt.tag, (v) => (nt.tag = v)),
        createField('Date Label', nt.date, (v) => (nt.date = v))
      );
      card.append(head, grid, createField('Full Notice Details', nt.details, (v) => (nt.details = v), 'textarea'));
      nList.appendChild(card);
    });

    document.getElementById('add-notice-btn').onclick = () => {
      state.data.notices.push({ title: 'New Notice', tag: 'Update', date: 'Latest', details: '' });
      markDirty(true);
      renderEventsAndNoticesEditor();
      renderDashboardStats();
    };
  }

  function renderCommunityEditors() {
    // Team
    const tList = document.getElementById('team-editor-list');
    tList.innerHTML = '';
    if (!state.data.team.length) {
      tList.innerHTML = '<p class="md:col-span-2 text-sm text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">No team profiles added yet.</p>';
    }
    state.data.team.forEach((m, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Educator #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => { state.data.team.splice(idx, 1); markDirty(true); renderCommunityEditors(); renderDashboardStats(); };
      head.appendChild(del);
      card.append(
        head,
        createImageControl(m.photo, (v) => (m.photo = v), 'Portrait Photo'),
        createField('Full Name', m.name, (v) => (m.name = v)),
        createField('Role / Title', m.role, (v) => (m.role = v)),
        createField('Short Bio', m.bio, (v) => (m.bio = v), 'textarea')
      );
      tList.appendChild(card);
    });
    document.getElementById('add-team-btn').onclick = () => {
      state.data.team.push({ name: 'Team Member', role: 'Educator', bio: '', photo: '' });
      markDirty(true);
      renderCommunityEditors();
      renderDashboardStats();
    };

    // Testimonials
    const rList = document.getElementById('testimonials-editor-list');
    rList.innerHTML = '';
    if (!state.data.testimonials.length) {
      rList.innerHTML = '<p class="text-sm text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">No parent reviews added yet.</p>';
    }
    state.data.testimonials.forEach((rev, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Parent Review #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => { state.data.testimonials.splice(idx, 1); markDirty(true); renderCommunityEditors(); renderDashboardStats(); };
      head.appendChild(del);
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
      grid.append(
        createField('Parent Name', rev.name, (v) => (rev.name = v)),
        createField('Subtitle (e.g. Parent • Dahod)', rev.subtitle, (v) => (rev.subtitle = v))
      );
      card.append(head, grid, createField('Quote', rev.quote, (v) => (rev.quote = v), 'textarea'));
      rList.appendChild(card);
    });
    document.getElementById('add-testimonial-btn').onclick = () => {
      state.data.testimonials.push({ name: 'Parent Name', subtitle: 'Parent • Dahod', quote: '' });
      markDirty(true);
      renderCommunityEditors();
      renderDashboardStats();
    };

    // Highlights
    const hList = document.getElementById('highlights-editor-list');
    hList.innerHTML = '';
    if (!state.data.highlights.length) {
      hList.innerHTML = '<p class="sm:col-span-2 text-sm text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">No awards or highlights added yet.</p>';
    }
    state.data.highlights.forEach((hl, idx) => {
      const card = document.createElement('div');
      card.className = 'p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3';
      const head = document.createElement('div');
      head.className = 'flex items-center justify-between';
      head.innerHTML = `<span class="text-xs font-bold uppercase text-slate-500">Highlight #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'text-xs font-bold text-red-600 hover:underline';
      del.textContent = 'Delete';
      del.onclick = () => { state.data.highlights.splice(idx, 1); markDirty(true); renderCommunityEditors(); };
      head.appendChild(del);
      card.append(
        head,
        createField('Value / Title', hl.value, (v) => (hl.value = v)),
        createField('Caption', hl.label, (v) => (hl.label = v))
      );
      hList.appendChild(card);
    });
    document.getElementById('add-highlight-btn').onclick = () => {
      state.data.highlights.push({ value: 'New Milestone', label: 'Campus Achievement' });
      markDirty(true);
      renderCommunityEditors();
    };
  }

  function renderSectionsAndFormsEditor() {
    const wrap = document.getElementById('visibility-toggles');
    wrap.innerHTML = '';
    const v = state.data.visibility;
    VISIBILITY_LABELS.forEach((item) => {
      const lbl = document.createElement('label');
      lbl.className = 'flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer';
      const span = document.createElement('span');
      span.className = 'text-sm font-semibold text-slate-800';
      span.textContent = item.label;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'w-4 h-4 accent-[#2271b1]';
      cb.checked = Boolean(v[item.key]);
      cb.onchange = () => {
        v[item.key] = cb.checked;
        markDirty(true);
      };
      lbl.append(span, cb);
      wrap.appendChild(lbl);
    });

    const f = state.data.forms;
    bindSimpleField('form-enquiry-heading', () => f.enquiryHeading, (val) => (f.enquiryHeading = val));
    bindSimpleField('form-title', () => f.formTitle, (val) => (f.formTitle = val));
    bindSimpleField('form-visit-heading', () => f.visitHeading, (val) => (f.visitHeading = val));
    bindSimpleField('form-cta-heading', () => f.ctaHeading, (val) => (f.ctaHeading = val));
    bindSimpleField('form-enquiry-sub', () => f.enquirySubtitle, (val) => (f.enquirySubtitle = val));
    bindSimpleField('form-visit-sub', () => f.visitSubtitle, (val) => (f.visitSubtitle = val));
    bindSimpleField('form-show-transport', () => f.showTransportOption, (val) => (f.showTransportOption = val), 'change');
  }

  function initAccountActions() {
    const credForm = document.getElementById('credentials-form');
    document.getElementById('cred-user').value = state.username || 'admin';
    credForm.onsubmit = async (e) => {
      e.preventDefault();
      if (!state.phpMode) return;
      try {
        const res = await fetch('api.php?action=change_credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': state.csrfToken },
          body: JSON.stringify({
            currentPassword: document.getElementById('cred-current').value,
            newUsername: document.getElementById('cred-user').value.trim(),
            newPassword: document.getElementById('cred-new').value,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json.error || 'Update failed.');
        state.username = json.username;
        credForm.reset();
        document.getElementById('cred-user').value = state.username;
        showToast('Admin credentials updated!');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    document.getElementById('export-json-btn').onclick = () => {
      const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'site-data.json';
      a.click();
      URL.revokeObjectURL(a.href);
    };

    const impInput = document.getElementById('import-json-input');
    impInput.onchange = async () => {
      const f = impInput.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!parsed.site || !parsed.theme) throw new Error('Invalid site-data.json file.');
        state.data = parsed;
        markDirty(true);
        renderAllEditors();
        showToast('Backup imported! Click Publish to save.');
      } catch (err) {
        showToast(err.message, 'error');
      }
      impInput.value = '';
    };

    document.getElementById('reset-clean-btn').onclick = async () => {
      try {
        state.data = await loadBaseJson();
        if (!state.phpMode) localStorage.removeItem(STORAGE_KEY);
        markDirty(true);
        renderAllEditors();
        showToast('Reset to clean zero-demo defaults. Click Publish to apply.');
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  function renderAllEditors() {
    renderDashboardStats();
    renderThemeEditor();
    renderIdentityEditor();
    renderHeroAndTriadEditor();
    renderLearningEditors();
    renderGalleryEditor();
    renderSpacesEditor();
    renderEventsAndNoticesEditor();
    renderCommunityEditors();
    renderSectionsAndFormsEditor();
    initAccountActions();
  }

  /* --------------------------------------------------------------------------
     Boot Admin Studio
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', async () => {
    initAuthForm();
    initAdminNavigation();

    document.getElementById('save-all-btn').addEventListener('click', saveAllData);
    document.getElementById('logout-btn').addEventListener('click', async () => {
      if (state.phpMode) {
        await fetch('api.php?action=logout', { method: 'POST' });
      }
      location.reload();
    });

    await checkBackendAndInit();
  });
})();
