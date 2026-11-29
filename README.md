# micro:bit Fahrpult: Cytron ESP8266 + Waveshare Motortreiber

Diese Entwicklungsvariante ist fuer genau diesen Aufbau gedacht: Cytron ESP8266 als WLAN-Hotspot, Waveshare `pxt-Motor`, zwei Gleichstrommotoren und ein Servo an S2/P2. Die fruehere Variante fuer ELECFREAKS IoT:bit und DFRobot ist hier nicht enthalten.

## Anschluss

| Teil | micro:bit / Treiber | Verbindung |
| --- | --- | --- |
| Cytron ESP8266 RX | P0 | micro:bit P0 (TX) an ESP RX |
| Cytron ESP8266 TX | P1 | ESP TX an micro:bit P1 (RX) |
| Motor links | Waveshare Motor A | Motoranschluesse A |
| Motor rechts | Waveshare Motor B | Motoranschluesse B |
| Servo | Waveshare Servo S2 | Signal an P2 |
| Masse | GND | micro:bit, Cytron und Motortreiber gemeinsam verbinden |

Die Motoren und der Servo werden passend zum Waveshare-Treiber versorgt. P0/P1 bleiben fuer den Cytron reserviert; der Servo liegt an P2.

## MakeCode

Die Erweiterung ist `https://github.com/makl72/pxt-fahrpult/tree/restart-cytron-waveshare`. Im Block **beim Start** den Block **Fahrpult starten** einsetzen. Einen WLAN-Namen und ein Passwort mit mindestens 8 Zeichen eingeben. Fuer den ersten Versuch nur Buchstaben, Ziffern, Bindestrich oder Unterstrich verwenden.

Der Cytron ESP8266 startet damit ein eigenes WPA2-WLAN. Das iPad verbindet sich mit diesem WLAN. Eine Meldung "Kein Internet" ist dabei erwartbar; mit diesem WLAN verbunden bleiben. Danach in Safari `http://192.168.4.1` oeffnen.

Die Webseite liegt auf dem Roboter. Es gibt keinen Cloud-Broker, kein HiveMQ-/EMQX-Konto und keine mobile Datenverbindung. Richtung gedrueckt halten; beim Loslassen wird Stopp gesendet. Ein Watchdog stoppt beide Motoren, falls 600 ms kein weiterer Fahrbefehl ankommt.

## Sicherer Ersttest

1. Antriebsraeder frei anheben.
2. Programm auf den micro:bit laden und starten.
3. Auf das WLAN des Fahrpults wechseln.
4. `http://192.168.4.1` in Safari oeffnen.
5. Erst mit langsamem Tempo testen. Wenn eine Seite nicht erscheint oder der micro:bit ein Fehlerzeichen zeigt, nicht fahren.

Der Quellcode ist fuer die beschriebene Hardware vorbereitet. Vor einer Fahrt muessen die Verbindung und Motorlaufrichtung am echten Aufbau geprueft werden.

