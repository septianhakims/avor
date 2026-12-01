const { gsap, ScrollTrigger, SplitText, Draggable, InertiaPlugin, Lenis } = window;
gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isTouch = matchMedia('(hover: none)').matches;

/* =========================================================
   SMOOTH SCROLL
   ========================================================= */
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
window.__lenis = lenis;
lenis.stop(); // dikunci selama preloader

/* =========================================================
   GALLERY DATA — isi `src` nanti dengan path gambar
   ========================================================= */
const LOOKS = [
  // cutout: true -> PNG transparan (ditaruh utuh di tengah kartu); pos -> posisi crop foto
  { name: 'Tech Puffer — Front',  src: 'assets/jacket-front.png', cutout: true },
  { name: 'Chest Logo Detail',    src: 'assets/detail-logo.jpg',  pos: '45% 50%' },
  { name: 'Hood Zip Detail',      src: 'assets/detail-zip.jpg',   pos: '45% 50%' },
  { name: 'Sleeve Pocket Detail', src: 'assets/detail-pocket.jpg', pos: '62% 50%' },
  { name: 'Portrait — Front',    src: 'assets/model-center.png', cutout: true },
  { name: 'Portrait — Left Angle',    src: 'assets/model-left.png',   cutout: true },
  { name: 'Portrait — Right Angle',   src: 'assets/model-right.png',  cutout: true },
  // — Techwear Jacket —
  { name: 'Techwear Jacket — Front', src: 'assets/tw-front.png', cutout: true },
  { name: 'Premium Logo Detail',     src: 'assets/tw-logo.jpg',   pos: '40% 50%' },
  { name: 'Custom Zipper',           src: 'assets/tw-zipper.jpg', pos: '50% 50%' },
  { name: 'Detachable Patch',        src: 'assets/tw-patch.jpg',  pos: '55% 50%' },
  { name: 'Adjustable Hood',         src: 'assets/tw-hood.jpg',   pos: '50% 50%' },
  { name: 'High Collar Hood',        src: 'assets/tw-collar.jpg' },
  { name: 'Utility Pocket',          src: 'assets/tw-pocket.jpg' },
  { name: 'Mesh Lining',             src: 'assets/tw-mesh.jpg' },
  { name: 'Hem Adjustment',          src: 'assets/tw-hem.jpg' },
];

/* =========================================================
   INTRO
   ========================================================= */
/* ---------- SplitText: pecah judul jadi per huruf ---------- */
const bgwordSplit = SplitText.create('.hero__bgword', { type: 'chars' });
// judul statement: baris sudah dibungkus .line (overflow hidden = mask), cukup pecah per huruf
const titleSplit = SplitText.create('.statement__title .line > span', { type: 'chars' });
// judul galeri: baris dari <br>, mask per baris supaya huruf muncul dari balik garis
const dropSplit = SplitText.create('.drop__title', { type: 'lines,chars', mask: 'lines' });

// pusatkan via xPercent (bukan CSS translate) supaya tetap benar setelah resize
gsap.set('.hero__trio', { xPercent: -50, x: 0 });

// intro hero menunggu preloader selesai (lihat PRELOADER di bawah)
const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.2 } });
intro
  .addLabel('frame', 0)
  .from('.nav', { yPercent: -120, duration: 1 }, 'frame')
  .from(bgwordSplit.chars, { yPercent: 70, opacity: 0, duration: 1.6, stagger: 0.06 }, 'frame')
  .addLabel('subject', 0.1)
  .from('.hero__trio', { yPercent: 8, opacity: 0, duration: 1.4 }, 'subject')
  .addLabel('details', 'subject+=0.5')
  .from('.hero__meta, .hero__side, .hero__scroll, .hero__bottom-r', {
    opacity: 0, y: 14, duration: 0.9, stagger: 0.06, ease: 'power3.out',
  }, 'details');

/* =========================================================
   HERO — 3 angle: orang yang di-hover tajam, sisanya blur
   ========================================================= */
