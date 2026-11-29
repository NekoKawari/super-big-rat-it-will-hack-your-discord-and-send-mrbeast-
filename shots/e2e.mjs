/* One-shot Chrome + CDP interaction test. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9333;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'timdlc-e2e-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1600,1000', '--allow-file-access-from-files',
  '--no-first-run', '--no-default-browser-check',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitPort() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch (e) { /* retry */ }
    await sleep(150);
  }
  throw new Error('Chrome did not start');
}
await waitPort();
const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent('file:///C:/Users/ACER/Downloads/skid%20UI/index.html?e2e')}`, { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const events = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') events.push(['exception', msg.params.exceptionDetails?.text, msg.params.exceptionDetails?.exception?.description]);
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') events.push(['error', msg.params.entry.text]);
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const mid = ++id;
  pending.set(mid, { resolve, reject });
  ws.send(JSON.stringify({ id: mid, method, params }));
});
await send('Page.bringToFront');
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
await sleep(2200);

const expression = `(async () => {
  const out = {};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const navTo = async (label) => {
    [...document.querySelectorAll('.nav-item')].find(b => b.textContent.trim().startsWith(label)).click();
    await wait(650);
  };
  try {
  const noAnim = document.createElement('style');
  noAnim.textContent = '*,*::before,*::after{transition:none!important;animation-duration:.001s!important;animation-delay:0s!important}';
  document.head.appendChild(noAnim);
  out.splash = { visible: !document.querySelector('#splash').classList.contains('done'), dots: document.querySelectorAll('.splash-dot').length };
  document.querySelectorAll('.splash-dot')[2].click();
  await wait(250);
  out.splashDot = { stillVisible: !document.querySelector('#splash').classList.contains('done'), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), selected: [...document.querySelectorAll('.splash-dot')].findIndex(d => d.classList.contains('sel')) };
  document.querySelector('#splash').click();
  await wait(900);
  out.open = { body: document.body.className, toast: document.body.classList.contains('toast-on'), menuOpacity: getComputedStyle(document.querySelector('#menuWrap')).opacity };
  out.home = { page: document.querySelector('.page-active')?.dataset.pageId, active: document.querySelector('.active-count')?.textContent, radial: document.querySelector('.radial-num')?.textContent, nav: [...document.querySelectorAll('.nav-count')].map(e => e.textContent) };

  await navTo('Visuals');
  out.visualsBefore = { page: document.querySelector('.page-active')?.dataset.pageId, nav: [...document.querySelectorAll('.nav-count')].map(e => e.textContent) };
  document.querySelector('[data-module-toggle="clouds"]').click();
  await wait(400);
  out.cloudsOff = { nav: [...document.querySelectorAll('.nav-count')].map(e => e.textContent), cloudsCardActive: document.querySelector('.module-card[data-module="clouds"]')?.classList.contains('active') };

  await navTo('Home');
  document.querySelector('[data-active-toggle="ping"]').click();
  await wait(400);
  out.pingOff = { active: document.querySelector('.active-count')?.textContent, radial: document.querySelector('.radial-num')?.textContent, hudPingHidden: document.querySelector('[data-hud="ping"]').classList.contains('hud-hidden'), nav: [...document.querySelectorAll('.nav-count')].map(e => e.textContent) };

  await navTo('Settings');
  await wait(600);
  const sb = document.querySelector('.settings-body');
  out.settings = { page: document.querySelector('.page-active')?.dataset.pageId, scroll: sb.scrollHeight, client: sb.clientHeight };
  document.querySelectorAll('.accent-dot')[3].click();
  await wait(300);
  out.accentGreen = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  document.querySelector('[data-setting="blur"]').click();
  out.blurOff = document.body.classList.contains('no-blur');
  document.querySelector('[data-setting="blur"]').click();
  document.querySelector('[data-size="large"]').click();
  out.sizeLarge = getComputedStyle(document.documentElement).getPropertyValue('--gui-scale').trim();
  document.querySelector('[data-size="normal"]').click();

  [...document.querySelectorAll('.nav-item')].find(b => b.textContent.trim().startsWith('Visuals')).click();
  await wait(600);
  const jc = document.querySelector('.module-card[data-module="jump-circles"]');
  jc.querySelector('.module-main').click();
  await wait(500);
  out.visuals = { page: document.querySelector('.page-active')?.dataset.pageId, expanded: jc.classList.contains('expanded'), cardHeight: Math.round(jc.getBoundingClientRect().height), options: jc.querySelectorAll('.opt-row').length };

  [...document.querySelectorAll('.nav-item')].find(b => b.textContent.trim() === 'Home').click();
  await wait(600);
  const input = document.querySelector('.page-active [data-search]');
  input.focus();
  input.value = 'glow';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await wait(700);
  out.search = { page: document.querySelector('.page-active')?.dataset.pageId, names: [...document.querySelectorAll('.page-active .module-name')].map(e => e.textContent), focused: document.activeElement === document.querySelector('.page-active [data-search]'), sub: document.querySelector('.page-active .page-sub')?.textContent };

  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftRight', key: 'Shift', bubbles: true }));
  await wait(600);
  out.closed = { body: document.body.className, hintDisplay: getComputedStyle(document.querySelector('#closedHint')).display };
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftRight', key: 'Shift', bubbles: true }));
  await wait(600);
  out.reopened = { body: document.body.className };

  [...document.querySelectorAll('.nav-item')].find(b => b.textContent.trim().startsWith('Settings')).click();
  await wait(500);
  document.querySelector('[data-keybind-setting="menu"]').click();
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true }));
  await wait(200);
  out.keybind = { state: state.keybind, button: document.querySelector('[data-keybind-setting="menu"]')?.textContent, hint: document.querySelector('#openKeyHint')?.textContent };

  } catch (err) {
    out.failure = String(err && err.stack || err);
  }
  out.errors = window.__errors || null;
  return out;
})()`;

try {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) console.log('EVAL EXCEPTION', JSON.stringify(res.exceptionDetails, null, 2));
  console.log(JSON.stringify(res.result?.value ?? res, null, 2));
} catch (e) {
  console.log('CDP ERROR', e.message);
}
console.log('PAGE EVENTS', JSON.stringify(events, null, 2));
try { ws.close(); } catch (e) { /* noop */ }
chrome.kill();
await sleep(300);
try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* noop */ }
