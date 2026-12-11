/* KAVARA — five chapters, one per page.
   Lenis smooth scroll + GSAP ScrollTrigger, plus the veil that carries you between chapters. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var flat = /[?&]flat=1/.test(location.search);
  var noLenis = /[?&]nolenis=1/.test(location.search) || sessionStorage.getItem('kv_nolenis') === '1';
  if (/[?&]nolenis=1/.test(location.search)) { sessionStorage.setItem('kv_nolenis', '1'); }
  var fast = /[?&]fast=1/.test(location.search) || sessionStorage.getItem('kv_fast') === '1';
  if (/[?&]fast=1/.test(location.search)) { sessionStorage.setItem('kv_fast', '1'); }
  if (fast) { document.documentElement.classList.add('is-fast'); }
  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  document.documentElement.classList.add('is-anim');

  /* ---------------- the veil: arriving and leaving a chapter ---------------- */
  var veil = document.getElementById('veil');
  if (veil) {
    if (flat || reduce) {
      veil.style.display = 'none';
    } else {
      /* the curtain arrives closed, then parts from the middle */
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          setTimeout(function () { veil.classList.remove('is-cover'); }, fast ? 210 : 300);
        });
      });
      document.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) { return; }
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#' || a.target === '_blank' || /^(mailto:|tel:|https?:)/i.test(href)) { return; }
        if (href === location.pathname.split('/').pop()) { return; }
        e.preventDefault();
        var num = a.getAttribute('data-num');
        var line = a.getAttribute('data-line');
        if (num) { veil.querySelector('.veil__num').textContent = num; }
        if (line) { veil.querySelector('.veil__line').textContent = line; }
        veil.classList.remove('is-leave');
        veil.classList.add('is-cover');
        setTimeout(function () { location.href = href; }, fast ? 640 : 940);
      });
    }
  }

  function revealAll() {
    var els = document.querySelectorAll('[data-reveal], .display, .frame, .sig, .num, .bar, main section');
    Array.prototype.forEach.call(els, function (el) { el.classList.add('is-in'); el.classList.add('in-view'); });
  }
  if (flat || reduce || !hasGSAP) { revealAll(); }
  if (!hasGSAP) { return; }

  gsap.registerPlugin(ScrollTrigger);
  var lenis = null;
  if (window.Lenis && !reduce && !flat && !noLenis) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------------- section seams ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('main section'), function (sec) {
    ScrollTrigger.create({
      trigger: sec, start: 'top 88%', once: true,
      onEnter: function () { sec.classList.add('in-view'); }
    });
  });

  if (!flat && !reduce) {
    ScrollTrigger.batch('[data-reveal], .display, .frame, .sig, .num, .bar', {
      start: 'top 88%', once: true,
      onEnter: function (batch) { batch.forEach(function (el) { el.classList.add('is-in'); }); }
    });

    /* hero depth */
    var hero = document.querySelector('.hero');
    var heroImg = document.querySelector('.hero__media img');
    var heroInner = document.querySelector('.hero__inner');
    if (hero) { gsap.delayedCall(0.2, function () { hero.classList.add('is-in'); }); }
    if (heroImg && hero) {
      gsap.to(heroImg, {
        scale: 1.16, yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
      gsap.to(heroInner, {
        y: -70, opacity: 0.25, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
      if (window.matchMedia('(pointer:fine)').matches) {
        var tx = 0, ty = 0, hx = 0, hy = 0;
        window.addEventListener('pointermove', function (e) {
          tx = (e.clientX / window.innerWidth - 0.5) * 2;
          ty = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });
        gsap.ticker.add(function () {
          hx += (tx - hx) * 0.06; hy += (ty - hy) * 0.06;
          gsap.set(heroImg, { x: hx * -22, y: hy * -14, rotateY: hx * 2.2, rotateX: hy * -1.6, transformPerspective: 900 });
          if (heroInner) { gsap.set(heroInner, { x: hx * 9, y: hy * 7 }); }
        });
      }
    }

    /* marquees */
    [['.bigmarq__track', 22], ['.ticker__track', 26]].forEach(function (pair) {
      var el = document.querySelector(pair[0]);
      if (!el) { return; }
      var tw = gsap.to(el, { xPercent: -50, duration: pair[1], ease: 'none', repeat: -1 });
      ScrollTrigger.create({ onUpdate: function (self) { tw.timeScale(self.direction === -1 ? -1 : 1); } });
    });
  }

  /* ---------------- gallery: pinned 3D cylinder ---------------- */
  var gallery = document.querySelector('.gallery');
  var gtrack = document.querySelector('.gallery__track');
  if (gallery && gtrack) {
    var cards = Array.prototype.slice.call(gtrack.querySelectorAll('.frame'));
    var tilt = function () {
      var cx = window.innerWidth / 2;
      cards.forEach(function (c) {
        var r = c.getBoundingClientRect();
        var d = (r.left + r.width / 2 - cx) / window.innerWidth;
        var ad = Math.min(1, Math.abs(d));
        var ry = Math.max(-40, Math.min(40, -d * 44));
        c.style.transform = 'translateZ(' + (-ad * 210).toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) scale(' + (1 - ad * 0.14).toFixed(3) + ')';
        c.style.opacity = (1 - ad * 0.45).toFixed(3);
        var im = c.querySelector('img');
        if (im) { im.style.transform = 'scale(' + (1.03 + ad * 0.18).toFixed(3) + ')'; }
      });
    };
    if (flat || reduce) {
      cards.forEach(function (c) { c.style.opacity = 1; });
      tilt();
    } else {
      var dist = function () { return Math.max(0, gtrack.scrollWidth - window.innerWidth + 40); };
      gsap.to(gtrack, {
        x: function () { return -dist(); },
        ease: 'none',
        scrollTrigger: {
          trigger: gallery, start: 'top top',
          end: function () { return '+=' + (dist() + window.innerHeight * 0.5); },
          pin: true, scrub: 0.7, invalidateOnRefresh: true, onUpdate: tilt
        }
      });
      tilt();
    }
  }

  /* ---------------- signature cards: pointer 3D tilt ---------------- */
  var sigs = Array.prototype.slice.call(document.querySelectorAll('.sig'));
  if (sigs.length && window.matchMedia('(pointer:fine)').matches && !flat && !reduce) {
    sigs.forEach(function (card) {
      var media = card.querySelector('.sig__media') || card;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(media, { rotateY: px * 14, rotateX: -py * 12, duration: 0.5, ease: 'power2.out', transformPerspective: 900 });
      });
      card.addEventListener('pointerleave', function () {
        gsap.to(media, { rotateY: 0, rotateX: 0, duration: 0.7, ease: 'power2.out' });
      });
    });
  } else if (sigs.length && !flat && !reduce) {
    /* touch: the cards turn as they pass instead of under a pointer */
    sigs.forEach(function (card) {
      var media = card.querySelector('.sig__media') || card;
      gsap.fromTo(media, { rotateY: -9, rotateX: 5, transformPerspective: 900 }, {
        rotateY: 9, rotateX: -4, ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 1 }
      });
    });
  }

  /* ---------------- counters ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'), function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var write = function (v) { el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); };
    if (flat || reduce) { write(target); return; }
    var obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: function () {
        gsap.to(obj, { v: target, duration: 1.7, ease: 'power2.out', onUpdate: function () { write(obj.v); } });
      }
    });
  });

  /* ---------------- viewing form (demo only, nothing is sent) ---------------- */
  var form = document.querySelector('.form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var done = form.querySelector('.form__done');
      if (done) { done.classList.add('is-on'); }
    });
  }

  /* debug hooks: ?y=1234 jumps for deterministic screenshots */
  var m = /[?&]y=(\d+)/.exec(location.search);
  if (m) { window.scrollTo(0, parseInt(m[1], 10)); ScrollTrigger.refresh(); }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { ScrollTrigger.refresh(); }); }
})();
