/* ==========================================================================
   FULFIL EXPRESS LOGISTICS — INTERACTIONS & PARALLAX
   ========================================================================== */

(function () {
  'use strict';

  // Mobile Menu Toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Hide navbar links during hero video scroll (borderless logo only); reveal once reaching next section
  const siteHeader = document.querySelector('.site-header--hero-overlay');
  const nextSectionEl = document.querySelector('main > section:nth-of-type(2)');

  if (siteHeader && nextSectionEl) {
    let navScrollTick = false;
    const syncNavReveal = () => {
      navScrollTick = false;
      const headerH = siteHeader.offsetHeight || 54;
      const inNextOrBeyond = nextSectionEl.getBoundingClientRect().top <= headerH + 4;
      siteHeader.classList.toggle('is-nav-collapsed', !inNextOrBeyond);
      if (!inNextOrBeyond && mobileDrawer && menuBtn && mobileDrawer.classList.contains('is-open')) {
        mobileDrawer.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!navScrollTick) {
          navScrollTick = true;
          window.requestAnimationFrame(syncNavReveal);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', syncNavReveal, { passive: true });
    syncNavReveal();
  }

  const Store = window.FulfilStore;
  const esc = Store ? Store.escapeHTML : (s) => String(s || '');

  // Quote / Contact Form Feedback + Store Submission
  const quoteForm = document.getElementById('quoteForm');
  const quoteFeedback = document.getElementById('quoteFeedback');

  if (quoteForm && quoteFeedback) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('qName')?.value || 'Customer').trim();
      const phone = (document.getElementById('qPhone')?.value || '').trim();
      const email = (document.getElementById('qEmail')?.value || '').trim();
      const subject = (document.getElementById('qSubject')?.value || '').trim();
      const message = (document.getElementById('qNotes')?.value || '').trim();

      if (Store) {
        const isContactPage = window.location.pathname.toLowerCase().includes('contact');
        Store.addQuote({
          name,
          phone,
          email,
          subject,
          message,
          source: isContactPage ? 'Contact Page' : 'Home Page',
        });
      }

      quoteForm.reset();
      quoteFeedback.textContent = `Thank you, ${name}. Your enquiry has been recorded for our Delhi / Bangalore / Cochin desk.`;
      quoteFeedback.style.color = '#e1140a';
    });
  }

  // Dynamic News Rendering (index.html + news.html)
  function renderPublicNews() {
    if (!Store) return;
    const articles = Store.getNews();

    const homeNewsGrid = document.getElementById('homeNewsGrid');
    if (homeNewsGrid && articles.length > 0) {
      const featured = articles.filter((a) => a.featured);
      const rest = articles.filter((a) => !a.featured);
      const picks = featured.concat(rest).slice(0, 3);
      homeNewsGrid.innerHTML = picks
        .map(
          (a) => `
        <article class="matrix-cell news-card">
          <img class="news-card-bg" src="${esc(a.image)}" alt="" aria-hidden="true" />
          <a class="news-card-link" href="news.html#${esc(a.id)}">
            <span class="news-card-spacer" aria-hidden="true"></span>
            <div class="news-card-body">
              <span class="cell-num">${esc(a.label)} &bull; ${esc(a.date)}</span>
              <h3 class="cell-title">${esc(a.title)}</h3>
            </div>
            <span class="field-label news-card-cta">Read Article &rarr;</span>
          </a>
        </article>`
        )
        .join('');
    }

    const newsArticlesGrid = document.getElementById('newsArticlesGrid');
    if (newsArticlesGrid) {
      if (articles.length === 0) {
        newsArticlesGrid.innerHTML = `<article class="matrix-cell"><p class="cell-desc">No published news updates at the moment.</p></article>`;
      } else {
        newsArticlesGrid.innerHTML = articles
          .map(
            (a) => `
          <article class="matrix-cell news-split-row" id="${esc(a.id)}">
            <div class="news-split-media">
              <img src="${esc(a.image || 'assets/news-maersk.jpg')}" alt="${esc(a.title)}" />
            </div>
            <div class="news-split-copy">
              <span class="cell-num">${esc(a.label)} &bull; ${esc(a.date)}</span>
              <h3 class="h2-display news-split-title">${esc(a.title)}</h3>
              <div class="article-body">
                <p class="cell-desc">${esc(a.summary)}</p>
              </div>
            </div>
          </article>`
          )
          .join('');
      }
    }
  }
  renderPublicNews();

  // Newsletter Form (news.html)
  const newsletterForm = document.getElementById('newsletterForm');
  const newsFeedback = document.getElementById('newsFeedback');
  if (newsletterForm && newsFeedback) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('newsEmail').value;
      newsFeedback.textContent = `Subscribed ${email} to Fulfil Express industry updates.`;
      newsFeedback.style.color = '#e1140a';
    });
  }

  // Dynamic Careers Rendering + Quick-Select & Store Submission (careers.html)
  const cRoleEl = document.getElementById('cRole');
  const applySection = document.getElementById('apply');
  const careersOpenGrid = document.getElementById('careersOpenGrid');

  function renderPublicCareers() {
    if (!Store || (!careersOpenGrid && !cRoleEl)) return;
    const roles = Store.getCareers(true);

    if (careersOpenGrid) {
      if (roles.length === 0) {
        careersOpenGrid.innerHTML = `<article class="matrix-cell"><p class="cell-desc">All positions are currently filled. Send a general application below and our HR desk will reach out.</p></article>`;
      } else {
        careersOpenGrid.innerHTML = roles
          .map(
            (r, idx) => `
          <article class="matrix-cell" id="${esc(r.id)}">
            <span class="cell-num">${String(idx + 1).padStart(2, '0')} / ${esc(r.dept)}${r.hub ? ` &bull; ${esc(r.hub)}` : ''}</span>
            <h3 class="h2-display" style="font-size: clamp(1.75rem, 2.8vw, 2.5rem);">${esc(r.title)}</h3>
            <ul class="job-list">
              ${(r.bullets || []).map((b) => `<li>&bull; ${esc(b)}</li>`).join('')}
            </ul>
            <div>
              <button class="inline-action-link" style="background:none;border-top:none;border-left:none;border-right:none;cursor:pointer;" type="button" data-apply-role="${esc(r.title)}">Apply for ${esc(r.title)} &rarr;</button>
            </div>
          </article>`
          )
          .join('');
      }
    }

    if (cRoleEl) {
      const prevVal = cRoleEl.value;
      const roleOpts = roles.length > 0 ? roles.map((r) => r.title) : ['General Logistics Application'];
      cRoleEl.innerHTML = roleOpts
        .map((title) => `<option value="${esc(title)}">${esc(title)}</option>`)
        .join('');
      if (roleOpts.includes(prevVal)) cRoleEl.value = prevVal;
    }
  }
  renderPublicCareers();

  if (careersOpenGrid) {
    careersOpenGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-apply-role]');
      if (!btn) return;
      if (cRoleEl) cRoleEl.value = btn.dataset.applyRole;
      if (applySection) applySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  } else {
    document.querySelectorAll('[data-apply-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (cRoleEl) cRoleEl.value = btn.dataset.applyRole;
        if (applySection) applySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  const careerForm = document.getElementById('careerForm');
  const careerFeedback = document.getElementById('careerFeedback');
  if (careerForm && careerFeedback) {
    careerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const cName = (document.getElementById('cName')?.value || '').trim();
      const cPhone = (document.getElementById('cPhone')?.value || '').trim();
      const role = cRoleEl ? cRoleEl.value : 'Open Role';
      const hub = (document.getElementById('cHub')?.value || 'New Delhi').trim();
      const note = (document.getElementById('cNote')?.value || '').trim();

      if (Store) {
        Store.addApplication({
          name: cName,
          phone: cPhone,
          role,
          hub,
          note,
        });
      }

      careerForm.reset();
      if (cRoleEl && role) cRoleEl.value = role;
      careerFeedback.textContent = `Application received for ${cName} (${role} • ${hub}).`;
      careerFeedback.style.color = '#e1140a';
    });
  }

  if (Store) {
    window.addEventListener('storage', (e) => {
      if (e.key === Store.STORAGE_KEY) {
        renderPublicNews();
        renderPublicCareers();
      }
    });
    window.addEventListener('fulfil:store-updated', () => {
      renderPublicNews();
      renderPublicCareers();
    });
  }

  // Bidirectional 3-Card Cascade (Forward on scroll down, Reverse on scroll up)
  const cascadeRows = document.querySelectorAll('[data-cascade-row]');
  if (cascadeRows.length > 0) {
    let lastY = window.scrollY;
    let cascadeTicking = false;

    const updateCascadeRows = () => {
      const curY = window.scrollY;
      const scrollingUp = curY < lastY;
      lastY = curY;

      const vh = window.innerHeight || 800;

      cascadeRows.forEach((row) => {
        const rect = row.getBoundingClientRect();
        const isVertical = row.classList.contains('careers-cascade');
        const enterRatio = isVertical ? 0.66 : 0.85;
        const exitUpRatio = isVertical ? 0.38 : 0.5;

        if (scrollingUp) {
          // Reverse (3 -> 2 -> 1) as user scrolls up past mid-viewport
          if (rect.top > vh * exitUpRatio) {
            row.classList.remove('is-revealed');
          } else if (rect.bottom > vh * 0.15 && rect.top <= vh * exitUpRatio) {
            row.classList.add('is-revealed');
          }
        } else {
          // Forward (1 -> 2 -> 3) as row enters viewport scrolling down
          if (rect.top <= vh * enterRatio && rect.bottom >= vh * 0.1) {
            row.classList.add('is-revealed');
          }
        }
      });

      cascadeTicking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!cascadeTicking) {
          window.requestAnimationFrame(updateCascadeRows);
          cascadeTicking = true;
        }
      },
      { passive: true }
    );
    updateCascadeRows();
  }

  // 2-Round Damped Pendulum Swing on Hero Container Hover
  const heroHitbox = document.getElementById('heroContainerHitbox');
  const heroSwingPivot = document.getElementById('heroSwingPivot');

  if (heroHitbox && heroSwingPivot) {
    let isSwinging = false;

    heroHitbox.addEventListener('mouseenter', () => {
      if (isSwinging) return;
      isSwinging = true;
      heroSwingPivot.classList.remove('is-swinging');
      void heroSwingPivot.offsetWidth; // trigger reflow for clean replay
      heroSwingPivot.classList.add('is-swinging');
    });

    heroSwingPivot.addEventListener('animationend', () => {
      heroSwingPivot.classList.remove('is-swinging');
      isSwinging = false;
    });
  }

  // Subtle GPU Parallax on Overlapping 3D Cutouts + Seamless Hero Rope Join
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parallaxEls = document.querySelectorAll('[data-parallax]');
  const heroSection = document.querySelector('.hero');
  const heroCable = document.querySelector('.hero-cable-seam');
  const heroImg = document.querySelector('.hero-cutout-img');

  const heroWrap = document.querySelector('.hero-cutout-wrap');

  function syncHeroCable() {
    if (!heroSection || !heroCable || !heroImg || !heroWrap) return;
    const heroRect = heroSection.getBoundingClientRect();
    const wrapRect = heroWrap.getBoundingClientRect();
    const py = parseFloat(heroImg.style.getPropertyValue('--parallax-y') || '0') || 0;
    const overlapPx = Math.max(10, Math.min(28, wrapRect.height * 0.04));
    const seamHeight = Math.max(0, wrapRect.top + py - heroRect.top + overlapPx);
    heroCable.style.height = `${seamHeight.toFixed(1)}px`;
  }

  if (!prefersReduced && parallaxEls.length > 0) {
    let ticking = false;

    const updateParallax = () => {
      const vh = window.innerHeight || 800;
      parallaxEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
        const speed = parseFloat(el.dataset.parallax || '0.1');
        const shift = Math.max(-28, Math.min(28, centerOffset * speed * 140));
        el.style.setProperty('--parallax-y', `${shift.toFixed(2)}px`);
      });
      syncHeroCable();
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', syncHeroCable, { passive: true });
    if (heroImg && !heroImg.complete) {
      heroImg.addEventListener('load', syncHeroCable);
    }
    updateParallax();
  } else {
    syncHeroCable();
    window.addEventListener('resize', syncHeroCable, { passive: true });
  }

  // ========================================================================
  // SHARED SCROLL FRAME-BY-FRAME VIDEO CANVAS SCRUBBER (PRE-DECODED GPU BITMAPS)
  // ========================================================================
  function buildProgressiveOrder(total) {
    const order = [];
    const seen = new Uint8Array(total);
    const push = (i) => {
      if (i >= 0 && i < total && !seen[i]) {
        seen[i] = 1;
        order.push(i);
      }
    };
    push(0);
    push(total - 1);
    const segments = [[0, total - 1]];
    while (segments.length > 0) {
      const next = [];
      for (let s = 0; s < segments.length; s++) {
        const [lo, hi] = segments[s];
        if (hi - lo <= 1) continue;
        const mid = (lo + hi) >> 1;
        push(mid);
        if (mid - lo > 1) next.push([lo, mid]);
        if (hi - mid > 1) next.push([mid, hi]);
      }
      segments.length = 0;
      for (let s = 0; s < next.length; s++) segments.push(next[s]);
    }
    return order;
  }

  function createScrollFrameScrubber(opts) {
    const { containerEl, canvasEl, folder, totalFrames, getProgress, onProgress, onLoadProgress } = opts;
    if (!containerEl || !canvasEl) return null;

    const ctx = canvasEl.getContext('2d', { alpha: false });
    const frames = new Array(totalFrames);
    const started = new Uint8Array(totalFrames);
    let loadedCount = 0;
    let currentFrame = 0;
    let targetFrame = 0;
    let lastSource = null;
    let lastStepTs = 0;
    let rafId = null;
    let scrollTicking = false;

    function framePath(idx) {
      const num = String(idx + 1).padStart(3, '0');
      return `${folder}/frame_${num}.webp`;
    }

    function sizeCanvas() {
      const rect = canvasEl.getBoundingClientRect();
      const scale = Math.min(1, 1280 / Math.max(1, rect.width));
      const w = Math.max(1, Math.round(rect.width * scale));
      const h = Math.max(1, Math.round(rect.height * scale));
      if (canvasEl.width !== w || canvasEl.height !== h) {
        canvasEl.width = w;
        canvasEl.height = h;
        lastSource = null;
      }
    }

    function findAvailableFrame(idx) {
      if (frames[idx]) return frames[idx];
      for (let offset = 1; offset < totalFrames; offset++) {
        if (idx - offset >= 0 && frames[idx - offset]) return frames[idx - offset];
        if (idx + offset < totalFrames && frames[idx + offset]) return frames[idx + offset];
      }
      return null;
    }

    function drawFrame(idx) {
      if (!ctx) return;
      const src = findAvailableFrame(idx);
      if (!src || src === lastSource) return;

      const cw = canvasEl.width;
      const ch = canvasEl.height;
      const iw = src.naturalWidth || src.width;
      const ih = src.naturalHeight || src.height;
      if (!iw || !ih) return;

      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.drawImage(src, dx, dy, dw, dh);
      lastSource = src;
    }

    function stepVideo(now) {
      const dt = lastStepTs ? Math.min(0.05, Math.max(0.004, (now - lastStepTs) / 1000)) : 0.016;
      lastStepTs = now;
      const diff = targetFrame - currentFrame;
      if (Math.abs(diff) < 0.06) {
        currentFrame = targetFrame;
        drawFrame(Math.round(currentFrame));
        rafId = null;
        lastStepTs = 0;
        return;
      }
      currentFrame += diff * (1 - Math.exp(-16 * dt));
      drawFrame(Math.round(currentFrame));
      rafId = window.requestAnimationFrame(stepVideo);
    }

    function updateTargetFromScroll() {
      scrollTicking = false;
      const p = Math.max(0, Math.min(1, getProgress()));
      targetFrame = p * (totalFrames - 1);
      if (onProgress) onProgress(p);
      if (!rafId) {
        lastStepTs = 0;
        rafId = window.requestAnimationFrame(stepVideo);
      }
    }

    const loadOrder = buildProgressiveOrder(totalFrames);
    let queueCursor = 0;

    function storeDecoded(i, src) {
      frames[i] = src;
      loadedCount++;
      if (onLoadProgress) onLoadProgress(loadedCount, totalFrames);
      const nearest = Math.round(currentFrame);
      if ((i === 0 && !lastSource) || i === nearest) {
        drawFrame(nearest);
      }
    }

    function markLoadFailed() {
      loadedCount++;
      if (onLoadProgress) onLoadProgress(loadedCount, totalFrames);
    }

    function loadFrame(i, onFinish) {
      if (started[i]) {
        if (onFinish) onFinish();
        return;
      }
      started[i] = 1;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (window.createImageBitmap) {
          window
            .createImageBitmap(img)
            .then((bm) => {
              storeDecoded(i, bm);
              if (onFinish) onFinish();
            })
            .catch(() => {
              storeDecoded(i, img);
              if (onFinish) onFinish();
            });
        } else {
          storeDecoded(i, img);
          if (onFinish) onFinish();
        }
      };
      img.onerror = () => {
        markLoadFailed();
        if (onFinish) onFinish();
      };
      img.src = framePath(i);
    }

    function pumpQueue() {
      if (queueCursor >= loadOrder.length) return;
      const idx = loadOrder[queueCursor++];
      loadFrame(idx, pumpQueue);
    }

    sizeCanvas();
    for (let c = 0; c < 6; c++) pumpQueue();

    window.addEventListener(
      'scroll',
      () => {
        if (!scrollTicking) {
          scrollTicking = true;
          window.requestAnimationFrame(updateTargetFromScroll);
        }
      },
      { passive: true }
    );
    window.addEventListener(
      'resize',
      () => {
        sizeCanvas();
        lastSource = null;
        drawFrame(Math.round(currentFrame));
        updateTargetFromScroll();
      },
      { passive: true }
    );
    updateTargetFromScroll();
  }

  // ========================================================================
  // HOME HERO (index.html) — 3-SCROLL CONTAINER VIDEO (68 FRAMES) + PRELOADER
  // ========================================================================
  const sitePreloader = document.getElementById('sitePreloader');
  const sitePreloaderFill = document.getElementById('sitePreloaderFill');
  const homeHeroRunway = document.getElementById('homeHeroRunway');
  const homeHeroCanvas = document.getElementById('homeHeroCanvas');

  let dismissPreloader = null;
  if (sitePreloader) {
    const loadStart = Date.now();
    let preloaderDone = false;
    document.documentElement.classList.add('is-preloading');

    dismissPreloader = () => {
      if (preloaderDone) return;
      preloaderDone = true;
      if (sitePreloaderFill) sitePreloaderFill.style.transform = 'scaleX(1)';
      const elapsed = Date.now() - loadStart;
      const minShow = prefersReduced ? 120 : 380;
      const waitMs = Math.max(0, minShow - elapsed);
      window.setTimeout(() => {
        sitePreloader.classList.add('is-done');
        document.documentElement.classList.remove('is-preloading');
      }, waitMs);
    };

    // Safety fallback so slow networks never stall the page
    window.setTimeout(dismissPreloader, 4500);
  }

  if (homeHeroRunway && homeHeroCanvas) {
    const homeHeroSticky = homeHeroRunway.querySelector('.home-hero-sticky');
    const getHomeTravel = () => {
      const runwayH = homeHeroRunway.offsetHeight || window.innerHeight;
      const stickyH = homeHeroSticky ? homeHeroSticky.offsetHeight : window.innerHeight;
      return Math.max(1, runwayH - stickyH);
    };

    createScrollFrameScrubber({
      containerEl: homeHeroRunway,
      canvasEl: homeHeroCanvas,
      folder: 'assets/hero-frames',
      totalFrames: 68,
      getProgress: () => {
        if (prefersReduced) return 0;
        const rect = homeHeroRunway.getBoundingClientRect();
        return -rect.top / getHomeTravel();
      },
      onLoadProgress: (loaded, total) => {
        const ratio = Math.min(1, loaded / Math.max(1, total));
        if (sitePreloaderFill) {
          sitePreloaderFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
        }
        if (loaded >= total && dismissPreloader) {
          dismissPreloader();
        }
      },
    });
  } else if (dismissPreloader) {
    dismissPreloader();
  }

  // ========================================================================
  // ABOUT SECTION (index.html) — SCROLL FRAME-BY-FRAME SHIP VIDEO (110 FRAMES)
  // ========================================================================
  const aboutSection = document.getElementById('about');
  const aboutCanvas = document.getElementById('aboutVideoCanvas');

  if (aboutSection && aboutCanvas) {
    createScrollFrameScrubber({
      containerEl: aboutSection,
      canvasEl: aboutCanvas,
      folder: 'assets/ship-frames',
      totalFrames: 110,
      getProgress: () => {
        const vh = window.innerHeight || 800;
        const rect = aboutSection.getBoundingClientRect();
        return (vh - rect.top) / (vh + Math.max(1, rect.height));
      },
    });
  }

  // ========================================================================
  // SHARED QUANTIZED 1-SCROLL-PER-STEP STICKY RUNWAY CONTROLLER
  // ========================================================================
  function createSteppedRunway(opts) {
    const {
      runwayEl,
      stickyEl,
      stepPoints,
      stepThresholds,
      defaultTravel = 1800,
      navOffset = 54,
      mobileBreakpoint = 960,
      onStepRender,
    } = opts;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const maxIdx = stepPoints.length - 1;
    let maxTravel = defaultTravel;
    let activeStepIdx = -1;
    let stepAnimRaf = null;
    let isStepAnimating = false;
    let gestureLocked = false;
    let gestureUnlockTimer = null;
    let lastWheelDir = 0;
    let lastWheelAbs = 0;
    let lastStepTriggerTs = 0;

    function measure() {
      const runwayH = runwayEl.offsetHeight || window.innerHeight;
      const stickyH = stickyEl ? stickyEl.offsetHeight : window.innerHeight - navOffset;
      maxTravel = Math.max(1, runwayH - stickyH);
    }

    function stepIndexFromProgress(p) {
      for (let i = stepThresholds.length - 1; i >= 0; i--) {
        if (p >= stepThresholds[i]) return i;
      }
      return -1;
    }

    function onProgress(p) {
      if (isStepAnimating) return;
      const stepIdx = stepIndexFromProgress(p);
      activeStepIdx = stepIdx;
      if (onStepRender) onStepRender(stepIdx);
    }

    function goToStep(stepIdx) {
      const clamped = Math.max(0, Math.min(maxIdx, stepIdx));
      if (stepAnimRaf) {
        window.cancelAnimationFrame(stepAnimRaf);
        stepAnimRaf = null;
      }

      activeStepIdx = clamped;
      isStepAnimating = true;
      if (onStepRender) onStepRender(clamped);

      const startY = window.scrollY;
      const docTop = startY + runwayEl.getBoundingClientRect().top;
      const targetY = Math.max(
        0,
        Math.round(docTop - navOffset + stepPoints[clamped] * maxTravel)
      );
      const dist = targetY - startY;

      if (Math.abs(dist) < 2) {
        window.scrollTo({ top: targetY, behavior: 'instant' });
        isStepAnimating = false;
        return;
      }

      const duration = Math.max(140, Math.min(360, Math.round(Math.abs(dist) * 1.05)));
      const startTs = performance.now();

      function tick(now) {
        const t = Math.min(1, (now - startTs) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        window.scrollTo({ top: startY + dist * eased, behavior: 'instant' });

        if (t < 1) {
          stepAnimRaf = window.requestAnimationFrame(tick);
        } else {
          stepAnimRaf = null;
          isStepAnimating = false;
        }
      }

      stepAnimRaf = window.requestAnimationFrame(tick);
    }

    function armGestureCooldown(ms = 110) {
      gestureLocked = true;
      if (gestureUnlockTimer) window.clearTimeout(gestureUnlockTimer);
      gestureUnlockTimer = window.setTimeout(() => {
        gestureLocked = false;
        gestureUnlockTimer = null;
      }, ms);
    }

    function onWheel(e) {
      if (prefersReducedMotion || window.innerWidth <= mobileBreakpoint || e.ctrlKey) return;

      const dy =
        e.deltaMode === 1
          ? e.deltaY * 32
          : e.deltaMode === 2
            ? e.deltaY * (window.innerHeight || 800)
            : e.deltaY;

      if (Math.abs(dy) < 3) return;

      const dir = dy > 0 ? 1 : -1;
      const rect = runwayEl.getBoundingClientRect();
      const stickyH = stickyEl ? stickyEl.offsetHeight : window.innerHeight - navOffset;
      const isPinned = rect.top <= navOffset + 2 && rect.bottom >= navOffset + stickyH - 2;
      const crossingFromTop =
        rect.top > navOffset + 2 && dir > 0 && rect.top - dy < navOffset - 18;
      const crossingFromBottom =
        rect.bottom < navOffset + stickyH - 2 &&
        dir < 0 &&
        rect.bottom - dy > navOffset + stickyH + 18;

      if (crossingFromTop) {
        e.preventDefault();
        armGestureCooldown(120);
        lastWheelDir = dir;
        lastWheelAbs = Math.abs(dy);
        lastStepTriggerTs = performance.now();
        goToStep(0);
        return;
      }

      if (crossingFromBottom) {
        e.preventDefault();
        armGestureCooldown(120);
        lastWheelDir = dir;
        lastWheelAbs = Math.abs(dy);
        lastStepTriggerTs = performance.now();
        goToStep(maxIdx);
        return;
      }

      if (!isPinned) return;

      const p = Math.max(0, Math.min(1, (navOffset - rect.top) / maxTravel));
      const curStep = isStepAnimating
        ? Math.max(0, activeStepIdx)
        : Math.max(0, stepIndexFromProgress(p));
      const now = performance.now();
      const absDy = Math.abs(dy);
      const isAtExitBoundary = (dir > 0 && curStep >= maxIdx) || (dir < 0 && curStep <= 0);

      if (isAtExitBoundary) {
        if (!isStepAnimating && (!gestureLocked || now - lastStepTriggerTs > 260)) {
          gestureLocked = false;
          return;
        }
        e.preventDefault();
        return;
      }

      e.preventDefault();

      const sharpNewFlick =
        dir !== lastWheelDir ||
        (now - lastStepTriggerTs > 340 && absDy > Math.max(26, lastWheelAbs * 1.8));
      const canStep = !isStepAnimating && (!gestureLocked || sharpNewFlick);

      lastWheelDir = dir;
      lastWheelAbs = absDy;

      if (now - lastStepTriggerTs < 420) {
        armGestureCooldown(110);
      } else {
        gestureLocked = false;
      }

      if (!canStep) return;

      const nextStep = Math.max(0, Math.min(maxIdx, curStep + dir));
      if (nextStep === curStep) return;

      lastStepTriggerTs = now;
      armGestureCooldown(110);
      goToStep(nextStep);
    }

    measure();
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });

    return {
      getMaxTravel: () => maxTravel,
      onProgress,
      goToStep,
    };
  }

  // ========================================================================
  // WHY FULFIL PORT VIDEO (about.html) — 6-SCROLL VIDEO + 1-BY-1 RIGHT CARDS
  // ========================================================================
  const whyPortRunway = document.getElementById('whyPortRunway');
  const whyPortCanvas = document.getElementById('whyPortCanvas');

  if (whyPortRunway && whyPortCanvas) {
    const whySticky = whyPortRunway.querySelector('.why-port-sticky');
    const whyCards = Array.from(document.querySelectorAll('#whyPortGrid .why-port-card'));
    const whyStepCount = document.getElementById('whyStepCount');
    const whyStepFill = document.getElementById('whyStepFill');
    let lastActiveStep = -1;

    function renderWhyStep(stepIdx) {
      const revealedCount = stepIdx + 1;
      if (revealedCount === lastActiveStep) return;
      lastActiveStep = revealedCount;

      whyCards.forEach((card, idx) => {
        card.classList.toggle('is-visible', idx < revealedCount);
        card.classList.toggle('is-current', idx === revealedCount - 1);
      });

      const shown = Math.max(1, revealedCount);
      if (whyStepCount) whyStepCount.textContent = `0${shown} / 06`;
      if (whyStepFill) whyStepFill.style.width = `${(shown / 6) * 100}%`;
    }

    const whyController = createSteppedRunway({
      runwayEl: whyPortRunway,
      stickyEl: whySticky,
      stepPoints: [0.015, 0.21, 0.405, 0.60, 0.795, 0.995],
      stepThresholds: [0.008, 0.19, 0.385, 0.58, 0.775, 0.96],
      defaultTravel: 1800,
      onStepRender: renderWhyStep,
    });

    createScrollFrameScrubber({
      containerEl: whyPortRunway,
      canvasEl: whyPortCanvas,
      folder: 'assets/port-frames',
      totalFrames: 110,
      getProgress: () => {
        const rect = whyPortRunway.getBoundingClientRect();
        return (54 - rect.top) / whyController.getMaxTravel();
      },
      onProgress: whyController.onProgress,
    });
  }

  // ========================================================================
  // SERVICES CAPABILITIES (services.html) — 10 COLORED HANGING CONTAINERS
  // ========================================================================
  const capRunway = document.getElementById('capRunway');

  if (capRunway) {
    const capSticky = capRunway.querySelector('.cap-sticky');
    const capSlides = Array.from(document.querySelectorAll('#capCraneStage .cap-container-slide'));
    const capCards = Array.from(document.querySelectorAll('#capCardsStack .cap-detail-card'));
    const capPips = Array.from(document.querySelectorAll('#capStepPills .cap-pip'));
    const capStepCount = document.getElementById('capStepCount');
    const capStepFill = document.getElementById('capStepFill');
    const CAP_ACCENTS = [
      '#e1140a', '#174fa3', '#0f7a59', '#e66a12', '#2480db',
      '#d99b14', '#404d5c', '#337338', '#94214d', '#24262b',
    ];
    let currentRenderedCap = -1;
    let capScrollTicking = false;

    function triggerCapSwing(slide) {
      const pivot = slide ? slide.querySelector('.cap-swing-pivot') : null;
      if (!pivot) return;
      pivot.classList.remove('is-swinging');
      void pivot.offsetWidth;
      pivot.classList.add('is-swinging');
    }

    function renderCapStep(stepIdx) {
      const idx = Math.max(0, Math.min(9, stepIdx));
      if (idx === currentRenderedCap) return;
      currentRenderedCap = idx;

      capSlides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === idx);
        slide.classList.toggle('is-above', i < idx);
        slide.classList.toggle('is-below', i > idx);
      });

      capCards.forEach((card, i) => {
        card.classList.toggle('is-active', i === idx);
        card.classList.toggle('is-above', i < idx);
        card.classList.toggle('is-below', i > idx);
      });

      capPips.forEach((pip, i) => {
        pip.classList.toggle('is-active', i === idx);
      });

      const numLabel = String(idx + 1).padStart(2, '0');
      if (capStepCount) capStepCount.textContent = `${numLabel} / 10`;
      if (capStepFill) {
        capStepFill.style.width = `${((idx + 1) / 10) * 100}%`;
        capStepFill.style.backgroundColor = CAP_ACCENTS[idx];
      }

      triggerCapSwing(capSlides[idx]);
    }

    const capController = createSteppedRunway({
      runwayEl: capRunway,
      stickyEl: capSticky,
      stepPoints: [0.012, 0.121, 0.23, 0.339, 0.448, 0.557, 0.666, 0.775, 0.884, 0.994],
      stepThresholds: [0.005, 0.1, 0.21, 0.32, 0.43, 0.54, 0.65, 0.76, 0.87, 0.96],
      defaultTravel: 3200,
      onStepRender: renderCapStep,
    });

    capSlides.forEach((slide) => {
      const pivot = slide.querySelector('.cap-swing-pivot');
      if (pivot) {
        pivot.addEventListener('mouseenter', () => {
          if (slide.classList.contains('is-active')) triggerCapSwing(slide);
        });
        pivot.addEventListener('animationend', () => {
          pivot.classList.remove('is-swinging');
        });
      }
    });

    capPips.forEach((pip, i) => {
      pip.addEventListener('click', () => capController.goToStep(i));
    });

    window.addEventListener(
      'scroll',
      () => {
        if (!capScrollTicking) {
          capScrollTicking = true;
          window.requestAnimationFrame(() => {
            capScrollTicking = false;
            const rect = capRunway.getBoundingClientRect();
            const p = Math.max(0, Math.min(1, (54 - rect.top) / capController.getMaxTravel()));
            capController.onProgress(p);
          });
        }
      },
      { passive: true }
    );

    if ('IntersectionObserver' in window) {
      const capEntryObserver = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            if (currentRenderedCap <= 0) triggerCapSwing(capSlides[0]);
            obs.disconnect();
          }
        },
        { threshold: 0.22 }
      );
      capEntryObserver.observe(capRunway);
    }

    const initRect = capRunway.getBoundingClientRect();
    const initP = Math.max(0, Math.min(1, (54 - initRect.top) / capController.getMaxTravel()));
    capController.onProgress(initP);
  }

  // ========================================================================
  // ABOUT SECTION — POSITION-PRESERVING TYPEWRITER REVEAL ON SCROLL DOWN
  // ========================================================================
  const typeTargets = Array.from(document.querySelectorAll('#about [data-typewriter]'));

  if (typeTargets.length > 0 && aboutSection) {
    const items = typeTargets.map((el) => {
      const origHTML = el.innerHTML.trim();
      const tokens = [];
      el.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const clean = node.textContent.replace(/\s+/g, ' ');
          for (const ch of clean) tokens.push({ ch });
        } else if (node.nodeName === 'BR') {
          tokens.push({ br: true });
        } else {
          const clean = (node.textContent || '').replace(/\s+/g, ' ');
          for (const ch of clean) tokens.push({ ch });
        }
      });
      while (tokens.length && tokens[0].ch === ' ') tokens.shift();
      while (tokens.length && tokens[tokens.length - 1].ch === ' ') tokens.pop();

      el.innerHTML = '';
      const ghost = document.createElement('span');
      ghost.className = 'tw-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.innerHTML = origHTML;

      const live = document.createElement('span');
      live.className = 'tw-live';

      el.appendChild(ghost);
      el.appendChild(live);

      return {
        el,
        live,
        origHTML,
        tokens,
        order: parseInt(el.dataset.typeOrder || '0', 10),
        speed: parseInt(el.dataset.typeSpeed || '12', 10),
      };
    });

    items.sort((a, b) => a.order - b.order);

    let typingActive = false;
    let typingCompleted = false;
    let activeTimers = [];

    function clearTypeTimers() {
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers = [];
    }

    function resetTyping() {
      clearTypeTimers();
      typingActive = false;
      typingCompleted = false;
      items.forEach((item) => {
        item.live.innerHTML = '';
      });
    }

    function typeItem(item, onDone) {
      let idx = 0;
      const step = item.tokens.length > 90 ? 3 : 1;
      const cursor = document.createElement('span');
      cursor.className = 'tw-cursor';

      function tick() {
        if (!typingActive) return;
        idx = Math.min(item.tokens.length, idx + step);

        let html = '';
        for (let i = 0; i < idx; i++) {
          const t = item.tokens[i];
          if (t.br) html += '<br>';
          else if (t.ch === '&') html += '&amp;';
          else if (t.ch === '<') html += '&lt;';
          else if (t.ch === '>') html += '&gt;';
          else html += t.ch;
        }
        item.live.innerHTML = html;

        if (idx < item.tokens.length) {
          item.live.appendChild(cursor);
          activeTimers.push(setTimeout(tick, item.speed));
        } else {
          item.live.innerHTML = item.origHTML;
          if (onDone) onDone();
        }
      }

      tick();
    }

    function runSequence(list, startDelay) {
      let pos = 0;
      function next() {
        if (!typingActive || pos >= list.length) {
          if (items.every((it) => it.live.innerHTML === it.origHTML)) {
            typingCompleted = true;
            typingActive = false;
          }
          return;
        }
        const current = list[pos++];
        typeItem(current, next);
      }
      activeTimers.push(setTimeout(next, startDelay));
    }

    function startTyping() {
      if (typingActive || typingCompleted) return;
      if (prefersReduced) {
        items.forEach((it) => {
          it.live.innerHTML = it.origHTML;
        });
        typingCompleted = true;
        return;
      }

      typingActive = true;
      const leftTrack = items.filter((it) => [0, 2, 3].includes(it.order));
      const rightTrack = items.filter((it) => [1, 4, 5, 6].includes(it.order));
      runSequence(leftTrack, 0);
      runSequence(rightTrack, 220);
    }

    if ('IntersectionObserver' in window) {
      const aboutObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              startTyping();
            } else if (entry.boundingClientRect.top > (window.innerHeight || 800) * 0.85) {
              if (typingActive || typingCompleted) resetTyping();
            }
          });
        },
        { threshold: [0, 0.2] }
      );
      aboutObserver.observe(aboutSection);
    } else {
      startTyping();
    }
  }

  // ========================================================================
  // SERVICES SECTION — 5-SCROLL PLANE FLYBY + ROUTE-ONLY RED FADE (ZERO REFLOW)
  // ========================================================================
  const servicesSection = document.getElementById('services');
  const planeFlybyImg = document.getElementById('planeFlybyImg');
  const airRouteStage = document.getElementById('airRouteStage');

  if (servicesSection && planeFlybyImg && airRouteStage && !prefersReduced) {
    let targetP = 0;
    let currentP = 0;
    let rafFlight = null;
    let scrollFlightTick = false;
    let restoreTimer = null;
    let wasOutOfScreen = false;
    let isRouteFaded = false;

    // Cached layout metrics (never queried inside 60fps rAF draw loop)
    let mVw = window.innerWidth || 1440;
    let mVh = window.innerHeight || 800;
    let mPlaneW = 460;
    let mPlaneH = 230;
    let mStageCenterY = 320;
    let mStageH = 220;

    function measureFlightStage() {
      mVw = window.innerWidth || 1440;
      mVh = window.innerHeight || 800;
      const stageRect = airRouteStage.getBoundingClientRect();
      const secRect = servicesSection.getBoundingClientRect();
      mPlaneW = planeFlybyImg.offsetWidth || 460;
      mPlaneH = planeFlybyImg.offsetHeight || 230;
      mStageH = stageRect.height || 220;
      mStageCenterY = (stageRect.top - secRect.top) + mStageH * 0.5;
    }

    function setRouteFaded(next) {
      if (isRouteFaded === next) return;
      isRouteFaded = next;
      airRouteStage.classList.toggle('is-route-faded', next);
    }

    function renderFlight(p) {
      const startX = -mPlaneW - 40;
      const endX = mVw + 60;
      const startY = mStageCenterY + mStageH * 0.55 - mPlaneH * 0.45;
      const endY = mStageCenterY - mStageH * 0.45 - mPlaneH * 0.55;

      const x = startX + (endX - startX) * p;
      const y = startY + (endY - startY) * p;
      const tilt = -8 + 4 * p;
      const scale = 0.92 + 0.1 * p;

      planeFlybyImg.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

      const rx = -15 + 130 * p;
      const ry = 88 - 72 * p;
      airRouteStage.style.setProperty('--rx', `${rx.toFixed(1)}%`);
      airRouteStage.style.setProperty('--ry', `${ry.toFixed(1)}%`);

      if (p > 0.02 && p < 0.985) {
        wasOutOfScreen = false;
        if (restoreTimer) {
          clearTimeout(restoreTimer);
          restoreTimer = null;
        }
        setRouteFaded(true);
      } else if (p >= 0.985) {
        if (!wasOutOfScreen) {
          wasOutOfScreen = true;
          if (restoreTimer) clearTimeout(restoreTimer);
          restoreTimer = setTimeout(() => {
            setRouteFaded(false);
            restoreTimer = null;
          }, 1000);
        }
      } else {
        wasOutOfScreen = false;
        if (restoreTimer) {
          clearTimeout(restoreTimer);
          restoreTimer = null;
        }
        setRouteFaded(false);
      }
    }

    function stepFlight() {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0015) {
        currentP = targetP;
        renderFlight(currentP);
        rafFlight = null;
        return;
      }
      currentP += diff * 0.085;
      renderFlight(currentP);
      rafFlight = window.requestAnimationFrame(stepFlight);
    }

    function updateFlightFromScroll() {
      scrollFlightTick = false;
      const stageRect = airRouteStage.getBoundingClientRect();
      const startTrigger = mVh * 0.9;
      const scrollSpan = Math.min(820, Math.max(680, mVh * 0.85));
      const raw = (startTrigger - stageRect.top) / scrollSpan;
      const clamped = Math.max(0, Math.min(1, raw));

      targetP = clamped;
      if (!rafFlight) {
        rafFlight = window.requestAnimationFrame(stepFlight);
      }
    }

    measureFlightStage();
    window.addEventListener(
      'scroll',
      () => {
        if (!scrollFlightTick) {
          scrollFlightTick = true;
          window.requestAnimationFrame(updateFlightFromScroll);
        }
      },
      { passive: true }
    );
    window.addEventListener(
      'resize',
      () => {
        measureFlightStage();
        renderFlight(currentP);
      },
      { passive: true }
    );
    if (!planeFlybyImg.complete) {
      planeFlybyImg.addEventListener('load', () => {
        measureFlightStage();
        renderFlight(currentP);
      });
    }
    updateFlightFromScroll();
  }

  // ========================================================================
  // BLACK TICKER ROW — SCROLL DOWN -> MOVE LEFT, SCROLL UP -> MOVE RIGHT
  // ========================================================================
  const tickerTrack = document.getElementById('scrollTickerTrack');
  if (tickerTrack && !prefersReduced) {
    const firstSet = tickerTrack.querySelector('.ticker-set');
    let setWidth = firstSet ? firstSet.getBoundingClientRect().width : 1200;
    let targetX = -(window.scrollY * 0.42);
    let currentX = targetX;
    let rafTicker = null;

    function measureTicker() {
      if (firstSet) {
        setWidth = Math.max(1, firstSet.getBoundingClientRect().width);
      }
    }

    function applyTicker(x) {
      const wrapped = ((x % setWidth) - setWidth) % setWidth;
      tickerTrack.style.transform = `translate3d(${wrapped.toFixed(2)}px, 0, 0)`;
    }

    function stepTicker() {
      const diff = targetX - currentX;
      if (Math.abs(diff) < 0.25) {
        currentX = targetX;
        applyTicker(currentX);
        rafTicker = null;
        return;
      }
      currentX += diff * 0.16;
      applyTicker(currentX);
      rafTicker = window.requestAnimationFrame(stepTicker);
    }

    function onTickerScroll() {
      targetX = -(window.scrollY * 0.42);
      if (!rafTicker) {
        rafTicker = window.requestAnimationFrame(stepTicker);
      }
    }

    measureTicker();
    applyTicker(currentX);
    window.addEventListener('scroll', onTickerScroll, { passive: true });
    window.addEventListener(
      'resize',
      () => {
        measureTicker();
        applyTicker(currentX);
      },
      { passive: true }
    );
  }

  // ========================================================================
  // SHARED COUNT-UP ANIMATION (500K+, 500+, 99.9%, 1M+, 4.9)
  // ========================================================================
  const countEls = document.querySelectorAll('[data-count-target]');
  if (countEls.length > 0) {
    function formatCountValue(el, val) {
      const mode = el.dataset.countMode || '';
      const decimals = parseInt(el.dataset.countDecimals || '0', 10);
      const suffix = el.dataset.countSuffix || '';
      if (mode === 'million') {
        const rounded = Math.round(val);
        return rounded >= 1000 ? '1M+' : `${rounded}K+`;
      }
      return `${val.toFixed(decimals)}${suffix}`;
    }

    countEls.forEach((countEl) => {
      const targetVal = parseFloat(countEl.dataset.countTarget || '0');
      let countPlayed = false;
      let countRaf = null;

      function animateCount() {
        if (countPlayed) return;
        countPlayed = true;
        if (prefersReduced) {
          countEl.textContent = formatCountValue(countEl, targetVal);
          return;
        }
        const duration = 1400;
        const startTs = performance.now();
        function step(now) {
          const t = Math.min(1, (now - startTs) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const cur = targetVal * eased;
          countEl.textContent = formatCountValue(countEl, cur);
          if (t < 1) {
            countRaf = window.requestAnimationFrame(step);
          } else {
            countEl.textContent = formatCountValue(countEl, targetVal);
            countRaf = null;
          }
        }
        countEl.textContent = formatCountValue(countEl, 0);
        countRaf = window.requestAnimationFrame(step);
      }

      if ('IntersectionObserver' in window) {
        const countObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                animateCount();
              } else if (entry.boundingClientRect.top > (window.innerHeight || 800) * 0.9) {
                if (countRaf) {
                  window.cancelAnimationFrame(countRaf);
                  countRaf = null;
                }
                countPlayed = false;
                countEl.textContent = formatCountValue(countEl, 0);
              }
            });
          },
          { threshold: 0.25 }
        );
        countObs.observe(countEl);
      }
    });
  }

  // ========================================================================
  // INDUSTRY PERCENTAGE BARS & NUMBERS SYNCED 0% -> TARGET% ANIMATION
  // ========================================================================
  const industryBars = document.getElementById('industryBars');
  if (industryBars) {
    const barItems = Array.from(industryBars.querySelectorAll('[data-bar-pct]')).map((item, idx) => ({
      target: parseFloat(item.dataset.barPct || '0'),
      fill: item.querySelector('.industry-bar-fill'),
      pctEl: item.querySelector('.industry-bar-pct'),
      delay: idx * 90,
    }));

    let barsPlaying = false;
    let barsDone = false;
    let barsRaf = null;

    function resetBars() {
      if (barsRaf) {
        window.cancelAnimationFrame(barsRaf);
        barsRaf = null;
      }
      barsPlaying = false;
      barsDone = false;
      barItems.forEach((b) => {
        if (b.fill) b.fill.style.width = '0%';
        if (b.pctEl) b.pctEl.textContent = '0%';
      });
    }

    function animateBars() {
      if (barsPlaying || barsDone) return;
      if (prefersReduced) {
        barItems.forEach((b) => {
          if (b.fill) b.fill.style.width = `${b.target}%`;
          if (b.pctEl) b.pctEl.textContent = `${b.target}%`;
        });
        barsDone = true;
        return;
      }
      barsPlaying = true;
      const duration = 1200;
      const startTs = performance.now();

      function step(now) {
        let allComplete = true;
        barItems.forEach((b) => {
          const elapsed = Math.max(0, now - startTs - b.delay);
          const t = Math.min(1, elapsed / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const cur = b.target * eased;
          if (b.fill) b.fill.style.width = `${cur.toFixed(2)}%`;
          if (b.pctEl) b.pctEl.textContent = `${Math.round(cur)}%`;
          if (t < 1) allComplete = false;
        });
        if (!allComplete) {
          barsRaf = window.requestAnimationFrame(step);
        } else {
          barItems.forEach((b) => {
            if (b.fill) b.fill.style.width = `${b.target}%`;
            if (b.pctEl) b.pctEl.textContent = `${b.target}%`;
          });
          barsPlaying = false;
          barsDone = true;
          barsRaf = null;
        }
      }

      barsRaf = window.requestAnimationFrame(step);
    }

    if ('IntersectionObserver' in window) {
      resetBars();
      const barsObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateBars();
            } else if (entry.boundingClientRect.top > (window.innerHeight || 800) * 0.9) {
              resetBars();
            }
          });
        },
        { threshold: 0.2 }
      );
      barsObs.observe(industryBars);
    }
  }

  // ========================================================================
  // COURIER BOX "25+ Years Experience" TYPEWRITER INTRO ON SCROLL
  // ========================================================================
  const courierStage = document.getElementById('courierBoxStage');
  const courierTypeEl = document.getElementById('courierBoxType');

  if (courierStage && courierTypeEl) {
    const origHTML = courierTypeEl.innerHTML.trim();
    const tokens = [];
    courierTypeEl.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const clean = node.textContent.replace(/\s+/g, ' ');
        for (const ch of clean) tokens.push({ ch });
      } else if (node.nodeName === 'BR') {
        tokens.push({ br: true });
      } else {
        const clean = (node.textContent || '').replace(/\s+/g, ' ');
        for (const ch of clean) tokens.push({ ch });
      }
    });
    while (tokens.length && tokens[0].ch === ' ') tokens.shift();
    while (tokens.length && tokens[tokens.length - 1].ch === ' ') tokens.pop();

    courierTypeEl.innerHTML = '';
    const ghost = document.createElement('span');
    ghost.className = 'tw-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = origHTML;

    const live = document.createElement('span');
    live.className = 'tw-live';

    courierTypeEl.appendChild(ghost);
    courierTypeEl.appendChild(live);

    let boxTimer = null;
    let boxStartTimer = null;
    let boxPlaying = false;
    let boxDone = false;

    function resetBoxType() {
      if (boxStartTimer) {
        clearTimeout(boxStartTimer);
        boxStartTimer = null;
      }
      if (boxTimer) {
        clearTimeout(boxTimer);
        boxTimer = null;
      }
      boxPlaying = false;
      boxDone = false;
      live.innerHTML = '';
      courierStage.classList.remove('is-revealed');
    }

    function startBoxType() {
      courierStage.classList.add('is-revealed');
      if (boxPlaying || boxDone) return;
      if (prefersReduced) {
        live.innerHTML = origHTML;
        boxDone = true;
        return;
      }
      boxPlaying = true;
      let idx = 0;
      const cursor = document.createElement('span');
      cursor.className = 'tw-cursor';

      function tick() {
        if (!boxPlaying) return;
        idx++;
        let html = '';
        for (let i = 0; i < idx; i++) {
          const t = tokens[i];
          if (t.br) html += '<br>';
          else if (t.ch === '&') html += '&amp;';
          else html += t.ch;
        }
        live.innerHTML = html;
        if (idx < tokens.length) {
          live.appendChild(cursor);
          boxTimer = setTimeout(tick, 42);
        } else {
          live.innerHTML = origHTML;
          boxPlaying = false;
          boxDone = true;
          boxTimer = null;
        }
      }
      boxStartTimer = setTimeout(tick, 340);
    }

    const courierCol = courierStage.parentElement || courierStage;
    if ('IntersectionObserver' in window) {
      const boxObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              startBoxType();
            } else if (entry.boundingClientRect.top > (window.innerHeight || 800) * 0.88) {
              resetBoxType();
            }
          });
        },
        { threshold: 0.18 }
      );
      boxObs.observe(courierCol);
    } else {
      courierStage.classList.add('is-revealed');
      live.innerHTML = origHTML;
    }
  }

  // ========================================================================
  // ABOUT & SERVICES HERO — 2-SCROLL SMOOTH ZOOM, 3RD SCROLL NEXT SECTION
  // ========================================================================
  const heroZoomRunways = Array.from(document.querySelectorAll('.about-zoom-runway'));

  if (heroZoomRunways.length > 0 && !prefersReduced) {
    heroZoomRunways.forEach((runwayEl) => {
      const zoomBg = runwayEl.querySelector('.about-zoom-bg');
      if (!zoomBg) return;

      const zoomTitle = runwayEl.querySelector('.about-zoom-title');
      const stickyEl = runwayEl.querySelector('.about-zoom-sticky');
      let targetZoomP = 0;
      let currentZoomP = 0;
      let rafZoom = null;
      let scrollZoomTick = false;
      let maxTravel = 250;

      function measureHeroZoom() {
        const runwayH = runwayEl.offsetHeight || window.innerHeight;
        const stickyH = stickyEl ? stickyEl.offsetHeight : window.innerHeight;
        maxTravel = Math.max(1, runwayH - stickyH);
      }

      function applyHeroZoom(p) {
        const imgScale = 1 + p * 0.38;
        zoomBg.style.transform = `scale(${imgScale.toFixed(4)})`;
        if (zoomTitle) {
          const titleScale = 1 - p * 0.04;
          zoomTitle.style.transform = `scale(${titleScale.toFixed(4)})`;
        }
      }

      function stepHeroZoom() {
        const diff = targetZoomP - currentZoomP;
        if (Math.abs(diff) < 0.002) {
          currentZoomP = targetZoomP;
          applyHeroZoom(currentZoomP);
          rafZoom = null;
          return;
        }
        currentZoomP += diff * 0.14;
        applyHeroZoom(currentZoomP);
        rafZoom = window.requestAnimationFrame(stepHeroZoom);
      }

      function updateHeroZoomFromScroll() {
        scrollZoomTick = false;
        const rect = runwayEl.getBoundingClientRect();
        const navOffset = 54;
        const scrolledInto = navOffset - rect.top;
        targetZoomP = Math.max(0, Math.min(1, scrolledInto / maxTravel));
        if (!rafZoom) {
          rafZoom = window.requestAnimationFrame(stepHeroZoom);
        }
      }

      measureHeroZoom();
      window.addEventListener(
        'scroll',
        () => {
          if (!scrollZoomTick) {
            scrollZoomTick = true;
            window.requestAnimationFrame(updateHeroZoomFromScroll);
          }
        },
        { passive: true }
      );
      window.addEventListener(
        'resize',
        () => {
          measureHeroZoom();
          updateHeroZoomFromScroll();
        },
        { passive: true }
      );
      updateHeroZoomFromScroll();
    });
  }

  // ========================================================================
  // MOBILE FEEDBACK CAROUSEL — 1 CARD AT A TIME, SLIDE FROM RIGHT EVERY 3S
  // ========================================================================
  const feedbackCarousel = document.getElementById('feedbackCarousel');
  if (feedbackCarousel) {
    const cards = Array.from(feedbackCarousel.children);
    if (cards.length > 1) {
      const mobileQuery = window.matchMedia('(max-width: 720px)');
      const SLIDE_TRANSITION = 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)';
      let activeIdx = 0;
      let timerId = null;

      const clearInlineStyles = () => {
        cards.forEach((card) => {
          card.style.transition = '';
          card.style.transform = '';
          card.style.zIndex = '';
        });
      };

      const layoutInitial = () => {
        cards.forEach((card, idx) => {
          card.style.transition = 'none';
          card.style.transform = idx === activeIdx ? 'translateX(0%)' : 'translateX(100%)';
          card.style.zIndex = idx === activeIdx ? '2' : '1';
        });
      };

      const advanceSlide = () => {
        if (document.hidden || !mobileQuery.matches || prefersReduced) return;
        const curIdx = activeIdx;
        const nextIdx = (activeIdx + 1) % cards.length;
        const curCard = cards[curIdx];
        const nextCard = cards[nextIdx];

        nextCard.style.transition = 'none';
        nextCard.style.transform = 'translateX(100%)';
        nextCard.style.zIndex = '2';
        curCard.style.zIndex = '1';
        void nextCard.offsetWidth;

        curCard.style.transition = SLIDE_TRANSITION;
        nextCard.style.transition = SLIDE_TRANSITION;
        curCard.style.transform = 'translateX(-100%)';
        nextCard.style.transform = 'translateX(0%)';
        activeIdx = nextIdx;
      };

      const syncCarouselMode = () => {
        if (timerId) {
          window.clearInterval(timerId);
          timerId = null;
        }
        if (mobileQuery.matches && !prefersReduced) {
          layoutInitial();
          timerId = window.setInterval(advanceSlide, 3000);
        } else {
          activeIdx = 0;
          clearInlineStyles();
        }
      };

      if (mobileQuery.addEventListener) {
        mobileQuery.addEventListener('change', syncCarouselMode);
      } else {
        window.addEventListener('resize', syncCarouselMode, { passive: true });
      }
      syncCarouselMode();
    }
  }
})();
