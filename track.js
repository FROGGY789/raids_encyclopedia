/* track.js — 사이트 방문 통계 (GoatCounter, 무료 · 쿠키 없음 · 개인 식별 안 함)
 * analytics.json 의 goatcounter 에 사이트 코드가 있을 때만 동작. 비어 있으면 아무것도 안 함.
 * 세는 것: 첫 화면, 입구 메뉴 이동(공략일지 · 전략게시판 · 리뷰), 레이드 열기.
 * 이 브라우저를 집계에서 빼려면 통계 페이지(stats.html)에서 「내 방문은 빼기」. */
(function () {
  'use strict';
  let off = false; try { off = localStorage.getItem('jamkeon.noTrack') === '1'; } catch (e) {}
  if (off || /^(localhost|127\.|local\.test)/.test(location.hostname)) return;
  const base = location.pathname.replace(/[^/]*$/, ''), page = location.pathname.slice(base.length).replace(/\.html$/, '') || 'index';
  const q = [], send = (path, title) => { const g = window.goatcounter; if (g && g.count) g.count({ path, title }); else q.push({ path, title }); };
  window.JamTrack = send;
  // 입구 메뉴 이동 · 레이드 열기
  addEventListener('jam:page', e => { const k = e.detail && e.detail.k; if (k && k !== 'hub') send('/' + page + '/' + k, k); });
  addEventListener('jam:view', e => { const id = e.detail && e.detail.id; if (!id) return;
    const r = (window.JAM_RAIDS || []).find(x => x.id === id); send('/raid/' + id, r ? r.name : id); });
  fetch(base + 'analytics.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(c => {
    const code = String(c.goatcounter || '').trim().toLowerCase();
    if (!/^[a-z0-9-]{2,50}$/.test(code)) return;
    window.goatcounter = { no_onload: true };
    const s = document.createElement('script');
    s.async = true; s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = 'https://' + code + '.goatcounter.com/count';
    s.onload = () => { send('/' + page, document.title); q.splice(0).forEach(x => window.goatcounter.count(x)); };
    document.head.appendChild(s);
  }).catch(() => {});
})();
