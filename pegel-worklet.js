// Rechnet im Audio-Thread: A- und C-Bewertung und Zeitbewertung F (125 ms).
// Gibt alle 100 ms nur Kennzahlen weiter, nie Audiodaten.
const F1 = 20.598997, F2 = 107.65265, F3 = 737.86223, F4 = 12194.217;

// Zwei reelle Pole mit bilinearer Transformation; hp = zwei Nullstellen bei 0 Hz
function stufe(fa, fb, hp, fs) {
  const k = 2 * fs, a = 2 * Math.PI * fa, b = 2 * Math.PI * fb;
  const a0 = (k + a) * (k + b);
  return { b: hp ? [1, -2, 1] : [1, 2, 1], a1: ((a - k) * (k + b) + (b - k) * (k + a)) / a0, a2: ((a - k) * (b - k)) / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
// Pol bei F4 vorverzerrt, damit die Dämpfung der hohen Frequenzen besser passt
const vor = fs => Math.min(fs * 0.45, fs / Math.PI * Math.tan(Math.PI * Math.min(F4 / fs, 0.4)));
function betrag(kette, f, fs) {
  const w = 2 * Math.PI * f / fs; let m = 1;
  for (const s of kette) {
    const q = (c0, c1, c2) => Math.hypot(c0 + c1 * Math.cos(w) + c2 * Math.cos(2 * w), c1 * Math.sin(w) + c2 * Math.sin(2 * w));
    m *= q(...s.b) / q(1, s.a1, s.a2);
  }
  return m;
}
function filter(art, fs) {
  const h = vor(fs);
  const kette = art === 'A' ? [stufe(F1, F1, true, fs), stufe(F2, F3, true, fs), stufe(h, h, false, fs)] : [stufe(F1, F1, true, fs), stufe(h, h, false, fs)];
  const g = 1 / betrag(kette, 1000, fs);
  kette[0].b = kette[0].b.map(v => v * g);
  return kette;
}
function schritt(kette, x) {
  for (const s of kette) {
    const y = s.b[0] * x + s.b[1] * s.x1 + s.b[2] * s.x2 - s.a1 * s.y1 - s.a2 * s.y2;
    s.x2 = s.x1; s.x1 = x; s.y2 = s.y1; s.y1 = y; x = y;
  }
  return x;
}

class Pegel extends AudioWorkletProcessor {
  constructor() {
    super();
    this.A = filter('A', sampleRate); this.C = filter('C', sampleRate);
    this.k = 1 - Math.exp(-1 / (0.125 * sampleRate));
    this.block = Math.round(sampleRate / 10); this.f = 0; this.leeren();
  }
  leeren() { this.n = 0; this.sa = 0; this.sc = 0; this.clip = 0; }
  process(inputs) {
    const x = inputs[0] && inputs[0][0];
    if (!x) return true;
    for (let i = 0; i < x.length; i++) {
      if (Math.abs(x[i]) > 0.985) this.clip++;
      const a = schritt(this.A, x[i]), c = schritt(this.C, x[i]), a2 = a * a;
      this.f += this.k * (a2 - this.f); this.sa += a2; this.sc += c * c;
      if (++this.n >= this.block) {
        this.port.postMessage([this.sa / this.n, this.sc / this.n, this.f, this.clip]);
        this.leeren();
      }
    }
    return true;
  }
}
registerProcessor('pegel', Pegel);
