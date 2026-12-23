#!/usr/bin/env python3
"""Auswertung der StadtklangBefragung mit soundscapy.

Diese Datei läuft an zwei Stellen mit demselben Code:
  1. automatisch im Browser: admin.html -> soundscapy-worker.js (Pyodide)
  2. am PC:  pip install "soundscapy==0.8.5" openpyxl
             python auswertung_soundscapy.py Soundscape-Antworten.xlsx --out ergebnis

Schieberegler: Ein Regler s (-1..+1) entspricht zwei Einzelskalen (1..5):
  erstgenannter Begriff = 3 + 2*s,  Gegenbegriff = 3 - 2*s
Die Werte sind abgeleitet und nicht einzeln erfragt (Spalte paq_quelle = "regler").
"""
import argparse
import base64
import io
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import soundscapy as sspy
from soundscapy.surveys import LANGUAGE_ANGLES
from soundscapy.surveys.processing import likert_data_quality
from soundscapy.surveys.survey_utils import EQUAL_ANGLES

# Zuordnung nach NAMEN: Die Reihenfolge in der App ist nicht die Reihenfolge PAQ1..PAQ8.
PAQ_MAP = {
    "paq_pleasant": "PAQ1", "paq_vibrant": "PAQ2", "paq_eventful": "PAQ3",
    "paq_chaotic": "PAQ4", "paq_annoying": "PAQ5", "paq_monotonous": "PAQ6",
    "paq_uneventful": "PAQ7", "paq_calm": "PAQ8",
}
PAQS = [f"PAQ{i}" for i in range(1, 9)]
# Regler -> (erstgenannter Begriff, Gegenbegriff)
SLIDERS = {
    "bp_pleasant_annoying": ("PAQ1", "PAQ5"),
    "bp_vibrant_monotonous": ("PAQ2", "PAQ6"),
    "bp_eventful_uneventful": ("PAQ3", "PAQ7"),
    "bp_chaotic_calm": ("PAQ4", "PAQ8"),
}
PEGEL = {"lvl_laeq": "LAeq", "lvl_lceq": "LCeq", "lvl_laf5": "LAF5", "lvl_laf95": "LAF95"}
VARIANTE = {"skalen": "Acht Einzelskalen", "regler": "Vier Schieberegler (je zwei Skalen)"}
PHASEN = {"bestand": "Bestand", "vorher": "Vorher", "nachher": "Nachher"}
XY = ["ISOPleasant", "ISOEventful"]
MIN_N = 20      # Mindestzahl je Gruppe laut Projektvorgabe
MIN_DICHTE = 30  # darunter nur Punkte, keine Dichtefläche


def lies_excel(pfad):
    """Liest die Antworten aus der Spalte 'json' der Excel-Datei."""
    for blatt in pd.read_excel(pfad, sheet_name=None).values():
        spalten = {str(c).strip().lower(): c for c in blatt.columns}
        if "json" in spalten:
            break
    else:
        raise SystemExit("Keine Tabelle mit einer Spalte 'json' gefunden.")
    saetze = []
    for zelle in blatt[spalten["json"]].dropna():
        try:
            r = json.loads(zelle)
        except (TypeError, ValueError):
            continue
        if isinstance(r, dict):
            saetze.append(r)
    return saetze


def bereite_vor(saetze):
    """Ohne Testeinträge und doppelte ids; Regler werden zu je zwei Einzelskalen."""
    df = pd.DataFrame(saetze)
    for c in ["lvl_status", "lvl_laeq", "lvl_lceq", "lvl_laf5", "lvl_laf95", "id", "status", "point", "point_name", "phase", *PAQ_MAP, *SLIDERS]:
        if c not in df:
            df[c] = np.nan
    df = df[df["status"] != "test"]
    df = df[df["id"].isna() | ~df["id"].duplicated(keep="last")].reset_index(drop=True)
    df["Ort"] = df["point_name"].fillna(df["point"]).fillna("ohne Ort").astype(str)
    df["Phase"] = df["phase"].map(PHASEN).fillna(df["phase"]).fillna("ohne Phase").astype(str)

    skalen = df[list(PAQ_MAP)].apply(pd.to_numeric, errors="coerce").rename(columns=PAQ_MAP)
    regler = df[list(SLIDERS)].apply(pd.to_numeric, errors="coerce")
    abgeleitet = pd.DataFrame(index=df.index, columns=PAQS, dtype=float)
    for k, (plus, minus) in SLIDERS.items():
        abgeleitet[plus] = 3 + 2 * regler[k]
        abgeleitet[minus] = 3 - 2 * regler[k]
    # Wie in der App: Sind alle vier Regler da, gelten die Regler.
    nutzt_regler = regler.notna().all(axis=1) | (skalen.isna().all(axis=1) & regler.notna().any(axis=1))
    df[PAQS] = skalen.astype(float).where(~nutzt_regler, abgeleitet)
    df["paq_quelle"] = np.where(nutzt_regler, "regler", "skalen")
    # Smartphone-Pegel: nur gültige Messungen, orientierende Schätzwerte
    for alt, neu in PEGEL.items():
        df[neu] = pd.to_numeric(df[alt], errors="coerce").where(df["lvl_status"] == "ok")
    return df


def projiziere(df, winkel=EQUAL_ANGLES):
    """Datenprüfung und Projektion durch soundscapy. Gibt (gültige Daten, Zahl ausgeschlossen)."""
    schlecht = likert_data_quality(df, val_range=(1, 5)) or []
    gut = df.drop(index=schlecht).reset_index(drop=True)
    if len(gut):
        gut = sspy.add_iso_coords(gut, val_range=(1, 5), angles=winkel, overwrite=True)
    return gut, len(schlecht)


