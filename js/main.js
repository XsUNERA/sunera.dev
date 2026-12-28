/**
 * SUNERA.DEV — Quietly Building
 * Core frontend interactions: theme toggle, sticky nav state,
 * mobile <dialog> drawer, scroll reveals, and subtle desktop details.
 */

(function () {
  'use strict';

  /* ========================================================================
     Top-Layer Exit Animation Helper (Shared for <dialog> overlays)
     ======================================================================== */
  var supportsDisplayTransition;

  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (
      !window.CSS ||
      !CSS.supports('transition-behavior', 'allow-discrete') ||
      !document.body
    ) {
      supportsDisplayTransition = false;
      return false;
    }
    var probe = document.createElement('div');
    probe.style.cssText =
      'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return (
      window.CSS &&
      CSS.supports('overlay', 'auto') &&
      canTransitionDisplay()
    );
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      var animations = dialog.getAnimations ? dialog.getAnimations({ subtree: true }) : [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(
            animations.map(function (anim) {
              return anim.finished;
            })
          ),
          new Promise(function (resolve) {
            setTimeout(resolve, 600);
          }),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  function enableLightDismissFallback(dialog, onDismiss) {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    var outside = function (event) {
      var rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };
    var pressedOutside = false;
    dialog.addEventListener('pointerdown', function (event) {
      pressedOutside = outside(event);
    });
    dialog.addEventListener('pointerup', function (event) {
      if (pressedOutside && outside(event)) {
        onDismiss();
      }
      pressedOutside = false;
    });
  }

  window.SuneraDialogs = {
    closeTopLayer: closeTopLayer,
    enableLightDismissFallback: enableLightDismissFallback,
  };

  /* ========================================================================
     0b. First-Visit Globe Loading Screen & Split-Curtain Intro Reveal
     ======================================================================== */
  (function initGlobeIntro() {
    var rootEl = document.documentElement;
    var overlay = document.getElementById('intro-overlay');
    var isPending = rootEl.classList.contains('intro-pending');

    if (!overlay || !isPending) {
      if (overlay) {
        overlay.hidden = true;
      }
      rootEl.classList.remove('intro-pending');
      return;
    }

    overlay.hidden = false;

    var canvas = document.getElementById('intro-globe-canvas');
    var progressFill = document.getElementById('intro-progress-fill');
    var percentEl = document.getElementById('intro-percent');
    var statusEl = document.getElementById('intro-status');
    var pauseBtn = document.getElementById('intro-pause-btn');
    var pauseLabel = document.getElementById('intro-pause-label');
    var skipBtn = document.getElementById('intro-skip-btn');

    var finished = false;
    var openingStarted = false;
    var greetingStarted = false;
    var globeInstance = null;
    var globeRafId = null;
    var progressRafId = null;
    var targetSettled = false;
    var isPaused = false;
    var pausedElapsed = 0;
    var isDraggingGlobe = false;
    var dragStartX = 0;
    var dragVelocity = 0;
    var greetingTimerId = null;

    function destroyGlobe() {
      if (globeRafId) {
        window.cancelAnimationFrame(globeRafId);
        globeRafId = null;
      }
      if (globeInstance && typeof globeInstance.destroy === 'function') {
        try {
          globeInstance.destroy();
        } catch (e) { }
      }
      globeInstance = null;
    }

    function supportsWebGL() {
      try {
        var probe = document.createElement('canvas');
        return !!(
          probe.getContext('webgl2') ||
          probe.getContext('webgl') ||
          probe.getContext('experimental-webgl')
        );
      } catch (e) {
        return false;
      }
    }

    function startFallbackCanvasGlobe(targetCanvas, isDark, logicalSize) {
      var ctx = targetCanvas.getContext('2d');
      if (!ctx) return null;

      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var size = logicalSize || 760;
      targetCanvas.width = size * dpr;
      targetCanvas.height = size * dpr;
      ctx.scale(dpr, dpr);

      var points = [];
      var total = 460;
      var goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (var i = 0; i < total; i++) {
        var y = 1 - (i / (total - 1)) * 2;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var theta = goldenAngle * i;
        points.push({ x: Math.cos(theta) * r, y: y, z: Math.sin(theta) * r });
      }

      var angle = 0;
      var rafId = null;
      var dotColor = isDark ? '165, 166, 246' : '99, 102, 241';
      var ringColor = isDark ? 'rgba(165, 166, 246, 0.28)' : 'rgba(99, 102, 241, 0.25)';

      function draw() {
        ctx.clearRect(0, 0, size, size);
        var cx = size / 2;
        var cy = size / 2;
        var radius = size * 0.44;

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        angle += targetSettled ? 0.002 : 0.0045;
        var cosA = Math.cos(angle);
        var sinA = Math.sin(angle);

        for (var j = 0; j < points.length; j++) {
          var p = points[j];
          var rx = p.x * cosA - p.z * sinA;
          var rz = p.x * sinA + p.z * cosA;
          if (rz > -0.15) {
            var depth = (rz + 1) / 2;
            var px = cx + rx * radius;
            var py = cy + p.y * radius;
            ctx.beginPath();
            ctx.arc(px, py, 1.5 + depth * 2.2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(' + dotColor + ', ' + (0.2 + depth * 0.72).toFixed(2) + ')';
            ctx.fill();
          }
        }
        rafId = window.requestAnimationFrame(draw);
      }

      rafId = window.requestAnimationFrame(draw);
      return {
        destroy: function () {
          if (rafId) window.cancelAnimationFrame(rafId);
        }
      };
    }

    function mountGlobe() {
      if (!canvas) return;
      var isDark = rootEl.getAttribute('data-theme') === 'dark';
      var wrap = canvas.parentElement;
      var measured = wrap ? Math.round(wrap.getBoundingClientRect().width) : 0;
      var renderSize = Math.max(520, Math.min(1024, measured || Math.round(window.innerWidth * 1.25)));
      var dpr = measured > 900 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

      if (typeof window.createGlobe === 'function' && supportsWebGL()) {
        try {
          var currentPhi = 1.32;

          globeInstance = window.createGlobe(canvas, {
            devicePixelRatio: dpr,
            width: renderSize,
            height: renderSize,
            phi: currentPhi,
            theta: 0.22,
            dark: isDark ? 1 : 0,
            diffuse: 1.4,
            mapSamples: 14000,
            mapBrightness: 8,
            mapBaseBrightness: isDark ? 0.06 : 0.04,
            baseColor: isDark ? [0.11, 0.13, 0.2] : [0.95, 0.955, 0.995],
            mapColor: isDark ? [165 / 255, 166 / 255, 246 / 255] : [99 / 255, 102 / 255, 241 / 255],
            markerColor: isDark ? [199 / 255, 210 / 255, 254 / 255] : [79 / 255, 70 / 255, 229 / 255],
            glowColor: isDark ? [99 / 255, 102 / 255, 241 / 255] : [165 / 255, 166 / 255, 246 / 255],
            shading: isDark ? 0.42 : 0.28,
            markers: [
              { location: [6.795, 79.901], size: 0.08 },
              { location: [37.7749, -122.4194], size: 0.032 },
              { location: [51.5074, -0.1278], size: 0.032 },
              { location: [35.6762, 139.6503], size: 0.032 },
              { location: [1.3521, 103.8198], size: 0.038 }
            ]
          });

          var lastFrameTime = window.performance ? performance.now() : Date.now();
          function spinGlobe(now) {
            if (finished || !globeInstance) return;
            var t = now || Date.now();
            var dt = Math.min(Math.max((t - lastFrameTime) / 16.6667, 0.4), 2.5);
            lastFrameTime = t;

            if (Math.abs(dragVelocity) > 0.0001) {
              currentPhi += dragVelocity;
              dragVelocity *= 0.92;
            } else if (!isPaused && !isDraggingGlobe) {
              currentPhi += (targetSettled ? 0.0022 : 0.0042) * dt;
            }
            globeInstance.update({ phi: currentPhi });
            globeRafId = window.requestAnimationFrame(spinGlobe);
          }

          globeRafId = window.requestAnimationFrame(spinGlobe);
          window.requestAnimationFrame(function () {
            canvas.classList.add('is-ready');
          });
          return;
        } catch (err) {
          destroyGlobe();
        }
      }

      globeInstance = startFallbackCanvasGlobe(canvas, isDark, renderSize);
      canvas.classList.add('is-ready');
    }

    function setProgress(pct, label) {
      var clamped = Math.max(0, Math.min(100, pct));
      if (progressFill) progressFill.style.transform = 'scaleX(' + (clamped / 100).toFixed(4) + ')';
      if (percentEl) percentEl.textContent = Math.round(clamped) + '%';
      if (statusEl && label) statusEl.textContent = label;
    }

    function finishIntro() {
      if (finished) return;
      finished = true;
      if (greetingTimerId) window.clearTimeout(greetingTimerId);
      destroyGlobe();
      rootEl.classList.remove('intro-pending', 'intro-morphing');
      rootEl.classList.add('intro-complete');
      overlay.classList.remove('is-greeting', 'is-opening', 'is-paused');
      overlay.hidden = true;
      document.removeEventListener('keydown', onIntroKeyDown);
    }

    function openCurtains(immediate) {
      if (openingStarted || finished) return;
      openingStarted = true;
      isPaused = false;
      if (greetingTimerId) window.clearTimeout(greetingTimerId);
      if (progressRafId) window.cancelAnimationFrame(progressRafId);

      window.requestAnimationFrame(function () {
        overlay.classList.add('is-opening');
        rootEl.classList.remove('intro-pending');
        rootEl.classList.add('intro-morphing');

        if (typeof window.__triggerHeroReveal === 'function') {
          window.__triggerHeroReveal();
        }

        window.setTimeout(finishIntro, immediate ? 600 : 1200);
      });
    }

    function beginGreetingReveal() {
      if (greetingStarted || openingStarted || finished) return;
      greetingStarted = true;
      targetSettled = true;
      setProgress(100, 'Ready');
      overlay.classList.add('is-greeting');

      greetingTimerId = window.setTimeout(function () {
        if (!isPaused) {
          openCurtains(false);
        }
      }, 1400);
    }

    function togglePauseIntro() {
      if (openingStarted || finished) return;
      isPaused = !isPaused;
      overlay.classList.toggle('is-paused', isPaused);
      if (pauseBtn) {
        pauseBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
      }
      if (pauseLabel) {
        pauseLabel.textContent = isPaused ? 'Resume' : 'Pause';
      }

      if (!isPaused) {
        startTime = (window.performance ? performance.now() : Date.now()) - pausedElapsed;
        if (greetingStarted) {
          if (greetingTimerId) window.clearTimeout(greetingTimerId);
          greetingTimerId = window.setTimeout(function () {
            openCurtains(false);
          }, 800);
        } else {
          progressRafId = window.requestAnimationFrame(tickProgress);
        }
      }
    }

    function onIntroKeyDown(e) {
      if (e.key === 'Escape') {
        openCurtains(true);
      }
    }

    overlay.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      isDraggingGlobe = true;
      dragStartX = e.clientX;
      dragVelocity = 0;
      overlay.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', function (e) {
      if (!isDraggingGlobe || finished) return;
      var deltaX = e.clientX - dragStartX;
      dragStartX = e.clientX;
      dragVelocity = deltaX * 0.0045;
    }, { passive: true });

    window.addEventListener('pointerup', function () {
      if (!isDraggingGlobe) return;
      isDraggingGlobe = false;
      overlay.classList.remove('is-dragging');
    });

    if (pauseBtn) {
      pauseBtn.addEventListener('click', togglePauseIntro);
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        openCurtains(true);
      });
    }
    document.addEventListener('keydown', onIntroKeyDown);

    mountGlobe();

    var startTime = window.performance ? performance.now() : Date.now();
    var minDuration = 4800;
    var fontsDone = false;
    var visualPct = 0;

    var fontsPromise = (document.fonts && document.fonts.ready)
      ? document.fonts.ready
      : Promise.resolve();

    Promise.race([
      fontsPromise,
      new Promise(function (resolve) {
        window.setTimeout(resolve, 1600);
      })
    ]).then(function () {
      fontsDone = true;
    });

    function tickProgress(now) {
      if (openingStarted || greetingStarted || finished || isPaused) return;
      var elapsed = (now || Date.now()) - startTime;
      pausedElapsed = elapsed;
      var rawProgress = Math.min(elapsed / minDuration, 1);
      var eased = 1 - Math.pow(1 - rawProgress, 1.85);
      var targetPct = fontsDone ? 100 * eased : Math.min(92, 92 * eased);
      visualPct = Math.max(visualPct, visualPct + (targetPct - visualPct) * 0.22);
      if (rawProgress >= 1 && fontsDone && visualPct > 99.4) {
        visualPct = 100;
      }

      var dotCount = (Math.floor(elapsed / 320) % 3) + 1;
      var dots = '.'.repeat(dotCount);
      setProgress(visualPct, 'Initiating' + dots);

      if (rawProgress >= 1 && fontsDone && visualPct >= 99.5) {
        beginGreetingReveal();
        return;
      }
      progressRafId = window.requestAnimationFrame(tickProgress);
    }

    progressRafId = window.requestAnimationFrame(tickProgress);
  })();

  /* ========================================================================
     1. Color Scheme Toggle (Light Default + Dark Mode Override)
     ======================================================================== */
  var colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  var themeToggleBtn = document.getElementById('theme-toggle');

  function getStoredTheme() {
    try {
      var val = localStorage.getItem('color-scheme');
      return val === 'light' || val === 'dark' ? val : null;
    } catch (e) {
      return null;
    }
  }

  function setStoredTheme(value) {
    try {
      if (value) {
        localStorage.setItem('color-scheme', value);
      } else {
        localStorage.removeItem('color-scheme');
      }
    } catch (e) { }
  }

  function getRenderedTheme() {
    return getStoredTheme() || 'light';
  }

  function applyTheme(storedValue) {
    var activeTheme = storedValue || 'light';
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', activeTheme);
    }
    document.documentElement.setAttribute('data-theme', activeTheme);

    if (themeToggleBtn) {
      var nextLabel =
        activeTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggleBtn.setAttribute('aria-label', nextLabel);
      var hiddenLabel = themeToggleBtn.querySelector('.theme-toggle-label');
      if (hiddenLabel) hiddenLabel.textContent = nextLabel;
    }
  }

  applyTheme(getStoredTheme());

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      var target = getRenderedTheme() === 'dark' ? 'light' : 'dark';
      var nextStored = target === 'light' ? null : 'dark';
      setStoredTheme(nextStored);
      applyTheme(nextStored);
    });
  }

  window.addEventListener('storage', function (event) {
    if (event.key === 'color-scheme') {
      applyTheme(getStoredTheme());
    }
  });

  /* ========================================================================
     2. Sticky Header Scroll State
     ======================================================================== */
  var stickyWrap = document.querySelector('.header-sticky-wrap');
  if (stickyWrap) {
    var stickyObserver = new IntersectionObserver(
      function (entries) {
        var entry = entries[0];
        stickyWrap.classList.toggle('is-stuck', entry.intersectionRatio < 1);
      },
      {
        threshold: [1],
        rootMargin: '-1px 0px 0px 0px',
      }
    );
    stickyObserver.observe(stickyWrap);
  }

  /* ========================================================================
     3. Mobile Navigation Drawer (<dialog>)
     ======================================================================== */
  var drawer = document.getElementById('mobile-drawer');
  var drawerOpenBtn = document.getElementById('drawer-open');
  var drawerCloseBtn = document.getElementById('drawer-close');
  var drawerPanel = drawer ? drawer.querySelector('.drawer-panel') : null;

  if (drawer && drawerOpenBtn && drawerCloseBtn) {
    var openMobileDrawer = function () {
      drawer.removeAttribute('data-closing');
      drawer.showModal();
      drawerOpenBtn.setAttribute('aria-expanded', 'true');
    };

    var closeMobileDrawer = function () {
      closeTopLayer(drawer);
    };

    drawerOpenBtn.addEventListener('click', openMobileDrawer);
    drawerCloseBtn.addEventListener('click', closeMobileDrawer);

    drawer.addEventListener('close', function () {
      drawerOpenBtn.setAttribute('aria-expanded', 'false');
    });

    drawer.addEventListener('cancel', function (event) {
      if (event.cancelable) {
        event.preventDefault();
        closeMobileDrawer();
      }
    });

    drawer.addEventListener('click', function (event) {
      if (drawerPanel && !drawerPanel.contains(event.target)) {
        closeMobileDrawer();
      }
    });

    drawer.querySelectorAll('.drawer-link').forEach(function (link) {
      link.addEventListener('click', function () {
        closeMobileDrawer();
      });
    });
  }

  /* ========================================================================
     4. Active Navigation Link Tracking
     ======================================================================== */
  var navLinks = Array.from(document.querySelectorAll('.nav-link'));
  var trackedSections = navLinks
    .map(function (link) {
      var id = link.getAttribute('href');
      return id && id.startsWith('#') ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if (trackedSections.length > 0) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var activeId = '#' + entry.target.id;
          navLinks.forEach(function (link) {
            if (link.getAttribute('href') === activeId) {
              link.setAttribute('aria-current', 'true');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    trackedSections.forEach(function (section) {
      navObserver.observe(section);
    });
  }

  /* ========================================================================
     5. Restrained ScrollReveal Choreography (Respecting Reduced Motion)
     ======================================================================== */
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var heroRevealed = false;

  if (!reducedMotion.matches && window.ScrollReveal) {
    var sr = window.ScrollReveal({
      origin: 'bottom',
      distance: '26px',
      duration: 850,
      delay: 60,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      reset: false,
      viewFactor: 0.2,
      cleanup: true,
    });

    window.__triggerHeroReveal = function () {
      if (heroRevealed) return;
      heroRevealed = true;
      sr.reveal('#home .hero-content', {
        origin: 'top',
        distance: '36px',
        duration: 900,
        delay: 80,
      });
      sr.reveal('#home .hero-visual', {
        origin: 'bottom',
        distance: '42px',
        duration: 950,
        delay: 140,
      });
    };

    if (!document.documentElement.classList.contains('intro-pending')) {
      window.__triggerHeroReveal();
    }

    sr.reveal('.about-story', { origin: 'left', distance: '32px', duration: 850, delay: 80 });
    sr.reveal('.about-interactive', { origin: 'right', distance: '32px', duration: 850, delay: 140 });
    sr.reveal('.contact-intro', { origin: 'left', distance: '32px', duration: 850, delay: 80 });
    sr.reveal('.contact-form-card', { origin: 'right', distance: '32px', duration: 850, delay: 140 });
  }

  /* ========================================================================
     6. Subtle Hero Portrait Parallax
     ======================================================================== */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var heroCanvas = document.getElementById('hero-canvas');

  if (finePointer.matches && !reducedMotion.matches && heroCanvas) {
    heroCanvas.addEventListener('pointermove', function (event) {
      var rect = heroCanvas.getBoundingClientRect();
      var nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      var ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      heroCanvas.style.setProperty('--tilt-x', nx.toFixed(3));
      heroCanvas.style.setProperty('--tilt-y', ny.toFixed(3));
    });

    heroCanvas.addEventListener('pointerleave', function () {
      heroCanvas.style.setProperty('--tilt-x', '0');
      heroCanvas.style.setProperty('--tilt-y', '0');
    });
  }

  /* ========================================================================
     6b. Magic UI ScrollProgress Fallback (for browsers without scroll())
     ======================================================================== */
  var scrollProgressEl = document.getElementById('scroll-progress');
  if (
    scrollProgressEl &&
    (!window.CSS || !CSS.supports('animation-timeline: scroll()'))
  ) {
    var scrollRaf = null;
    var updateScrollProgress = function () {
      scrollRaf = null;
      var doc = document.documentElement;
      var scrollable = doc.scrollHeight - window.innerHeight;
      var ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      scrollProgressEl.style.setProperty('--scroll-progress', ratio.toFixed(4));
    };

    updateScrollProgress();
    window.addEventListener(
      'scroll',
      function () {
        if (!scrollRaf) {
          scrollRaf = requestAnimationFrame(updateScrollProgress);
        }
      },
      { passive: true }
    );
  }

  /* ========================================================================
     6c. Interactive Portfolio Sections (Hero Copy, About Tabs, Tech Inspector, Contact Topics)
     ======================================================================== */
  var heroCopyBtn = document.getElementById('hero-copy-email');
  if (heroCopyBtn) {
    var heroCopyResetTimer = null;
    heroCopyBtn.addEventListener('click', function () {
      var email = heroCopyBtn.getAttribute('data-email') || 'desilvasunera2005@gmail.com';
      var labelSpan = heroCopyBtn.querySelector('span');
      var done = function () {
        if (labelSpan) labelSpan.textContent = 'Copied to clipboard';
        heroCopyBtn.classList.add('is-copied');
        clearTimeout(heroCopyResetTimer);
        heroCopyResetTimer = setTimeout(function () {
          if (labelSpan) labelSpan.textContent = 'Copy ' + email;
          heroCopyBtn.classList.remove('is-copied');
        }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done).catch(function () { });
      }
    });
  }

  /* About Interactive Tabs */
  var aboutTabs = Array.from(document.querySelectorAll('[data-about-tab]'));
  var previewImg = document.getElementById('about-preview-img');
  var previewMeta = document.getElementById('about-preview-meta');
  var previewTitle = document.getElementById('about-preview-title');
  var previewCopy = document.getElementById('about-preview-copy');

  function activateAboutTab(tabBtn) {
    if (!tabBtn) return;
    aboutTabs.forEach(function (btn) {
      var active = btn === tabBtn;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (previewImg) {
      previewImg.src = tabBtn.getAttribute('data-img') || previewImg.src;
      previewImg.alt = tabBtn.getAttribute('data-alt') || previewImg.alt;
      var fit = tabBtn.getAttribute('data-fit') === 'cover' ? 'cover' : 'contain';
      previewImg.className = 'about-preview-img about-preview-img-' + fit;
    }
    if (previewMeta) previewMeta.textContent = tabBtn.getAttribute('data-meta') || '';
    if (previewTitle) previewTitle.textContent = tabBtn.getAttribute('data-title') || '';
    if (previewCopy) previewCopy.textContent = tabBtn.getAttribute('data-copy') || '';
  }

  if (aboutTabs.length > 0) {
    aboutTabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateAboutTab(tab);
      });
      tab.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          event.preventDefault();
          var next = aboutTabs[(index + 1) % aboutTabs.length];
          next.focus();
          activateAboutTab(next);
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          event.preventDefault();
          var prev = aboutTabs[(index - 1 + aboutTabs.length) % aboutTabs.length];
          prev.focus();
          activateAboutTab(prev);
        }
      });
    });
  }

  /* Technologies Filter + Evidence Inspector */
  var techFilterBtns = Array.from(document.querySelectorAll('[data-tech-filter]'));
  var techGroups = Array.from(document.querySelectorAll('[data-tech-group]'));
  var techButtons = Array.from(document.querySelectorAll('[data-tech-name]'));
  var techEvidenceName = document.getElementById('tech-evidence-name');
  var techEvidenceCopy = document.getElementById('tech-evidence-copy');

  function selectTechItem(btn) {
    if (!btn) return;
    techButtons.forEach(function (item) {
      item.classList.toggle('is-selected', item === btn);
    });
    if (techEvidenceName) techEvidenceName.textContent = btn.getAttribute('data-tech-name') || '';
    if (techEvidenceCopy) techEvidenceCopy.textContent = btn.getAttribute('data-tech-note') || '';
  }

  techButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectTechItem(btn);
    });
    btn.addEventListener('focus', function () {
      selectTechItem(btn);
    });
  });

  techFilterBtns.forEach(function (filterBtn) {
    filterBtn.addEventListener('click', function () {
      var target = filterBtn.getAttribute('data-tech-filter') || 'all';
      techFilterBtns.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn === filterBtn ? 'true' : 'false');
      });
      var firstVisibleBtn = null;
      techGroups.forEach(function (group) {
        var matches = target === 'all' || group.getAttribute('data-tech-group') === target;
        group.hidden = !matches;
        if (matches && !firstVisibleBtn) {
          firstVisibleBtn = group.querySelector('[data-tech-name]');
        }
      });
      if (firstVisibleBtn) {
        selectTechItem(firstVisibleBtn);
      }
    });
  });

  /* Contact Topic Chips */
  var topicPills = Array.from(document.querySelectorAll('[data-topic]'));
  var contactSubject = document.getElementById('contact-subject');
  var contactMessageEl = document.getElementById('contact-message');
  var TOPIC_PLACEHOLDERS = {
    'Internship opportunity': 'Share details about the internship role, team, and timeline...',
    'Project collaboration': 'Tell me about the project, stack, and what we could build together...',
    'General inquiry': 'Tell me about your idea, question, or just say hello...',
  };

  topicPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      var topic = pill.getAttribute('data-topic') || 'General inquiry';
      topicPills.forEach(function (p) {
        p.classList.toggle('is-selected', p === pill);
      });
      if (contactSubject) contactSubject.value = 'Portfolio: ' + topic;
      if (contactMessageEl && TOPIC_PLACEHOLDERS[topic]) {
        contactMessageEl.setAttribute('placeholder', TOPIC_PLACEHOLDERS[topic]);
      }
    });
  });

  /* ========================================================================
     7. Copy Email Convenience Action
     ======================================================================== */
  var copyEmailBtn = document.getElementById('copy-email-btn');
  var liveStatus = document.getElementById('live-status');
  var copyResetTimer = null;

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      var email =
        copyEmailBtn.getAttribute('data-email') || 'desilvasunera2005@gmail.com';
      var markCopied = function () {
        copyEmailBtn.textContent = 'Copied';
        if (liveStatus) {
          liveStatus.textContent = 'Email address ' + email + ' copied to clipboard.';
        }
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(function () {
          copyEmailBtn.textContent = 'Copy';
        }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(markCopied).catch(function () { });
      } else {
        var tempInput = document.createElement('input');
        tempInput.value = email;
        document.body.appendChild(tempInput);
        tempInput.select();
        try {
          document.execCommand('copy');
          markCopied();
        } catch (e) { }
        tempInput.remove();
      }
    });
  }

  /* Clear contact form after returning from external confirmation page (bfcache or redirect back) */
  var contactForm = document.getElementById('contact-form');
  var formStatus = document.getElementById('form-status');
  var CONTACT_SUBMITTED_KEY = 'sunera_contact_submitted';

  function resetSubmittedContactForm(forceClear) {
    if (!contactForm) return;
    var wasSubmitted = false;
    try {
      wasSubmitted = sessionStorage.getItem(CONTACT_SUBMITTED_KEY) === '1';
      if (wasSubmitted) {
        sessionStorage.removeItem(CONTACT_SUBMITTED_KEY);
      }
    } catch (e) { }

    if (wasSubmitted || forceClear) {
      contactForm.reset();
      if (formStatus) formStatus.textContent = '';
      window.requestAnimationFrame(function () {
        contactForm.reset();
      });
    }
  }

  if (contactForm) {
    contactForm.addEventListener('submit', function () {
      try {
        sessionStorage.setItem(CONTACT_SUBMITTED_KEY, '1');
      } catch (e) { }
    });

    resetSubmittedContactForm(false);
    window.addEventListener('pageshow', function (event) {
      resetSubmittedContactForm(Boolean(event.persisted));
    });
  }

  /* ========================================================================
     8. Journey Section Swiper Carousel
     ======================================================================== */
  var journeyEl = document.getElementById('journey-swiper');
  if (journeyEl && window.Swiper) {
    new window.Swiper(journeyEl, {
      slidesPerView: 1,
      spaceBetween: 20,
      loop: true,
      grabCursor: true,
      speed: reducedMotion.matches ? 0 : 450,
      keyboard: {
        enabled: true,
      },
      navigation: {
        prevEl: '#journey-prev',
        nextEl: '#journey-next',
      },
      pagination: {
        el: '#journey-pagination',
        clickable: true,
      },
      breakpoints: {
        680: {
          slidesPerView: 2,
          spaceBetween: 24,
        },
      },
    });
  }
})();

