# Soundscape-Befragung zum Selbstausfüllen

Eine Web-App, die Passant:innen an einem Messpunkt selbst auf dem eigenen Smartphone öffnen, zum Beispiel über einen QR-Code. Ablauf: Einwilligung → aktuelles Befinden → Aufenthalt → mindestens 30 Sekunden Hinhören mit freier Hörbeschreibung → Geräuschquellen, Eindruck der Geräuschumgebung und Gesamturteil (angelehnt an DIN ISO/TS 12913-2:2020-11, Verfahren A) → Angaben zur Person.

Die Antworten schickt die App an einen **Power-Automate-Flow**, der jede Antwort als Zeile in eine **Excel-Datei** in OneDrive oder SharePoint schreibt.

## Adressen

| Seite | Adresse | Für wen |
| --- | --- | --- |
| Befragung | https://lords1m.github.io/StadtklangBefragung/ | Teilnehmende (per QR-Code) |
| Konfiguration und Auswertung | https://lords1m.github.io/StadtklangBefragung/admin.html | Studienleitung |

Die Admin-Seite ist öffentlich erreichbar, enthält aber keine Daten. Antworten sieht man dort nur, wenn man selbst die Excel-Datei lädt.

## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Die Befragung. Keine externen Schriften, Skripte oder Tracker. |
| `config.js` | Einstellungen der Befragung (wird mit `admin.html` erzeugt) |
| `admin.html` | Konfiguration, Testeintrag, QR-Codes, Auswertung der Excel-Datei |
| `vorlage-antworten.xlsx` | Leere Excel-Datei mit der Tabelle `Antworten` |
| `qrcode.js` | QR-Code-Erzeugung für `admin.html` (qrcode-generator 1.4.4, Kazuhiko Arase, MIT-Lizenz) |
| `pegel.js`, `pegel-worklet.js` | Vereinfachte Pegelmessung mit dem Smartphone-Mikrofon |
| `auswertung_soundscapy.py` | Auswertung mit soundscapy; läuft automatisch in `admin.html` und wahlweise am PC |
| `soundscapy-worker.js` | Startet Python und soundscapy im Browser (Pyodide 0.29.3) |
| `vendor/` | Python-Pakete in fester Version (soundscapy 0.8.5 und Abhängigkeiten), unverändert von PyPI |

## Voraussetzungen

- Microsoft 365 **Geschäfts- oder Schulkonto** (wegen EU-Datengrenze und Auftragsverarbeitungsvertrag)
- **Power Automate Premium**, weil der HTTP-Auslöser ein Premium-Auslöser ist. Prüfen: Power Automate → Zahnrad → „Meine Lizenzen anzeigen“.
- Die Organisation muss beim HTTP-Auslöser die Einstellung „Jeder“ erlauben. Falls nicht, hilft die IT.

## 1. Excel-Datei ablegen

1. `vorlage-antworten.xlsx` herunterladen und in OneDrive for Business oder einer SharePoint-Bibliothek speichern, z. B. als `Soundscape-Antworten.xlsx`.
2. Die Datei enthält die Tabelle **Antworten** mit den Spalten `id`, `eingang`, `messpunkt`, `phase`, `status`, `pleasant`, `eventful`, `befinden`, `json`. Spaltennamen und Tabellennamen nicht ändern.

## 2. Flow anlegen

1. Power Automate → **Erstellen → Automatisierter Cloud-Flow** → Auslöser überspringen, dann Auslöser suchen.
2. Auslöser **„Wenn eine HTTP-Anforderung empfangen wird“** (englisch „When an HTTP request is received“; nach „HTTP-Anforderung“ bzw. „HTTP request“ suchen). Nicht die Aktion „HTTP“ nehmen, die ruft selbst Adressen auf.
   - **Wer kann den Flow auslösen?** → **Jeder**
   - JSON-Schema leer lassen.
3. Aktion **„Verfassen“** (Compose, unter „Datenvorgang“) hinzufügen und **zuerst** in **Daten** umbenennen, weil sich die Ausdrücke unten auf diesen Namen beziehen. Eingabe als Ausdruck (fx):
   ```
   json(triggerFormDataValue('payload'))
   ```
4. Aktion **Excel Online (Business) → „Zeile zu einer Tabelle hinzufügen“**: Speicherort und Datei aus Schritt 1, Tabelle `Antworten`. Felder als Ausdruck füllen:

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

