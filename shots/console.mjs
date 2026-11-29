const targets = await (await fetch('http://127.0.0.1:9222/json/list')).json();
const page = targets.find((t) => t.type === 'page' && t.url.includes('skid%20UI'));
if (!page) throw new Error('no page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const logs = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') logs.push(['exception', msg.params.exceptionDetails?.text, msg.params.exceptionDetails?.exception?.description]);
  if (msg.method === 'Log.entryAdded') logs.push([msg.params.entry.level, msg.params.entry.text]);
  if (msg.method === 'Runtime.consoleAPICalled') logs.push([msg.params.type, ...msg.params.args.map((a) => a.value ?? a.description)]);
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const mid = ++id;
  pending.set(mid, { resolve, reject });
  ws.send(JSON.stringify({ id: mid, method, params }));
});
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await new Promise((r) => setTimeout(r, 2500));
await send('Runtime.evaluate', { expression: `(async()=>{ document.querySelector('#splash').click(); await new Promise(r=>setTimeout(r,500)); [...document.querySelectorAll('.nav-item')].find(b=>b.textContent.trim().startsWith('Settings')).click(); await new Promise(r=>setTimeout(r,500)); document.querySelectorAll('.accent-dot')[3].click(); await new Promise(r=>setTimeout(r,300)); document.querySelector('[data-setting="blur"]').click(); await new Promise(r=>setTimeout(r,300)); document.querySelector('[data-setting="blur"]').click(); await new Promise(r=>setTimeout(r,300)); return document.body.className; })()`, awaitPromise: true, returnByValue: true });
await new Promise((r) => setTimeout(r, 800));
console.log(JSON.stringify(logs, null, 2));
ws.close();
