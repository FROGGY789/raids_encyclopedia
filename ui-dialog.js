/* ui-dialog.js — 브라우저 기본 알림창(alert · confirm · prompt) 대신 화면 가운데 뜨는 글라스 창
 *   JamUI.alert(글)            → Promise
 *   JamUI.confirm(글, {ok, cancel, danger}) → Promise<true|false>
 *   JamUI.prompt(글, 기본값, {ok, placeholder}) → Promise<문자열|null>
 * window.alert 는 이 창으로 바꿔 둠 (기다리지 않음). confirm·prompt 는 await JamUI.… 로 씀 */
/* 브라우저 저장 공간이 꽉 차서 체크 · 설정을 못 적을 때: 다시 계산하면 되는 임시 보관을 큰 것부터 하나씩 비우고 다시 적음 (맨 먼저 받는 파일이라 여기 둠)
 *   내가 적은 것(체크 · 설정 · 기록)은 안 지움 · 임시 보관끼리는 서로 밀어내지 않음 · 목록은 act-live.js 의 LS_CACHE 와 같게 */
(function () {
  try {
    const raw = Storage.prototype.setItem; if (raw.jam) return;
    const CACHE = [/^jamkeon\.act\.cmp\d*$/, /^jamkeon\.act\.scores$/, /^jamkeon\.review\.scores[1-3]?$/, /^jamkeon\.fb\.d1$/, /^jamkeon\.actGeo\.v\d+$/, /^jamkeon\.mechStat\.v\d+$/, /^jamkeon\.unkAb$/], isC = k => CACHE.some(r => r.test(k));
    const set = function (k, v) {
      try { return raw.call(this, k, v); } catch (e) {
        if (this !== window.localStorage || isC(String(k))) throw e;
        const L = Object.keys(this).filter(isC).sort((x, y) => (this.getItem(y) || '').length - (this.getItem(x) || '').length);
        for (const c of L) { this.removeItem(c); try { return raw.call(this, k, v); } catch (e2) {} }
        throw e;
      }
    };
    set.jam = 1; Storage.prototype.setItem = set;
  } catch (e) {}
})();
(function () {
  if (window.JamUI) return;
  const css = `
.jui-bg{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(12,16,30,.32);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);opacity:0;transition:opacity .22s ease}
.jui-bg.on{opacity:1}
.jui{width:min(420px,100%);box-sizing:border-box;padding:26px 24px 20px;border-radius:26px;text-align:center;color:#16151a;font:15px/1.6 "Pretendard Variable",Pretendard,system-ui,sans-serif;
  background:linear-gradient(150deg,rgba(255,255,255,.88),rgba(255,255,255,.66));border:1px solid rgba(255,255,255,.9);-webkit-backdrop-filter:blur(22px) saturate(1.7);backdrop-filter:blur(22px) saturate(1.7);
  box-shadow:0 30px 70px -28px rgba(20,20,60,.55),inset 0 1px 0 #fff;transform:translateY(10px) scale(.96);transition:transform .32s cubic-bezier(.2,1.3,.4,1)}
.jui-bg.on .jui{transform:none}
.jui .ic{width:46px;height:46px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;font-size:22px;background:linear-gradient(140deg,#b9a6ff,#7b68d6);color:#fff;box-shadow:0 10px 22px -10px rgba(90,60,200,.7)}
.jui .ic.warn{background:linear-gradient(140deg,#ff9fb0,#e0435f);box-shadow:0 10px 22px -10px rgba(220,50,80,.7)}
.jui .ic.ok{background:linear-gradient(140deg,#8fe0b0,#2e9e55)}
.jui p{margin:0;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;font-weight:600}
.jui input{display:block;width:100%;box-sizing:border-box;margin:14px 0 0;padding:11px 14px;border-radius:14px;border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.85);font:inherit;color:inherit;outline:none;text-align:center}
.jui input:focus{border-color:#7b68d6;box-shadow:0 0 0 3px rgba(123,104,214,.25)}
.jui .bt{display:flex;gap:10px;justify-content:center;margin-top:20px}
.jui button{all:unset;cursor:pointer;min-width:96px;padding:10.5px 18px 9.5px;border-radius:999px;font-weight:800;font-size:14px;text-align:center;transition:transform .12s,box-shadow .2s,background .2s}
.jui button:active{transform:scale(.96)}
.jui button.no{background:rgba(0,0,0,.06);color:#3a3846}.jui button.no:hover{background:rgba(0,0,0,.1)}
.jui button.yes{background:linear-gradient(140deg,#8f7be8,#6b4fd0);color:#fff;box-shadow:0 10px 22px -12px rgba(90,60,200,.8)}
.jui button.yes.danger{background:linear-gradient(140deg,#ff7b93,#d6113f);box-shadow:0 10px 22px -12px rgba(210,20,60,.8)}
.jui button:focus-visible{outline:2px solid #7b68d6;outline-offset:3px}
@media(prefers-color-scheme:dark){.jui{color:#eef;background:linear-gradient(150deg,rgba(40,42,58,.9),rgba(28,30,44,.78));border-color:rgba(255,255,255,.12);box-shadow:0 30px 70px -28px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.08)}
  .jui input{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.14)}.jui button.no{background:rgba(255,255,255,.1);color:#dde}}
@media(prefers-reduced-motion:reduce){.jui-bg,.jui{transition:none}}`;
  let styled = false, chain = Promise.resolve();
  const addCss = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); };
  function show(kind, msg, def, o) {
    o = o || {};
    // 창이 여러 개 겹치면 하나씩 차례로
    const run = () => new Promise(res => {
      addCss();
      const prevFocus = document.activeElement;
      const bg = document.createElement('div'); bg.className = 'jui-bg'; bg.setAttribute('role', kind === 'alert' ? 'alertdialog' : 'dialog'); bg.setAttribute('aria-modal', 'true');
      const danger = o.danger || (kind === 'confirm' && /지울|삭제|빼기|뺄까|버리|비울|로그아웃|되돌/.test(msg));
      const icon = kind === 'prompt' ? '✎' : kind === 'alert' ? (/실패|못|안 됨|없음/.test(msg) ? '!' : 'i') : (danger ? '!' : '?');
      bg.innerHTML = `<div class="jui"><div class="ic${danger || icon === '!' ? ' warn' : ''}">${icon}</div><p></p>${kind === 'prompt' ? '<input type="text" autocomplete="off">' : ''}
        <div class="bt">${kind === 'alert' ? '' : `<button type="button" class="no">${o.cancel || '취소'}</button>`}<button type="button" class="yes${danger ? ' danger' : ''}">${o.ok || '확인'}</button></div></div>`;
      bg.querySelector('p').textContent = String(msg == null ? '' : msg);
      const inp = bg.querySelector('input'); if (inp) { inp.value = def == null ? '' : String(def); if (o.placeholder) inp.placeholder = o.placeholder; if (o.type) inp.type = o.type; }
      // 다른 창(dialog 맨 위 층) 위에도 보이게: 열려 있는 dialog 안에 붙임
      const top = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
      top.appendChild(bg);
      requestAnimationFrame(() => bg.classList.add('on'));
      const done = v => { bg.classList.remove('on'); document.removeEventListener('keydown', key, true); setTimeout(() => bg.remove(), 220); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch (e) {} res(v); };
      const yes = () => done(kind === 'prompt' ? inp.value : kind === 'confirm' ? true : undefined), no = () => done(kind === 'prompt' ? null : kind === 'confirm' ? false : undefined);
      const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); no(); } else if (e.key === 'Enter' && (kind !== 'confirm' || document.activeElement === bg.querySelector('.yes') || inp)) { e.preventDefault(); e.stopPropagation(); yes(); } };
      document.addEventListener('keydown', key, true);
      bg.querySelector('.yes').addEventListener('click', yes);
      const nb = bg.querySelector('.no'); if (nb) nb.addEventListener('click', no);
      bg.addEventListener('click', e => { if (e.target === bg) no(); });
      setTimeout(() => (inp || bg.querySelector(danger ? '.no' : '.yes')).focus(), 30);
    });
    const p = chain.then(run); chain = p.catch(() => {}); return p;
  }
  window.JamUI = {
    alert: (m, o) => show('alert', m, null, o),
    confirm: (m, o) => show('confirm', m, null, o),
    prompt: (m, d, o) => show('prompt', m, d, o)
  };
  window.alert = m => { window.JamUI.alert(m); };
})();
