(() => {
  const small = matchMedia('(max-width: 700px)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loops = [...document.querySelectorAll('video[data-src]')];
  const seen = new Set();
  let paused = calm;

  // 화면에 보이는 영상만 내려받아 재생한다
  const sync = (v) => {
    if (paused || !seen.has(v)) return v.pause();
    if (!v.src) v.src = (small && v.dataset.srcSmall) || v.dataset.src;
    v.play().catch(() => {});
  };
  const io = new IntersectionObserver((es) => es.forEach((x) => {
    x.isIntersecting ? seen.add(x.target) : seen.delete(x.target);
    sync(x.target);
  }), { threshold: 0.2 });
  loops.forEach((v) => io.observe(v));

  const toggle = document.querySelector('.motion');
  const paint = () => { toggle.textContent = paused ? '영상 재생' : '영상 멈추기'; };
  if (toggle) {
    paint();
    toggle.addEventListener('click', () => { paused = !paused; paint(); loops.forEach(sync); });
  }

  // 하이라이트: 지금 나오는 작품의 이름과 링크를 함께 바꾼다
  const reel = document.getElementById('reel');
  if (reel) {
    const segs = [...document.querySelectorAll('.reel-nav button')];
    const now = document.querySelector('.reel-now');
    const starts = segs.map((s) => +s.dataset.t);
    const cut = starts[1] - starts[0];
    let current = -1;
    const show = (i) => {
      if (i === current) return;
      current = i;
      segs.forEach((s, n) => {
        s.classList.toggle('done', n < i);
        s.toggleAttribute('aria-current', n === i);
        if (n !== i) s.firstChild.style.transform = '';
      });
      const d = segs[i].dataset;
      now.href = d.href;
      now.firstElementChild.textContent = d.title;
      now.lastElementChild.textContent = d.meta;
    };
    const tick = () => {
      const t = reel.currentTime;
      const i = Math.min(segs.length - 1, Math.floor(t / cut));
      show(i);
      segs[i].firstChild.style.transform = `scaleX(${Math.min(1, (t - starts[i]) / cut)})`;
      if (!reel.paused) requestAnimationFrame(tick);
    };
    show(0);
    reel.addEventListener('play', tick);
    reel.addEventListener('seeked', tick);
    segs.forEach((s) => s.addEventListener('click', () => {
      if (!reel.src) reel.src = (small && reel.dataset.srcSmall) || reel.dataset.src;
      const go = () => { reel.currentTime = +s.dataset.t + 0.02; };
      reel.readyState ? go() : reel.addEventListener('loadedmetadata', go, { once: true });
    }));
  }

  // 그림 크게 보기
  const zooms = [...document.querySelectorAll('a[data-zoom]')];
  if (zooms.length && window.HTMLDialogElement) {
    const box = document.createElement('dialog');
    box.className = 'zoom';
    box.setAttribute('aria-label', '그림 크게 보기');
    box.innerHTML = '<img alt=""><p></p><div><button type="button">이전</button><button type="button">다음</button><button type="button">닫기</button></div>';
    document.body.append(box);
    const [pic, text] = box.children;
    const [prev, next, close] = box.querySelectorAll('button');
    let at = 0;
    const open = (i) => {
      at = (i + zooms.length) % zooms.length;
      pic.src = zooms[at].href;
      pic.alt = text.textContent = zooms[at].nextElementSibling.textContent;
    };
    zooms.forEach((a, i) => a.addEventListener('click', (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      open(i);
      box.showModal();
      close.focus();
    }));
    prev.onclick = () => open(at - 1);
    next.onclick = () => open(at + 1);
    close.onclick = () => box.close();
    box.addEventListener('click', (ev) => { if (ev.target === box) box.close(); });
    box.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowLeft') open(at - 1);
      if (ev.key === 'ArrowRight') open(at + 1);
    });
  }

  // 한 영상을 틀면 다른 영상은 멈춘다
  const films = [...document.querySelectorAll('video[controls]')];
  films.forEach((v) => v.addEventListener('play', () => films.forEach((o) => o !== v && o.pause())));
})();
