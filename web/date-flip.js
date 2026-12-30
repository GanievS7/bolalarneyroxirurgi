'use strict';
// Tadbir sahifasi: stol kalendari bugungi sanadan tadbir kunigacha varaqlanadi,
// so'ng ustozning surati pastdan chiqib keladi.
// <head> da sinxron yuklanadi: animatsiya bo'lishi aniq bo'lsa, birinchi chizishdan oldin
// <html> ga "ev-intro" qo'yiladi. Xato bo'lsa yoki 5 soniyada tugamasa — hammasi oddiy holatda ko'rinadi.
(() => {
  const root = document.documentElement;
  const script = document.currentScript;
  const target = script && script.dataset.date; // YYYY-MM-DD (Toshkent vaqti)
  if (!target || !/^\d{4}-\d{2}-\d{2}$/.test(target)) return;
  if (!window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const DAY = 86400000;
  const [ty, tm, td] = target.split('-').map(Number);
  const end = Date.UTC(ty, tm - 1, td);
  const now = new Date(Date.now() + 5 * 3600000); // Asia/Tashkent, UTC+5, yozgi vaqt yo'q
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const gap = Math.round((end - today) / DAY);
  if (gap < 1) return; // tadbir kuni yoki undan keyin — varaqlash yo'q
  const steps = Math.min(gap, 12); // uzoq bo'lsa ham oxirgi 12 kun varaqlanadi
  const start = end - steps * DAY;

  root.classList.add('ev-intro');
  let original = null; // kartaning asl ko'rinishi (tadbir sanasi)
  // Xato bo'lsa: karta asl sanaga qaytadi, surat oddiy ko'rinadi.
  const finish = () => {
    clearTimeout(safety);
    root.classList.remove('ev-intro');
    const card = document.querySelector('[data-flip]');
    if (!card) return;
    card.querySelectorAll('.ed-leaf').forEach(n => n.remove());
    const face = card.querySelector('.ed-face');
    if (face && original !== null) face.innerHTML = original;
    card.classList.add('is-ready');
  };
  const safety = setTimeout(finish, 5000);

  const wait = ms => new Promise(r => setTimeout(r, ms));

  function run() {
    const card = document.querySelector('[data-flip]');
    const face = card && card.querySelector('.ed-face');
    const photo = document.querySelector('.ev-photo');
    if (!card || !face || !photo || typeof card.animate !== 'function') { finish(); return; }
    let months, weekdays;
    try { months = JSON.parse(card.dataset.months); weekdays = JSON.parse(card.dataset.weekdays); } catch { finish(); return; }
    if (!Array.isArray(months) || months.length !== 12 || !Array.isArray(weekdays) || weekdays.length !== 7) { finish(); return; }
    original = face.innerHTML;

    const set = (el, t) => {
      const d = new Date(t);
      el.querySelector('.ed-month').textContent = months[d.getUTCMonth()];
      el.querySelector('.ed-day').textContent = String(d.getUTCDate());
      el.querySelector('.ed-week').textContent = weekdays[d.getUTCDay()];
    };

    // Surat: kalendar to'xtagach va surat ekranda ko'ringanda chiqadi (telefonda surat pastroqda).
    let flipped = false, visible = false, shown = false;
    const showPhoto = () => {
      if (shown || !flipped || !visible) return;
      shown = true;
      photo.classList.add('is-in');
      // Animatsiya tugagach vaqtinchalik uslublar olib tashlanadi (yakuniy holat bir xil).
      setTimeout(() => root.classList.remove('ev-intro'), 2000);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(en => en.isIntersecting)) { visible = true; io.disconnect(); showPhoto(); }
      }, { threshold: 0.25 });
      io.observe(photo);
    } else visible = true;

    set(face, start);
    card.classList.add('is-ready');

    (async () => {
      await wait(450);
      // Varaqlar: avval sekin, o'rtada tez, oxirida yana sekinlashadi.
      const timing = i => {
        const x = steps === 1 ? 1 : i / (steps - 1);
        return 150 + 120 * Math.pow(1 - x, 3) + 300 * Math.pow(x, 4);
      };
      for (let i = 0; i < steps; i++) {
        const leaf = face.cloneNode(true);
        leaf.classList.add('ed-leaf');
        card.appendChild(leaf);
        set(face, start + (i + 1) * DAY);
        const d = timing(i);
        const anim = leaf.animate(
          [
            { transform: 'rotateX(0deg)', filter: 'brightness(1)', opacity: 1 },
            { transform: 'rotateX(70deg)', filter: 'brightness(.86)', opacity: 1, offset: 0.7 },
            { transform: 'rotateX(100deg)', filter: 'brightness(.8)', opacity: 0 }
          ],
          { duration: d, easing: 'cubic-bezier(.45,0,.75,.6)', fill: 'forwards' }
        );
        anim.onfinish = () => leaf.remove();
        await wait(d * 0.62);
      }
      await wait(240);
      clearTimeout(safety); // kalendar to'xtadi; surat endi ekranga chiqqanda ko'rinadi
      card.classList.add('is-landed');
      flipped = true;
      showPhoto();
    })().catch(finish);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
