/* =========================================================
   Rest Day — app logic
   Local-only: history lives in localStorage, nowhere else.
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'rest-day:skips';

  /* ---------------- Storage ---------------- */

  function loadSkips() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(s => !isNaN(Date.parse(s))) : [];
    } catch {
      return [];
    }
  }

  function saveSkips(skips) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(skips));
  }

  /* ---------------- Date helpers ---------------- */

  const dayKey = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const todayKey = () => dayKey(new Date());

  function uniqueDayKeys(skips) {
    return [...new Set(skips.map(dayKey))].sort(); // ascending
  }

  /** Consecutive rest days ending today or yesterday (a current "rest stretch"). */
  function currentRestStretch(skips) {
    const days = new Set(uniqueDayKeys(skips));
    const cursor = new Date();
    // The stretch may end today or have ended yesterday — both count as "now-ish".
    if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let stretch = 0;
    while (days.has(dayKey(cursor))) {
      stretch += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return stretch;
  }

  function friendlyDate(iso) {
    const d = new Date(iso);
    const datePart = d.toLocaleDateString(undefined, {
      weekday: 'long', month: 'long', day: 'numeric',
    });
    const h = d.getHours();
    const moment = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
    return `${datePart} · ${moment}`;
  }

  /* ---------------- Empathetic copy ---------------- */

  const REASSURANCES = [
    'Logged. Go rest up — you’ve earned it. 🌙',
    'Noted with kindness. Be gentle with yourself today. 💜',
    'Done. Rest is productive too. ☁️',
    'Got it. Your body knows what it needs. 🫧',
  ];

  const ALREADY_LOGGED = 'Today’s rest is already noted. Enjoy it fully. 💜';

  function reportMessage(skips) {
    const totalDays = uniqueDayKeys(skips).length;
    const stretch = currentRestStretch(skips);

    if (totalDays === 0) {
      return 'Nothing logged yet — and that’s okay too. This page will be here whenever you need a soft place to land.';
    }
    if (stretch >= 3) {
      return 'Life happens, and your value isn’t tied to a streak. Whenever you’re ready to move again, your mat is waiting. For now, breathe.';
    }
    if (totalDays <= 2) {
      return 'A little rest goes a long way. Your muscles and mind thank you.';
    }
    return 'You’ve been listening to your body, and that’s a skill most people never learn. Rest days are training days for your nervous system.';
  }

  const NUDGES = [
    'If — and only if — it sounds nice: a slow stretch by a window, or a short walk with no destination. No timers, no targets. Moving a little can feel good, but so can staying curled up. Both are allowed. 🌤️',
    'Should the mood strike, five gentle shoulder rolls or a stroll around the block count as movement. And if today is a blanket day, that counts as self-care. ☕',
    'Only if you feel up to it: put on one song you love and sway a little. That’s it. Otherwise, deep breaths are movement too. 🎵',
  ];

  /* ---------------- Elements ---------------- */

  const $ = (id) => document.getElementById(id);

  const views = { home: $('view-home'), report: $('view-report') };
  const tabs = { home: $('tab-home'), report: $('tab-report') };
  const skipBtn = $('skip-btn');
  const skipWrap = $('skip-wrap');
  const skipLabel = $('skip-label');
  const todayBadge = $('today-badge');
  const todayBadgeDate = $('today-badge-date');
  const reassuranceEl = $('reassurance');
  const heartStage = $('heart-stage');
  const greetingEl = $('greeting');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Greeting ---------------- */

  function renderGreeting() {
    const h = new Date().getHours();
    const part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
    greetingEl.textContent = `Good ${part}. However today goes is enough.`;
  }

  /* ---------------- Today's Rest Day badge ---------------- */

  function renderTodayBadge() {
    const isRestDay = loadSkips().some(s => dayKey(s) === todayKey());
    if (isRestDay) {
      todayBadgeDate.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      });
    }
    todayBadge.classList.toggle('hidden', !isRestDay);
  }

  /* ---------------- Micro-interactions ---------------- */

  function spawnRipple(event) {
    const rect = skipBtn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) / 2;
    const x = (event.clientX || rect.left + rect.width / 2) - rect.left - size / 2;
    const y = (event.clientY || rect.top + rect.height / 2) - rect.top - size / 2;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px;`;
    skipBtn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  function spawnHearts() {
    const symbols = ['💜', '🌙', '☁️', '🤍'];
    for (let i = 0; i < 5; i++) {
      const heart = document.createElement('span');
      heart.className = 'heart';
      heart.textContent = symbols[i % symbols.length];
      heart.style.left = `${30 + Math.random() * 40}%`;
      heart.style.animationDelay = `${i * 140}ms`;
      heartStage.appendChild(heart);
      heart.addEventListener('animationend', () => heart.remove());
    }
  }

  let reassuranceTimer = null;
  function showReassurance(text) {
    reassuranceEl.textContent = text;
    reassuranceEl.classList.add('show');
    clearTimeout(reassuranceTimer);
    reassuranceTimer = setTimeout(() => reassuranceEl.classList.remove('show'), 6000);
  }

  /* ---------------- The deep-breath interaction ----------------
     Clicking isn't an instant transaction — it's one guided breath.
     The button inflates (inhale), pauses (hold), settles (exhale),
     and only then is the rest day logged. */

  const BREATH = { inhale: 2800, exhale: 3400 };
  const DEFAULT_LABEL = 'I’m taking a break today';
  let breathing = false;

  function setLabel(text) {
    skipLabel.classList.add('fading');
    setTimeout(() => {
      skipLabel.textContent = text;
      skipLabel.classList.remove('fading');
    }, 350);
  }

  function spawnBreathRings(count = 3) {
    for (let i = 0; i < count; i++) {
      const ring = document.createElement('span');
      ring.className = 'breath-ring';
      ring.style.animationDelay = `${i * 450}ms`;
      skipWrap.appendChild(ring);
      ring.addEventListener('animationend', () => ring.remove());
      // Throttled tabs can swallow animationend; never let rings linger
      setTimeout(() => ring.remove(), 3000 + i * 450 + 500);
    }
  }

  function handleSkip(event) {
    if (breathing) return;
    spawnRipple(event);

    if (prefersReducedMotion) {
      completeSkip();
      return;
    }

    breathing = true;
    skipBtn.setAttribute('aria-disabled', 'true');
    // Lock the width so shorter breath cues don't make the button jump
    skipBtn.style.width = `${skipBtn.getBoundingClientRect().width}px`;

    skipBtn.classList.add('inhale');
    spawnBreathRings();
    setLabel('Breathe in…');

    setTimeout(() => {
      skipBtn.classList.remove('inhale');
      skipBtn.classList.add('exhale');
      spawnBreathRings();
      setLabel('Breathe out…');
    }, BREATH.inhale);

    setTimeout(() => {
      skipBtn.classList.remove('exhale');
      skipBtn.style.width = '';
      skipBtn.removeAttribute('aria-disabled');
      setLabel(DEFAULT_LABEL);
      breathing = false;
      completeSkip();
    }, BREATH.inhale + BREATH.exhale);
  }

  /* ---------------- Logging a rest day ---------------- */

  function completeSkip() {
    const skips = loadSkips();
    const alreadyToday = skips.some(s => dayKey(s) === todayKey());

    if (alreadyToday) {
      showReassurance(ALREADY_LOGGED);
      return;
    }

    skips.push(new Date().toISOString());
    saveSkips(skips);
    spawnHearts();
    showReassurance(REASSURANCES[Math.floor(Math.random() * REASSURANCES.length)]);
    renderTodayBadge();
  }

  /* ---------------- Grace Report ---------------- */

  // Set right after clearing history, so the report opens on hope, not emptiness
  let freshChapterStarted = false;

  function renderReport() {
    const skips = loadSkips().slice().sort((a, b) => new Date(b) - new Date(a));

    if (freshChapterStarted && skips.length === 0) {
      $('report-message').textContent =
        'And just like that — a brand-new chapter. Whatever you write in it will be enough. ✨';
      freshChapterStarted = false;
    } else {
      $('report-message').textContent = reportMessage(skips);
    }

    const list = $('history-list');
    list.innerHTML = '';

    if (skips.length === 0) {
      $('history-wrap').classList.add('hidden');
    } else {
      $('history-wrap').classList.remove('hidden');
      skips.forEach((iso, i) => {
        const li = document.createElement('li');
        li.className =
          'history-item flex items-center gap-3 rounded-2xl bg-white/70 px-6 py-4 text-base sm:text-lg shadow-sm';
        li.style.animationDelay = `${i * 60}ms`;
        li.innerHTML =
          `<span class="h-2.5 w-2.5 shrink-0 rounded-full bg-sky"></span>` +
          `<span></span>`;
        li.lastElementChild.textContent = friendlyDate(iso);
        list.appendChild(li);
      });
    }

    // A stable-but-rotating nudge: changes daily, not on every render.
    const nudgeIndex = new Date().getDate() % NUDGES.length;
    $('nudge').textContent = NUDGES[nudgeIndex];
  }

  /* ---------------- Fresh start ---------------- */

  function spawnSprouts() {
    if (prefersReducedMotion) return;
    const wrap = $('fresh-wrap');
    const symbols = ['🌙', '✨', '💜', '🤍'];
    for (let i = 0; i < 4; i++) {
      const sprout = document.createElement('span');
      sprout.className = 'heart';
      sprout.textContent = symbols[i];
      sprout.style.left = `${25 + Math.random() * 50}%`;
      sprout.style.animationDelay = `${i * 140}ms`;
      wrap.appendChild(sprout);
      sprout.addEventListener('animationend', () => sprout.remove());
      setTimeout(() => sprout.remove(), 1800 + i * 140 + 500);
    }
  }

  function wireClearButtons() {
    const confirmRow = $('clear-confirm');
    $('clear-btn').addEventListener('click', () => confirmRow.classList.toggle('hidden'));
    $('clear-no').addEventListener('click', () => confirmRow.classList.add('hidden'));
    $('clear-yes').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      confirmRow.classList.add('hidden');
      freshChapterStarted = true;
      spawnSprouts();
      renderReport();
      renderTodayBadge();
    });
  }

  /* ---------------- View switching ---------------- */

  const ACTIVE_TAB = ['bg-white', 'text-ink', 'shadow'];
  const IDLE_TAB = ['text-ink-light'];

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => {
      el.classList.toggle('hidden', key !== name);
      el.classList.toggle('flex', key === name);
    });
    Object.entries(tabs).forEach(([key, btn]) => {
      const active = key === name;
      btn.setAttribute('aria-selected', String(active));
      btn.classList.remove(...ACTIVE_TAB, ...IDLE_TAB);
      btn.classList.add(...(active ? ACTIVE_TAB : IDLE_TAB));
    });
    if (name === 'report') renderReport();
  }

  /* ---------------- Init ---------------- */

  renderGreeting();
  renderTodayBadge();
  skipBtn.addEventListener('click', handleSkip);
  Object.values(tabs).forEach(btn =>
    btn.addEventListener('click', () => showView(btn.dataset.view))
  );
  wireClearButtons();
  showView('home');
})();
