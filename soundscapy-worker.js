// Führt auswertung_soundscapy.py mit soundscapy im Browser aus (Pyodide, eigener Thread).
// Die Antworten bleiben im Browser. Geladen wird nur Programmcode:
// Python und die großen Pakete von cdn.jsdelivr.net, der Rest aus vendor/.
const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.29.3/full/';
const PAKETE = ['numpy', 'pandas', 'scipy', 'matplotlib', 'pydantic', 'pyyaml', 'lazy-loader', 'packaging', 'typing-extensions'];
const RAEDER = [
  'mypy_extensions-1.1.0-py3-none-any.whl',
  'typing_inspect-0.9.0-py3-none-any.whl',
  'typeguard-4.4.4-py3-none-any.whl',
  'loguru-0.7.3-py3-none-any.whl',
  'seaborn-0.13.2-py3-none-any.whl',
  'plot_likert-0.5.0-py3-none-any.whl',
  'pandera-0.26.1-py3-none-any.whl',
  'soundscapy-0.8.5-py3-none-any.whl',
];
const status = text => postMessage({ status: text });
let bereit;

async function hole(name) {
  const r = await fetch(new URL(name, self.location.href));
  if (!r.ok) throw new Error(`${name} nicht gefunden (${r.status})`);
  return r;
}

async function starte() {
  status('Python wird geladen. Beim ersten Mal dauert das etwas länger …');
  importScripts(CDN + 'pyodide.js');
  const py = await loadPyodide({ indexURL: CDN });
  await py.loadPackage(PAKETE, { messageCallback: () => {} });
  status('soundscapy wird geladen …');
  const raeder = await Promise.all(RAEDER.map(async n => (await hole('vendor/' + n)).arrayBuffer()));
  raeder.forEach(b => py.unpackArchive(b, 'wheel'));
  py.FS.writeFile('auswertung_soundscapy.py', await (await hole('auswertung_soundscapy.py')).text());
  return py.runPython('import importlib, sys\nsys.path.insert(0, ".")\nimportlib.invalidate_caches()\nimport auswertung_soundscapy\nauswertung_soundscapy.fuer_browser');
}

onmessage = async ({ data }) => {
  try {
    bereit ??= starte();
    const auswerten = await bereit;
    status('soundscapy rechnet …');
    postMessage({ lauf: data.lauf, ergebnis: JSON.parse(auswerten(data.json)) });
  } catch (e) {
    bereit = undefined;
    postMessage({ lauf: data.lauf, fehler: String(e.message || e).trim().split('\n').pop() });
  }
};
