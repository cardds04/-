(() => {
  const lite = new URLSearchParams(location.search).get('mode') === 'lite';
  if (lite) document.querySelectorAll('[data-ai-gallery]').forEach(a => a.href = '/ai-video/?mode=lite');
  const root = document.getElementById('shootPromos');
  const slides = [...root.querySelectorAll('.shoot-promo')];
  const tabs = [...root.querySelectorAll('[aria-pressed]')];
  const pause = root.querySelector('#promoPause');
  let index = 0, timer, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cycle() {
    clearTimeout(timer);
    pause.textContent = paused ? '▶' : 'Ⅱ';
    pause.setAttribute('aria-label', paused ? '배너 자동 전환 시작' : '배너 자동 전환 멈추기');
    if (!document.hidden && !paused && !slides.includes(document.activeElement)) {
      timer = setTimeout(() => show((index + 1) % slides.length), 5200);
    }
  }
  function show(next) {
    index = next;
    slides.forEach((a,i) => {
      a.classList.toggle('current', i === index);
      a.tabIndex = i === index ? 0 : -1;
      a.setAttribute('aria-hidden', String(i !== index));
      tabs[i].setAttribute('aria-pressed', String(i === index));
    });
    cycle();
  }
  tabs.forEach((tab, i) => tab.addEventListener('click', () => show(i)));
  pause.addEventListener('click', () => { paused = !paused; cycle(); });
  root.addEventListener('focusin', cycle);
  root.addEventListener('focusout', () => setTimeout(cycle, 0));
  document.addEventListener('visibilitychange', cycle);
  cycle();
})();
