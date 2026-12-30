// Run "node lock.mjs" after changing messages.js or password.txt. It writes locked.js,
// the encrypted copy that goes online. Never upload messages.js or password.txt.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';
const here = f => new URL(f, import.meta.url);
if (!existsSync(here('password.txt'))) throw new Error('Put your password on one line in password.txt first');
const word = readFileSync(here('password.txt'), 'utf8').normalize('NFKC').trim().toLowerCase();
if (!word) throw new Error('password.txt is empty');
const window = {}; new Function('window', readFileSync(here('messages.js'), 'utf8'))(window);
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12)), rounds = 600000, b = a => Buffer.from(a).toString('base64');
const base = await c.subtle.importKey('raw', new TextEncoder().encode(word), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(window.MESSAGES)));
writeFileSync(here('locked.js'), `/* The personal messages, encrypted. Only the password opens them. */\nwindow.LOCKED = ${JSON.stringify({ rounds, salt: b(salt), iv: b(iv), data: b(data) }, null, 1)};\n`);
console.log('locked.js written');