(() => {
  const hero = document.getElementById('hero');
  const trio = hero.querySelector('.hero__trio');
  const people = [...trio.querySelectorAll('.trio__p')];
  const btns = [...hero.querySelectorAll('.hero__angles button')];
  let current = 1;

  function focus(i) {
    if (i === current) return;
    current = i;
    people.forEach((p) => p.classList.toggle('is-on', Number(p.dataset.i) === i));
    btns.forEach((b, k) => b.classList.toggle('is-active', k === i));
  }

  // cache posisi horizontal trio (tidak berubah saat scroll) -> tidak baca layout di tiap pointermove
  let box = null;
  const measure = () => { const r = trio.getBoundingClientRect(); box = { left: r.left, width: r.width }; };
  hero.addEventListener('pointerenter', measure);
  addEventListener('resize', () => { box = null; });

  // Fokus langsung ikut posisi mouse di seluruh area hero (tanpa klik)
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (!box) measure();
    const x = (e.clientX - box.left) / box.width;
    focus(x < 0.33 ? 0 : x > 0.67 ? 2 : 1);
  });
  hero.addEventListener('pointerleave', () => focus(1));
  // pause animasi dekoratif hero saat tidak terlihat
  ScrollTrigger.create({
    trigger: hero, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => hero.classList.toggle('is-off', !self.isActive),
  });
  // keluar dari hero: foto turun pelan & mengecil, kata latar bergerak lebih cepat (parallax, scrub)
  gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
  })
    .to(trio, { y: () => innerHeight * 0.18, scale: 0.93 }, 0)
    .to('.hero__bgword', { y: () => innerHeight * -0.12 }, 0);

  // di HP (tanpa hover): tap langsung di foto untuk pindah fokus
  trio.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    const r = trio.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    focus(x < 0.33 ? 0 : x > 0.67 ? 2 : 1);
  });
  // di HP (tanpa hover) bisa tap label
  btns.forEach((b) => b.addEventListener('click', () => focus(Number(b.dataset.i))));
})();

/* =========================================================
   STATEMENT reveal
   ========================================================= */
// 1) TEKS DULU: judul per huruf + catatan muncul saat section masuk -> bisa dibaca utuh
gsap.timeline({
  defaults: { ease: 'expo.out', duration: 1.2 },
  scrollTrigger: { trigger: '#statement', start: 'top 65%' },
})
  .addLabel('title')
  .from(titleSplit.chars, { yPercent: 110, rotate: 8, duration: 1, stagger: 0.022 }, 'title')
  .addLabel('notes', 'title+=0.6')
  .from('.statement__top-r, .bracket, .statement__copy p, .statement__specs li', {
    opacity: 0, y: 20, duration: 0.9, stagger: 0.06, ease: 'power3.out',
  }, 'notes');

// 2) BARU JAKET: section ditahan (pin); scroll lanjutan = jeda baca, lalu jaket naik ke depan teks
gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '#statement', start: 'top top', end: '+=80%',
    pin: true, scrub: 0.8, anticipatePin: 1,
  },
})
  .to({}, { duration: 0.20 }) // jeda baca: teks utuh, belum ada jaket
  .addLabel('product')
  .fromTo('.statement__glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power2.out' }, 'product')
  .fromTo('.statement__product',
    { yPercent: 70, opacity: 0, scale: 0.9 },
    { yPercent: 0, opacity: 1, scale: 1, duration: 0.65, ease: 'power3.out' }, 'product')
  .to({}, { duration: 0.15 }); // tahan sebentar sebelum lanjut ke galeri

/* =========================================================
   GALLERY — ring 3D yang muter, dikendalikan mouse
   ========================================================= */
