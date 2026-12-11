/* visitor.js — 방문자 입장 (공략 + 공격대 기록만 보기)
 *
 * 방문자 비밀번호는 코드에 없음. visitor-key.json(공개)에 「공격대 기록용 열쇠」가 방문자 비밀번호로 잠겨(AES-GCM, PBKDF2) 들어 있음.
 * - 방문자: 입장 화면에서 방문자 비밀번호 → 열쇠를 풀어 이 브라우저에만 저장 → 공략 + 회초리 「공격대」 탭만.
 * - 관리자: 공격대에 담으면 그 묶음의 전투 기록을 이 열쇠로 암호화해서 사이트의 squad/ 폴더에 올림 (열쇠가 없으면 방문자 비밀번호를 한 번 물어봄).
 * 비공개 기록 저장소(survival_diary_data)는 그대로 비공개. 공개되는 건 공격대에 담은 전투의 암호문뿐.
 * 계정 모드(auth.js 에 서버 주소가 있을 때): 열쇠는 계정 서버가 「공격대」를 볼 수 있는 사람에게만 같은 자리(jamkeon.visitorKey)에 넣어 줌.
 *   그때 on 은 꺼 두고(탭은 권한 표가 정함), 암호 풀기(has · readEnc)는 그대로 씀.
 *   공대별 열쇠(auth.js squadKeys): encryptWith · decryptWith · readEncWith 에 열쇠(base64)를 직접 넘겨 씀 (공용 열쇠는 주인 옮기기용으로만)
 */
(function () {
  'use strict';
  const KEY = 'jamkeon.visitorKey', FILE = 'visitor-key.json';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  let ck = null;
  async function cryptoKey() {
    if (ck) return ck; const raw = get(); if (!raw) throw new Error('방문자 열쇠 없음');
    return (ck = await crypto.subtle.importKey('raw', fromB64(raw), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']));
  }
  // 방문자 비밀번호로 열쇠 풀기 (맞으면 저장)
  async function unlock(pw) {
    const r = await fetch(FILE + '?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('방문자 입장이 아직 설정 안 됨');
    const j = await r.json();
    const base = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fromB64(j.salt), iterations: j.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let dk; try { dk = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(j.iv) }, k, fromB64(j.ct))); } catch (e) { throw new Error('비밀번호 틀림'); }
    localStorage.setItem(KEY, dk); ck = null; return true;
  }
  // 열쇠(base64) → AES 열쇠 (공대별 열쇠는 여러 개라 열쇠 글자마다 한 번만 만듦)
  const KC = new Map();
  function keyOf(raw) {
    if (raw == null) return cryptoKey();
    if (!KC.has(raw)) KC.set(raw, crypto.subtle.importKey('raw', fromB64(raw), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']));
    return KC.get(raw);
  }
  async function encryptWith(obj, raw) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(raw), enc.encode(JSON.stringify(obj))));
    return JSON.stringify({ v: 1, iv: toB64(iv), ct: toB64(ct) });
  }
  async function decryptWith(text, raw) {
    const j = JSON.parse(text);
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(j.iv) }, await keyOf(raw), fromB64(j.ct))));
  }
  const encrypt = obj => encryptWith(obj, null), decrypt = text => decryptWith(text, null);
  // 사이트에 올라간 암호문 그대로 (방금 올린 것도 보이게 저장소 최신본 먼저) · 없으면 null
  async function readRaw(path) {
    let t = null;
    try { if (window.JamAdmin && window.JamAdmin.read) t = await window.JamAdmin.read(path); } catch (e) {}
    if (t == null || typeof t !== 'string') { const r = await fetch(path + '?t=' + Date.now(), { cache: 'no-store' }); if (r.status === 404) return null; if (!r.ok) throw new Error('읽기 실패 (' + r.status + ')'); t = await r.text(); }
    return t;
  }
  async function readEncWith(path, raw) { const t = await readRaw(path); return t == null ? null : decryptWith(t, raw); }
  const readEnc = path => readEncWith(path, null);
  // 관리자: 열쇠가 없으면 방문자 비밀번호를 한 번 물어서 풀어 둠
  async function ensure() {
    if (get()) return true;
    let msg = '공격대 기록을 방문자에게 보여 주려면 방문자 비밀번호가 한 번 필요해 (이 브라우저에 기억)';
    for (let i = 0; i < 5; i++) {  // 틀려도 바로 다시 입력 (취소하면 그만 · 나중에 「방문자 공개」 버튼으로 다시)
      const pw = await JamUI.prompt(msg, '', { type: 'password', placeholder: '방문자 비밀번호', ok: '확인' });
      if (!pw) return false;
      try { await unlock(pw); return true; } catch (e) { msg = '❌ ' + e.message + ' · 다시 입력 (입장 화면에 치는 방문자 비밀번호 · 띄어쓰기 주의)'; }
    }
    return false;
  }
  const isAdmin = () => !!(window.JamAdmin && window.JamAdmin.on);
  window.JamVisitor = { get on() { return !!get() && !isAdmin() && !(window.JamAuth && window.JamAuth.active); }, has: () => !!get(), unlock, encrypt, decrypt, readEnc, encryptWith, decryptWith, readEncWith, readRaw, ensure, logout: () => { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); } };
})();