Optional gegen Missbrauch: zwischen Schritt 3 und 4 eine **Bedingung** einfügen, die nur weitermacht, wenn `outputs('Daten')?['consent']` gleich `true` ist.

## 3. Befragung konfigurieren

1. `admin.html` öffnen und im Abschnitt **Konfiguration** alles ausfüllen: Studienname, Kontakt, Datenschutz-Link, Messpunkte, Erhebungsphase, Mindest-Hördauer, Fragebogen-Variante und die **HTTP-Adresse des Flows**.
2. **Testeintrag senden** drücken. Nach etwa einer Minute steht in der Excel-Datei eine Zeile mit Status `test`. Die Auswertung blendet Testzeilen aus.
3. Die fertige `config.js` **kopieren**, über **„config.js auf GitHub bearbeiten“** den gesamten Inhalt ersetzen und **Commit changes** drücken.
4. GitHub Pages veröffentlicht die Änderung nach etwa einer Minute. Handys, die die Seite schon offen hatten, laden die neue Fassung spätestens nach etwa zehn Minuten.

Die Mindest-Hördauer legt nur die Studienleitung fest; Teilnehmende können sie nicht ändern. Solange die Flow-Adresse fehlt, läuft die Befragung im **Testmodus** und überträgt nichts.

**Persönliche Fragen abschalten:** Unter **Konfiguration → Persönliche Fragen** lassen sich drei Gruppen einzeln abschalten: Stimmung (`askMood`), Belastung (`askMind`) und Gehör (`askHearing`). Der Einwilligungstext passt sich an. Ohne Stimmung und Belastung gibt es keinen Befindlichkeitsindex, und die Auswertung blendet ihn aus. Ist nur eine der beiden Gruppen an, beruht der Index auf weniger Angaben und ist mit anderen Erhebungen nicht vergleichbar.

**Fragebogen-Variante für den Eindruck der Geräuschumgebung:**

- **Vier Schieberegler** (Standard): Gegensatzpaare ereignisreich–ereignisarm, angenehm–störend, lebendig–eintönig, chaotisch–ruhig. Gespeichert wird je Paar ein Wert von −1 bis +1, positiv in Richtung des erstgenannten Begriffs. ISOPleasant und ISOEventful werden mit derselben Projektion wie in ISO/TS 12913-3 berechnet. Das ist **keine wortgetreue Umsetzung von Verfahren A**, weil die Norm jedes der acht Attribute einzeln bewerten lässt. Vergleiche mit Studien nach Verfahren A sind deshalb nur eingeschränkt möglich.
- **Acht Einzelskalen** im Wortlaut der DIN ISO/TS 12913-2:2020-11 mit einer Abweichung: „Umgebungsgeräuschumgebung“ heißt in der App „Geräuschumgebung“, weil das verständlicher ist. Das gilt auch für die Fragen zum Gesamturteil und zur Angemessenheit. Im Bericht nennen.

## 4. Links und QR-Codes

`admin.html` erzeugt im Abschnitt **Links und QR-Codes** für jeden Messpunkt einen Link wie

```
https://lords1m.github.io/StadtklangBefragung/?ort=mp1&phase=nachher
```

samt QR-Code. Mit `?ort=` überspringt die Befragung die Frage nach dem Ort. Mit `&phase=` lässt sich die Erhebungsphase pro Aushang festlegen. **Drucken** erzeugt eine Seite pro Messpunkt als Aushang; einzelne Codes lassen sich als SVG speichern.

## 5. Auswerten

Die Excel-Datei aus OneDrive oder SharePoint herunterladen und in `admin.html` unter **Daten laden** auswählen. Die Seite liest die Spalte `json` und zeigt das Soundscape-Kreismodell nach Befindlichkeit, Gruppenmittel, Hörbeschreibungen, Werte je Messpunkt und, sobald es Vorher- und Nachher-Daten gibt, den Vergleich. **CSV herunterladen** liefert eine flache Tabelle mit allen Einzelwerten für Excel, R oder Python. Die Daten bleiben im Browserfenster und werden nirgends hochgeladen.

### soundscapy

