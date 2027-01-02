// أسماء الأطراف: تُحفظ في متصفح هذا الجهاز فقط (localStorage)، سطر لكل اسم، أو في ملف يحفظه صاحبها. لا يوجد في هذا الملف أي اتصال.
(function (G) {
  const K = w => 'ehs-names:' + w, ROUNDS = 310000;
  let ok = true;
  const read = w => { try { return JSON.parse(localStorage.getItem(K(w)) || '{}'); } catch (e) { ok = false; return {}; } };
  const write = (w, o) => { try { localStorage.setItem(K(w), JSON.stringify(o)); return true; } catch (e) { ok = false; return false; } };
  const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function key(pw, salt, n) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  const parse = t => { try { const o = JSON.parse(t); return o && o.kind === 'nnh-names' ? o : null; } catch (e) { return null; } };
  G.NAMES = {
    get works() { try { localStorage.setItem('ehs-t', '1'); localStorage.removeItem('ehs-t'); return ok; } catch (e) { return false; } },
    get(w, id) { const v = read(w)[id] || []; return { acc: v[0] || '', vic: v[1] || '' }; },
    all: read,
    setMany(w, map) { const o = read(w); for (const [id, v] of Object.entries(map)) { const p = o[id] || ['', '']; const n = ['acc' in v ? v.acc : p[0], 'vic' in v ? v.vic : p[1]]; if (n[0] || n[1]) o[id] = n; else delete o[id]; } return write(w, o); },
    wipe(w) { try { localStorage.removeItem(K(w)); } catch (e) { } },
    async pack(w, pw) { const names = read(w), base = { kind: 'nnh-names', v: 1 }; if (!pw) return JSON.stringify(Object.assign(base, { names }));
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt, ROUNDS), new TextEncoder().encode(JSON.stringify(names)));
      return JSON.stringify(Object.assign(base, { rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(d) })); },
    peek(t) { const o = parse(t); return !o ? '' : o.data ? 'locked' : o.names ? 'open' : ''; },
    // يملأ الفارغ فقط، إلا إذا طُلب الاستبدال
    async unpack(w, t, pw, over) { const o = parse(t); let names = o.names;
      if (o.data) names = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(o.iv) }, await key(pw, un(o.salt), Math.min(+o.rounds || ROUNDS, 2e6)), un(o.data))));
      const all = read(w), r = { added: 0, changed: 0, kept: 0 };
      for (const [id, v] of Object.entries(names)) { if (!/^(\d{9}|N\d{8})$/.test(id) || !Array.isArray(v)) continue; const n = [0, 1].map(i => String(v[i] || '').split('\n').filter(x => x.trim()).slice(0, 60).map(x => x.slice(0, 200)).join('\n')), p = all[id] || ['', ''], add = [0, 1].some(i => n[i] && !p[i]), diff = [0, 1].some(i => n[i] && p[i] && n[i] !== p[i]);
        if (!add && !diff) continue; all[id] = [0, 1].map(i => over ? n[i] || p[i] : p[i] || n[i]); if (diff && over) r.changed++; else if (add) r.added++; if (diff && !over) r.kept++; }
      if (!write(w, all)) throw new Error('storage'); return r; }
  };
})(self);
