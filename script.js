(function(){
    'use strict'

    

    const pair = document.getElementById('about-images');
    if (pair && window.matchMedia('(hover: none)').matches) {
      pair.addEventListener('click', () => pair.classList.toggle('swapped'));
    }

    const topNav = document.querySelector('body > nav');
    const setNavHeight = () =>
    document.documentElement.style.setProperty('--nav-height', topNav.offsetHeight + 'px');

    setNavHeight();
    new ResizeObserver(setNavHeight).observe(topNav);

//-------------------------------------------- email ------------------------------------------

const emailBtn = document.querySelector('[data-copy]');

if (emailBtn && navigator.clipboard) {
  const original = emailBtn.textContent;
  let resetTimer;

  emailBtn.addEventListener('click', async (e) => {
    e.preventDefault(); // stops the mailto: from opening the mail app
    try {
      await navigator.clipboard.writeText(emailBtn.dataset.copy);
      emailBtn.textContent = 'Copied!';
      document.getElementById('copy-status').textContent = 'Email address copied to clipboard';
    } catch {
      window.location.href = emailBtn.href; // clipboard blocked: open the mail app instead
      return;
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => (emailBtn.textContent = original), 1800);
  });
}

//-------------------------------------------- section label ------------------------------------------
const labelObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const label = entry.target.querySelector('.section-label');
    if (label) label.classList.toggle('is-active', entry.isIntersecting);
  });
}, { rootMargin: '-30% 0px -30% 0px' }); // the middle 40% of the screen

document.querySelectorAll('[id]:has( .section-label)').forEach((section) => {
  labelObserver.observe(section);
});

//--------------------------------------------- side nav ----------------------------------------------

    const links = document.querySelectorAll('.side-nav a');

    const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
        links.forEach((link) => link.removeAttribute('aria-current'));
        const active = document.querySelector(`.side-nav a[href="#${entry.target.id}"]`);
        if (active) active.setAttribute('aria-current', 'true');
        }
    });
    }, { rootMargin: '-20% 0px -70% 0px' }); // a thin band near the top of the screen

    links.forEach((link) => {
    const section = document.querySelector(link.getAttribute('href'));
    if (section) observer.observe(section);
    });


//--------------------------------------------- typing effect 
const intro = document.querySelector('.intro-text');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (intro && !reduceMotion) {
  const text = intro.textContent.trim();
  intro.textContent = '';

  // Screen readers get the full sentence immediately
  const full = document.createElement('span');
  full.className = 'visually-hidden';
  full.textContent = text;

  // Sighted users get the typed version
  const typed = document.createElement('span');
  typed.setAttribute('aria-hidden', 'true');

  const chars = [...text].map((ch) => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.className = 'char';
    typed.append(s);
    return s;
  });

  intro.append(full, typed);

  const BASE = 60;      // average ms per character (was 35)
const JITTER = 35;    // random +/- variation per character
const DELAY = 600;    // ms before typing starts
const PAUSES = { ',': 250, '.': 400 };  // extra pause after punctuation

document.fonts.ready.then(() => {
  setTimeout(() => {
    let i = 0;

    const typeNext = () => {
      if (i >= chars.length) {
        setTimeout(() => chars[chars.length - 1].classList.remove('is-last'), 1500);
        return;
      }        // done; the caret stays on the last letter
      if (i > 0) chars[i - 1].classList.remove('is-last');

      chars[i].classList.add('is-visible', 'is-last');
      const ch = chars[i].textContent;
      i++;

      let wait = BASE + (Math.random() * 2 - 1) * JITTER;
      if (PAUSES[ch]) wait += PAUSES[ch];
      setTimeout(typeNext, wait);
    };

    typeNext();
  }, DELAY);
});
}

//--------------------------------------------- stickers ----------------------------------------------
const layer = document.createElement('div');
layer.className = 'sticker-layer';
document.body.append(layer);

let topZ = 1;
const REACH = 0.6;   // how far the crease sweeps by the time it comes free
const HOVER = 0.25;  // how much the corner folds on hover

document.querySelectorAll('.hero-art .sticker').forEach(initSticker);

/* Part of the sticker rectangle on one side of the crease x - y = k.
   sign = -1 keeps the sticker side, sign = 1 keeps the part that gets folded over. */
