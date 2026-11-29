/* Capture the final screenshot set at 1600x1000 from a fresh headless Chrome. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9555;
const BASE = 'file:///C:/Users/ACER/Downloads/skid%20UI/index.html';
const OUT = 'C:\\Users\\ACER\\Downloads\\skid UI\\shots';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'timdlc-shot-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1600,1000', '--allow-file-access-from-files',
  '--no-first-run', '--no-default-browser-check',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break;
  } catch (e) { /* retry */ }
  await sleep(150);
}
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const mid = ++id;
  pending.set(mid, { resolve, reject });
  ws.send(JSON.stringify({ id: mid, method, params }));
});
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });

let load = 0;
async function go(hash, wait = 1200) {
  await send('Page.navigate', { url: `${BASE}?shot=${++load}${hash ? `#${hash}` : ''}` });
  await sleep(wait);
}
async function setAccent(accent) {
  await evaluate(`(() => {
    const s = document.createElement('style');
    s.textContent = '*,*::before,*::after{transition:none!important}';
    document.head.appendChild(s);
    applyAccent(${accent}, true);
    void document.body.offsetWidth;
    return 1;
  })()`);
  await sleep(120);
}
async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || 'evaluate failed');
  return res.result?.value;
}
async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(OUT, name), Buffer.from(data, 'base64'));
  console.log('saved', name);
}

/* Splash — cyan, matching the opening of the reference clip. */
await go('', 1900);
await setAccent(2);
await shot('splash-final.png');

/* Home + open toast, purple. */
await go('home', 1200);
await setAccent(0);
await evaluate(`openMenu(true); 1`);
await sleep(300);
await shot('toast-final.png');

/* Home, purple. */
await go('home', 1200);
await setAccent(0);
await shot('home-final.png');

/* Visuals, green. */
await go('visuals', 1200);
await setAccent(3);
await shot('visuals-final.png');

/* Expanded Jump Circles card, green. */
await go('visuals', 1200);
await setAccent(3);
await evaluate(`(() => {
  document.querySelector('.module-card[data-module="jump-circles"] .module-main').click();
  return document.querySelector('.module-card[data-module="jump-circles"]').classList.contains('expanded');
})()`);
await sleep(250);
await shot('visuals-expanded-final.png');

/* Settings, cyan. */
await go('settings', 1200);
await setAccent(2);
await shot('settings-final.png');

/* Search for "glow", orange. */
await go('search', 1200);
await setAccent(5);
await evaluate(`(() => {
  const input = document.querySelector('.page-active [data-search]');
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
  return { value: input.value, focused: document.activeElement === input };
})()`);
await sleep(250);
await shot('search-final.png');

/* Profile and friends, pink. */
await go('profile', 1200);
await setAccent(6);
await shot('profile-final.png');
await go('friends', 1200);
await setAccent(6);
await shot('friends-final.png');

/* Closed HUD. */
await go('home', 1200);
await setAccent(0);
await evaluate(`closeMenu(); 1`);
await sleep(300);
await shot('closed-final.png');

try { ws.close(); } catch (e) { /* noop */ }
chrome.kill();
await sleep(300);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* noop */ }
