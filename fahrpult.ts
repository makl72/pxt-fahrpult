/**
 * BOT / CTRL restart: Cytron ESP8266 SoftAP + Waveshare pxt-Motor.
 * The phone joins the robot's Wi-Fi and opens http://192.168.4.1.
 * No cloud broker, account, or internet connection is used.
 */
//% color="#568719" weight=100 icon="\uf11b" block="Fahrpult"
namespace fahrpult {
    let gestartet = false
    let links = 0
    let rechts = 0
    let servoWinkel = 90
    let letzterFahrbefehl = 0

    function motorSetzen(m: Motor, wert: number): void {
        wert = Math.max(-100, Math.min(100, Math.round(wert)))
        if (wert == 0) {
            MotorDriver.MotorStop(m)
        } else {
            let tempo = Math.max(1, Math.min(16, Math.round(Math.abs(wert) * 16 / 100)))
            MotorDriver.MotorRun(m, wert > 0 ? Dir.forward : Dir.backward, tempo)
        }
    }

    function motorenSetzen(l: number, r: number): void {
        links = Math.max(-100, Math.min(100, l))
        rechts = Math.max(-100, Math.min(100, r))
        motorSetzen(Motor.A, links)
        motorSetzen(Motor.B, rechts)
        if (links != 0 || rechts != 0) letzterFahrbefehl = input.runningTime()
    }

    function servoSetzen(winkel: number): void {
        servoWinkel = Math.max(0, Math.min(180, Math.round(winkel)))
        MotorDriver.ServoTurnAngle(Servo.S2, servoWinkel)
    }

    function parameter(query: string, name: string): string {
        const teile = query.split("&")
        for (let i = 0; i < teile.length; i++) {
            const gleich = teile[i].indexOf("=")
            if (gleich > 0 && teile[i].substr(0, gleich) == name) return teile[i].substr(gleich + 1)
        }
        return ""
    }

    function htmlSeite(): string {
        return "<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'><title>Fahrpult</title><style>body{margin:0;background:#111522;color:#f4f5fb;font:16px Arial;text-align:center}main{max-width:420px;margin:auto;padding:18px}h1{color:#c7f253}#status{padding:10px;color:#c7f253}.pad{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:14px auto;max-width:300px}.pad button,button{border:1px solid #596078;border-radius:16px;background:#252b3b;color:white;font-size:25px;min-height:68px;touch-action:none}.pad .stop{background:#e34854;font-size:17px;font-weight:bold}label{display:block;text-align:left;margin:18px 2px}input{width:100%;accent-color:#c7f253}small{color:#a9aec0}</style></head><body><main><h1>BOT / CTRL</h1><div id=status>Fahrpult verbunden</div><div class=pad><span></span><button data-dir=up>&#9650;</button><span></span><button data-dir=left>&#9664;</button><button class=stop id=stop>STOP</button><button data-dir=right>&#9654;</button><span></span><button data-dir=down>&#9660;</button><span></span></div><label>Tempo <b id=v>40</b>%<input id=speed type=range min=15 max=100 value=40></label><label>Servo <b id=a>90</b>&deg;<input id=servo type=range min=0 max=180 value=90></label><small>Zum Fahren Richtung halten. Loslassen stoppt.</small></main><script>let L=0,R=0,S=90,V=40,T=0;const status=document.querySelector('#status');function send(){fetch('/cmd?l='+L+'&r='+R+'&s='+S,{cache:'no-store'}).then(()=>status.textContent='Fahrpult verbunden').catch(()=>status.textContent='Verbindung verloren')}function set(d){if(d==='up'){L=V;R=V}else if(d==='down'){L=-V;R=-V}else if(d==='left'){L=-V;R=V}else if(d==='right'){L=V;R=-V}}document.querySelectorAll('[data-dir]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(b.dataset.dir);send();clearInterval(T);T=setInterval(send,180)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{clearInterval(T);L=R=0;send()}});document.querySelector('#stop').onclick=()=>{clearInterval(T);L=R=0;send()};document.querySelector('#speed').oninput=e=>{V=+e.target.value;document.querySelector('#v').textContent=V};document.querySelector('#servo').oninput=e=>{S=+e.target.value;document.querySelector('#a').textContent=S;send()};send()</script></body></html>"
    }

