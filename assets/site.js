(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const small = matchMedia('(max-width: 900px)').matches;
  const body = document.body;
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

  /* 부드러운 스크롤: 마우스를 쓰는 화면에서만 */
  let lenis = null;
  if (!calm && window.Lenis && matchMedia('(pointer: fine)').matches) {
    lenis = new Lenis({ lerp: 0.12, anchors: true });
  }

  /* 배경 영상: 보일 때만 내려받아 재생 */
  let paused = calm;
  const seen = new Set();
  const loops = $$('video.loop');
  const sync = (v) => {
    if (paused || !seen.has(v)) return v.pause();
    if (!v.src) v.src = (tall && v.dataset.srcTall) || v.dataset.src;
    v.play().catch(() => {});
  };
  loops.forEach((v) => { if (tall && v.dataset.posterTall) v.poster = v.dataset.posterTall; });
  const videoIO = new IntersectionObserver((es) => es.forEach((x) => {
    x.isIntersecting ? seen.add(x.target) : seen.delete(x.target);
    sync(x.target);
  }), { rootMargin: '10% 20%' });
  loops.forEach((v) => videoIO.observe(v));

  const toggle = $('.motion');
  const paint = () => { toggle.textContent = paused ? '영상 재생' : '영상 멈추기'; };
  paint();
  toggle.addEventListener('click', () => { paused = !paused; paint(); loops.forEach(sync); });

  /* 나란히 트는 두 영상의 박자를 맞춘다 */
  $$('.split').forEach((s) => {
    const [a, b] = $$('video', s);
    a.addEventListener('timeupdate', () => {
      if (b.readyState > 1 && Math.abs(a.currentTime - b.currentTime) > 0.12) b.currentTime = a.currentTime;
    });
  });

  /* 영상 진행에 맞춰 아래 목록을 밝힌다 */
  $$('.cues').forEach((list) => {
    const host = list.closest('[data-cut]');
    const v = $('video', host);
    const cut = +host.dataset.cut;
    const items = $$('[data-t]', list);
    let last = -1;
    const tick = () => {
      const i = clamp(Math.floor(v.currentTime / cut), 0, items.length - 1);
      if (i !== last) {
        last = i;
        items.forEach((el, n) => {
          el.classList.toggle('on', n === i);
          el.classList.toggle('past', n < i);
          if (n !== i) $('u', el).style.transform = '';
        });
        if (list.scrollWidth > list.clientWidth) {
          list.scrollTo({ left: items[i].offsetLeft - (list.clientWidth - items[i].clientWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
        }
      }
      $('u', items[i]).style.transform = `scaleX(${clamp((v.currentTime - i * cut) / cut)})`;
      if (!v.paused) requestAnimationFrame(tick);
    };
    items[0].classList.add('on');
    v.addEventListener('play', tick);
  });

  /* 바탕색: 지금 보는 작품의 색으로 */
  const toneIO = new IntersectionObserver((es) => es.forEach((x) => {
    if (x.isIntersecting) body.style.setProperty('--tone', x.target.dataset.tone);
  }), { rootMargin: '-50% 0px -49%' });
  $$('[data-tone]').forEach((el) => {
    el.style.setProperty('--tone', el.dataset.tone);
    toneIO.observe(el);
  });

  /* 큰 글자 */
  const riseIO = new IntersectionObserver((es) => es.forEach((x) => {
    if (x.isIntersecting) { x.target.classList.add('in'); riseIO.unobserve(x.target); }
  }));
  $$('.hero h1 span, .statement h2, .group-head h2, .cap h3, .contact h2, .case-title h1, .figures b, .block > h2, .reelstrip h2').forEach((el) => {
    const box = el.getBoundingClientRect();
    el.classList.add('rise');
    if (box.bottom < 0) el.classList.add('in');
    riseIO.observe(el);
  });

  /* 스크롤하면 움직이는 장면 */
  class Scrub {
    constructor(el) {
      this.el = el;
      this.canvas = $('canvas', el);
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      const f = el.dataset.frames;
      const all = f.includes(',') ? f.split(',') : Array.from({ length: +f }, (_, i) => String(i).padStart(3, '0'));
      this.names = small ? all.filter((_, i) => i % 2 === 0) : all;
      this.step = all.length / this.names.length;
      this.frames = [];
      this.beats = $$('.beats li', el);
      this.at = 0;
      this.drawn = null;
    }
    load() {
      if (this.started) return;
      this.started = true;
      const order = [];
      const had = new Set();
      for (const gap of [16, 8, 4, 2, 1]) for (let i = 0; i < this.names.length; i += gap) if (!had.has(i)) { had.add(i); order.push(i); }
      const next = () => {
        const i = order.shift();
        if (i === undefined) return;
        const im = new Image();
        im.src = this.el.dataset.dir + this.names[i] + '.webp';
        im.decode().then(() => { this.frames[i] = im; if (this.near) this.draw(); }).catch(() => {}).finally(next);
      };
      for (let n = 0; n < 6; n++) next();
    }
    size() {
      const r = this.canvas.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 1.5);
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.drawn = null; }
    }
    update(vh) {
      const r = this.el.getBoundingClientRect();
      this.near = r.top < vh * 1.2 && r.bottom > -vh * 0.2;
      if (r.top < vh * 2.5 && r.bottom > -vh) this.load();
      if (!this.near) return;
      const p = clamp((-r.top + vh * 0.12) / (r.height - vh + vh * 0.12));
      this.at += (p - this.at) * (lenis ? 1 : 0.35);
      this.draw();
    }
    draw() {
      const n = this.names.length;
      const want = Math.round(this.at * (n - 1));
      let i = want;
      for (let d = 0; d < n && !this.frames[i]; d++) i = this.frames[want - d] ? want - d : this.frames[want + d] ? want + d : want;
      const im = this.frames[i];
      if (!im) return;
      this.size();
      if (this.drawn !== i) {
        this.drawn = i;
        const { width: W, height: H } = this.canvas;
        const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
        const w = im.naturalWidth * k, h = im.naturalHeight * k;
        this.ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      }
      const real = want * this.step;
      let on = 0;
      this.beats.forEach((b, k) => { if (real >= +b.dataset.at) on = k; });
      this.beats.forEach((b, k) => b.classList.toggle('on', k === on));
    }
  }
  const scrubs = calm ? [] : $$('.scrub').map((el) => new Scrub(el));

  /* 옆으로 흐르는 장면 띠 */
  const rails = $$('.rail').map((el, i) => ({ el, row: el.firstElementChild, dir: i % 2 ? 1 : -1, x: 0, half: 0 }));

  /* 작품 페이지의 장면 띠: 넓은 화면에서는 세로 스크롤로 옆으로 넘어간다 */
  const strip = $('.reelstrip');
  const track = strip && $('.track', strip);
  const pin = strip && !calm && !small && matchMedia('(pointer: fine)').matches;
  let travel = 0;
  const measure = () => {
    rails.forEach((r) => { r.half = (r.row.scrollWidth + 12) / 2; });
    if (pin) {
      strip.classList.add('pinned');
      travel = Math.max(0, track.offsetWidth - innerWidth);
      strip.style.height = `${travel + innerHeight}px`;
    }
    scrubs.forEach((s) => { s.drawn = null; });
  };
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);

  const phones = $$('.phones > div');
  const top = $('.top');
  let lastY = scrollY;
  let lastT = 0;
  const frame = (t) => {
    if (lenis) lenis.raf(t);
    const vh = innerHeight;
    const y = scrollY;
    const dy = clamp(y - lastY, -120, 120);
    const dt = Math.min(50, t - lastT);
    lastY = y; lastT = t;
    top.classList.toggle('solid', y > 60);
    if (Math.abs(dy) > 2) top.classList.toggle('away', dy > 0 && y > vh * 0.6);
    scrubs.forEach((s) => s.update(vh));
    if (!calm) {
      rails.forEach((r) => {
        const box = r.el.getBoundingClientRect();
        if (box.bottom < -100 || box.top > vh + 100 || !r.half) return;
        if (!paused) r.x += r.dir * (dt * 0.028);
        r.x += r.dir * Math.abs(dy) * 0.35;
        r.x = -((((-r.x) % r.half) + r.half) % r.half);
        r.row.style.transform = `translate3d(${r.x}px,0,0)`;
      });
      if (phones.length) {
        const box = phones[0].parentElement.getBoundingClientRect();
        if (box.top < vh && box.bottom > 0) {
          const p = (box.top + box.height / 2 - vh / 2) / vh;
          phones.forEach((el, i) => { if (i !== 2) el.style.transform = `translateY(${p * (i % 2 ? -90 : 110)}px)`; });
        }
      }
    }
    if (pin) {
      const r = strip.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) track.style.transform = `translate3d(${-clamp(-r.top, 0, travel)}px,0,0)`;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  /* 창 열기 */
  const show = (box) => { if (lenis) lenis.stop(); box.showModal(); };
  const watch = (box, onclose) => {
    box.setAttribute('data-lenis-prevent', '');
    box.addEventListener('close', () => { if (lenis) lenis.start(); if (onclose) onclose(); });
    box.addEventListener('click', (ev) => { if (ev.target === box) box.close(); });
  };
  const plain = (ev) => !(ev.metaKey || ev.ctrlKey || ev.shiftKey);

  const list = $('#index');
  watch(list);
  $('.close', list).onclick = () => list.close();
  $('.open-index').addEventListener('click', (ev) => { if (plain(ev)) { ev.preventDefault(); show(list); } });

  const films = $$('a[data-film]');
  if (films.length) {
    const box = document.createElement('dialog');
    box.className = 'player';
    box.setAttribute('aria-label', '영상 재생');
    box.innerHTML = '<video controls playsinline></video><p></p><div><button type="button">닫기</button></div>';
    body.append(box);
    const [v, text] = box.children;
    let was = false;
    watch(box, () => { v.pause(); v.removeAttribute('src'); v.load(); paused = was; loops.forEach(sync); });
    $('button', box).onclick = () => box.close();
    films.forEach((a) => a.addEventListener('click', (ev) => {
      if (!plain(ev)) return;
      ev.preventDefault();
      was = paused; paused = true; loops.forEach(sync);
      v.src = a.href;
      text.textContent = `${a.dataset.title}. ${a.dataset.note}`;
      show(box);
      v.play().catch(() => {});
    }));
  }

  const zooms = $$('a[data-zoom]');
  if (zooms.length) {
    const box = document.createElement('dialog');
    box.className = 'zoom';
    box.setAttribute('aria-label', '그림 크게 보기');
    box.innerHTML = '<img alt=""><p></p><div><button type="button">이전</button><button type="button">다음</button><button type="button">닫기</button></div>';
    body.append(box);
    const [pic, text] = box.children;
    const [prev, next, close] = $$('button', box);
    let at = 0;
    const open = (i) => {
      at = (i + zooms.length) % zooms.length;
      pic.src = zooms[at].href;
      pic.alt = text.textContent = zooms[at].nextElementSibling.textContent;
    };
    watch(box);
    zooms.forEach((a, i) => a.addEventListener('click', (ev) => {
      if (!plain(ev)) return;
      ev.preventDefault();
      open(i);
      show(box);
      close.focus();
    }));
    prev.onclick = () => open(at - 1);
    next.onclick = () => open(at + 1);
    close.onclick = () => box.close();
    box.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft') open(at - 1);
      if (ev.key === 'ArrowRight') open(at + 1);
    });
  }
})();
