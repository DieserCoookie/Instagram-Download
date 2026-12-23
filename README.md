<p align="center">
  <img src="assets/logo.svg" width="128" alt="Instagram Direktdownload">
</p>
<h1 align="center">Instagram Direktdownload</h1>
<p align="center"><strong>Reels direkt speichern, Fotos als JPG, PNG oder ZIP herunterladen.</strong></p>
<p align="center">
  <a href="Instagram-Download.user.js"><img src="https://img.shields.io/badge/Version-1.2.2-8054df" alt="Version 1.2.2"></a>
  <a href="https://www.tampermonkey.net/"><img src="https://img.shields.io/badge/Tampermonkey-24292f" alt="Tampermonkey"></a>
  <img src="https://img.shields.io/badge/Instagram-DE%20%7C%20EN-d62976" alt="Instagram auf Deutsch oder Englisch">
</p>
<p align="center">
  <a href="https://raw.githubusercontent.com/DieserCoookie/Instagram-Download/main/Instagram-Download.user.js"><img src="https://img.shields.io/badge/%E2%86%93%20%20Skript%20installieren-c32267?style=for-the-badge" alt="Skript installieren"></a>
</p>

## So funktioniert’s

Das Userscript ergänzt die Instagram-Leiste im Desktop-Browser um einen Download-Pfeil. Auch bei geöffneten DM-Reels sitzt der Pfeil links neben dem Lesezeichen. Fehlt im geöffneten Beitrag die Leiste oder ist der Platz durch Zähler oder andere Symbole belegt, erscheint er oben links auf dem Medium. Das Lesezeichen selbst funktioniert wie gewohnt.

![Illustration der Aktionsleiste mit hervorgehobenem Download-Pfeil](assets/preview.svg)

- **Reels und Videos** speicherst du per Klick auf den Pfeil. In Direktnachrichten öffnest du zuerst das geteilte Reel. Falls Instagram den Beitrag nicht eindeutig zuordnet, kannst du den kopierten Reel-Link einfügen.
- **Einzelne Bilder** speicherst du über „Dieses Foto“ als JPG oder PNG. Eine Umwandlung in PNG erhöht die Auflösung nicht.
- **Karussells** lassen sich über „Alle Fotos“ als ZIP mit nummerierten JPG- oder PNG-Dateien speichern. Videos bleiben außen vor. Ist gerade ein Video zu sehen, öffnet **Umschalt + Klick** auf den Pfeil die ZIP-Auswahl. Dafür muss Instagram die Beitragsdaten bereitstellen.
- **Bildumwandlung und ZIP-Erstellung** laufen lokal im Browser. Große PNG-Archive können viel Speicher belegen.
- **Ein Häkchen** zeigt kurz an, dass der Browser den Download gestartet hat.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/) und erlaube der Erweiterung, Nutzerskripte auszuführen.
2. Öffne [Instagram Direktdownload](https://raw.githubusercontent.com/DieserCoookie/Instagram-Download/main/Instagram-Download.user.js) und bestätige die Installation in Tampermonkey.
3. Lade [Instagram](https://www.instagram.com/) neu und öffne einen Beitrag.

## Häufige Fragen

<details>
<summary><strong>Warum sehe ich nur Quelltext?</strong></summary>

Öffne in Tampermonkey „Neues Skript erstellen“, ersetze den gesamten Inhalt durch den angezeigten Quelltext und speichere die Datei. Falls du schon eine Kopie hast, aktualisiere diese.

</details>

<details>
<summary><strong>Der Pfeil fehlt oder erscheint doppelt. Was kann ich tun?</strong></summary>

Prüfe, ob das Skript für Instagram aktiviert ist. Die Erkennung des Lesezeichens unterstützt deutsche und englische Beschriftungen. Öffne den Beitrag bei Bedarf einzeln. Bei zwei Pfeilen prüfe auch andere Erweiterungen wie Violentmonkey auf aktive Downloader.

</details>

<details>
<summary><strong>Welche Berechtigungen braucht das Skript?</strong></summary>

Mit <code>GM_xmlhttpRequest</code> lädt das Skript Dateien direkt von Instagram und den Meta-Medienservern unter <code>cdninstagram.com</code> und <code>fbcdn.net</code>. Für ZIP-Archive und bei einigen Videos fragt es mit deiner bestehenden Instagram-Sitzung die Medieninformationen ab. Es nutzt keinen externen Download-Dienst.

</details>

Änderungen an Instagram können die Funktion beeinträchtigen. [Melde ein Problem](https://github.com/DieserCoookie/Instagram-Download/issues/new) gerne mit Browser, Sprache und Beitragsart.

---

<sub>Unabhängiges Projekt von <a href="https://github.com/DieserCoookie">DieserCoookie</a> · Keine Verbindung zu Instagram oder Meta. Lade nur Inhalte herunter, für die du die nötigen Rechte hast.</sub>
