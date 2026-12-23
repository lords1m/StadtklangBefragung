// Vereinfachte Pegelmessung mit dem Smartphone-Mikrofon (index.html und admin.html).
// Es wird kein Ton gespeichert oder übertragen, nur Pegel in dB.
// Ergebnis sind orientierende Schätzwerte, keine Messung nach ISO 1996-1.
window.Pegel = (() => {
  const STANDARD_OFFSET = 112;      // dB SPL bei digitaler Vollaussteuerung; grobe Annahme ohne Kalibrierung
  const ANFANG = 10, ENDE = 5;      // Blöcke zu 100 ms, die wegen Start- und Stopp-Tippen entfallen
  const VOR = 2, NACH = 5;          // Blöcke vor und nach jeder Berührung oder Eingabe, die entfallen
  const MIN_SEK = 10;               // so viele Sekunden ohne Tippen braucht ein gültiger Wert
  const system = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : 'andere';
  const verfuegbar = () => !!(navigator.mediaDevices?.getUserMedia && window.AudioContext && window.AudioWorkletNode);
  const db = x => 10 * Math.log10(x);
  const mittel = a => a.reduce((x, y) => x + y, 0) / a.length;
  const r1 = x => Math.round(x * 10) / 10;
  // Perzentilpegel: Pegel, der in p % der Zeit überschritten wird
  const ueber = (a, p) => { const s = [...a].sort((x, y) => y - x), i = p / 100 * (s.length - 1), k = Math.floor(i); return s[k] + (s[Math.min(k + 1, s.length - 1)] - s[k]) * (i - k); };

  function offsetFuer(cfg = {}) {
    const os = system(), v = os === 'ios' ? cfg.offsetIos : os === 'android' ? cfg.offsetAndroid : null;
    return typeof v === 'number' && isFinite(v) ? { wert: v, kal: true } : { wert: STANDARD_OFFSET, kal: false };
  }

  function auswerten(bloecke, gestoert, wandSek, offset) {
    const e = { lvl_os: system(), lvl_offset: offset.wert, lvl_cal: offset.kal, lvl_sec: r1(bloecke.length / 10) };
    const nutz = bloecke.map((b, i) => ({ b, i })).slice(ANFANG, Math.max(ANFANG, bloecke.length - ENDE));
    if (!nutz.length) return { ...e, lvl_status: 'zu_kurz' };
    if (nutz.every(({ b }) => b[0] < 1e-12)) return { ...e, lvl_status: 'stumm' };
    const ruhig = nutz.filter(({ i }) => !gestoert.has(i));
    e.lvl_clean_sec = r1(ruhig.length / 10);
    e.lvl_laeq_all = r1(db(mittel(nutz.map(({ b }) => b[0]))) + offset.wert);
    const status = bloecke.length / 10 < wandSek * 0.8 ? 'unterbrochen' : nutz.length < MIN_SEK * 10 ? 'zu_kurz' : ruhig.length < MIN_SEK * 10 ? 'zu_viel_getippt' : ruhig.filter(({ b }) => b[3] > 0).length > ruhig.length * 0.02 ? 'uebersteuert' : 'ok';
    if (ruhig.length) {
      const laf = ruhig.map(({ b }) => db(Math.max(b[2], 1e-14)) + offset.wert);
      e.lvl_laeq = r1(db(mittel(ruhig.map(({ b }) => b[0]))) + offset.wert);
      e.lvl_lceq = r1(db(mittel(ruhig.map(({ b }) => b[1]))) + offset.wert);
      e.lvl_laf5 = r1(ueber(laf, 5)); e.lvl_laf95 = r1(ueber(laf, 95));
    }
    return { ...e, lvl_status: status };
  }

  // Muss direkt aus einem Fingertipp aufgerufen werden (Vorgabe von iOS).
  async function starte(cfg) {
    if (!verfuegbar()) throw Object.assign(new Error('nicht verfügbar'), { status: 'nicht_verfuegbar' });
    const ctx = new AudioContext(); let strom;
    const zu = () => { strom?.getTracks().forEach(t => t.stop()); if (ctx.state !== 'closed') ctx.close().catch(() => {}); };
    try {
      ctx.resume().catch(() => {});
      strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
      await ctx.audioWorklet.addModule('pegel-worklet.js');
      await Promise.race([ctx.resume(), new Promise((_, nein) => setTimeout(() => nein(new Error('Audio startet nicht')), 4000))]);
    } catch (e) {
      zu(); throw Object.assign(new Error(e.message), { status: e.name === 'NotAllowedError' ? 'abgelehnt' : 'nicht_verfuegbar' });
    }
    const s = strom.getAudioTracks()[0].getSettings?.() || {};
    const quelle = ctx.createMediaStreamSource(strom), knoten = new AudioWorkletNode(ctx, 'pegel', { channelCount: 1, channelCountMode: 'explicit' }), stumm = ctx.createGain();
    stumm.gain.value = 0; quelle.connect(knoten).connect(stumm).connect(ctx.destination);
    const bloecke = [], gestoert = new Set(), t0 = performance.now(); let ergebnis;
    knoten.port.onmessage = m => bloecke.push(m.data);
    const stoer = () => { for (let i = -VOR; i <= NACH; i++) gestoert.add(bloecke.length + i); };
    const EREIGNISSE = ['pointerdown', 'pointerup', 'keydown', 'input'];
    EREIGNISSE.forEach(n => document.addEventListener(n, stoer, true));
    return {
      stopp() {
        if (ergebnis) return ergebnis;
        EREIGNISSE.forEach(n => document.removeEventListener(n, stoer, true));
        knoten.port.onmessage = null; zu();
        ergebnis = auswerten(bloecke, gestoert, (performance.now() - t0) / 1000, offsetFuer(cfg));
        // true = Browser lässt eine Sprachverarbeitung aktiv, die Pegel verfälschen kann
        ergebnis.lvl_dsp = !!(s.autoGainControl || s.noiseSuppression || s.echoCancellation);
        return ergebnis;
      }
    };
  }
  return { starte, system, verfuegbar, auswerten, STANDARD_OFFSET };
})();
