import {SEASON_END} from './live-target.js?v=20261201-wrap-up';

const numbers = new Intl.NumberFormat('ko-KR');
const kstDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'long', day: 'numeric',
});
const kstTime = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'long', day: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const stylesheet = '/assets/season-wrap-up.css?v=20261201-fireworks';

function celebrate(container) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bursts = [
    {x: '15%', y: '37%', color: '#eda92d', delay: 0, radius: 62},
    {x: '85%', y: '31%', color: '#f36f68', delay: 180, radius: 64},
    {x: '23%', y: '64%', color: '#4caa81', delay: 670, radius: 44},
    {x: '78%', y: '63%', color: '#db7bb8', delay: 820, radius: 47},
  ];
  container.replaceChildren(...bursts.map(({x, y, color, delay, radius}) => {
    const burst = document.createElement('div');
    burst.className = 'season-firework';
    burst.style.setProperty('--x', x);
    burst.style.setProperty('--y', y);
    burst.style.setProperty('--color', color);
    burst.style.setProperty('--delay', `${delay}ms`);
    burst.append(...Array.from({length: 16}, (_, index) => {
      const spark = document.createElement('i');
      const degrees = index * 360 / 16;
      const angle = degrees * Math.PI / 180;
      const distance = radius * (index % 2 ? .7 : 1);
      spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      spark.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
      spark.style.setProperty('--angle', `${degrees}deg`);
      return spark;
    }));
    return burst;
  }));
  setTimeout(() => container.replaceChildren(), 2300);
}

export function setupSeasonWrapUp(onEnd) {
  // Also load the stylesheet when a revalidated script runs under the previous HTML.
  if (!document.querySelector(`link[href="${stylesheet}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheet;
    document.head.append(link);
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'season-wrap-up';
  dialog.setAttribute('aria-labelledby', 'season-title');
  dialog.innerHTML = `
    <div class="season-hero">
      <div class="season-fireworks" aria-hidden="true"></div>
      <p class="season-kicker">2026 띵귤 TOP 70</p>
      <h2 id="season-title" tabindex="-1" autofocus>고생하셨습니다!</h2>
      <p>두 달 동안 정말 고생 많았습니다</p>
    </div>
    <section class="season-rank-section" aria-labelledby="season-rank-title">
      <h3 id="season-rank-title">마무리 예상 순위</h3>
      <p class="season-source" id="season-rank-source" aria-live="polite">순위 확인 중</p>
      <dl id="season-ranks" class="season-ranks" hidden></dl>
    </section>
    <section class="season-archive" aria-labelledby="season-archive-title">
      <h3 id="season-archive-title">함께 쌓은 기록</h3>
      <p class="season-source" id="season-archive-period" aria-live="polite">기록 확인 중</p>
      <dl class="season-stats" id="season-stats" hidden>
        <div><dt>저장된 관측</dt><dd id="season-observations"></dd></div>
        <div><dt>관측한 날짜</dt><dd id="season-days"></dd></div>
        <div><dt>보정 반영 유저 변화</dt><dd id="season-growth"></dd></div>
      </dl>
    </section>
    <form method="dialog" class="season-actions">
      <a href="/ranking">전체 순위 보기</a>
      <button>닫기</button>
    </form>`;

  const reopen = document.createElement('button');
  reopen.type = 'button';
  reopen.id = 'season-reopen';
  reopen.textContent = '마무리 다시 보기';
  reopen.hidden = true;
  document.getElementById('status').after(reopen);
  document.body.append(dialog);

  const ranks = /** @type {HTMLElement} */ (dialog.querySelector('#season-ranks'));
  const rankSource = dialog.querySelector('#season-rank-source');
  const archive = dialog.querySelector('#season-archive-period');
  const stats = /** @type {HTMLElement} */ (dialog.querySelector('#season-stats'));
  let ended = false;
  let timer = 0;
  let observedAt;
  let archiveKey;

  async function loadArchive() {
    const key = observedAt || '20261201';
    if (archiveKey === key) return;
    archiveKey = key;
    try {
      const response = await fetch(`/assets/data/season-summary.json?v=${encodeURIComponent(key)}`, {cache: 'no-store'});
      if (!response.ok) throw new Error('Missing season summary');
      const data = await response.json();
      if (archiveKey !== key) return;
      archive.textContent = `첫 관측 ${kstDate.format(new Date(data.firstAt))} · 마지막 관측 ${kstDate.format(new Date(data.lastAt))}`;
      dialog.querySelector('#season-observations').textContent = `${numbers.format(data.observationCount)}회`;
      dialog.querySelector('#season-days').textContent = `${numbers.format(data.observedDays)}일`;
      const change = data.lastUsers - data.firstUsers;
      dialog.querySelector('#season-growth').textContent = `${change > 0 ? '+' : ''}${numbers.format(change)}명`;
      stats.hidden = false;
    } catch {
      if (archiveKey !== key) return;
      archiveKey = undefined;
      archive.textContent = stats.hidden ? '기록 요약을 불러오지 못했습니다.' : archive.textContent;
    }
  }

  function show(animate = false) {
    if (dialog.open) return;
    dialog.showModal();
    if (animate) celebrate(dialog.querySelector('.season-fireworks'));
    loadArchive();
  }

  function checkEnd() {
    if (ended) return;
    clearTimeout(timer);
    const wait = SEASON_END - Date.now();
    if (wait > 0) {
      timer = window.setTimeout(checkEnd, Math.min(wait, 2_147_483_647));
      return;
    }
    ended = true;
    reopen.hidden = false;
    show(true);
    onEnd();
  }

  reopen.addEventListener('click', () => show());
  dialog.addEventListener('close', () => reopen.focus());
  window.addEventListener('pageshow', checkEnd);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkEnd();
  });
  checkEnd();

  return {
    update(time, models) {
      observedAt = time;
      ranks.replaceChildren(...models.filter(({key}) => key !== 'percentile').map(({label, rank}) => {
        const group = document.createElement('div');
        const name = document.createElement('dt');
        const value = document.createElement('dd');
        name.textContent = label;
        value.textContent = rank;
        group.append(name, value);
        return group;
      }));
      rankSource.textContent = `${kstTime.format(new Date(time))} KST 관측 · 비공식`;
      ranks.hidden = false;
      if (dialog.open) loadArchive();
    },
    unavailable() {
      if (ranks.hidden) rankSource.textContent = '순위를 불러오지 못했습니다.';
    },
  };
}