(() => {
  const section = document.getElementById('drop');
  const stage = section.querySelector('.drop__stage');
  const spin = section.querySelector('.drop__spin');
  const countEl = section.querySelector('.drop__count b');
  const totalEl = section.querySelector('.drop__count i');
  const lookEl = section.querySelector('.drop__look');
  const nameEl = section.querySelector('.drop__name');
  const bar = section.querySelector('.drop__progress span');
  const cursor = section.querySelector('.cursor');
  const cursorLabel = cursor.querySelector('.cursor__label');

  const N = LOOKS.length;
  const STEP = 360 / N;
  const TILT = -13;        // kemiringan ring (derajat) — barisan belakang terlihat di atas
  const MAX_SPEED = 1.5;   // derajat per frame saat mouse di ujung layar
  const DEADZONE = 0.16;   // area tengah tanpa putaran
  const DRAG_DEG = 0.22;   // derajat putaran per pixel tarikan

  LOOKS.forEach((l, i) => {
    const card = document.createElement('article');
    card.className = 'card';
    const no = String(i + 1).padStart(2, '0');
    // 2 sisi: kartu di belakang ring tetap menampilkan foto yang benar (tidak ter-mirror)
    const face = (side) => `
      <div class="card__face card__face--${side}">
        <div class="card__inner">
          <figure class="ph" data-ph="Plate ${no}">${l.src ? `<img src="${l.src}" alt="${side === 'front' ? l.name : ''}" class="${l.cutout ? 'is-cutout' : ''}" style="${l.pos ? `object-position:${l.pos}` : ''}" draggable="false">` : ''}</figure>
          <span class="card__shade"></span>
          <span class="card__no">${no}</span>
        </div>
      </div>`;
    card.innerHTML = face('front') + face('back');
    spin.appendChild(card);
  });
  totalEl.textContent = String(N).padStart(2, '0');
  const cards = [...spin.children];
  const shades = cards.map((c) => [...c.querySelectorAll('.card__shade')]);
  const shadeVals = new Array(N).fill(-1);

  let radius = 0;
  function layout() {
    const w = cards[0].offsetWidth;
    // radius minimal supaya kartu tidak tabrakan, dibesarkan biar orbitnya lebar
    radius = (w * 1.08) / (2 * Math.tan(Math.PI / N)); // celah tipis antar kartu
    cards.forEach((c, i) => {
      c.style.transform = `rotateY(${i * STEP}deg) translateZ(${radius}px)`;
    });
  }
  layout();
  let resizeT;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(layout, 150); });

  let rot = 0, target = 0, steer = 0, active = -1, dragging = false, scrollRot = 0, hovering = false;
  let lastTotal = NaN, lastVel = NaN;

  // cursor: quickTo (1 tween dipakai ulang) + transform, bukan left/top tiap frame
  gsap.set(cursor, { x: innerWidth / 2, y: innerHeight / 2 });
  const curX = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
  const curY = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });

  let nameSplit = null;
  function setActive(i) {
    if (i === active) return;
    active = i;
    cards.forEach((c, k) => c.classList.toggle('is-active', k === i));
    const no = String(i + 1).padStart(2, '0');
    countEl.textContent = no;
    lookEl.textContent = `Plate ${no}`;
    nameSplit?.revert();
    nameEl.textContent = LOOKS[i].name;
    nameSplit = SplitText.create(nameEl, { type: 'chars' });
    gsap.fromTo(lookEl, { yPercent: 100 }, { yPercent: 0, duration: 0.5, ease: 'expo.out', overwrite: true });
    gsap.from(nameSplit.chars, { yPercent: 110, opacity: 0, duration: 0.55, ease: 'expo.out', stagger: 0.014 });
  }

  section.addEventListener('pointerenter', () => {
    if (!isTouch) gsap.to(cursor, { scale: 1, duration: 0.5, ease: 'expo.out' });
  });
  section.addEventListener('pointerleave', () => {
    steer = 0;
    gsap.to(cursor, { scale: 0, duration: 0.4, ease: 'power3.out' });
  });

  section.addEventListener('pointermove', (e) => {
    curX(e.clientX);
    curY(e.clientY);
    if (dragging) return; // saat ditarik/dilempar, kemudi mouse dimatikan
    if (e.pointerType === 'mouse') {
      // mouse ke kanan -> ring muter ke next; ke kiri -> prev. Makin ke pinggir makin cepat.
      const d = (e.clientX / innerWidth - 0.5) * 2;
      const a = Math.abs(d);
      steer = a < DEADZONE ? 0 : Math.sign(d) * ((a - DEADZONE) / (1 - DEADZONE)) ** 1.4;
      if (!hovering) {
        cursorLabel.textContent = steer > 0 ? 'Next →' : steer < 0 ? '← Prev' : '← Drag →';
      }
    }
  });

  /* Draggable + Inertia: tarik ring (mouse & sentuh), lepas = meluncur lalu berhenti pas di satu kartu.
     Yang ditarik adalah proxy tak terlihat; posisinya (x) diterjemahkan jadi sudut putaran. */
  const proxy = document.createElement('div');
  const xToAngle = (x) => -x * DRAG_DEG;
  const angleToX = (a) => -a / DRAG_DEG;
  const endDrag = () => { dragging = false; section.classList.remove('is-dragging'); };
  Draggable.create(proxy, {
    type: 'x',
    trigger: stage,
    inertia: true,
    throwResistance: 3200, // makin besar = luncuran makin pendek
    maxDuration: 1.6,
    allowContextMenu: true,
    // titik berhenti luncuran selalu di kartu terdekat
    snap: (x) => angleToX(Math.round(xToAngle(x) / STEP) * STEP),
    onPress() {
      dragging = true;
      steer = 0;
      gsap.set(proxy, { x: angleToX(target) }); // mulai dari sudut saat ini
      this.update();
      section.classList.add('is-dragging');
      cursorLabel.textContent = 'Drag';
      gsap.to(cursor, { scale: 0.75, duration: 0.3, ease: 'expo.out' });
    },
    onDrag() { target = xToAngle(this.x); },
    onThrowUpdate() { target = xToAngle(this.x); },
    onRelease() {
      gsap.to(cursor, { scale: 1, duration: 0.4, ease: 'expo.out' });
      if (!this.tween || !this.tween.isActive()) endDrag(); // tidak ada luncuran
    },
    onThrowComplete: endDrag,
  });

  cards.forEach((c) => {
    c.addEventListener('pointerenter', () => {
      c.classList.add('is-hover');
      hovering = true;
      cursorLabel.textContent = 'View';
      gsap.to(cursor, { scale: 1.25, duration: 0.4, ease: 'expo.out' });
    });
    c.addEventListener('pointerleave', () => {
      c.classList.remove('is-hover');
      hovering = false;
      gsap.to(cursor, { scale: 1, duration: 0.4, ease: 'expo.out' });
    });
  });

  section.querySelectorAll('.drop__arrow').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      target = (Math.round(target / STEP) + Number(btn.dataset.dir)) * STEP;
    });
  });

  // ring ikut muter sedikit saat section di-scroll masuk
  ScrollTrigger.create({
    trigger: section, start: 'top bottom', end: 'top top', scrub: true,
    onUpdate: (self) => { scrollRot = (1 - self.progress) * -70; },
  });
  // entrance galeri: ring -> judul -> caption & CTA, satu timeline
  gsap.timeline({
    defaults: { ease: 'expo.out', duration: 1.1 },
    scrollTrigger: { trigger: section, start: 'top 60%' },
  })
    .addLabel('ring')
    .from(stage, { opacity: 0, scale: 0.85, yPercent: 8, duration: 1.4 }, 'ring')
    .addLabel('text', 'ring+=0.35')
    .from(dropSplit.chars, { yPercent: 110, duration: 0.9, stagger: 0.03 }, 'text')
    .from('.drop__head, .drop__mid, .drop__cta', {
      opacity: 0, y: 16, duration: 0.9, stagger: 0.08, ease: 'power3.out',
    }, 'text+=0.15');

  function tick() {
    if (!dragging) {
      if (steer) target += steer * MAX_SPEED;
      else target += (Math.round(target / STEP) * STEP - target) * 0.06; // snap ke kartu terdekat
    }
    rot += (target - rot) * 0.08;
    const vel = target - rot;
    const total = rot + scrollRot;

    // ring diam -> tidak perlu menulis ke DOM sama sekali
    if (Math.abs(total - lastTotal) < 0.001 && Math.abs(vel - lastVel) < 0.001) return;
    lastTotal = total; lastVel = vel;

    spin.style.transform =
      `translateZ(${-radius}px) rotateX(${TILT}deg) rotateY(${-total}deg) skewX(${clamp(vel * -0.15, -4, 4)}deg)`;

    // kartu belakang diredupkan lewat opacity overlay (compositor), bukan filter (repaint)
    for (let i = 0; i < N; i++) {
      const facing = Math.cos(((i * STEP - total) * Math.PI) / 180);
      // depan terang, samping & belakang sedikit redup (tetap kelihatan seperti referensi)
      const v = Math.round(0.34 * ((1 - facing) / 2) * 100) / 100;
      if (v !== shadeVals[i]) { shadeVals[i] = v; shades[i].forEach((el) => { el.style.opacity = v; }); }
    }

    const idx = ((Math.round(total / STEP) % N) + N) % N;
    if (idx !== active) {
      setActive(idx);
      bar.style.transform = `scaleX(${(idx + 1) / N})`;
    }
  }

  // loop hanya jalan saat galeri terlihat
  ScrollTrigger.create({
    trigger: section, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => (self.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
  });
})();