Nach dem Laden der Datei startet die Auswertung mit [soundscapy](https://github.com/MitchellAcoustics/Soundscapy) automatisch im Browser. Sie zeigt die Verteilung je Messpunkt und Phase, Mediane und Anteile je Quadrant; Diagramm und Kennwerte lassen sich herunterladen. Der erste Start lädt Python und dauert deshalb länger.

- **Ein Regler entspricht zwei Einzelskalen (1–5).** Für den Reglerwert s (−1 … +1) gilt: erstgenannter Begriff = 3 + 2·s, Gegenbegriff = 3 − 2·s. Beispiel: „angenehm–störend“ = +0,5 ergibt angenehm = 4 und störend = 2.
- Diese Umrechnung nimmt an, dass beide Begriffe genaue Gegensätze sind. Antworten wie „lebendig und zugleich eintönig“ kann ein Regler nicht erfassen. Im Bericht als Abweichung von Verfahren A nennen.
- Antworten aus Reglern und aus acht Einzelskalen werden getrennt ausgewertet.
- Die Antworten gehören **nicht** ins Repository: Es ist öffentlich. Deshalb rechnet soundscapy im Browser und nicht in GitHub Actions.

Dieselbe Auswertung am PC: `pip install "soundscapy==0.8.5" openpyxl`, dann `python auswertung_soundscapy.py Soundscape-Antworten.xlsx`.

In Excel selbst sind die wichtigsten Kennwerte (Messpunkt, Phase, Pleasant, Eventful, Befinden) schon als eigene Spalten sichtbar.

## Wie die Übertragung funktioniert

Die App sendet jede Antwort als einfaches Formular (Feld `payload` mit dem JSON-Text) an den Flow. So stellt der Browser keine Vorabanfrage, die Power Automate nicht beantworten würde. Die Antwort des Flows kann die App dabei nicht lesen: Sie meldet „gesendet“, sobald die Anfrage das Netz verlassen hat. Ohne Netz bleiben Antworten auf dem Handy und werden später erneut gesendet. Doppelte Zeilen sind möglich, wenn eine Verbindung abreißt; die Auswertung entfernt sie anhand der `id`.

Weil die App den Erfolg nicht prüfen kann: nach dem Einrichten und gelegentlich während der Erhebung in der Excel-Datei nachsehen, ob Zeilen ankommen, und im Flow-Verlauf auf fehlgeschlagene Läufe achten.

## Vereinfachte Pegelmessung

Beim Hinhören misst das Smartphone den Schallpegel, wenn die Person das Mikrofon erlaubt. Währenddessen kann sie die Hörbeschreibung schreiben. Ohne Erlaubnis läuft die Befragung normal weiter.

- **Kennwerte:** LAeq, LCeq, LAF5 und LAF95. Audiodaten werden weder gespeichert noch übertragen.
- **Tippen:** 0,2 s vor bis 0,5 s nach jeder Eingabe oder Berührung zählen nicht mit, ebenso die erste Sekunde und die letzte halbe Sekunde. Mindestens 10 s ohne Tippen sind nötig. Deshalb bittet die App, zuerst kurz nur zuzuhören; gesperrt ist das Textfeld nicht. `lvl_laeq_all` enthält zum Vergleich auch die Tippzeiten.
- **Keine Anzeige für Teilnehmende:** Ein sichtbarer Dezibelwert könnte die folgenden Bewertungen beeinflussen.
- **Genauigkeit:** Mikrofone, Hüllen und Browser unterscheiden sich stark. Unkalibriert gilt ein angenommener Wert von 112 dB bei Vollaussteuerung. In `admin.html` unter **Pegel kalibrieren** lässt sich je System (iPhone, Android) ein Kalibrierwert bestimmen. Er gleicht nur den mittleren Fehler aus, nicht die Unterschiede zwischen Geräten.
- **Nachträglich korrigieren:** neuer Pegel = Pegel − `lvl_offset` + neuer Kalibrierwert.
- **Einordnung im Bericht:** „in Anlehnung an ISO 12913, Pegel mit Smartphones geschätzt“. Die Messung ersetzt keinen Schallpegelmesser und keine binaurale Aufnahme. Die Lautheit wird getrennt erhoben.

| `lvl_status` | Bedeutung |
| --- | --- |
| `ok` | gültig, geht in die Auswertung ein |
| `uebersprungen` | Person hat das Hinhören übersprungen |
| `ohne`, `abgelehnt` | Person hat ohne Mikrofon hingehört oder den Zugriff abgelehnt |
| `aus`, `nicht_verfuegbar` | in der Konfiguration abgeschaltet oder vom Gerät nicht unterstützt |
| `zu_viel_getippt`, `zu_kurz` | zu wenig Messzeit ohne Tippen |
| `unterbrochen`, `stumm`, `uebersteuert` | Messung gestört, kein Signal oder zu laut für das Mikrofon |

## Keine Tonaufnahme

Am Messpunkt läuft keine Tonaufnahme, nur die vereinfachte Pegelmessung auf dem Smartphone. Die von ISO/TS 12913-2 geforderte kalibrierte, binaurale Messung fehlt damit; das im Bericht nennen.

Falls später doch parallel aufgenommen wird: zuerst den Einwilligungstext in `index.html` ergänzen. Zuordnen lassen sich Aufnahmen über `listen_start` und `listen_end` (Ortszeit mit UTC-Versatz); die Uhr des Rekorders vorher synchronisieren.

## Datenschutz (Hinweise, keine Rechtsberatung)

- Angaben zum Befinden können Gesundheitsdaten nach Art. 9 DSGVO berühren. Die App holt deshalb eine ausdrückliche Einwilligung ein, inklusive Bestätigung „ab 18 Jahren“. Ergänzend nötig: verlinkte Datenschutzhinweise (`privacyUrl`), ein Eintrag im Verarbeitungsverzeichnis und gegebenenfalls die oder der Datenschutzbeauftragte.
- Microsoft 365 (Geschäftskonto mit Sitz in der EU) speichert und verarbeitet die Daten innerhalb der EU-Datengrenze; der Auftragsverarbeitungsvertrag ist Teil der Microsoft-Vertragsbedingungen. Microsoft nennt Ausnahmen, etwa Fernzugriffe bei Störungen.
- Die Befragung lädt nichts von Drittanbietern. Die Admin-Seite lädt für die soundscapy-Auswertung Programmcode von cdn.jsdelivr.net; dabei wird die IP-Adresse der Studienleitung übertragen, aber keine Antworten. Auf dem Gerät speichert die Befragung nur den laufenden Entwurf und noch nicht gesendete Antworten.
- GitHub Pages protokolliert technisch bedingt IP-Adressen beim Abruf der Seite.
- Die Flow-Adresse steht öffentlich in `config.js`. Wer sie kennt, kann Zeilen anlegen, aber nichts lesen. Bei Missbrauch den Auslöser im Flow neu erzeugen und die neue Adresse eintragen.

## Datenfelder in der Spalte `json` (Auswahl)

| Feld | Bedeutung |
| --- | --- |
| `point`, `point_name`, `phase` | Messpunkt-Kürzel, Name und Erhebungsphase |
| `mood`, `arousal`, `stress`, `fatigue`, `day`, `burden`, `burden_areas`, `anticip` | Befinden vor dem Fragebogen; `-1` = keine Angabe |
| `listen_start`, `listen_end`, `listen_sec`, `listen_min`, `listen_desc`, `listen_skip` | Hinhören: Zeitstempel, Dauer, Mindestdauer, Hörbeschreibung |
| `lvl_laeq`, `lvl_lceq`, `lvl_laf5`, `lvl_laf95` | geschätzte Pegel in dB, ohne Tippzeiten |
| `lvl_laeq_all`, `lvl_sec`, `lvl_clean_sec` | LAeq mit Tippzeiten, Messdauer gesamt und ohne Tippen |
| `lvl_status`, `lvl_offset`, `lvl_cal`, `lvl_os`, `lvl_dsp` | Gültigkeit, Kalibrierwert, kalibriert ja/nein, System, Sprachverarbeitung im Browser aktiv |
| `src_*`, `overall`, `approp` | Geräuschquellen, Gesamturteil, Angemessenheit (1–5) |
| `bp_eventful_uneventful`, `bp_pleasant_annoying`, `bp_vibrant_monotonous`, `bp_chaotic_calm` | Schieberegler (−1 … +1, positiv = erstgenannter Begriff) |
| `paq_*` | Acht Einzelskalen (1–5), nur bei der Variante „Einzelskalen“ |
| `paq_mode` | Verwendete Variante |
| `iso_pleasant`, `iso_eventful` | Projektion nach ISO/TS 12913-3 (−1 … +1) |
| `wb_index`, `wb_cat` | Befindlichkeitsindex 0–100 (nicht validiert) und Einordnung gut, neutral oder schlecht |
| `skipped` | Fragen, die bewusst übersprungen wurden |
| `prev` | Anzahl früherer Teilnahmen von diesem Browser (Hinweis auf Mehrfachteilnahme) |
| `status` | `complete`, `partial` (abgebrochen, aber abgeschickt) oder `test` |
