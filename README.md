# Instagram – Direktdownload

Ein Tampermonkey-Skript für Instagram im Desktop-Browser. Ein Klick auf den Download-Pfeil links neben dem Lesezeichen speichert das sichtbare Foto, Video oder Reel. Bei Karussells wählst du zuerst die gewünschte Seite aus.

## Installation

1. Installiere [Tampermonkey](https://www.tampermonkey.net/) und erlaube der Erweiterung, Nutzerskripte auszuführen.
2. **[Instagram – Direktdownload installieren](https://raw.githubusercontent.com/DieserCoookie/Instagram-Download/main/Instagram-Download.user.js)** und in Tampermonkey bestätigen.
3. Lade [Instagram](https://www.instagram.com/) neu.

Falls der Browser nur den Quelltext anzeigt, kopiere ihn vollständig in ein neues Tampermonkey-Skript und speichere es. Wenn du bereits eine manuelle Kopie hast, ersetze sie, damit der Pfeil nur einmal erscheint.

## Berechtigungen und Grenzen

Das Skript lädt Medien direkt von Instagram und den Meta-Medienservern unter cdninstagram.com und fbcdn.net. Dafür benötigt es die Tampermonkey-Berechtigung GM_xmlhttpRequest. Bei einigen Videos fragt es mit deiner bestehenden Instagram-Sitzung die Medieninformationen ab.

Die Erkennung des Lesezeichens unterstützt deutsche und englische Beschriftungen. Fehlt der Pfeil oder scheitert der Download, öffne den Beitrag einzeln. Änderungen an Instagrams Oberfläche oder internen Schnittstellen können die Funktion beeinträchtigen.

Lade nur Inhalte herunter, für die du die nötigen Rechte hast. Dieses unabhängige Projekt ist nicht mit Instagram oder Meta verbunden.
