# Loewe

Steuern Sie Ihren Loewe-Fernseher aus Gladys, über Ihr lokales Netz (ohne Cloud und Konto).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Loewe** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** der Integration:

- **Adresse des Fernsehers**: IP-Adresse (oder Hostname) des Fernsehers. Geben Sie ihm im Router eine feste Adresse.
- **MAC-Adresse des Fernsehers** (optional): nötig, um den Fernseher aus dem Standby einzuschalten (Wake-on-LAN).
- **Aktualisierungsintervall**: wie oft der Zustand gelesen wird (mindestens eine Minute).

Nutzen Sie dann **Verbindung testen** (der Fernseher muss eingeschaltet sein). Fügen Sie im Reiter Erkennung das Gerät **Loewe TV** hinzu.

## Verwendung

Das Gerät bietet Ein/Aus, Lautstärke +/-, Stumm und Programm +/-. Der Zustand wird per Abfrage gelesen: Ein Fernseher im Standby antwortet im Netz nicht und erscheint daher als aus. Das Protokoll ist das der Loewe-Fernbedienungs-App; es ist nicht auf allen Loewe-Modellen geprüft.

## Szenen und Dashboards

- **Auslöser** _Fernseher ein- oder ausgeschaltet_: wird ausgelöst, wenn der Fernseher zwischen Ein und Standby wechselt (Filter auf den neuen Zustand; die Variable `state` ist `on` oder `off`).
- **Aktion** _Fernseher ein- oder ausschalten_ und _Fernbedienungstaste drücken_ (Lautstärke, Stumm, Programm).
- **Widget** _Loewe-Fernseher_: Zustand des Fernsehers mit Tasten für Ein/Aus, Lautstärke und Stumm.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-loewe/issues).
