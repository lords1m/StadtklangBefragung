# Soundscape-Befragung zum Selbstausfüllen

Eine Web-App, die Passant:innen an einem Messpunkt selbst auf dem eigenen Smartphone öffnen, zum Beispiel über einen QR-Code. Ablauf: Einwilligung → aktuelles Befinden → Aufenthalt → mindestens 30 Sekunden Hinhören mit freier Hörbeschreibung → Geräuschquellen, Eindruck der Geräuschumgebung und Gesamturteil (angelehnt an DIN ISO/TS 12913-2:2020-11, Verfahren A) → Angaben zur Person. Die Antworten gehen an eine eigene Supabase-Datenbank. Die Teilnehmenden können dort nur einfügen, nichts lesen.

## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Die komplette App. Keine externen Schriften, Skripte oder Tracker. |
| `supabase.sql` | Legt die Tabelle `responses` an und erlaubt anonymen Besucher:innen nur das Einfügen. |
| `README.md` | Diese Anleitung |

## 1. Datenbank einrichten (Supabase, ca. 10 Minuten)

1. Auf supabase.com ein kostenloses Konto und ein neues Projekt anlegen. Als Region **Central EU (Frankfurt)** wählen.
2. Im Projekt den **SQL Editor** öffnen, den Inhalt von `supabase.sql` einfügen und ausführen.
3. In den Projekteinstellungen unter **API Keys** die **Project URL** und den **Publishable Key** (`sb_publishable_…`) kopieren. Ältere Projekte zeigen stattdessen den „anon“-Schlüssel; der funktioniert ebenfalls.
   Den **Secret Key** bzw. `service_role` niemals in die App eintragen.

Hinweis: Kostenlose Supabase-Projekte werden bei längerer Inaktivität pausiert. Vor der Feldphase einmal prüfen, ob das Projekt aktiv ist.

## 2. App konfigurieren

In `index.html` steht ganz oben im Skript der Block `CONFIG`:

```js
study:'Soundscape-Studie',                  // Name der Studie
contact:'Name, Institution, E-Mail-Adresse',// Verantwortliche Stelle
privacyUrl:'https://…/datenschutz',         // Datenschutzhinweise
points:[{id:'mp1',name:'Alexanderplatz'}, …],// Messpunkte
phase:'bestand',                            // bestand | vorher | nachher
minListen:30,                               // Mindest-Hördauer in Sekunden
paqMode:'slider',                           // 'slider' oder 'iso' (siehe unten)
supabaseUrl:'https://xxxx.supabase.co',
supabaseKey:'sb_publishable_…',
```

Die Mindest-Hördauer gibt es nur hier im Code. Teilnehmende können sie nicht ändern.

**Eindruck der Geräuschumgebung (`paqMode`):**

- `'slider'` (Standard): vier Schieberegler mit Gegensatzpaaren (ereignisreich–ereignisarm, angenehm–störend, lebendig–eintönig, chaotisch–ruhig). Gespeichert wird je Paar ein Wert von −1 bis +1, positiv in Richtung des erstgenannten Begriffs. ISOPleasant und ISOEventful werden daraus mit derselben Projektion wie in ISO/TS 12913-3 berechnet. Das ist **keine wortgetreue Umsetzung von Verfahren A**: Die Norm lässt jedes der acht Attribute einzeln auf einer fünfstufigen Zustimmungsskala bewerten. Vergleiche mit Studien nach Verfahren A sind deshalb nur eingeschränkt möglich.
- `'iso'`: die acht Einzelskalen im Wortlaut der DIN ISO/TS 12913-2:2020-11. Solange `supabaseUrl` leer ist, zeigt die App „Testmodus“ und behält die Antworten auf dem Gerät.

## 3. Veröffentlichen

Die App ist eine einzelne statische Datei und muss über **HTTPS** erreichbar sein. Möglichkeiten:

- **Netlify Drop**: Ordner per Drag-and-drop hochladen, fertig.
- **GitHub Pages**: Repository mit `index.html` anlegen und Pages aktivieren.
- **Codeberg Pages** (Server in Deutschland) oder ein eigener Webserver, wenn alles in der EU liegen soll.

## 4. Links und QR-Codes je Messpunkt

Jeder Messpunkt bekommt einen eigenen Link:

```
https://deine-domain/index.html?ort=mp1
https://deine-domain/index.html?ort=mp1&phase=nachher
```

Mit `?ort=` überspringt die App die Frage nach dem Ort. Ohne Parameter fragt sie, wo die Person gerade ist. Mit `&phase=` lässt sich die Erhebungsphase pro Aushang festlegen. QR-Codes für alle Messpunkte erzeugt die Auswertungsseite auf claude.ai im Abschnitt „Links und QR-Codes“.