function clipPoly(W, H, k, sign) {
  const pts = [[0, 0], [W, 0], [W, H], [0, H]];
  const g = (p) => sign * (p[0] - p[1] - k);
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = pts[i], b = pts[(i + 1) % 4];
    const ga = g(a), gb = g(b);
    if (ga >= 0) out.push(a);
    if ((ga >= 0) !== (gb >= 0)) {
      const t = ga / (ga - gb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
const toPoly = (pts) =>
  pts.length < 3
    ? 'polygon(0 0, 0 0, 0 0)'
    : `polygon(${pts.map((p) => p[0] + 'px ' + p[1] + 'px').join(',')})`;

/* p = how far the sticker is peeled: 0 = flat, 1 = fully folded back */
function initFold(el) {
  const img = el.querySelector('img');
  const fold = document.createElement('span');
  fold.className = 'fold';
  fold.setAttribute('aria-hidden', 'true');
  const face = document.createElement('span');
  face.className = 'fold__face';
  fold.append(face);
  el.append(fold);

  const state = { p: 0 };

  const render = () => {
    const REACH = 0.6;
    const HOVER = 0.18;   // how much the corner folds on hover (0 = flat, 1 = fully peeled)
    const W = img.offsetWidth, H = img.offsetHeight, p = state.p;
    if (p < 0.002 || !W) {
      img.style.clipPath = '';
      fold.style.display = 'none';
      return;
    }
    if (!face.style.getPropertyValue('--src')) {
      face.style.setProperty('--src', `url("${img.currentSrc}")`);
    }
    const k = W - p * REACH * (W + H);               // crease sweeps from the top-right to the bottom-left corner
    img.style.clipPath = toPoly(clipPoly(W, H, k, -1));
    face.style.clipPath = toPoly(clipPoly(W, H, k, 1));
    face.style.transform = `matrix(0,1,1,0,${k},${-k})`; // reflect across the crease

    // shading runs away from the crease: darker at the fold, lighter at the tip
    const t = (k + H) / Math.SQRT2, s = Math.min(W, H);
    face.style.backgroundImage =
      `linear-gradient(45deg, #9d9d9d ${t}px, #e6e6e6 ${t + s * 0.35}px, #fff ${t + s * 0.7}px)`;
    fold.style.display = 'block';
  };

  return {
    set(p) {
      gsap.killTweensOf(state);
      state.p = p;
      render();
    },
    to(p, duration = 0.25) {
      gsap.to(state, { p, duration, ease: 'power2.out', overwrite: true, onUpdate: render });
    }
  };
}

function initSticker(el) {
    const hoverAmt = parseFloat(el.dataset.hover || HOVER);
  const img = el.querySelector('img');
  if (!img) {
    console.warn('Sticker has no <img> inside:', el);
    return;
  }

  const fold = initFold(el);

  let dragging = false;
    let base = 0;   // the fold the drag starts from

    el.addEventListener('pointerenter', (e) => {
    if (dragging || e.pointerType !== 'mouse') return;
    fold.to(hoverAmt, 0.2);
    });
    el.addEventListener('pointerleave', () => {
    if (dragging) return;
    fold.to(0, 0.2);
    });

  img.draggable = false;
  el.style.setProperty('--tilt', (Math.random() * 12 - 6).toFixed(1) + 'deg');

  let detached = false;                 // true once it has been peeled all the way off
  let startX = 0, startY = 0;           // where the pointer went down
  let px = 0, py = 0;                   // latest pointer position
  let grabX = 0, grabY = 0;             // pointer position inside the sticker
  let fromX = 0, fromY = 0;             // where the sticker was when it came free
  const blend = { v: 1 };               // 0 → 1 glides the sticker up to the pointer

  const lift = () => {
    el.style.zIndex = ++topZ;
    el.classList.remove('is-placed');
    el.classList.add('is-held');
  };

  const place = () => {
    const tx = px - grabX, ty = py - grabY;
    el.style.left = fromX + (tx - fromX) * blend.v + 'px';
    el.style.top = fromY + (ty - fromY) * blend.v + 'px';
  };

  const detach = () => {
    detached = true;
    const rect = el.getBoundingClientRect();
    const left = rect.left + window.scrollX;
    const top = rect.top + window.scrollY;

    // Leave a faint ghost on the laptop
    const ghost = el.cloneNode(true);
    ghost.classList.add('sticker-ghost');
    ghost.classList.remove('sticker');
    ghost.querySelector('.fold').remove();
    ghost.querySelector('img').style.clipPath = '';
    ghost.querySelector('img').alt = '';
    ghost.setAttribute('aria-hidden', 'true');
    el.after(ghost);

    // Move the sticker out of .hero-art so it can go anywhere on the page
    el.style.width = rect.width + 'px';
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    layer.append(el);

    fromX = left;
    fromY = top;
    lift();

    // Glide up to the pointer and un-curl the flap
    blend.v = 0;
    gsap.to(blend, { v: 1, duration: 0.3, ease: 'power2.out', onUpdate: place });
    fold.to(0, 0.4);
  };

  const move = (e) => {
    px = e.pageX;
    py = e.pageY;
    if (detached) {
      place();
      return;
    }
    // Peel progress = how far you've dragged, compared to the sticker's diagonal
    const need = Math.hypot(img.offsetWidth, img.offsetHeight);
    const p = Math.min(Math.max(Math.hypot(px - startX, py - startY) / need, base), 1);
    fold.set(p);
    if (p >= 1) detach();
  };

  const end = () => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    if (detached) {
      el.classList.remove('is-held');
      el.classList.add('is-placed');
    }
    fold.to(detached ? 0 : (el.matches(':hover') ? hoverAmt : 0), 0.25);
  };
    el.addEventListener('pointermove', (e) => {
        if (dragging || !detached) return;
        if (!el.contains(document.elementFromPoint(e.clientX, e.clientY))) fold.to(0, 0.2);
    });
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    dragging = true;
    base = e.pointerType === 'mouse' ? HOVER : 0;

    px = startX = e.pageX;
    py = startY = e.pageY;

    if (detached) {
      // Already off the laptop: pick it up straight away
      grabX = e.pageX - parseFloat(el.style.left);
      grabY = e.pageY - parseFloat(el.style.top);
      fromX = parseFloat(el.style.left);
      fromY = parseFloat(el.style.top);
      blend.v = 1;
      lift();
      fold.to(0.15, 0.2);   // small corner lift while held (delete this line if you don't want it)
    } else {
      const rect = el.getBoundingClientRect();
      grabX = e.pageX - (rect.left + window.scrollX);
      grabY = e.pageY - (rect.top + window.scrollY);
    }

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
}
})()