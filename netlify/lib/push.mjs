// إرسال إشعار إلى هاتف: التشفير (RFC 8291) وتوقيع الخادم (RFC 8292) بأدوات Node وحدها، بلا مكتبة خارجية
import { createCipheriv, createECDH, createHmac, createPrivateKey, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
const b64 = b => Buffer.from(b).toString('base64url'), un = s => Buffer.from(s, 'base64url');
const mac = (k, d) => createHmac('sha256', k).update(d).digest();
// خدمات الإشعارات المعروفة وحدها، فلا يُرسل الخادم إلى عنوان غيرها مهما كتب المتصفح
const HOSTS = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];
export const okEndpoint = v => { if (typeof v !== 'string' || v.length > 1000) return false; try { const u = new URL(v); return u.protocol === 'https:' && !u.port && !u.username && HOSTS.some(h => h.test(u.hostname)); } catch { return false; } };
export const okKey = (v, n) => typeof v === 'string' && /^[\w-]+$/.test(v) && un(v).length === n;
export const newKeys = () => { const j = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' }); return { x: j.x, y: j.y, d: j.d }; };
export const pubOf = k => b64(Buffer.concat([Buffer.from([4]), un(k.x), un(k.y)]));
export function encrypt(text, { p256dh, auth }, { priv, salt = randomBytes(16) } = {}) {
  const e = createECDH('prime256v1'); if (priv) e.setPrivateKey(priv); else e.generateKeys(); const me = e.getPublicKey(), ua = un(p256dh);
  const ikm = mac(mac(un(auth), e.computeSecret(ua)), Buffer.concat([Buffer.from('WebPush: info\0'), ua, me, Buffer.from([1])])), prk = mac(salt, ikm);
  const key = mac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01', 'latin1')).subarray(0, 16), iv = mac(prk, Buffer.from('Content-Encoding: nonce\0\x01', 'latin1')).subarray(0, 12);
  const c = createCipheriv('aes-128-gcm', key, iv), body = Buffer.concat([c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]), head = Buffer.alloc(21);
  salt.copy(head); head.writeUInt32BE(4096, 16); head[20] = me.length; return Buffer.concat([head, me, body]);
}
export function vapid(endpoint, keys, site, now = Date.now()) {
  const t = b64('{"typ":"JWT","alg":"ES256"}') + '.' + b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: site }));
  const k = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', ...keys }, format: 'jwk' }); return `vapid t=${t}.${b64(sign('sha256', Buffer.from(t), { key: k, dsaEncoding: 'ieee-p1363' }))}, k=${pubOf(keys)}`;
}
// ok: استلمته الخدمة. dead: الجهاز لم يعد موجودًا. وغير ذلك يُعاد
export async function send(s, data, keys, site, doFetch = fetch) {
  try { const r = await doFetch(s.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), headers: { authorization: vapid(s.endpoint, keys, site), 'content-type': 'application/octet-stream', 'content-encoding': 'aes128gcm', ttl: '86400', urgency: 'high' }, body: encrypt(JSON.stringify(data), s) });
    return r.status >= 200 && r.status < 300 ? 'ok' : r.status === 404 || r.status === 410 ? 'dead' : 'retry:' + r.status;
  } catch (e) { return 'retry:' + (e.name || 'net'); }
}
