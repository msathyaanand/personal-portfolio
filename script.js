/* Sathya Anand link page. GSAP + ScrollTrigger + SplitText + Lenis.
   Every block works alone. If a library fails to load, the page still works. */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
  const reveal = () => root.classList.remove('is-loading');

  $('#year').textContent = new Date().getFullYear();

  if (!window.gsap) return reveal();
  gsap.registerPlugin(...[window.ScrollTrigger, window.SplitText].filter(Boolean));
  gsap.defaults({ ease: 'expo.out', duration: 1 });

  /* Smooth scroll, driven by the GSAP ticker */
  function smoothScroll() {
    if (!window.Lenis) return;
    const lenis = new Lenis({ anchors: true });
    const tick = (t) => lenis.raf(t * 1000);
    lenis.on('scroll', () => window.ScrollTrigger?.update());
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }

  /* Intro timeline: letters rise, photo lands, info follows */
  function intro() {
    const tl = gsap.timeline();
    if (window.SplitText) {
      const split = SplitText.create('.hero__line', { type: 'chars', mask: 'chars', aria: 'none' });
      $('.hero__name').setAttribute('aria-label', 'Sathya Anand');
      tl.from(split.chars, { yPercent: 105, stagger: 0.045 });
    }
    tl.from('.hero__photo img', { yPercent: 12, autoAlpha: 0, duration: 1.2 }, 0.2)
      .from('.hero__info > *', { y: 30, autoAlpha: 0, stagger: 0.1 }, 0.45);
    reveal();
  }

  /* Scroll: name lines slide apart, photo lags behind, row labels rise */
  function scrollMotion() {
    if (!window.ScrollTrigger) return;
    const hero = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };

    $$('.hero__line').forEach((line, i) => {
      gsap.to(line, { xPercent: i ? 4 : -4, ease: 'none', scrollTrigger: hero });
    });
    gsap.to('.hero__photo', { yPercent: 10, ease: 'none', scrollTrigger: hero });

    $$('.row').forEach((row) => {
      gsap.from($$('.row__label, .row__icon', row), {
        yPercent: 90,
        stagger: 0.06,
        scrollTrigger: { trigger: row, start: 'top 95%', once: true }
      });
    });

    gsap.from('.contact__title, .contact__list li', {
      y: 50,
      stagger: 0.08,
      scrollTrigger: { trigger: '.contact', start: 'top 80%', once: true }
    });
  }

  /* Reusable: a color fill enters and leaves from the pointer's edge */
  function directionalFill(row, animate) {
    const fill = $('.row__fill', row);
    const icon = $('.row__icon', row);
    const edge = (e) => {
      if (!e?.clientY) return 101;                      // keyboard: from below
      const r = row.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2 ? -101 : 101;
    };
    const duration = animate ? 0.6 : 0;

    const enter = (e) => {
      row.classList.add('is-active');
      gsap.fromTo(fill, { y: 0, yPercent: edge(e) }, { yPercent: 0, duration, overwrite: true });
      if (animate) gsap.to(icon, { rotation: -15, scale: 1.2, overwrite: 'auto', duration: 0.5 });
    };
    const leave = (e) => {
      row.classList.remove('is-active');
      gsap.to(fill, { yPercent: edge(e), duration, overwrite: true });
      if (animate) gsap.to(icon, { rotation: 0, scale: 1, overwrite: 'auto', duration: 0.5 });
    };

    // Clear the CSS transform so GSAP owns it
    gsap.set(fill, { y: 0, yPercent: 101 });
    row.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && enter(e));
    row.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && leave(e));
    row.addEventListener('focus', () => row.matches(':focus-visible') && enter());
    row.addEventListener('blur', () => leave());
  }

  /* Reusable: button leans toward the cursor */
  function magnetic(el, strength = 0.3) {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    const move = (e) => {
      const r = el.parentElement.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * strength);
      y((e.clientY - r.top - r.height / 2) * strength);
    };
    const reset = () => { x(0); y(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', reset);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', reset);
    };
  }

  /* Boot */
  const allowsMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  $$('.row').forEach((row) => directionalFill(row, allowsMotion));

  // Wait for the webfont so letters split at their final size (max 1.5s)
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const stopScroll = smoothScroll();
      intro();
      scrollMotion();
      return stopScroll;
    });
    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
      const cleanups = $$('.contact__btn').map((btn) => magnetic(btn));
      return () => cleanups.forEach((fn) => fn());
    });
    reveal();
  });
})();
