// Запись игры без колонок: вставляется в страницу скриптом rig.mjs. Звук идёт в OfflineAudioContext, время двигаем сами.
// PLAN — [[секунда, код]], LEN — длина, PRE — [[файл, частота]] — раскодировать заранее.
const sr = 32000,
  off = new OfflineAudioContext(2, LEN * sr, sr),
  go = off.resume.bind(off),
  hold = off.suspend.bind(off),
  sleep = ms => new Promise(r => setTimeout(r, ms));
Object.defineProperty(off, 'state', { get: () => 'running' });
off.resume = off.suspend = () => Promise.resolve();
window.AudioContext = function () {
  return off;
};
const V = P.THREE.Vector3,
  A = c.audio,
  part = P.parts.find(p => p.name === 'audio').part,
  log = [],
  pose = async (p, night) => {
    if (night !== undefined) P.night(night);
    await c.rig.go(p, { instant: true });
    P.step(1 / 30, 2);
  },
  burst = (power, effect = 'botan', at = [0, 78, -210]) =>
    c.events.emit('burst', { pos: new V(...at), power, color: new P.THREE.Color('#fff'), effect }),
  lift = (power, whistle = false, at = [0, -2, -210]) => c.events.emit('lift', { pos: new V(...at), power, whistle }),
  crackle = (power, sec, at = [0, 78, -210]) => c.events.emit('crackle', { pos: new V(...at), power, sec });
A.unlock();
for (const [n, hz] of PRE) await A.bank.need(n, hz);
await sleep(200);
const plan = [...PLAN],
  T = 0.05;
let voices = 0,
  busy = 0;
for (let t = T; t < LEN - T; t += T) {
  const at = Math.round(t * 1000) / 1000;
  void hold(at).then(async () => {
    while (plan.length && plan[0][0] <= at) {
      const [, code] = plan.shift();
      try {
        await new (async () => {}).constructor('A', 'c', 'log', 'pose', 'burst', 'lift', 'crackle', 'V', 'P', code)(
          A,
          c,
          log,
          pose,
          burst,
          lift,
          crackle,
          V,
          P,
        );
        await sleep(30);
      } catch (e) {
        log.push(at + ' ОШИБКА ' + e.message);
      }
    }
    const a = performance.now();
    part.update(T);
    busy += performance.now() - a;
    const e = A.inner().e;
    voices = Math.max(
      voices,
      [...e.live.values()].reduce((s, l) => s + l.length, 0),
    );
    await sleep(0);
    void go();
  });
}
const t0 = performance.now(),
  buf = await off.startRendering(),
  ms = Math.round(performance.now() - t0),
  L = buf.getChannelData(0),
  R = buf.getChannelData(1),
  pcm = new Int16Array(L.length * 2);
for (let i = 0; i < L.length; i++) {
  pcm[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767;
  pcm[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
}
let bin = '';
const u8 = new Uint8Array(pcm.buffer);
for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode(...u8.subarray(i, i + 32768));
window.__rig = { log, ms, voices, update: +(busy / (LEN / T)).toFixed(3), pcm: btoa(bin) };