## 5. Testen

1. Den Link eines Messpunkts auf dem Handy öffnen und einmal komplett ausfüllen.
2. In Supabase unter **Table Editor → responses** prüfen, ob die Zeile angekommen ist.
3. Testzeilen dort wieder löschen.

## 6. Auswerten

In Supabase **Table Editor → responses → Export → CSV** wählen. Die CSV-Datei auf der Auswertungsseite auf claude.ai laden. Die Datei wird nur im Browser verarbeitet und nicht hochgeladen. Die Sicht `responses_flat` zeigt im Dashboard die wichtigsten Kennwerte als eigene Spalten.

## Akustische Messung parallel zur Befragung

ISO/TS 12913-2 verlangt zu jeder Bewertung eine kalibrierte Messung, möglichst binaural. Da Teilnehmende zu beliebigen Zeiten kommen, braucht jeder Messpunkt eine **durchgehend laufende Aufnahme**: Binaural- oder Ambisonics-Rekorder oder eine Messstation mit Messmikrofon. Die App speichert `listen_start` und `listen_end` in Ortszeit mit UTC-Versatz. Damit lässt sich jedem Fragebogen der passende Ausschnitt der Aufnahme zuordnen. Die Uhr des Rekorders dazu vorher synchronisieren. Wetterdaten lassen sich nachträglich über den Zeitstempel ergänzen, z. B. vom DWD.

## Datenschutz (Hinweise, keine Rechtsberatung)

- Angaben zum Befinden können Gesundheitsdaten nach Art. 9 DSGVO berühren. Die App holt deshalb eine ausdrückliche Einwilligung ein, inklusive Bestätigung „ab 18 Jahren“. Ergänzend nötig: verlinkte Datenschutzhinweise (`privacyUrl`), ein Eintrag im Verarbeitungsverzeichnis und gegebenenfalls die oder der Datenschutzbeauftragte.
- Die App lädt nichts von Drittanbietern. Auf dem Gerät speichert sie nur den laufenden Entwurf und noch nicht übertragene Antworten.
- Mit Supabase einen Auftragsverarbeitungsvertrag (DPA) abschließen. Hosting-Anbieter und Supabase protokollieren technisch bedingt IP-Adressen in ihren Server-Logs.

## Datenfelder (Auswahl)

| Feld | Bedeutung |
| --- | --- |
| `point`, `phase` | Messpunkt-ID und Erhebungsphase |
| `mood`, `arousal`, `stress`, `fatigue`, `day`, `burden`, `burden_areas`, `anticip` | Befinden vor dem Fragebogen; `-1` = keine Angabe |
| `who1` … `who5`, `who5_pct` | WHO-5 (0–5 je Item, Index 0–100) |
| `listen_start`, `listen_end`, `listen_sec`, `listen_min`, `listen_desc`, `listen_skip` | Hinhören: Zeitstempel, Dauer, Mindestdauer, Hörbeschreibung |
| `src_*`, `overall`, `approp` | Geräuschquellen, Gesamturteil, Angemessenheit (1–5) |
| `bp_eventful_uneventful`, `bp_pleasant_annoying`, `bp_vibrant_monotonous`, `bp_chaotic_calm` | Schieberegler (−1 … +1, positiv = erstgenannter Begriff), nur bei `paqMode:'slider'` |
| `paq_*` | Acht Einzelskalen (1–5), nur bei `paqMode:'iso'` |
| `paq_mode` | Verwendete Variante |
| `iso_pleasant`, `iso_eventful` | Projektion nach ISO/TS 12913-3 (−1 … +1) |
| `wb_index`, `wb_cat` | Befindlichkeitsindex 0–100 (nicht validiert) und Einordnung gut, neutral oder schlecht |
| `skipped` | Fragen, die bewusst übersprungen wurden |
| `prev` | Anzahl früherer Teilnahmen von diesem Browser (Hinweis auf Mehrfachteilnahme) |
| `status` | `complete` oder `partial` (abgebrochen, aber abgeschickt) |

## Schutz vor Missbrauch

Anonyme Besucher:innen dürfen nur einfügen. Jeder Eintrag ist auf 32 kB begrenzt und muss eine Einwilligung enthalten. Gegen massenhaftes Spammen schützt das nicht vollständig. Auffällige Einträge lassen sich über `prev`, die Zeitstempel und den Messpunkt erkennen. Bei Bedarf lässt sich ein Captcha wie Cloudflare Turnstile ergänzen.
