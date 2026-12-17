// 두 브랜드의 홍보 화면만 담당한다. 촬영 접수와 입금 계산에는 관여하지 않는다.
(() => {
  const lite = new URLSearchParams(location.search).get('mode') === 'lite';
  const passURL = '/ai-video/' + (lite ? '?mode=lite' : '') + '#pass';
  const inquiry = document.getElementById('pass-inquiry');
  if (inquiry) {
    const to = document.getElementById('mail').href.split('?')[0];
    const subject = '[' + (lite ? '쇼픽' : '인로그') + '] AI+ 설명형 영상 10회권 문의';
    inquiry.href = to + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent('AI+ 설명형 영상 10회권 이벤트를 문의합니다.\r\n업체명  \r\n문의 내용  ');
  }
  document.querySelectorAll('a.pass-offer').forEach(a => a.href = passURL);

  const video = document.querySelector('#movie, #copt3dVideo');
  if (!video) return;
  const dialog = video.closest('dialog');
  const gallery = video.id === 'movie';
  const title = dialog.querySelector(gallery ? '#filmName' : '#guideTitle');
  const early = document.createElement('a');
  early.className = 'pass-cue';
  early.innerHTML = '<b>10회권</b><span>현장마다 숏폼 5편 무료</span><i>↗</i>';
  early.hidden = true;
  title.after(early);
  const end = document.createElement('div');
  end.className = 'pass-end';
  end.hidden = true;
  end.innerHTML = '<span>AI+ 영상 10회권 이벤트</span>' +
    '<strong>현장마다 숏폼 5편 무료</strong>' +
    '<div><s>150만 원</s> → <b>100만 원</b> <em>33% 할인</em></div>' +
    '<div class="pass-actions"><a>혜택 보기 ↗</a><button type="button">다시 보기</button></div>';
  video.after(end);
  for (const link of [early, end.querySelector('a')]) {
    if (!gallery) {
      link.href = passURL;
      link.target = '_blank';
      link.rel = 'noopener';
      link.addEventListener('click', () => video.pause());
    } else {
      link.href = '#pass';
      link.addEventListener('click', e => {
        e.preventDefault();
        dialog.close();
        if (location.hash !== '#pass') history.replaceState(null,'','#pass');
        document.getElementById('pass').scrollIntoView({block:'center'});
        inquiry.focus({preventScroll:true});
      });
    }
  }
  end.querySelector('button').addEventListener('click', () => {
    video.currentTime = 0;
    video.play().catch(() => {});
  });
  function update() {
    const eligible = dialog.open && video.hasAttribute('src') && !video.error &&
      (gallery || /^\/ai-video\/intro(-shopick)?\.mp4$/.test(video.getAttribute('src')));
    early.hidden = !(eligible && !video.ended && video.currentTime >= 3 && video.currentTime < 7);
    end.hidden = !(eligible && video.ended);
  }
  for (const evt of ['loadstart','timeupdate','seeked','play','ended','emptied','error']) {
    video.addEventListener(evt,update);
  }
  dialog.addEventListener('close',update);
})();
