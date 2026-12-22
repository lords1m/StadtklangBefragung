# Soundscape-Befragung zum Selbstausfüllen

Eine Web-App, die Passant:innen an einem Messpunkt selbst auf dem eigenen Smartphone öffnen, zum Beispiel über einen QR-Code. Ablauf: Einwilligung → aktuelles Befinden → Aufenthalt → mindestens 30 Sekunden Hinhören mit freier Hörbeschreibung → Geräuschquellen, Eindruck der Geräuschumgebung und Gesamturteil (angelehnt an DIN ISO/TS 12913-2:2020-11, Verfahren A) → Angaben zur Person.

Die Antworten schickt die App an ein kleines **Google Apps Script**, das jede Antwort als Zeile in eine **Google-Tabelle** schreibt. Die Tabelle lässt sich jederzeit als Excel-Datei herunterladen. Eine kostenpflichtige Lizenz ist nicht nötig. Wer Power Automate Premium hat, kann stattdessen direkt in eine Excel-Datei schreiben (siehe Anhang).

## Adressen

| Seite | Adresse | Für wen |
| --- | --- | --- |
| Befragung | https://lords1m.github.io/StadtklangBefragung/ | Teilnehmende (per QR-Code) |
| Konfiguration und Auswertung | https://lords1m.github.io/StadtklangBefragung/admin.html | Studienleitung |

Die Admin-Seite ist öffentlich erreichbar, enthält aber keine Daten. Antworten sieht man dort nur, wenn man selbst die heruntergeladene Tabelle lädt.

## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Die Befragung. Keine externen Schriften, Skripte oder Tracker. |
| `config.js` | Einstellungen der Befragung (wird mit `admin.html` erzeugt) |
| `admin.html` | Konfiguration, Testeintrag, QR-Codes, Auswertung der Antworten |
| `google-apps-script.gs` | Empfänger: schreibt die Antworten in die Google-Tabelle |
| `vorlage-antworten.xlsx` | Leere Excel-Datei, nur für den Weg über Power Automate |
| `qrcode.js` | QR-Code-Erzeugung für `admin.html` (qrcode-generator 1.4.4, Kazuhiko Arase, MIT-Lizenz) |

## 1. Google-Tabelle und Skript anlegen