def kennwerte(df):
    def f(g):
        p, e = g["ISOPleasant"], g["ISOEventful"]
        return pd.Series({
            "n": len(g), "n_ausreichend": len(g) >= MIN_N,
            "Pleasant_Median": p.median(), "Pleasant_SD": p.std(),
            "Eventful_Median": e.median(), "Eventful_SD": e.std(),
            "Anteil_angenehm": (p > 0).mean(), "Anteil_ereignisreich": (e > 0).mean(),
            "Anteil_lebendig": ((p > 0) & (e > 0)).mean(),
            "Anteil_ruhig": ((p > 0) & (e < 0)).mean(),
            "Anteil_chaotisch": ((p < 0) & (e > 0)).mean(),
            "Anteil_eintoenig": ((p < 0) & (e < 0)).mean(),
            "n_Pegel": g["LAeq"].notna().sum(),
            **{f"{k}_Median_geschaetzt": g[k].dropna().median() if g[k].notna().any() else np.nan for k in PEGEL.values()},
        })
    rang = {p: i for i, p in enumerate(PHASEN.values())}
    k = df.groupby(["Ort", "Phase"])[XY + list(PEGEL.values())].apply(f).reset_index()
    return k.sort_values(["Ort", "Phase"], key=lambda s: s.map(rang).fillna(9) if s.name == "Phase" else s,
                         ignore_index=True)


def zeichne(df):
    orte = sorted(df["Ort"].unique())
    phasen = [p for p in [*PHASEN.values(), *sorted(df["Phase"].unique())] if p in set(df["Phase"])]
    farben = dict(zip(dict.fromkeys(phasen), sns.color_palette("colorblind", 10)))
    nc = min(3, len(orte))
    nr = -(-len(orte) // nc)
    fig, axes = plt.subplots(nr, nc, figsize=(5.2 * nc, 5.2 * nr), squeeze=False)
    for ax in axes.flat[len(orte):]:
        ax.remove()
    for ax, ort in zip(axes.flat, orte):
        d = df[df["Ort"] == ort]
        gruppen = d["Phase"].value_counts()
        farbe = {"hue": "Phase", "palette": {p: farben[p] for p in gruppen.index}} if len(gruppen) > 1 else {}
        titel = f"{ort} (n = {len(d)})"
        if gruppen.min() >= MIN_DICHTE:
            sspy.density(d, title=titel, ax=ax, density_type="simple", **farbe)
        else:
            sspy.scatter(d, title=titel, ax=ax, **farbe)
        ax.set_xlabel("ISOPleasant (störend – angenehm)")
        ax.set_ylabel("ISOEventful (ereignisarm – ereignisreich)")
    fig.tight_layout()
    puffer = io.BytesIO()
    fig.savefig(puffer, format="png", dpi=130)
    plt.close(fig)
    return puffer.getvalue()


def werte_aus(saetze, winkel=EQUAL_ANGLES):
    """Gesamte Auswertung. Skalen und Regler sind zwei Messinstrumente und bleiben getrennt."""
    df = bereite_vor(saetze)
    teile = []
    for quelle in VARIANTE:
        roh = df[df["paq_quelle"] == quelle].reset_index(drop=True)
        roh = roh[roh[PAQS].notna().any(axis=1)].reset_index(drop=True)
        if roh.empty:
            continue
        gut, raus = projiziere(roh, winkel)
        teil = {"quelle": quelle, "titel": VARIANTE[quelle], "n": len(gut), "ausgeschlossen": raus}
        if len(gut):
            teil |= {"daten": gut, "kennwerte": kennwerte(gut), "bild": zeichne(gut)}
        teile.append(teil)
    return teile


def fuer_browser(text):
    """JSON-Text der Antworten -> JSON-Text mit Kennwerten, Bildern (base64) und CSV."""
    aus = []
    for t in werte_aus(json.loads(text)):
        d, k, b = t.pop("daten", None), t.pop("kennwerte", None), t.pop("bild", None)
        if d is not None:
            t["kennwerte"] = json.loads(k.to_json(orient="records"))
            t["csv"] = k.to_csv(index=False, sep=";", decimal=",")
            t["bild"] = base64.b64encode(b).decode()
        aus.append(t)
    return json.dumps({"version": sspy.__version__, "min_n": MIN_N, "teile": aus}, ensure_ascii=False)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("datei")
    a.add_argument("--out", default="ergebnis")
    a.add_argument("--winkel", choices=["gleich", "deu"], default="gleich",
                   help="'gleich' = 45-Grad-Schritte (Standard); 'deu' = SATP-Winkel für Deutsch")
    o = a.parse_args()
    ziel = Path(o.out)
    ziel.mkdir(parents=True, exist_ok=True)
    teile = werte_aus(lies_excel(o.datei), EQUAL_ANGLES if o.winkel == "gleich" else LANGUAGE_ANGLES["deu"])
    if not teile:
        raise SystemExit("Keine auswertbaren Antworten.")
    for t in teile:
        print(f"\n== {t['titel']}: {t['n']} gültig, {t['ausgeschlossen']} ausgeschlossen ==")
        if not t["n"]:
            continue
        t["daten"].to_csv(ziel / f"daten_{t['quelle']}.csv", index=False, encoding="utf-8-sig")
        t["kennwerte"].to_csv(ziel / f"kennwerte_{t['quelle']}.csv", index=False, encoding="utf-8-sig")
        (ziel / f"verteilung_{t['quelle']}.png").write_bytes(t["bild"])
        print(t["kennwerte"].round(2).to_string(index=False))


if __name__ == "__main__":
    main()
