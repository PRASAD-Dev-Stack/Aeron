/* AERON GT-01: Motion, ScrollTrigger Storytelling, Configurator & Interactive Systems */
(() => {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const GL = () => window.AERON && window.AERON.S;
  const setS = (k, v) => { const S = GL(); if (S) S[k] = v; };

  /* ---------- Smooth Scroll (Lenis + GSAP Ticker) ---------- */
  let lenis = null;
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToEl = (el, offset = -20) => {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };

  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id || id.length < 2) return;
    const el = $(id);
    if (!el) return;
    e.preventDefault();
    closeDrawer();
    scrollToEl(el, id === '#top' ? 0 : -20);
  }));

  /* ---------- Floating Nav & Mobile Drawer ---------- */
  const nav = $('#nav');
  const menuBtn = $('#menuBtn');
  const drawer = $('#mobileDrawer');
  let lastY = 0;

  const openDrawer = () => {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    if (lenis) lenis.stop();
  };
  const closeDrawer = () => {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  };

  menuBtn.addEventListener('click', () => {
    drawer.classList.contains('open') ? closeDrawer() : openDrawer();
  });
  $$('[data-drawer-link]').forEach((l) => l.addEventListener('click', closeDrawer));

  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 36);
    if (!drawer.classList.contains('open')) {
      nav.classList.toggle('hide', y > 560 && y > lastY + 4);
      if (y < lastY - 4) nav.classList.remove('hide');
    }
    lastY = y;
  }, { passive: true });

  /* ---------- WebGL Active Viewport Governor ---------- */
  const glSections = new Set();
  const glIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => en.isIntersecting ? glSections.add(en.target) : glSections.delete(en.target));
    if (window.AERON && window.AERON.setActive) {
      window.AERON.setActive(glSections.size > 0);
    }
  }, { rootMargin: '15% 0px' });
  $$('[data-gl]').forEach((s) => glIO.observe(s));

  /* ---------- 1. Cinematic Intro Curtain ---------- */
  const curtain = $('#introCurtain');
  const introBar = $('#introBar');
  const introPct = $('#introPct');
  const introSkip = $('#introSkip');
  let introFinished = false;

  const finishIntro = () => {
    if (introFinished) return;
    introFinished = true;
    curtain.classList.add('done');
    const startSceneIntro = () => window.AERON && window.AERON.intro && window.AERON.intro();
    window.AERON ? startSceneIntro() : addEventListener('aeron:ready', startSceneIntro, { once: true });
    runHeroEntrance();
  };

  if (reduce) {
    curtain.classList.add('done');
    setS('intro', 1);
  } else {
    let pct = 0;
    const tick = setInterval(() => {
      pct = Math.min(100, pct + 8);
      introBar.style.width = pct + '%';
      introPct.textContent = String(pct).padStart(2, '0') + '%';
      if (pct >= 100) {
        clearInterval(tick);
        setTimeout(finishIntro, 180);
      }
    }, 36);
    introSkip.addEventListener('click', () => {
      clearInterval(tick);
      introBar.style.width = '100%';
      introPct.textContent = '100%';
      finishIntro();
    });
  }

  /* ---------- Hero Entrance ---------- */
  function runHeroEntrance() {
    if (reduce) {
      $$('[data-hero-fade]').forEach((el) => { el.style.opacity = 1; });
      return;
    }
    const h1 = $('.hero h1');
    SplitText.create(h1, {
      type: 'words,lines',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 115,
          rotate: 3.5,
          opacity: 0,
          duration: 1.15,
          ease: 'expo.out',
          stagger: 0.065,
        });
      },
    });
    gsap.fromTo('[data-hero-fade]',
      { y: 24, opacity: 0, filter: 'blur(6px)' },
      { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.95, ease: 'power3.out', stagger: 0.08, delay: 0.25, clearProps: 'filter' }
    );
  }

  /* ---------- 3. Story Stage Controls ---------- */
  const stages = $$('.stage');
  const huds = $$('.hud .tag');
  const stepBtns = $$('[data-jump-stage]');
  const railNum = $('#railNum');
  const railBar = $('#railBar');
  let curStage = -1;
  let storyST = null;

  const showStage = (i) => {
    if (i === curStage) return;
    const prev = curStage;
    curStage = i;
    railNum.textContent = String(i + 1).padStart(2, '0');
    stepBtns.forEach((b, k) => b.classList.toggle('act', k === i));

    stages.forEach((s, k) => {
      if (k === i) {
        s.classList.add('on');
        if (!reduce) {
          gsap.fromTo(s.children,
            { y: 26, opacity: 0, filter: 'blur(6px)' },
            { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.7, ease: 'expo.out', stagger: 0.05, overwrite: true, clearProps: 'filter' }
          );
        }
      } else if (k === prev && !reduce) {
        gsap.to(s.children, {
          y: -18,
          opacity: 0,
          duration: 0.3,
          ease: 'power2.in',
          overwrite: true,
          onComplete: () => s.classList.remove('on'),
        });
      } else {
        s.classList.remove('on');
      }
    });

    huds.forEach((h) => {
      const on = +h.dataset.hud === i;
      gsap.to(h, {
        opacity: on ? 1 : 0,
        y: on ? 0 : 10,
        scale: on ? 1 : 0.96,
        duration: on ? 0.55 : 0.25,
        delay: on ? 0.2 : 0,
        ease: 'power3.out',
        overwrite: true,
      });
    });
  };

  stepBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const idx = +b.dataset.jumpStage;
      if (storyST && !reduce) {
        const targets = [0.06, 0.34, 0.64, 0.92];
        const y = storyST.start + (storyST.end - storyST.start) * targets[idx];
        if (lenis) lenis.scrollTo(y, { duration: 1.0 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      } else {
        showStage(idx);
        setS('story', idx);
      }
    });
  });

  /* ---------- 5. Interactive Configurator ---------- */
  const configState = {
    paint: 'Obsidian Slate',
    mode: 'range',
    modeLabel: 'Range Calibration',
  };

  const MODE_DATA = {
    range: {
      label: 'Range Calibration',
      pill: 'Range Mode',
      range: '780 km',
      power: '640 PS',
      sprint: '2.6 s',
      wing: 'Stowed (0°)',
      tint: 'rgb(122 223 255 / 0.18)',
    },
    sport: {
      label: 'Sport Calibration',
      pill: 'Sport Mode',
      range: '645 km',
      power: '880 PS',
      sprint: '2.2 s',
      wing: 'Dynamic (8°)',
      tint: 'rgb(201 208 214 / 0.22)',
    },
    track: {
      label: 'Track Calibration',
      pill: 'Track Mode',
      range: '490 km',
      power: '1,180 PS',
      sprint: '1.9 s',
      wing: 'Active (18°)',
      tint: 'rgb(203 255 66 / 0.22)',
    },
  };

  const viewport = $('#configViewport');
  const paintNameEl = $('#paintName');
  const modeLabelEl = $('#modeLabel');
  const liveSpecPill = $('#liveSpecPill');
  const interiorTint = $('#interiorTint');
  const orbitHint = $('#orbitHint');
  const resSpecInput = $('#resSpec');

  const syncSpecText = () => {
    const md = MODE_DATA[configState.mode];
    const summary = `${configState.paint} · ${md.pill}`;
    liveSpecPill.innerHTML = `${configState.paint} · <b>${md.pill}</b>`;
    if (resSpecInput) resSpecInput.value = summary;
  };

  $$('.swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      $$('.swatch').forEach((x) => x.setAttribute('aria-pressed', x === sw ? 'true' : 'false'));
      configState.paint = sw.dataset.name;
      paintNameEl.textContent = sw.dataset.name;
      if (window.AERON && window.AERON.setPaint) {
        window.AERON.setPaint(sw.dataset.color, +sw.dataset.rough, +sw.dataset.metal);
      }
      syncSpecText();
    });
  });

  $$('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      const md = MODE_DATA[m];
      $$('.mode-btn').forEach((x) => x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'));
      configState.mode = m;
      configState.modeLabel = md.label;
      modeLabelEl.textContent = md.label;
      $('#cfgRange').textContent = md.range;
      $('#cfgPower').textContent = md.power;
      $('#cfgSprint').textContent = md.sprint;
      $('#cfgWing').textContent = md.wing;
      interiorTint.style.setProperty('--ambient', md.tint);
      if (window.AERON && window.AERON.setMode) window.AERON.setMode(m);
      syncSpecText();
    });
  });

  $$('[data-view-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.viewBtn;
      $$('[data-view-btn]').forEach((x) => {
        x.classList.toggle('act', x === btn);
        x.setAttribute('aria-pressed', x === btn ? 'true' : 'false');
      });
      viewport.dataset.view = v;
      orbitHint.textContent = v === 'exterior' ? 'Drag to orbit 360°' : 'Ambient lighting synced to drive mode';
      $$('.cam-btn').forEach((c) => { c.style.display = v === 'exterior' ? '' : 'none'; });
      if (window.AERON && window.AERON.setView) window.AERON.setView(v);
    });
  });

  $$('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.cam-btn').forEach((x) => x.classList.toggle('act', x === btn));
      if (window.AERON && window.AERON.setCameraPreset) window.AERON.setCameraPreset(btn.dataset.cam);
    });
  });

  // Drag-to-orbit on 3D Configurator Viewport
  let dragging = false, prevX = 0, prevY = 0;
  viewport.addEventListener('pointerdown', (e) => {
    if (viewport.dataset.view !== 'exterior' || e.target.closest('button')) return;
    dragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    viewport.setPointerCapture(e.pointerId);
  });
  viewport.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;
    if (window.AERON && window.AERON.addOrbitDelta) window.AERON.addOrbitDelta(dx, dy);
  });
  const endDrag = () => { dragging = false; };
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  /* ---------- 6. Performance Telemetry SVG Chart ---------- */
  const perfSvg = $('#perfChart');
  const CHART_CURVES = {
    track: {
      power: [0, 420, 790, 1020, 1140, 1180, 1165, 1120, 1050],
      torque: [1420, 1420, 1380, 1260, 1110, 960, 820, 710, 620],
      aero: [0, 18, 65, 130, 195, 255, 305, 330, 340],
    },
    sport: {
      power: [0, 340, 620, 790, 860, 880, 860, 820, 770],
      torque: [1120, 1120, 1090, 990, 880, 760, 660, 580, 510],
      aero: [0, 12, 42, 84, 132, 175, 210, 232, 245],
    },
    range: {
      power: [0, 260, 460, 580, 630, 640, 620, 580, 540],
      torque: [860, 860, 830, 760, 680, 600, 520, 460, 410],
      aero: [0, 8, 28, 56, 88, 118, 142, 160, 172],
    },
  };

  function renderPerfChart(modeKey) {
    const data = CHART_CURVES[modeKey];
    const W = 900, H = 260, padL = 48, padR = 24, padT = 20, padB = 34;
    const cw = W - padL - padR, ch = H - padT - padB;
    const speeds = ['0', '45', '90', '135', '180', '225', '270', '310', '340 km/h'];

    const toPath = (arr, maxVal) => {
      const pts = arr.map((v, i) => [
        padL + (i / (arr.length - 1)) * cw,
        padT + ch - (v / maxVal) * ch,
      ]);
      let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2;
        d += ` C${cx.toFixed(1)},${y0.toFixed(1)} ${cx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      }
      return { d, pts };
    };

    const pwr = toPath(data.power, 1300);
    const trq = toPath(data.torque, 1550);
    const aero = toPath(data.aero, 380);

    let grid = '';
    for (let g = 0; g <= 4; g++) {
      const y = padT + (g / 4) * ch;
      grid += `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="rgba(201,208,214,0.1)"/>`;
    }
    speeds.forEach((sp, i) => {
      const x = padL + (i / (speeds.length - 1)) * cw;
      grid += `<text x="${x}" y="${H - 10}" fill="rgba(201,208,214,0.5)" font-size="11" font-family="JetBrains Mono, monospace" text-anchor="${i === 0 ? 'start' : i === speeds.length - 1 ? 'end' : 'middle'}">${sp}</text>`;
    });

    perfSvg.innerHTML = `
      <defs>
        <linearGradient id="pwrGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7ADFFF" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#7ADFFF" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${grid}
      <path d="${pwr.d} L${W - padR},${padT + ch} L${padL},${padT + ch} Z" fill="url(#pwrGrad)"/>
      <path d="${pwr.d}" fill="none" stroke="#7ADFFF" stroke-width="2.6" stroke-linecap="round"/>
      <path d="${trq.d}" fill="none" stroke="#CBFF42" stroke-width="2.2" stroke-dasharray="6 4" stroke-linecap="round"/>
      <path d="${aero.d}" fill="none" stroke="#C9D0D6" stroke-width="1.8" opacity="0.75"/>
      <text x="${padL + 6}" y="${padT + 14}" fill="#7ADFFF" font-size="11" font-family="JetBrains Mono, monospace">PEAK ${Math.max(...data.power)} PS*</text>
      <text x="${padL + 6}" y="${padT + 30}" fill="#CBFF42" font-size="11" font-family="JetBrains Mono, monospace">PEAK ${Math.max(...data.torque)} Nm*</text>
    `;
  }
  renderPerfChart('track');

  $$('[data-chart-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      $$('[data-chart-mode]').forEach((x) => {
        x.classList.toggle('act', x === b);
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      renderPerfChart(b.dataset.chartMode);
    });
  });

  /* ---------- 7. Immersive Gallery Lightbox ---------- */
  const GALLERY_ITEMS = [
    { src: 'assets/aeron-motion.jpg', tag: '01 // Motion Study', title: 'Nordic Coastal Run · Wet Asphalt' },
    { src: 'assets/aeron-exterior.jpg', tag: '02 // Front Signature', title: 'Blade Optics & Slate Coachwork' },
    { src: 'assets/aeron-aero.jpg', tag: '03 // Wind Tunnel', title: 'Laminar Tailwake & Carbon Diffuser' },
    { src: 'assets/aeron-interior.jpg', tag: '04 // Cockpit', title: 'Optical Glass Telemetry Yoke' },
    { src: 'assets/aeron-architecture.jpg', tag: '05 // Cutaway', title: '900V Structural Cell Skate' },
  ];
  const lightbox = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbTag = $('#lbTag');
  const lbTitle = $('#lbTitle');
  let lbIndex = 0;

  const openLightbox = (idx) => {
    lbIndex = (idx + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.title;
    lbTag.textContent = item.tag;
    lbTitle.textContent = item.title;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
  };
  const closeLightbox = () => {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  };

  $$('.gal-card').forEach((card) => {
    const idx = +card.dataset.gal;
    card.addEventListener('click', () => openLightbox(idx));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(idx); }
    });
  });
  $('#lbPrev').addEventListener('click', () => openLightbox(lbIndex - 1));
  $('#lbNext').addEventListener('click', () => openLightbox(lbIndex + 1));
  $('#lbClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  /* ---------- 8. Reservation Modal & Validation ---------- */
  const reserveModal = $('#reserveModal');
  const reserveForm = $('#reserveForm');
  const formError = $('#formError');
  const formSuccess = $('#formSuccess');
  const successSummary = $('#successSummary');

  const openReserve = () => {
    closeDrawer();
    syncSpecText();
    reserveForm.style.display = 'grid';
    formSuccess.classList.remove('show');
    formError.textContent = '';
    reserveModal.classList.add('open');
    reserveModal.setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
    setTimeout(() => $('#resName').focus(), 80);
  };
  const closeReserve = () => {
    reserveModal.classList.remove('open');
    reserveModal.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  };

  $$('[data-open-reserve]').forEach((b) => b.addEventListener('click', openReserve));
  $('#closeReserve').addEventListener('click', closeReserve);
  $('#doneReserve').addEventListener('click', closeReserve);
  reserveModal.addEventListener('click', (e) => { if (e.target === reserveModal) closeReserve(); });

  reserveForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#resName').value.trim();
    const email = $('#resEmail').value.trim();
    const studio = $('#resStudio').value;
    const spec = $('#resSpec').value;

    if (name.length < 2) {
      formError.textContent = 'Please enter your full name.';
      $('#resName').focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      formError.textContent = 'Please enter a valid email address.';
      $('#resEmail').focus();
      return;
    }
    formError.textContent = '';
    reserveForm.style.display = 'none';
    successSummary.textContent = `Thank you, ${name}. Your conceptual dossier for ${spec} has been queued for ${studio} (${email}).`;
    formSuccess.classList.add('show');
  });

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox.classList.contains('open')) closeLightbox();
      if (reserveModal.classList.contains('open')) closeReserve();
      if (drawer.classList.contains('open')) closeDrawer();
    } else if (lightbox.classList.contains('open')) {
      if (e.key === 'ArrowLeft') openLightbox(lbIndex - 1);
      if (e.key === 'ArrowRight') openLightbox(lbIndex + 1);
    }
  });

  /* ---------- Magnetic Buttons ---------- */
  if (fine && !reduce) {
    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - r.left - r.width / 2) * 0.2,
          y: (e.clientY - r.top - r.height / 2) * 0.26,
          duration: 0.35,
          ease: 'power3.out',
        });
      });
      el.addEventListener('mouseleave', () => {
        gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'power3.out' });
      });
    });
  }

  /* =================== GSAP SCROLL CHOREOGRAPHY =================== */
  const initScroll = () => {
    if (reduce) {
      $$('[data-hero-fade]').forEach((e) => { e.style.opacity = 1; });
      $$('[data-count]').forEach((el) => {
        el.textContent = (+el.dataset.count).toLocaleString('en-US', {
          minimumFractionDigits: +(el.dataset.dec || 0),
          maximumFractionDigits: +(el.dataset.dec || 0),
        });
      });
      showStage(0);
      return;
    }

    // 3D Scroll Progress Bridges
    ScrollTrigger.create({
      trigger: '.hero',
      start: 'top top',
      endTrigger: '.statement',
      end: 'bottom 70%',
      scrub: true,
      onUpdate: (s) => setS('hero', s.progress),
    });

    ScrollTrigger.create({
      trigger: '.story',
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
      onUpdate: (s) => {
        // Ramp storyIn in at entry (0..0.15) and hold 1 through the pinned zone, then release on exit
        const p = s.progress;
        const v = p < 0.12 ? p / 0.12 : p > 0.9 ? Math.max(0, (1 - p) / 0.1) : 1;
        setS('storyIn', v);
      },
      onLeave: () => setS('storyIn', 0),
      onLeaveBack: () => setS('storyIn', 0),
    });

    ScrollTrigger.create({
      trigger: '.experience',
      start: 'top bottom',
      end: 'top 15%',
      scrub: true,
      onUpdate: (s) => setS('cta', s.progress),
    });

    // Pinned 4-Stage Automotive Story with Dwell Holds
    const mapStory = (p) => {
      if (p < 0.12) return 0;
      if (p < 0.36) return (p - 0.12) / 0.24;
      if (p < 0.48) return 1;
      if (p < 0.70) return 1 + (p - 0.48) / 0.22;
      if (p < 0.82) return 2;
      if (p < 0.94) return 2 + (p - 0.82) / 0.12;
      return 3;
    };

    storyST = ScrollTrigger.create({
      trigger: '.story',
      start: 'top top',
      end: () => '+=' + innerHeight * 3.1,
      pin: true,
      scrub: true,
      onUpdate: (s) => {
        const m = mapStory(s.progress);
        setS('story', m);
        setS('storyIn', 1);
        railBar.style.transform = `scaleX(${s.progress})`;
        showStage(m < 0.5 ? 0 : m < 1.5 ? 1 : m < 2.5 ? 2 : 3);
      },
    });
    showStage(0);

    // Manifesto Line Illumination
    SplitText.create('.fill-text', {
      type: 'lines',
      linesClass: 'line',
      autoSplit: true,
      onSplit(self) {
        return self.lines.map((l) => gsap.to(l, {
          backgroundPosition: '0% 0',
          ease: 'none',
          scrollTrigger: { trigger: l, start: 'top 84%', end: 'bottom 45%', scrub: true },
        }));
      },
    });

    // Section Headings Kinetic Split Reveal
    $$('[data-split]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines',
        mask: 'lines',
        autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, {
            yPercent: 105,
            duration: 1.05,
            ease: 'expo.out',
            stagger: 0.08,
            scrollTrigger: { trigger: el, start: 'top 86%' },
          });
        },
      });
    });

    $$('[data-reveal-one]').forEach((el) => gsap.from(el, {
      y: 22,
      opacity: 0,
      duration: 0.9,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    }));

    $$('[data-reveal]').forEach((g) => gsap.fromTo(g.children,
      { y: 40, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: g, start: 'top 85%' } }
    ));

    // Performance Numerical Counters
    $$('[data-count]').forEach((el) => {
      const end = +el.dataset.count;
      const dec = +(el.dataset.dec || 0);
      const o = { v: 0 };
      gsap.to(o, {
        v: end,
        duration: 2.0,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%' },
        onUpdate: () => {
          el.textContent = o.v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
        },
      });
    });

    // Gallery Clip-Path Masking Reveals & Parallax
    $$('.gal-card').forEach((card) => {
      gsap.from(card, {
        clipPath: 'inset(10% 8% 10% 8% round 24px)',
        opacity: 0.2,
        duration: 1.15,
        ease: 'expo.out',
        scrollTrigger: { trigger: card, start: 'top 82%' },
      });
    });

    $$('[data-speed]').forEach((el) => gsap.to(el, {
      y: () => -60 * +el.dataset.speed,
      ease: 'none',
      scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    }));

    // Footer Wordmark Rise
    gsap.from('.wordmark', {
      yPercent: 35,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
    });

    let resizeTimer;
    addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 50);
    }, { passive: true });
    addEventListener('load', () => ScrollTrigger.refresh());
  };

  document.fonts.ready.then(initScroll);
})();
