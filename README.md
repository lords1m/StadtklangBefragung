# Soundscape-Befragung zum Selbstausfüllen

Eine Web-App, die Passant:innen an einem Messpunkt selbst auf dem eigenen Smartphone öffnen, zum Beispiel über einen QR-Code. Ablauf: Einwilligung → aktuelles Befinden → Aufenthalt → mindestens 30 Sekunden Hinhören mit freier Hörbeschreibung → Geräuschquellen, Eindruck der Geräuschumgebung und Gesamturteil (angelehnt an DIN ISO/TS 12913-2:2020-11, Verfahren A) → Angaben zur Person. Die Antworten gehen an eine eigene Supabase-Datenbank. Die Teilnehmenden können dort nur einfügen, nichts lesen.

## Adressen

| Seite | Adresse | Für wen |
| --- | --- | --- |
| Befragung | https://lords1m.github.io/StadtklangBefragung/ | Teilnehmende (per QR-Code) |
| Konfiguration und Auswertung | https://lords1m.github.io/StadtklangBefragung/admin.html | Studienleitung |

Die Admin-Seite ist zwar öffentlich erreichbar, enthält aber keine Daten. Antworten sieht man dort nur nach Anmeldung mit einem Admin-Konto oder durch Laden einer eigenen Exportdatei.

## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Die Befragung. Keine externen Schriften, Skripte oder Tracker. |
| `config.js` | Einstellungen der Befragung (wird mit `admin.html` erzeugt) |
| `admin.html` | Konfiguration, QR-Codes, Datenabruf und Auswertung |
| `qrcode.js` | QR-Code-Erzeugung für `admin.html` (qrcode-generator 1.4.4, Kazuhiko Arase, MIT-Lizenz) |
| `supabase.sql` | Tabelle `responses`, nur Einfügen für Anonyme, Lesen nur für eingetragene Admin-Konten |

## 1. Datenbank einrichten (Supabase, ca. 15 Minuten)

1. Auf supabase.com ein kostenloses Konto und ein neues Projekt anlegen. Als Region **Central EU (Frankfurt)** wählen.
2. **Authentication → Users → Add user**: E-Mail und Passwort für das Admin-Konto anlegen, „Auto Confirm User“ aktivieren.
3. **Authentication → Sign In / Providers**: „Allow new users to sign up“ ausschalten.
4. In `supabase.sql` ganz unten `admin@example.org` durch die Admin-E-Mail ersetzen (mehrere möglich: `('a@x.de','b@y.de')`).
5. Im **SQL Editor** den Inhalt von `supabase.sql` einfügen und ausführen. Das Skript kann gefahrlos erneut ausgeführt werden.
6. In den Projekteinstellungen unter **API Keys** die **Project URL** und den **Publishable Key** (`sb_publishable_…`) kopieren. Den **Secret Key** niemals verwenden.

Hinweis: Kostenlose Supabase-Projekte werden bei längerer Inaktivität pausiert. Vor der Feldphase einmal prüfen, ob das Projekt aktiv ist.

## 2. Befragung konfigurieren

1. `admin.html` öffnen und im Abschnitt **Konfiguration** alles ausfüllen: Studienname, Kontakt, Datenschutz-Link, Messpunkte, Erhebungsphase, Mindest-Hördauer, Fragebogen-Variante, Project URL und Publishable Key.
2. Unten erscheint die fertige `config.js`. **Kopieren** und über **„config.js auf GitHub bearbeiten“** den gesamten Inhalt der Datei ersetzen, dann **Commit changes**.
3. GitHub Pages veröffentlicht die Änderung nach etwa einer Minute. Handys, die die Seite schon offen hatten, laden die neue Fassung spätestens nach etwa zehn Minuten.

Die Mindest-Hördauer legt nur die Studienleitung hier fest; Teilnehmende können sie nicht ändern. Solange Project URL oder Key fehlen, läuft die Befragung im **Testmodus** und überträgt nichts.

**Fragebogen-Variante für den Eindruck der Geräuschumgebung:**

- **Vier Schieberegler** (Standard): Gegensatzpaare ereignisreich–ereignisarm, angenehm–störend, lebendig–eintönig, chaotisch–ruhig. Gespeichert wird je Paar ein Wert von −1 bis +1, positiv in Richtung des erstgenannten Begriffs. ISOPleasant und ISOEventful werden mit derselben Projektion wie in ISO/TS 12913-3 berechnet. Das ist **keine wortgetreue Umsetzung von Verfahren A**, weil die Norm jedes der acht Attribute einzeln bewerten lässt. Vergleiche mit Studien nach Verfahren A sind deshalb nur eingeschränkt möglich.
- **Acht Einzelskalen** im Wortlaut der DIN ISO/TS 12913-2:2020-11.

## 3. Links und QR-Codes

`admin.html` erzeugt im Abschnitt **Links und QR-Codes** für jeden Messpunkt einen Link wie

```
https://lords1m.github.io/StadtklangBefragung/?ort=mp1&phase=nachher
```

samt QR-Code. Mit `?ort=` überspringt die Befragung die Frage nach dem Ort. Mit `&phase=` lässt sich die Erhebungsphase pro Aushang festlegen. **Drucken** erzeugt eine Seite pro Messpunkt als Aushang; einzelne Codes lassen sich als SVG speichern.

## 4. Testen

1. Einen QR-Link auf dem Handy öffnen und einmal komplett ausfüllen.
2. In `admin.html` unter **Daten laden** anmelden und prüfen, ob die Antwort erscheint.
3. Testzeilen in Supabase unter **Table Editor → responses** wieder löschen.

## 5. Auswerten

In `admin.html` unter **Daten laden** mit dem Admin-Konto anmelden. Die Antworten werden direkt aus Supabase geladen und nur im Browserfenster gehalten; beim Neuladen sind sie weg. Alternativ einen CSV- oder JSON-Export aus Supabase laden. Die Auswertung zeigt das Soundscape-Kreismodell nach Befindlichkeit, Gruppenmittel, Hörbeschreibungen, Werte je Messpunkt und, sobald es Vorher- und Nachher-Daten gibt, den Vergleich. **CSV herunterladen** liefert eine flache Tabelle für Excel, R oder Python.

## Akustische Messung parallel zur Befragung

ISO/TS 12913-2 verlangt zu jeder Bewertung eine kalibrierte Messung, möglichst binaural. Da Teilnehmende zu beliebigen Zeiten kommen, braucht jeder Messpunkt eine **durchgehend laufende Aufnahme**: Binaural- oder Ambisonics-Rekorder oder eine Messstation mit Messmikrofon. Die App speichert `listen_start` und `listen_end` in Ortszeit mit UTC-Versatz. Damit lässt sich jedem Fragebogen der passende Ausschnitt der Aufnahme zuordnen. Die Uhr des Rekorders dazu vorher synchronisieren. Wetterdaten lassen sich nachträglich über den Zeitstempel ergänzen, z. B. vom DWD.

## Datenschutz (Hinweise, keine Rechtsberatung)

- Angaben zum Befinden können Gesundheitsdaten nach Art. 9 DSGVO berühren. Die App holt deshalb eine ausdrückliche Einwilligung ein, inklusive Bestätigung „ab 18 Jahren“. Ergänzend nötig: verlinkte Datenschutzhinweise (`privacyUrl`), ein Eintrag im Verarbeitungsverzeichnis und gegebenenfalls die oder der Datenschutzbeauftragte.
- Befragung und Admin-Seite laden nichts von Drittanbietern. Auf dem Gerät speichert sie nur den laufenden Entwurf und noch nicht übertragene Antworten.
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