1. Mit dem Google-Konto der Studie eine neue, leere Tabelle anlegen (https://sheets.new) und benennen, z. B. `Soundscape-Antworten`. Die Tabelle nicht freigeben.
2. In der Tabelle **Erweiterungen → Apps Script** öffnen.
3. Den vorhandenen Beispielcode löschen, den gesamten Inhalt von `google-apps-script.gs` einfügen und speichern.

Das Blatt `Antworten` samt Spaltenköpfen legt das Skript beim ersten Eintrag selbst an. Blatt- und Spaltennamen nicht ändern.

## 2. Skript bereitstellen

1. Im Skript-Editor **Bereitstellen → Neue Bereitstellung**, über das Zahnrad den Typ **Web-App** wählen.
2. **Ausführen als:** Ich. **Zugriff:** **Jeder** (nicht „Jeder mit Google-Konto“).
3. **Bereitstellen** und den Zugriff auf die eigene Tabelle erlauben. Google warnt bei selbst geschriebenen Skripten vor einer nicht überprüften App; über „Erweitert“ geht es weiter.
4. Die **Web-App-URL** kopieren. Sie endet auf `/exec`.

In Konten einer Organisation kann „Jeder“ gesperrt sein; dann hilft die IT. Nach Änderungen am Skript: **Bereitstellungen verwalten → Bearbeiten → Neue Version**, damit die Adresse gleich bleibt.

## 3. Befragung konfigurieren

1. `admin.html` öffnen und im Abschnitt **Konfiguration** alles ausfüllen: Studienname, Kontakt, Datenschutz-Link, Messpunkte, Erhebungsphase, Mindest-Hördauer, Fragebogen-Variante und die **Empfängeradresse** (Web-App-URL).
2. **Testeintrag senden** drücken. Bei Erfolg meldet die Seite „Gespeichert“, und in der Tabelle steht eine Zeile mit Status `test`. Die Auswertung blendet Testzeilen aus.
3. Die fertige `config.js` **kopieren**, über **„config.js auf GitHub bearbeiten“** den gesamten Inhalt ersetzen und **Commit changes** drücken.
4. GitHub Pages veröffentlicht die Änderung nach etwa einer Minute. Handys, die die Seite schon offen hatten, laden die neue Fassung spätestens nach etwa zehn Minuten.

Die Mindest-Hördauer legt nur die Studienleitung fest; Teilnehmende können sie nicht ändern. Solange die Empfängeradresse fehlt, läuft die Befragung im **Testmodus** und überträgt nichts.

**Fragebogen-Variante für den Eindruck der Geräuschumgebung:**

- **Vier Schieberegler** (Standard): Gegensatzpaare ereignisreich–ereignisarm, angenehm–störend, lebendig–eintönig, chaotisch–ruhig. Gespeichert wird je Paar ein Wert von −1 bis +1, positiv in Richtung des erstgenannten Begriffs. ISOPleasant und ISOEventful werden mit derselben Projektion wie in ISO/TS 12913-3 berechnet. Das ist **keine wortgetreue Umsetzung von Verfahren A**, weil die Norm jedes der acht Attribute einzeln bewerten lässt. Vergleiche mit Studien nach Verfahren A sind deshalb nur eingeschränkt möglich.
- **Acht Einzelskalen** im Wortlaut der DIN ISO/TS 12913-2:2020-11.

## 4. Links und QR-Codes

`admin.html` erzeugt im Abschnitt **Links und QR-Codes** für jeden Messpunkt einen Link wie

```
https://lords1m.github.io/StadtklangBefragung/?ort=mp1&phase=nachher
```

samt QR-Code. Mit `?ort=` überspringt die Befragung die Frage nach dem Ort. Mit `&phase=` lässt sich die Erhebungsphase pro Aushang festlegen. **Drucken** erzeugt eine Seite pro Messpunkt als Aushang; einzelne Codes lassen sich als SVG speichern.

## 5. Auswerten

In der Google-Tabelle **Datei → Herunterladen → Microsoft Excel (.xlsx)** wählen und die Datei in `admin.html` unter **Daten laden** auswählen. Die Seite liest die Spalte `json` und zeigt das Soundscape-Kreismodell nach Befindlichkeit, Gruppenmittel, Hörbeschreibungen, Werte je Messpunkt und, sobald es Vorher- und Nachher-Daten gibt, den Vergleich. **CSV herunterladen** liefert eine flache Tabelle mit allen Einzelwerten für Excel, R oder Python. Die Daten bleiben im Browserfenster und werden nirgends hochgeladen.

In der Tabelle selbst sind die wichtigsten Kennwerte (Messpunkt, Phase, Pleasant, Eventful, Befinden) schon als eigene Spalten sichtbar.

## Wie die Übertragung funktioniert

Die App sendet jede Antwort als einfaches Formular (Feld `payload` mit dem JSON-Text) an die Empfängeradresse. Das Skript bestätigt jede geschriebene Zeile. Erst dann meldet die App „gesendet“ und entfernt die Antwort aus ihrer Warteschlange. Ohne Netz oder bei einem Fehler bleibt die Antwort auf dem Handy und wird beim nächsten Versuch erneut gesendet. Mehrfach gesendete Antworten erkennt das Skript an der `id` und schreibt sie nur einmal.

## Akustische Messung parallel zur Befragung

ISO/TS 12913-2 verlangt zu jeder Bewertung eine kalibrierte Messung, möglichst binaural. Da Teilnehmende zu beliebigen Zeiten kommen, braucht jeder Messpunkt eine **durchgehend laufende Aufnahme**: Binaural- oder Ambisonics-Rekorder oder eine Messstation mit Messmikrofon. Die App speichert `listen_start` und `listen_end` in Ortszeit mit UTC-Versatz. Damit lässt sich jedem Fragebogen der passende Ausschnitt der Aufnahme zuordnen. Die Uhr des Rekorders dazu vorher synchronisieren. Wetterdaten lassen sich nachträglich über den Zeitstempel ergänzen, z. B. vom DWD.

## Datenschutz (Hinweise, keine Rechtsberatung)

- Angaben zum Befinden können Gesundheitsdaten nach Art. 9 DSGVO berühren. Die App holt deshalb eine ausdrückliche Einwilligung ein, inklusive Bestätigung „ab 18 Jahren“. Ergänzend nötig: verlinkte Datenschutzhinweise (`privacyUrl`), ein Eintrag im Verarbeitungsverzeichnis und gegebenenfalls die oder der Datenschutzbeauftragte.
- Die Antworten liegen bei Google. Vor dem Start klären, ob das für die Studie zulässig ist: Mit Google Workspace gibt es einen Auftragsverarbeitungsvertrag, mit einem privaten Google-Konto nicht. Google in den Datenschutzhinweisen als Empfänger nennen.
- Befragung und Admin-Seite laden nichts von Drittanbietern. Auf dem Gerät speichert die Befragung nur den laufenden Entwurf und noch nicht gesendete Antworten.
- GitHub Pages protokolliert technisch bedingt IP-Adressen beim Abruf der Seite.
- Die Empfängeradresse steht öffentlich in `config.js`. Wer sie kennt, kann Zeilen anlegen, aber nichts lesen. Bei Missbrauch die Bereitstellung archivieren, eine neue anlegen und deren Adresse eintragen.

## Datenfelder in der Spalte `json` (Auswahl)

| Feld | Bedeutung |
| --- | --- |
| `point`, `point_name`, `phase` | Messpunkt-Kürzel, Name und Erhebungsphase |
| `mood`, `arousal`, `stress`, `fatigue`, `day`, `burden`, `burden_areas`, `anticip` | Befinden vor dem Fragebogen; `-1` = keine Angabe |
| `who1` … `who5`, `who5_pct` | WHO-5 (0–5 je Item, Index 0–100) |
| `listen_start`, `listen_end`, `listen_sec`, `listen_min`, `listen_desc`, `listen_skip` | Hinhören: Zeitstempel, Dauer, Mindestdauer, Hörbeschreibung |
| `src_*`, `overall`, `approp` | Geräuschquellen, Gesamturteil, Angemessenheit (1–5) |
| `bp_eventful_uneventful`, `bp_pleasant_annoying`, `bp_vibrant_monotonous`, `bp_chaotic_calm` | Schieberegler (−1 … +1, positiv = erstgenannter Begriff) |
| `paq_*` | Acht Einzelskalen (1–5), nur bei der Variante „Einzelskalen“ |
| `paq_mode` | Verwendete Variante |
| `iso_pleasant`, `iso_eventful` | Projektion nach ISO/TS 12913-3 (−1 … +1) |
| `wb_index`, `wb_cat` | Befindlichkeitsindex 0–100 (nicht validiert) und Einordnung gut, neutral oder schlecht |
| `skipped` | Fragen, die bewusst übersprungen wurden |
| `prev` | Anzahl früherer Teilnahmen von diesem Browser (Hinweis auf Mehrfachteilnahme) |
| `status` | `complete`, `partial` (abgebrochen, aber abgeschickt) oder `test` |

## Anhang: Power Automate und Excel statt Google

### Voraussetzungen

- Microsoft 365 **Geschäfts- oder Schulkonto** (wegen EU-Datengrenze und Auftragsverarbeitungsvertrag)
- **Power Automate Premium**, weil der HTTP-Auslöser ein Premium-Auslöser ist. Prüfen: Power Automate → Zahnrad → „Meine Lizenzen anzeigen“.
- Die Organisation muss beim HTTP-Auslöser die Einstellung „Jeder“ erlauben. Falls nicht, hilft die IT.

### Excel-Datei ablegen

1. `vorlage-antworten.xlsx` herunterladen und in OneDrive for Business oder einer SharePoint-Bibliothek speichern, z. B. als `Soundscape-Antworten.xlsx`.
2. Die Datei enthält die Tabelle **Antworten** mit den Spalten `id`, `eingang`, `messpunkt`, `phase`, `status`, `pleasant`, `eventful`, `befinden`, `json`. Spaltennamen und Tabellennamen nicht ändern.

### Flow anlegen

1. Power Automate → **Erstellen → Automatisierter Cloud-Flow** → Auslöser überspringen, dann Auslöser suchen.
2. Auslöser **„Wenn eine HTTP-Anforderung empfangen wird“** (englisch „When an HTTP request is received“; nach „HTTP-Anforderung“ bzw. „HTTP request“ suchen). Nicht die Aktion „HTTP“ nehmen, die ruft selbst Adressen auf.
   - **Wer kann den Flow auslösen?** → **Jeder**
   - JSON-Schema leer lassen.
3. Aktion **„Verfassen“** (Compose, unter „Datenvorgang“) hinzufügen und **zuerst** in **Daten** umbenennen, weil sich die Ausdrücke unten auf diesen Namen beziehen. Eingabe als Ausdruck (fx):
   ```
   json(triggerFormDataValue('payload'))
   ```
4. Aktion **Excel Online (Business) → „Zeile zu einer Tabelle hinzufügen“**: Speicherort und die oben abgelegte Datei, Tabelle `Antworten`. Felder als Ausdruck füllen:

   | Spalte | Ausdruck |
   | --- | --- |
   | id | `outputs('Daten')?['id']` |
   | eingang | `utcNow()` |
   | messpunkt | `outputs('Daten')?['point_name']` |
   | phase | `outputs('Daten')?['phase']` |
   | status | `outputs('Daten')?['status']` |
   | pleasant | `outputs('Daten')?['iso_pleasant']` |
   | eventful | `outputs('Daten')?['iso_eventful']` |
   | befinden | `outputs('Daten')?['wb_index']` |
   | json | `triggerFormDataValue('payload')` |

5. **Speichern.** Danach erscheint im Auslöser die **HTTP-URL**. Kopieren.

Optional gegen Missbrauch: vor der Excel-Aktion eine **Bedingung** einfügen, die nur weitermacht, wenn `outputs('Daten')?['consent']` gleich `true` ist.

### Unterschiede

- Die HTTP-URL des Auslösers als Empfängeradresse eintragen.
- Die App kann die Antwort des Flows nicht lesen und meldet „gesendet“, sobald die Anfrage das Netz verlassen hat. Deshalb regelmäßig in der Excel-Datei und im Flow-Verlauf nachsehen. Doppelte Zeilen sind möglich; die Auswertung entfernt sie anhand der `id`.
- Microsoft 365 (Geschäftskonto mit Sitz in der EU) speichert und verarbeitet die Daten innerhalb der EU-Datengrenze; der Auftragsverarbeitungsvertrag ist Teil der Microsoft-Vertragsbedingungen. Microsoft nennt Ausnahmen, etwa Fernzugriffe bei Störungen.
