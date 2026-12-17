const projects = [
  {"id": "hc", "name": "AI 샘플 1", "times": [391, 26, 32, 22, 32, 24]},
  {"id": "is", "name": "AI 샘플 2", "times": [159, 19, 20, 20, 19, 18]},
  {"id": "dk", "name": "AI 샘플 3", "times": [161, 20, 19, 18, 21, 27]},
  {"id": "ch", "name": "AI 샘플 4", "times": [168, 23, 21, 22, 30, 22]}
];
const titles = {
  hc: ['벽 속에 숨은 문', '주방 동선', '현관 중문', '안방 조명', '욕실 매립 선반'],
  is: ['현관 수납장', '주방 아일랜드', '보조 주방', '간살문', '욕실 수납'],
  dk: ['거실 조명', '복도 벽 마감', '주방 동선', '다용도실', '매입 선반'],
  ch: ['벽 몰딩', '상판 무늬', '드레스룸', '두 줄 조명', '발밑 조명']
};
const $ = id => document.getElementById(id);
const lite = new URLSearchParams(location.search).get('mode') === 'lite';
if (lite) {
  document.body.classList.add('lite');
  $('brand').textContent = '쇼픽';
  document.querySelector('link[rel="icon"]').href = '/app-shopick-icon-192.png';
  document.querySelectorAll('.reserve').forEach(a => a.href = '/customer.html?mode=lite');
}
document.title = $('brand').textContent + ' · AI+ 설명형 영상 샘플';
$('mail').href += '?subject=' + encodeURIComponent('[' + $('brand').textContent + '] AI+ 설명형 영상 제작 자료') +
  '&body=' + encodeURIComponent('업체명  \r\n촬영일  \r\n\r\n원하시는 정면 사진이나 로고 파일을 첨부해 주세요.');
const duration = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2,'0');
const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
const play = '<svg aria-hidden="true"><use href="#play"/></svg>';
const rail = $('shorts'), viewer = $('viewer'), movie = $('movie');
const mobile = matchMedia('(max-width:830px)');
let project, current = 0, touring = false;
function selectProject(p) {
  showProject(p);
  history.replaceState(null, '', '#' + p.id);
}
const switches = projects.map(p => {
  const b = document.createElement('button');
  b.innerHTML = '<img src="media/' + p.id + '-host.jpg?v=frame2" alt=""><span><b>' + p.name +
    '</b><small>롱폼 ' + duration(p.times[0]) + ' · 숏폼 5편</small></span>' + arrow +
    '<time>' + duration(p.times[0]) + '</time><i>' + play + '</i>';
  b.addEventListener('click', () => {
    selectProject(p);
    if (mobile.matches) watch(0, true);
  });
  $('shortProject').add(new Option(p.name + ' · 5편', p.id));
  $('sites').appendChild(b);
  return b;
});
function updateButtons() {
  switches.forEach((b,i) => {
    const p = projects[i];
    if (mobile.matches) {
      b.removeAttribute('aria-pressed');
      b.setAttribute('aria-haspopup','dialog');
      b.setAttribute('aria-label', p.name + ' 롱폼 재생 ' + duration(p.times[0]));
    } else {
      b.removeAttribute('aria-haspopup');
      b.removeAttribute('aria-label');
      b.setAttribute('aria-pressed',String(p === project));
    }
  });
}
mobile.addEventListener('change', updateButtons);
$('shortProject').addEventListener('change', e => selectProject(projects.find(p => p.id === e.target.value)));
function showProject(p) {
  project = p;
  updateButtons();
  $('shortProject').value = p.id;
  $('scene').src = 'media/' + p.id + '-hero.jpg';
  $('siteName').textContent = p.name;
  $('feature').setAttribute('aria-label',p.name + ' 롱폼 재생 ' + duration(p.times[0]));
  $('longTime').textContent = duration(p.times[0]);
  $('now').textContent = p.name + ' · 5편';
  rail.replaceChildren();
  titles[p.id].forEach((title,i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label',title + ' 숏폼 재생');
    b.innerHTML = '<img loading="lazy" src="media/' + p.id + '-' + (i+1) + '.jpg" alt=""><span class="film-title">' +
      title + '</span><span class="film-time">' + play + duration(p.times[i+1]) + '</span>';
    b.addEventListener('click', () => watch(i+1));
    rail.appendChild(b);
  });
  rail.scrollLeft = 0;
  updateRail();
}
const [left,right] = document.querySelectorAll('.scrolls button');
function updateRail() {
  left.disabled = rail.scrollLeft < 2;
  right.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
}
rail.addEventListener('scroll',updateRail,{passive:true});
window.addEventListener('resize',updateRail);
[left,right].forEach((b,i) => b.addEventListener('click', () => {
  rail.scrollBy({left:(i?1:-1)*(rail.firstChild.offsetWidth + 12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}));
function watch(n, browseProjects = false) {
  current = n;
  touring = browseProjects;
  const base = 'media/' + project.id + '-' + n;
  const name = project.name + ' · ' + (n ? titles[project.id][n - 1] : 'AI+ 설명형 롱폼');
  $('filmName').textContent = name;
  $('count').textContent = touring ? (projects.indexOf(project) + 1) + ' / ' + projects.length :
    n ? '숏폼 ' + n + ' / 5' : '롱폼 · ' + duration(project.times[0]);
  $('prev').innerHTML = '<svg class="back"><use href="#arrow"/></svg>' + (touring ? ' 이전 현장' : ' 이전');
  $('next').innerHTML = (touring ? '다음 현장 ' : '다음 ') + arrow;
  $('prev').disabled = !touring && n === 0;
  $('next').disabled = !touring && n === 5;
  $('error').hidden = true;
  viewer.classList.toggle('portrait',n > 0);
  movie.setAttribute('aria-label',name);
  movie.poster = base + '.jpg';
  $('direct').href = movie.src = base + '.mp4';
  if (!viewer.open) viewer.showModal();
  movie.play().catch(e => {
    if (viewer.open && e.name === 'NotSupportedError') $('error').hidden = false;
  });
}
movie.addEventListener('error', () => { if (viewer.open && movie.hasAttribute('src')) $('error').hidden = false; });
$('feature').addEventListener('click', () => watch(0));
$('dismiss').addEventListener('click', () => viewer.close());
function step(delta) {
  if (touring) {
    const i = (projects.indexOf(project) + delta + projects.length) % projects.length;
    selectProject(projects[i]);
    watch(0, true);
  } else if (current+delta >= 0 && current+delta <= 5) {
    watch(current+delta);
  }
}
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
viewer.addEventListener('click',e => { if (e.target===viewer) viewer.close(); });
viewer.addEventListener('close', () => {
  movie.pause();
  movie.removeAttribute('src');
  movie.load();
});
function restoreProject() {
  showProject(projects.find(p => '#' + p.id === location.hash) || projects[0]);
}
window.addEventListener('hashchange', () => {
  if (projects.some(p => '#' + p.id === location.hash)) restoreProject();
});
restoreProject();
