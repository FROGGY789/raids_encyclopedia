/* 연말 앨범 캐롤 — 저작권이 끝난 옛 캐롤을 오르골 소리로 직접 연주 (소리 파일 없음)
 * window.JamCarol.mount(상자) → 오른쪽 아래 소리 조절 · 되돌림 값 = 끄기
 * 악보: "음:박" · 마디마다 | · 화음은 마디마다 하나(또는 둘 "C/F") */
(function () {
  'use strict';
  const JB = 'B4:1 B4:1 B4:2|B4:1 B4:1 B4:2|B4:1 D5:1 G4:1.5 A4:.5|B4:4|C5:1 C5:1 C5:1.5 C5:.5|C5:1 B4:1 B4:1 B4:.5 B4:.5|';
  const DH = 'C5:1.5 Bb4:.5 A4:1 G4:1|F4:1 G4:1 A4:1 F4:1|G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5|F4:1 E4:1 F4:2|';
  const OT = 'F4:.75 F4:.25 F4:1.5 G4:.5|A4:.75 A4:.25 A4:1.5 A4:.5|G4:.5 A4:.5 Bb4:1 E4:1|';
  const SONGS = [
    { t: '징글벨', bpm: 132, m: 4,
      n: 'D4:1 B4:1 A4:1 G4:1|D4:3 D4:.5 D4:.5|D4:1 B4:1 A4:1 G4:1|E4:4|E4:1 C5:1 B4:1 A4:1|F#4:4|D5:1 D5:1 C5:1 A4:1|B4:4|D4:1 B4:1 A4:1 G4:1|D4:4|D4:1 B4:1 A4:1 G4:1|E4:3 E4:1|E4:1 C5:1 B4:1 A4:1|D5:1 D5:1 D5:1 D5:1|E5:1 D5:1 C5:1 A4:1|G4:2 D5:2|' + JB + 'B4:1 A4:1 A4:1 B4:1|A4:2 D5:2|' + JB + 'D5:1 D5:1 C5:1 A4:1|G4:4',
      c: 'G G G C Am D D G G G G C Am D D G G G G G C G A D G G G G C G D G' },
    { t: '고요한 밤 거룩한 밤', bpm: 84, m: 3,
      n: 'G4:1.5 A4:.5 G4:1|E4:3|G4:1.5 A4:.5 G4:1|E4:3|D5:2 D5:1|B4:3|C5:2 C5:1|G4:3|A4:2 A4:1|C5:1.5 B4:.5 A4:1|G4:1.5 A4:.5 G4:1|E4:3|A4:2 A4:1|C5:1.5 B4:.5 A4:1|G4:1.5 A4:.5 G4:1|E4:3|D5:2 D5:1|F5:1.5 D5:.5 B4:1|C5:3|E5:3|C5:1 G4:1 E4:1|G4:1.5 F4:.5 D4:1|C4:3|C4:3',
      c: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
    { t: '기쁘다 우리 집 꾸미세', bpm: 126, m: 4,
      n: DH + DH + 'G4:1.5 A4:.5 Bb4:1 G4:1|A4:1.5 Bb4:.5 C5:1 G4:1|A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1|E5:1 D5:1 C5:2|C5:1.5 Bb4:.5 A4:1 G4:1|F4:1 G4:1 A4:1 F4:1|D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5|A4:1 G4:1 F4:2',
      c: 'F F C/F C/F F F C/F C/F C F F/G G/C F F Bb/F C/F' },
    { t: '소나무야', bpm: 96, m: 3, up: 'C4:1',
      n: OT + 'G4:1 F4:1 C4:1|' + OT + 'G4:1 F4:1 C5:1|C5:.5 A4:.5 D5:1.5 C5:.5|C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5|Bb4:.5 G4:.5 C5:1.5 Bb4:.5|Bb4:.5 A4:.5 A4:1 C4:1|' + OT + 'G4:1 F4:2',
      c: 'F F Gm/C C/F F F Gm/C C/F F Gm C F F F Gm/C C/F' },
    { t: '즐거운 성탄을 빌어요', bpm: 150, m: 3, up: 'D4:1',
      n: 'G4:1 G4:.5 A4:.5 G4:.5 F#4:.5|E4:1 E4:1 E4:1|A4:1 A4:.5 B4:.5 A4:.5 G4:.5|F#4:1 D4:1 D4:1|B4:1 B4:.5 C5:.5 B4:.5 A4:.5|G4:1 E4:1 D4:.5 D4:.5|E4:1 A4:1 F#4:1|G4:2 D4:1|G4:1 G4:1 G4:1|F#4:2 F#4:1|G4:1 F#4:1 E4:1|D4:2 A4:1|B4:1 A4:.5 A4:.5 G4:.5 G4:.5|D5:1 D4:1 D4:.5 D4:.5|E4:1 A4:1 F#4:1|G4:3',
      c: 'G C A D B Em Am/D G G D A D G G Am/D G' }
  ];
  const ST = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return ST[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const chord = s => { const m = /^([A-G])(b|#)?(m)?$/.exec(s), r = ST[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0); return [r, r + (m[3] ? 3 : 4), r + 7]; };
  // 한 곡 → 울릴 것 목록 [시각(초), 종류, 음, 길이(초), 세기]
  function score(s) {
    const q = 60 / s.bpm, E = []; let b = 0; const line = (x, at) => { let t = at; for (const k of x.trim().split(/\s+/)) { const [n, d] = k.split(':'); E.push([t * q, 'mel', midi(n) + 12, +d * q, (t - at) % s.m === 0 ? 1 : .82]); t += +d; } return t - at; };
    if (s.up) b += line(s.up, 0);
    const N = s.n.split('|'), C = s.c.split(' ');
    N.forEach((x, i) => {
      line(x, b); const cs = C[i].split('/'), cut = s.m === 4 ? 2 : cs.length > 1 ? 2 : 3;
      for (let k = 0; k < s.m; k++) {
        const c = chord(cs[cs.length > 1 && k >= cut ? 1 : 0]), lo = 48 + (c[0] % 12), P = [c[0], c[1], c[2], c[1]].map((v, j) => 60 + ((v % 12) + 12) % 12 - (j === 0 && c[0] % 12 > 6 ? 12 : 0));
        if (k === 0 || (cs.length > 1 && k === cut) || (s.m === 4 && k === 2)) E.push([(b + k) * q, 'bass', lo - (lo > 54 ? 12 : 0), q * 1.9, .8]);
        E.push([(b + k) * q, 'arp', P[(k * 2) % 4], q, .6], [(b + k + .5) * q, 'arp', P[(k * 2 + 1) % 4], q, .42]);
        if (s.bpm > 110) E.push([(b + k) * q, 'bell', 0, .1, k % 2 ? .5 : 1]);
      } b += s.m;
    });
    return { E: E.sort((x, y) => x[0] - y[0]), len: b * q + 2.6 };
  }
  function rig(ac, out) {
    const mix = ac.createGain(), wet = ac.createGain(), cv = ac.createConvolver(), n = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * .32; d[i] = lp * Math.pow(1 - i / n, 3.2); } }
    cv.buffer = ir; wet.gain.value = .3; mix.gain.value = .5; mix.connect(out); mix.connect(cv); cv.connect(wet); wet.connect(out);
    const nb = ac.createBuffer(1, Math.floor(ac.sampleRate * .16), ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const tone = (t, f, v, dec, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + dec); o.connect(g); o.start(t); o.stop(t + dec + .02); return g; };
    return (t, [, k, n, d, v]) => {
      if (k === 'mel') { const f = hz(n), L = Math.max(1.3, d + 1.1); tone(t, f, .34 * v, L).connect(mix); tone(t, f * 2, .085 * v, L * .55).connect(mix); tone(t, f * 5.42, .035 * v, .16).connect(mix); }
      else if (k === 'arp') { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.connect(mix); tone(t, hz(n), .13 * v, 1.1, 'triangle').connect(lp); }
      else if (k === 'bass') tone(t, hz(n), .17 * v, Math.max(1.2, d), 'triangle').connect(mix);
      else { const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = 7600; bp.Q.value = 3.2; g.gain.setValueAtTime(.05 * v, t); g.gain.exponentialRampToValueAtTime(.0004, t + .13); s.connect(bp); bp.connect(g); g.connect(mix); s.start(t); }
    };
  }
  const KEY = 'jamkeon.alsnd', read = () => { try { const j = JSON.parse(localStorage.getItem(KEY)) || {}; return { v: j.v >= 0 && j.v <= 1 ? j.v : .4, off: !!j.off }; } catch (e) { return { v: .4, off: false }; } };
  const CSS = `
.jal .a-snd{position:fixed;right:18px;bottom:var(--sb,18px);z-index:60;display:flex;align-items:center;gap:12px;height:44px;box-sizing:border-box;padding:0 16px 0 8px;background:#ece8dc;color:#2a2c2b;box-shadow:0 2px 9px rgba(0,0,0,.5);transform:rotate(-.6deg);font-family:"Pretendard Variable",Pretendard,sans-serif;font-size:13px;line-height:44px;white-space:nowrap;user-select:none}
.jal .a-snd button{display:inline-flex;align-items:center;justify-content:center;height:30px;border:0;background:none;color:inherit;cursor:pointer;padding:0;font:inherit;line-height:30px}
.jal .a-snd .pl{width:30px}.jal .a-snd .pl svg{width:21px;height:21px}.jal .a-snd button:hover{color:#22508a}.jal .a-snd button:focus-visible,.jal .a-snd input:focus-visible{outline:2px dashed #22508a;outline-offset:2px}
.jal .a-snd .nm{font-weight:600;max-width:150px;overflow:hidden;text-overflow:ellipsis;transform:translateY(.6px)}.jal .a-snd.off .nm{color:#7b7a71}
.jal .a-snd input{-webkit-appearance:none;appearance:none;width:92px;height:22px;margin:0;background:linear-gradient(#a33b32,#a33b32) 0 50%/var(--p,40%) 3px no-repeat,linear-gradient(#b9b5a7,#b9b5a7) 0 50%/100% 2px no-repeat;cursor:pointer}
.jal .a-snd input::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#a33b32;border:0}.jal .a-snd input::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:#a33b32;border:0}
@media(max-width:760px){.jal .a-snd{right:12px;padding-right:12px}.jal .a-snd .nm,.jal .a-snd .nx{display:none}.jal .a-snd input{width:78px}}`;
  const ICON = off => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.6l4.9 4V5.5l-4.9 4z"/>${off ? '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>' : '<path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/>'}</svg>`;
  function mount(host) {
    if (!document.getElementById('jal-snd-css')) { const c = document.createElement('style'); c.id = 'jal-snd-css'; c.textContent = CSS; document.head.appendChild(c); }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return () => {};
    let P = read(), ac = null, vol = null, hit = null, S = null, at = 0, i = 0, si = 0, tm = 0, dead = false;
    const el = document.createElement('div'); el.className = 'a-snd'; el.innerHTML = '<button type="button" class="pl"></button><input type="range" min="0" max="100" step="1" aria-label="캐롤 소리 크기"><span class="nm"></span><button type="button" class="nx" aria-label="다음 곡" title="다음 곡"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5 5l10 7-10 7zM17 5h2.6v14H17z"/></svg></button>'; host.appendChild(el);
    if ([...document.querySelectorAll('.adm-fab:not(.adm-stats)')].some(x => x.offsetWidth)) el.style.setProperty('--sb', '60px'); // 관리자 단추 위로
    const pl = el.querySelector('.pl'), rg = el.querySelector('input'), nm = el.querySelector('.nm');
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
    const paint = () => { const m = P.off || !P.v; el.classList.toggle('off', m); pl.innerHTML = ICON(m); pl.setAttribute('aria-label', m ? '캐롤 켜기' : '캐롤 끄기'); rg.value = Math.round(P.v * 100); rg.style.setProperty('--p', P.v * 100 + '%'); nm.textContent = m ? '캐롤 꺼짐' : SONGS[si].t; };
    const level = (sec = .12) => { if (!vol) return; const t = ac.currentTime; vol.gain.cancelScheduledValues(t); vol.gain.setTargetAtTime(P.off ? 0 : P.v * P.v * 1.5, t, sec); };
    const tick = () => { if (!S || ac.state !== 'running') return; while (i < S.E.length && at + S.E[i][0] < ac.currentTime + .35) { const e = S.E[i++], t = at + e[0]; if (t > ac.currentTime - .03) hit(Math.max(t, ac.currentTime), e); } if (ac.currentTime > at + S.len) song((si + 1) % SONGS.length); };
    const song = k => { si = k; S = score(SONGS[k]); i = 0; at = ac.currentTime + .25; paint(); };
    const start = () => { if (dead || P.off) return; if (!ac) { ac = new AC(); vol = ac.createGain(); vol.gain.value = 0; vol.connect(ac.destination); hit = rig(ac, vol); song(si); tm = setInterval(tick, 90); } if (ac.state === 'suspended' && !document.hidden) ac.resume().then(() => { if (!dead) level(.7); }).catch(() => {}); else level(.7); };
    const nudge = () => { if (!P.off && (!ac || ac.state === 'suspended')) start(); }; // 브라우저가 첫 누름 전에는 소리를 막음
    const vis = () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (!P.off) ac.resume(); };
    pl.addEventListener('click', () => { P.off = !(P.off || !P.v); if (!P.off && !P.v) P.v = .4; keep(); paint(); if (P.off) level(.05); else start(); });
    rg.addEventListener('input', () => { P.v = +rg.value / 100; P.off = !P.v; paint(); if (P.off) level(.05); else start(); }); rg.addEventListener('change', keep);
    el.querySelector('.nx').addEventListener('click', () => { if (P.off) { P.off = false; keep(); } if (!ac) { si = (si + 1) % SONGS.length; return start(); } vol.gain.cancelScheduledValues(ac.currentTime); vol.gain.setTargetAtTime(0, ac.currentTime, .06); setTimeout(() => { if (!dead) { song((si + 1) % SONGS.length); start(); } }, 260); });
    addEventListener('pointerdown', nudge, true); addEventListener('keydown', nudge, true); document.addEventListener('visibilitychange', vis);
    paint(); start(); el._s = () => ({ state: ac && ac.state, song: si, g: vol && vol.gain.value, i });
    return () => { dead = true; clearInterval(tm); removeEventListener('pointerdown', nudge, true); removeEventListener('keydown', nudge, true); document.removeEventListener('visibilitychange', vis); el.remove(); if (ac) { const a = ac; try { vol.gain.setTargetAtTime(0, a.currentTime, .08); } catch (e) {} setTimeout(() => a.close().catch(() => {}), 450); } };
  }
  window.JamCarol = { mount, _score: score, _songs: SONGS, _rig: rig };
})();
