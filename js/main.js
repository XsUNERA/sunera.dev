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
     1. Color Scheme Toggle (System Default + Explicit Override)
     ======================================================================== */
  var colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  var themeToggleBtn = document.getElementById('theme-toggle');
  var darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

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
    } catch (e) {}
  }

  function getSystemTheme() {
    return darkMediaQuery.matches ? 'dark' : 'light';
  }

  function getRenderedTheme() {
    return getStoredTheme() || getSystemTheme();
  }

  function applyTheme(storedValue) {
    var metaContent = storedValue || 'light dark';
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', metaContent);
    }
    if (storedValue) {
      document.documentElement.setAttribute('data-theme', storedValue);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }

    if (themeToggleBtn) {
      var rendered = storedValue || getSystemTheme();
      var nextLabel =
        rendered === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggleBtn.setAttribute('aria-label', nextLabel);
      var hiddenLabel = themeToggleBtn.querySelector('.theme-toggle-label');
      if (hiddenLabel) hiddenLabel.textContent = nextLabel;
    }
  }

  applyTheme(getStoredTheme());

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      var target = getRenderedTheme() === 'dark' ? 'light' : 'dark';
      var nextStored = target === getSystemTheme() ? null : target;
      setStoredTheme(nextStored);
      applyTheme(nextStored);
    });
  }

  darkMediaQuery.addEventListener('change', function () {
    applyTheme(getStoredTheme());
  });

  window.addEventListener('storage', function (event) {
    if (event.key === 'color-scheme') {
      applyTheme(getStoredTheme());
    }
  });

  /* ========================================================================
     2. State-Aware Sticky Header Fallback
     ======================================================================== */
  var stickyWrap = document.querySelector('.header-sticky-wrap');
  if (stickyWrap && (!window.CSS || !CSS.supports('container-type: scroll-state'))) {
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
     5. Scroll Reveal Fallback (where scroll-driven animations lack support)
     ======================================================================== */
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var supportsViewTimeline =
    window.CSS &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

  if (!supportsViewTimeline && !reducedMotion.matches) {
    var revealElements = document.querySelectorAll('.reveal-on-scroll');
    revealElements.forEach(function (el) {
      el.classList.add('reveal-pending');
    });

    var revealObserver = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('reveal-pending');
            entry.target.classList.add('reveal-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ========================================================================
     6. Subtle Hero Visual Depth & Non-Intrusive Desktop Cursor Detail
     ======================================================================== */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var heroCanvas = document.getElementById('hero-canvas');
  var cursorRing = document.getElementById('cursor-ring');

  if (finePointer.matches && !reducedMotion.matches) {
    if (heroCanvas) {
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

    if (cursorRing) {
      var targetX = -100;
      var targetY = -100;
      var currentX = -100;
      var currentY = -100;
      var rafId = null;

      var renderCursor = function () {
        currentX += (targetX - currentX) * 0.22;
        currentY += (targetY - currentY) * 0.22;
        var offset = cursorRing.offsetWidth / 2;
        cursorRing.style.transform =
          'translate3d(' +
          (currentX - offset) +
          'px, ' +
          (currentY - offset) +
          'px, 0)';
        if (
          Math.abs(targetX - currentX) > 0.2 ||
          Math.abs(targetY - currentY) > 0.2
        ) {
          rafId = requestAnimationFrame(renderCursor);
        } else {
          rafId = null;
        }
      };

      document.addEventListener(
        'pointermove',
        function (event) {
          targetX = event.clientX;
          targetY = event.clientY;
          cursorRing.classList.add('is-visible');
          var interactive = event.target.closest(
            'a, button, .project-card, .info-card'
          );
          cursorRing.classList.toggle('is-hovering', Boolean(interactive));
          if (!rafId) {
            rafId = requestAnimationFrame(renderCursor);
          }
        },
        { passive: true }
      );

      document.addEventListener('pointerleave', function () {
        cursorRing.classList.remove('is-visible');
      });
    }
  }

  /* ========================================================================
     7. Copy Email Convenience Action
     ======================================================================== */
  var copyEmailBtn = document.getElementById('copy-email-btn');
  var liveStatus = document.getElementById('live-status');
  var copyResetTimer = null;

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
      var email = copyEmailBtn.getAttribute('data-email') || 'hello@sunera.dev';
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
        navigator.clipboard.writeText(email).then(markCopied).catch(function () {});
      } else {
        var tempInput = document.createElement('input');
        tempInput.value = email;
        document.body.appendChild(tempInput);
        tempInput.select();
        try {
          document.execCommand('copy');
          markCopied();
        } catch (e) {}
        tempInput.remove();
      }
    });
  }
})();