    function httpAntwort(id: number, status: string, typ: string, body: string): void {
        const kopf = "HTTP/1.1 " + status + "\r\nContent-Type: " + typ + "\r\nContent-Length: " + body.length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n"
        const antwort = kopf + body
        serial.writeString("AT+CIPSEND=" + id + "," + antwort.length + "\r\n")
        basic.pause(40)
        serial.writeString(antwort)
        basic.pause(40)
        serial.writeString("AT+CIPCLOSE=" + id + "\r\n")
    }

    function anfrageVerarbeiten(line: string): void {
        if (!line.startsWith("+IPD,")) return
        const komma1 = line.indexOf(",")
        const komma2 = line.indexOf(",", komma1 + 1)
        const doppelpunkt = line.indexOf(":", komma2 + 1)
        if (komma2 < 0 || doppelpunkt < 0) return
        const id = parseInt(line.substr(komma1 + 1, komma2 - komma1 - 1))
        const http = line.substr(doppelpunkt + 1)
        const leer1 = http.indexOf(" ")
        const leer2 = http.indexOf(" ", leer1 + 1)
        if (leer1 < 0 || leer2 < 0) return
        const route = http.substr(leer1 + 1, leer2 - leer1 - 1)
        if (route == "/" || route.startsWith("/?")) {
            httpAntwort(id, "200 OK", "text/html; charset=utf-8", htmlSeite())
            return
        }
        if (route.startsWith("/cmd?")) {
            const frage = route.indexOf("?")
            const query = route.substr(frage + 1)
            const lText = parameter(query, "l")
            const rText = parameter(query, "r")
            const sText = parameter(query, "s")
            if (lText != "" && rText != "") {
                const l = parseInt(lText)
                const r = parseInt(rText)
                if (l >= -100 && l <= 100 && r >= -100 && r <= 100) motorenSetzen(l, r)
            }
            if (sText != "") {
                const s = parseInt(sText)
                if (s >= 0 && s <= 180) servoSetzen(s)
            }
            httpAntwort(id, "204 No Content", "text/plain", "")
            return
        }
        httpAntwort(id, "404 Not Found", "text/plain", "")
    }

    /** Startet den direkten WLAN-Hotspot und den lokalen Controller. Passwort: 8-63 Zeichen. */
    //% blockId=fahrpult_start block="Fahrpult starten WLAN-Name %ssid Passwort %passwort"
    //% ssid.defl="Fahrpult" passwort.defl=""
    //% weight=100 blockGap=8
    export function starten(ssid: string, passwort: string): void {
        if (gestartet) return
        if (ssid.length < 1 || ssid.length > 32 || passwort.length < 8 || passwort.length > 63) {
            basic.showString("PASS?")
            return
        }
        basic.showString("START")
        esp8266.init(SerialPin.P0, SerialPin.P1, BaudRate.BaudRate115200)
        if (!esp8266.isESP8266Initialized()) {
            basic.showIcon(IconNames.No)
            return
        }
        MotorDriver.MotorStop(Motor.A)
        MotorDriver.MotorStop(Motor.B)
        servoSetzen(90)
        const bereit = esp8266.sendCommand("AT+CWMODE=2", "OK", 3000)
            && esp8266.sendCommand("AT+CWSAP=\"" + ssid + "\",\"" + passwort + "\",1,3", "OK", 5000)
            && esp8266.sendCommand("AT+CIPMUX=1", "OK", 3000)
            && esp8266.sendCommand("AT+CIPSERVER=1,80", "OK", 3000)
        if (!bereit) {
            basic.showIcon(IconNames.No)
            return
        }
        serial.setRxBufferSize(256)
        serial.onDataReceived(serial.delimiters(Delimiters.NewLine), function () {
            anfrageVerarbeiten(serial.readUntil(serial.delimiters(Delimiters.NewLine)))
        })
        gestartet = true
        basic.showString("192.168.4.1")
        control.inBackground(function () {
            while (true) {
                if ((links != 0 || rechts != 0) && input.runningTime() - letzterFahrbefehl > 600) {
                    links = 0
                    rechts = 0
                    motorSetzen(Motor.A, 0)
                    motorSetzen(Motor.B, 0)
                }
                basic.pause(50)
            }
        })
    }
}