/* =========================================================
   NAV — smooth scroll ke section + tandai section aktif
   ========================================================= */
// hanya link yang menunjuk ke section (abaikan href="#" kosong)
const navLinks = [...document.querySelectorAll('.nav__links a[href^="#"]')].filter((a) => a.getAttribute('href').length > 1);
navLinks.forEach((a) => {
  const target = document.querySelector(a.getAttribute('href'));
  if (!target) return;
  a.addEventListener('click', (e) => {
    e.preventDefault();
    lenis.scrollTo(target, { duration: 1.4 });
  });
  ScrollTrigger.create({
    trigger: target, start: 'top center', end: 'bottom center',
    onToggle: (self) => self.isActive && navLinks.forEach((l) => l.classList.toggle('is-active', l === a)),
  });
});

// posisi trigger bergantung pada tinggi teks -> refresh setelah font & gambar siap
document.fonts?.ready.then(() => ScrollTrigger.refresh());
window.addEventListener('load', () => ScrollTrigger.refresh());

/* =========================================================
   PRELOADER — jaket (blur -> tajam) + logo AVØR per huruf, menunggu gambar selesai dimuat
   (dijalankan paling akhir supaya semua <img>, termasuk kartu galeri, sudah ada)
   ========================================================= */
(() => {
  const el = document.querySelector('.preloader');
  if (!el) { lenis.start(); intro.play(); return; }

  scrollTo(0, 0);
  const letters = el.querySelectorAll('.preloader__logo .l');
  const tagSplit = SplitText.create(el.querySelector('.preloader__tag'), { type: 'chars' });
  const jacket = el.querySelector('.preloader__jacket');
  gsap.set(jacket, { xPercent: -50, yPercent: -50 });

  // tetap menunggu gambar dimuat (tanpa angka di layar), minimal 2.2 detik supaya animasinya sempat dinikmati
  const urls = [...new Set([...document.images].map((i) => i.currentSrc || i.src).filter(Boolean))];
  const allLoaded = Promise.all(urls.map((u) => new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = u;
  })));
  const minTime = new Promise((r) => setTimeout(r, 1300));
  const timeout = new Promise((r) => setTimeout(r, 8000)); // jangan pernah nyangkut

  // masuk: huruf naik satu per satu, lalu tagline
  const enter = gsap.timeline({ defaults: { ease: 'expo.out' } })
    // jaket muncul dari gelap & blur jadi tajam, logo naik di depannya
    .fromTo(jacket,
      { opacity: 0, scale: 1.12, filter: 'blur(18px) brightness(0.3)' },
      { opacity: 1, scale: 1, filter: 'blur(0px) brightness(0.75)', duration: 1.3, ease: 'power3.out' }, 0)
    .from(letters, { y: 70, duration: 0.9, stagger: 0.06 }, 0.15)
    .from(tagSplit.chars, { yPercent: 100, opacity: 0, duration: 0.6, stagger: 0.025 }, '-=0.6')
    .from('.preloader__foot', { opacity: 0, duration: 0.6 }, '<');

  Promise.all([Promise.race([allLoaded, timeout]), enter.then(), minTime]).then(() => {
    gsap.timeline({
      onComplete: () => { tagSplit.revert(); el.remove(); },
    })
      .addLabel('shine')
      .to('.preloader__shine', { attr: { x: 330 }, duration: 0.7, ease: 'power2.inOut' }, 'shine')
      .addLabel('out', 'shine+=0.35')
      .to(letters, { y: -70, duration: 0.6, stagger: 0.04, ease: 'expo.in' }, 'out')
      .to('.preloader__tag, .preloader__foot', { opacity: 0, duration: 0.4 }, 'out')
      .to(jacket, { scale: 1.08, opacity: 0, filter: 'blur(10px) brightness(0.3)', duration: 0.7, ease: 'power2.in' }, 'out')
      .to(el, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, 'out+=0.3')
      .add(() => {
        document.body.classList.remove('is-loading');
        lenis.start();
        intro.play();
      }, 'out+=0.25'); // hero mulai masuk bersamaan dengan tirai terangkat
  });
})();
