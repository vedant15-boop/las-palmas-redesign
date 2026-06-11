/* ════════════════════════════════════════════
   LAS PALMAS — GSAP + Three.js experience
   ════════════════════════════════════════════ */
gsap.registerPlugin(ScrollTrigger);

const isTouch = matchMedia('(pointer:coarse)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Smooth scroll (Lenis) ─────────────── */
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ── Split text helpers ────────────────── */
document.querySelectorAll('[data-split]').forEach((el) => {
  el.innerHTML = el.textContent.split('').map((c) =>
    `<span class="char">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
});
document.querySelectorAll('[data-split-lines]').forEach((el) => {
  el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map((line) =>
    `<span class="split-line"><span>${line}</span></span>`).join('');
});

/* ── Three.js ember field ──────────────── */
(function embers() {
  const canvas = document.getElementById('emberCanvas');
  if (!canvas || typeof THREE === 'undefined' || reducedMotion) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 60);
  camera.position.z = 12;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);

  const COUNT = isTouch ? 250 : 550;
  const pos = new Float32Array(COUNT * 3);
  const speed = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 30;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    speed[i] = 0.4 + Math.random() * 1.2;
    phase[i] = Math.random() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  // soft round sprite drawn on a tiny canvas
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d').createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,190,110,1)');
  g.addColorStop(0.35, 'rgba(232,116,44,.55)');
  g.addColorStop(1, 'rgba(232,116,44,0)');
  const ctx = c.getContext('2d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);

  const mat = new THREE.PointsMaterial({
    size: 0.32, map: tex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.85,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => {
    mx = (e.clientX / innerWidth - 0.5) * 2;
    my = (e.clientY / innerHeight - 0.5) * 2;
  });

  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    .observe(document.getElementById('hero'));

  (function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime();
    const p = geo.attributes.position.array;
    for (let i = 0; i < COUNT; i++) {
      p[i * 3 + 1] += speed[i] * 0.008;                       // drift up like sparks
      p[i * 3] += Math.sin(t * speed[i] + phase[i]) * 0.0035; // sway
      if (p[i * 3 + 1] > 9) p[i * 3 + 1] = -9;
    }
    geo.attributes.position.needsUpdate = true;
    camera.position.x += (mx * 1.1 - camera.position.x) * 0.04;
    camera.position.y += (-my * 0.7 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  })();

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
})();

/* ── Preloader → hero intro ────────────── */
(function intro() {
  const count = { v: 0 };
  const countEl = document.getElementById('preloaderCount');
  const tl = gsap.timeline({
    onComplete: () => {
      document.body.removeAttribute('data-loading');
      document.getElementById('preloader').remove();
    },
  });

  tl.to('.preloader__char', { y: 0, duration: 0.9, stagger: 0.045, ease: 'power4.out' })
    .to('.preloader__sub', { opacity: 1, duration: 0.6 }, '-=0.5')
    .to(count, {
      v: 100, duration: 1.6, ease: 'power2.inOut',
      onUpdate: () => (countEl.textContent = Math.round(count.v)),
    }, '<')
    .to('.preloader__inner, .preloader__count', { opacity: 0, duration: 0.4 })
    .to('.preloader__panel--top', { yPercent: -100, duration: 1, ease: 'power4.inOut' }, 'open')
    .to('.preloader__panel--bottom', { yPercent: 100, duration: 1, ease: 'power4.inOut' }, 'open')
    // hero entrance
    .to('.hero__title .char', { y: 0, duration: 1.1, stagger: 0.04, ease: 'power4.out' }, 'open+=0.25')
    .to('.hero__eyebrow-line', { width: 56, duration: 0.8, ease: 'power3.out' }, 'open+=0.4')
    .to('.hero__script', { opacity: 1, x: 0, duration: 1, ease: 'power3.out' }, 'open+=0.7')
    .to('.hero__dish', { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' }, 'open+=0.6')
    .to('.hero__lede, .hero__btn', { opacity: 1, duration: 0.9, stagger: 0.12 }, 'open+=0.9');

  gsap.set('.hero__title .char', { y: '115%' });
  gsap.set('.hero__script', { x: -30 });
  gsap.set('.hero__dish', { y: 60 });
})();

/* ── Custom cursor ─────────────────────── */
(function cursor() {
  if (isTouch) return;
  const cur = document.getElementById('cursor');
  const label = document.getElementById('cursorLabel');
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', (e) => {
    cur.classList.add('is-visible');
    xTo(e.clientX - 7); yTo(e.clientY - 7);
  });

  document.querySelectorAll('a, button, [data-hover]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      const lbl = el.closest('[data-hover-label]')?.dataset.hoverLabel || el.dataset.hoverLabel;
      if (lbl) { label.textContent = lbl; cur.classList.add('is-label'); }
      else cur.classList.add('is-hover');
    });
    el.addEventListener('pointerleave', () => cur.classList.remove('is-hover', 'is-label'));
  });
})();

/* ── Magnetic elements ─────────────────── */
if (!isTouch) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.35);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ── Nav hide/show + scrolled state ────── */
(function nav() {
  const el = document.getElementById('nav');
  let last = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      el.classList.toggle('is-scrolled', y > 60);
      el.classList.toggle('is-hidden', y > 300 && y > last && !document.getElementById('mmenu').classList.contains('is-open'));
      last = y;
    },
  });
})();

/* ── Mobile menu ───────────────────────── */
(function mobileMenu() {
  const burger = document.getElementById('burger');
  const menu = document.getElementById('mmenu');
  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('is-open');
    burger.classList.toggle('is-open', open);
    open ? lenis?.stop() : lenis?.start();
  });
  menu.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => {
      menu.classList.remove('is-open');
      burger.classList.remove('is-open');
      lenis?.start();
    }));
})();

/* ── Anchor links through Lenis ────────── */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.6 })
          : target.scrollIntoView({ behavior: 'smooth' });
  });
});

/* ── Scroll reveals ────────────────────── */
document.querySelectorAll('[data-reveal]').forEach((el) => {
  gsap.fromTo(el, { y: 50, opacity: 0 }, {
    y: 0, opacity: 1, duration: 1.1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%' },
  });
});
document.querySelectorAll('[data-split-lines]').forEach((el) => {
  gsap.fromTo(el.querySelectorAll('.split-line > span'), { y: '110%' }, {
    y: 0, duration: 1.2, stagger: 0.12, ease: 'power4.out',
    scrollTrigger: { trigger: el, start: 'top 82%' },
  });
});
document.querySelectorAll('[data-parallax]').forEach((el) => {
  gsap.to(el, {
    yPercent: parseFloat(el.dataset.parallax),
    ease: 'none',
    scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
  });
});

/* ── Counters ──────────────────────────── */
document.querySelectorAll('[data-count]').forEach((el) => {
  const target = +el.dataset.count;
  const obj = { v: 0 };
  gsap.to(obj, {
    v: target, duration: 1.8, ease: 'power2.out',
    onUpdate: () => (el.textContent = Math.round(obj.v)),
    scrollTrigger: { trigger: el, start: 'top 88%' },
  });
});

/* ── Marquee: velocity-reactive ────────── */
(function marquee() {
  const track = document.getElementById('marqueeTrack');
  const base = gsap.to(track, { xPercent: -50, repeat: -1, duration: 24, ease: 'none' });
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      gsap.to(base, { timeScale: 1 + Math.min(Math.abs(self.getVelocity()) / 900, 4), duration: 0.3 });
    },
  });
})();

/* ── Hero parallax on scroll out ───────── */
gsap.to('.hero__content', {
  yPercent: -12, opacity: 0.25, ease: 'none',
  scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
});
gsap.to('#heroDish', {
  yPercent: 18, ease: 'none',
  scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true },
});

/* ── Signatures: pinned horizontal scroll ─ */
(function horizontal() {
  const track = document.getElementById('sigTrack');
  const pin = document.getElementById('sigPin');
  const getDist = () => track.scrollWidth - innerWidth + innerWidth * 0.08;
  if (matchMedia('(max-width:900px)').matches) {
    pin.style.overflowX = 'auto'; // natural swipe on mobile
    return;
  }
  gsap.to(track, {
    x: () => -getDist(),
    ease: 'none',
    scrollTrigger: {
      trigger: '.sig', pin: '#sigPin', scrub: 1,
      start: 'top top',
      end: () => `+=${getDist()}`,
      invalidateOnRefresh: true,
    },
  });
  // card images slide subtly against the motion
  document.querySelectorAll('.card__imgwrap img').forEach((img) => {
    gsap.fromTo(img, { xPercent: -6 }, {
      xPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.sig', start: 'top top', end: () => `+=${getDist()}`, scrub: 1 },
    });
  });
})();

/* ── Menu data + tabs + hover preview ──── */
const MENU = {
  starters: [
    ['Ham Croquettes', 'Golden-brown, crispy, creamy béchamel center.', '$5', 'img/masas.jpg'],
    ['Beef Empanada', 'Flaky pastry, savory ground beef & olives.', '$6', 'img/masas.jpg'],
    ['Chicken Empanada', 'Seasoned chicken and sofrito, fried to order.', '$4', 'img/chicken.jpg'],
    ['Yuca Fried Sticks', 'Crispy outside, tender inside, garlicky mojo.', '$7.50', 'img/masas.jpg'],
    ['Stuffed Potato', 'Baked potato, seasoned beef & pork picadillo.', '$4.25', 'img/moropork.jpg'],
    ['Savory Tostones Bites', 'Green plantain cups — beef picadillo or mojo pork.', '$13', 'img/tamal.jpg'],
  ],
  soups: [
    ['Caldo Gallego', 'Galician greens, chorizo, ham, pork & white beans.', '$5 / $7', 'img/moropork.jpg'],
    ['Garbanzos', 'Chickpea stew with vegetables, chorizo and ham.', '$5 / $7', 'img/moropork.jpg'],
    ['House Garden Salad', 'Lettuce, tomato, cucumber, olives, banana peppers.', '$5', 'img/salad.jpg'],
    ['Las Palmas Salad', 'Mixed greens, ham, salami, Swiss, parmesan.', '$14', 'img/salad.jpg'],
  ],
  sandwiches: [
    ['Tampa Cubano', 'Award-winning. Ham, Swiss, roast pork, salami, mustard-mayo, pickles.', '$15', 'img/interior.jpg'],
    ['Miami Cubano', 'The purist cut — no salami. Ham, pork, Swiss, mustard, pickles.', '$14', 'img/interior.jpg'],
    ['Medianoche', 'Midnight sandwich on sweet egg bread.', '$13', 'img/interior.jpg'],
    ['Cubano Club', 'Turkey, ham, bacon, mayo, lettuce, tomato.', '$16', 'img/interior.jpg'],
    ['Pork Sandwich', 'Slow-roast pork, onions, garlic-lime mojo.', '$13', 'img/moropork.jpg'],
    ['Breaded Steak', 'Palomilla, onions, mayo-mustard sauce.', '$15', 'img/chops.jpg'],
    ['Grilled Palomilla Steak', 'Grilled steak, mayo, onions, fries, tomato, lettuce.', '$16', 'img/chops.jpg'],
  ],
  entrees: [
    ['Mojo Roasted Pork', 'Citrus & spice marinade, slow-roasted.', '$16', 'img/moropork.jpg'],
    ['Grilled Pork Chops', 'Flame-grilled, smoky, seasoned hard.', '$23', 'img/porkchops.jpg'],
    ['Masas de Puerco', 'Fried pork bites, mojo & onions.', '$16', 'img/masas.jpg'],
    ['Vaca Frita', 'Crispy shredded beef, garlic-lime, grilled onions.', '$19', 'img/chops.jpg'],
    ['Ropa Vieja', 'Shredded beef slow-cooked with tomato & peppers.', '$19', 'img/chops.jpg'],
    ['Palomilla Steak', 'Thin-cut, garlic-lime, caramelized onions.', '$21', 'img/chops.jpg'],
    ['Breaded Steak Milanese', 'Crispy fried, marinara & melted mozzarella.', '$24', 'img/chops.jpg'],
    ['Chimichurri Steak', 'Skirt steak, bright chimichurri.', 'MP', 'img/porkchops.jpg'],
    ['½ Roasted Chicken', 'Herb-marinated, with rice & peas.', '$18', 'img/chicken.jpg'],
    ['Golden Seared Chicken', 'Herb-marinated fillet, seared golden.', '$17', 'img/chicken.jpg'],
    ['Crumbed Chicken Breast', 'Panko-crusted, pan-fried crisp.', '$18', 'img/chicken.jpg'],
    ['Pan-Seared Fish Fillet', 'Citrus sauce, seasonal catch.', '$16', 'img/shrimp.jpg'],
    ['Camarones al Ajillo', 'Shrimp, garlic-lime butter, white wine.', '$16', 'img/shrimp.jpg'],
  ],
  sides: [
    ['Yellow / White Rice', 'The foundation.', '$4', 'img/moropork.jpg'],
    ['Black / Red Beans', 'Slow-simmered, seasoned right.', '$4', 'img/moropork.jpg'],
    ['Sweet Plantains', 'Maduros — caramelized and soft.', '$5', 'img/tamal.jpg'],
    ['Tostones', 'Twice-fried green plantains, salted.', '$5', 'img/tamal.jpg'],
    ['Green Beans / Fries / Salad', 'Pick your side.', '$4–5', 'img/salad.jpg'],
    ['Kids: Nuggets & Fries', 'Golden-fried, kid-approved.', '$7', 'img/chicken.jpg'],
    ['Flan de la Casa', 'Silk and caramel. Save room.', '$7', 'img/flan.jpg'],
  ],
};

(function menu() {
  const list = document.getElementById('menuList');
  const tabs = document.getElementById('menuTabs');
  const preview = document.getElementById('menuPreview');
  const previewImg = preview.querySelector('img');

  function render(cat) {
    list.innerHTML = MENU[cat].map(([name, desc, price, img]) => `
      <div class="menu-item" data-img="${img}">
        <h3>${name}<span class="dots"></span></h3>
        <span class="price">${price}</span>
        <p>${desc}</p>
      </div>`).join('');
    gsap.fromTo(list.children, { y: 28, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'power3.out',
    });
    bindPreview();
  }

  function hidePreview() {
    gsap.to(preview, { opacity: 0, scale: 0.85, rotate: 4, duration: 0.35 });
  }

  function bindPreview() {
    if (isTouch) return;
    list.querySelectorAll('.menu-item').forEach((item) => {
      item.addEventListener('pointerenter', () => {
        previewImg.src = item.dataset.img;
        gsap.to(preview, { opacity: 1, scale: 1, rotate: -3, duration: 0.45, ease: 'power3.out' });
      });
      item.addEventListener('pointerleave', (e) => {
        // only hide if leaving to outside the list entirely, not just to another row
        if (!list.contains(e.relatedTarget)) hidePreview();
      });
    });
    // failsafe: always hide when cursor leaves the list container
    list.addEventListener('pointerleave', hidePreview);
  }

  if (!isTouch) {
    const xTo = gsap.quickTo(preview, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(preview, 'y', { duration: 0.5, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX + 30); yTo(e.clientY - 130); });
  }

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.menu__tab');
    if (!btn) return;
    tabs.querySelector('.is-active')?.classList.remove('is-active');
    btn.classList.add('is-active');
    render(btn.dataset.cat);
  });

  render('starters');
})();

/* ── Footer big-type hover-in reveal ───── */
gsap.fromTo('.footer__big .char', { y: '110%' }, {
  y: 0, duration: 1, stagger: 0.035, ease: 'power4.out',
  scrollTrigger: { trigger: '.footer', start: 'top 70%' },
});

/* ── Open-now badge ────────────────────── */
(function openNow() {
  const el = document.getElementById('openNow');
  const now = new Date();
  const day = now.getDay(), hr = now.getHours() + now.getMinutes() / 60;
  let open = false;
  if (day >= 1 && day <= 4) open = hr >= 11 && hr < 20;
  if (day === 5 || day === 6) open = hr >= 11 && hr < 21;
  el.textContent = open ? '● Open now — come through' : '○ Currently closed — see you soon';
})();

document.getElementById('year').textContent = new Date().getFullYear();
