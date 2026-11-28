// Take one real browser screenshot of a staged scene as JPEG, through Chrome's DevTools protocol.
// Usage: node tools/capture.mjs <scene> <out.jpg> [seed]
// It waits for the game's own window.__shotReady, so the capture is a painted frame, never a blank page.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [scene = 'start', out = 'screenshots/1-title.jpg', seed = '7'] = process.argv.slice(2);
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9400 + Math.floor(Math.random() * 400);
const profile = `C:/Users/zsc/AppData/Local/Temp/upheaval-shot-${port}`;

const proc = spawn(
  chrome,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--window-size=1280,720',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

async function waitJson(url, tries = 100) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {
      // Chrome is still coming up.
    }
    await sleep(120);
  }
  throw new Error(`Chrome did not answer on ${url}`);
}

const targets = await waitJson(`http://127.0.0.1:${port}/json/list`);
const page = targets.find((target) => target.type === 'page');
if (!page) throw new Error('no page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let nextId = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails?.text ?? 'exception');
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
};
function send(method, params = {}) {
  const id = ++nextId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

try {
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.enable');
  await send('Runtime.enable');
  const live = scene === 'live';
  await send('Page.navigate', { url: live ? 'http://127.0.0.1:8080/' : `http://127.0.0.1:8080/?shot=${scene}&seed=${seed}` });

  if (live) {
    await sleep(900);
    const started = await send('Runtime.evaluate', {
      expression: "(() => { const canvas = document.getElementById('game'); if (!canvas) return 'no canvas'; canvas.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: 640, clientY: 400, bubbles: true })); return 'started'; })()",
    });
    console.log('start:', started.result?.result?.value);
    await sleep(400);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyD', key: 'd', windowsVirtualKeyCode: 68 });
    await sleep(1000);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyF', key: 'f', windowsVirtualKeyCode: 70 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyF', key: 'f', windowsVirtualKeyCode: 70 });
    await sleep(1500);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd', windowsVirtualKeyCode: 68 });
    await sleep(300);
  } else {
    let ready = false;
    for (let i = 0; i < 160; i += 1) {
      const result = await send('Runtime.evaluate', { expression: 'window.__shotReady === true' });
      if (result.result?.result?.value === true) {
        ready = true;
        break;
      }
      await sleep(80);
    }
    if (!ready) throw new Error('the scene never signalled __shotReady');
    await sleep(250);
  }

  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, fromSurface: true });
  mkdirSync(dirname(out), { recursive: true });
  const bytes = Buffer.from(shot.result.data, 'base64');
  writeFileSync(out, bytes);
  console.log(`${out} ${bytes.length} bytes`, errors.length ? `ERRORS: ${errors.join(' | ')}` : 'no page errors');
} finally {
  ws.close();
  proc.kill();
  await sleep(150);
}
