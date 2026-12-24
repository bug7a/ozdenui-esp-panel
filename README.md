# OzdenUI ESP Panel

**An ESP32 or an ESP8266 that serves its own control panel.** A live graph for every sensor, a switch, a slider or a
button for what you want to control, on your phone or your computer, in your own Wi-Fi. You write **one line** for each;
the page draws itself. No cloud, no account, no app, no library to install, no web code.

![The panel on a phone and on a computer](images/panel.png)

```cpp
const PanelSensor SENSORS[]  = { { "soil",  "Soil moisture",  "%", readSoil } };
const PanelSwitch SWITCHES[] = { { "pump",  "Water pump",     14 } };
const PanelSlider SLIDERS[]  = { { "dryAt", "Water it under", "%", 0, 100, 35 } };
const PanelButton BUTTONS[]  = { { "door",  "Garage door",    openDoor } };
```

- **Set up from a phone:** a new board opens its own network, you choose yours from a list. No password in the code.
- **It decides on its own:** three lines in `loopMine()` water the plant, also when no page is open.
- **New firmware over Wi-Fi:** choose the file in the panel. The cable is needed only once.
- **It lives on a wall:** the router goes away and comes back, the power is cut, 49 days pass: it finds its way back.
- **A password** for the panel, and a plain **JSON API** for curl, Home Assistant or your own program.
- **Small:** the whole page is 53 KB, in the flash of the board with the sketch. It works with no internet.

**[Try the panel in your browser](https://bug7a.github.io/ozdenui-esp-panel/)** (made-up values, no board needed).

## 1. Put it on a board

You need an ESP32, ESP32-S3, ESP32-C3 or ESP8266 board with 4 MB of flash (NodeMCU, Wemos D1 mini, ESP32 DevKit...)
and a USB cable that carries data.

**From the browser, to try it:** open [the site](https://bug7a.github.io/ozdenui-esp-panel/#install) in Chrome or Edge on
a computer, connect the board, press Install. Nothing to download.

**With the Arduino IDE, for your own values:**

1. Download this repository (Code > Download ZIP) and open `ozdenui-panel/ozdenui-panel.ino`.
2. Boards Manager: install **esp32 by Espressif Systems**, or for an ESP8266 **esp8266 by ESP8266 Community** (it needs
   this address in Settings > Additional boards manager URLs:
   `https://arduino.esp8266.com/stable/package_esp8266com_index.json`).
3. Choose your board: "ESP32 Dev Module", "ESP32S3 Dev Module", "ESP32C3 Dev Module", "NodeMCU 1.0 (ESP-12E Module)" or
   "LOLIN(WEMOS) D1 R2 & mini". For an ESP32 also Tools > Partition Scheme > **Minimal SPIFFS (1.9MB APP with OTA)**:
   it leaves room for your libraries.
4. Upload.

**With PlatformIO:** open this folder, choose the line of your board in `platformio.ini`, then
`pio run -e esp32 -t upload`.

## 2. The first run

1. With your phone, join the Wi-Fi network **ozdenui-panel** (password `12345678`, only for this first run). The page
   opens by itself; if it does not, open http://192.168.4.1.
2. Choose your own network, write its password, and a password for the panel (8 letters or more). Press Join.
3. The page writes the new address. Go back to your own Wi-Fi and open it: **http://ozdenui-panel.local**, or the number
   (Ex: http://192.168.1.42) on a phone that does not know `.local` names.

A wrong password saves nothing: try again. The board keeps the network and comes back to it after a power cut.

## 3. Your own values

At the top of the sketch, under YOUR OWN VALUES. One line each; the examples are there, take away their `//`.

```cpp
float readSoil() {
    return constrain(map(analogRead(34), 3300, 1200, 0, 100), 0, 100); // %: 3300 was in dry soil, 1200 in water
}

const PanelSensor SENSORS[] = {
    // key    title            unit  read
    { "soil", "Soil moisture", "%",  readSoil },
};
```

| List | One line | On the page |
|---|---|---|
| `SENSORS` | `{ key, title, unit, read }` | A live graph. `read` is your function, called about once a second. `NAN`: no value now. |
| `SWITCHES` | `{ key, title, pin }` | A switch for that pin. A fourth value `true`: a relay module that turns on with LOW. Off when the board starts. |
| `SLIDERS` | `{ key, title, unit, min, max, start }` | A slider for a whole number. The board remembers it. A seventh value: your function `void changed(int value)`. |
| `BUTTONS` | `{ key, title, press }` | A button that calls your function. |

A key is a short name (letters and digits), different for each line: it is the name in the API too.

**What the board does on its own** goes into `loopMine()`. It runs also when nobody looks at the page:

```cpp
void loopMine() {
    const float soil = sensorValue("soil");
    if (soil < sliderValue("dryAt")) setSwitch("pump", true);
    if (soil > sliderValue("dryAt") + 10) setSwitch("pump", false);
}
```

`sensorValue(key)`, `sliderValue(key)`, `isSwitchOn(key)` and `setSwitch(key, true)` read and change your lines.
`setupMine()` runs once, at the start. Do not wait long in them (`delay(5000)`): the page would wait too.

### Pins that are safe to use

| Board | For a switch or a digital sensor | For `analogRead()` |
|---|---|---|
| ESP32 | 13, 14, 16 ... 19, 21 ... 23, 25 ... 27, 32, 33 | 32 ... 39 (the others do not work together with Wi-Fi) |
| ESP32-S3 | 4 ... 18, 21, 38 ... 42 | 1 ... 10 |
| ESP32-C3 | 3 ... 7, 10 | 0 ... 4 |
| ESP8266 | 4 (D2), 5 (D1), 12 (D6), 13 (D7), 14 (D5) | A0: 0 ... 1023 |

The panel itself uses the LED and the button of the board (GPIO 2 and 0; the ESP32-S3 its color LED, the ESP32-C3 its
color LED and GPIO 9). A pin you give to a switch is yours at once. To use GPIO 0 or 2 for something else, write `-1` for
`BUTTON_PIN` or `LED_PIN`.

## 4. Recipes

**Temperature and humidity with a DHT22** (library: "DHT sensor library" by Adafruit):

```cpp
#include <DHT.h>
DHT dht(4, DHT22);

float readRoom() { return dht.readTemperature(); }
float readHumidity() { return dht.readHumidity(); }

const PanelSensor SENSORS[] = {
    { "room",     "Room",     "°C", readRoom },
    { "humidity", "Humidity", "%",  readHumidity },
};

void setupMine() {
    dht.begin();
}
```

**A thermostat**, with that sensor and a relay for the heater. One degree between on and off, so the relay does not
click all the time; a sensor that is broken (`NAN`) turns the heater off:

```cpp
const PanelSwitch SWITCHES[] = { { "heater", "Heater", 14 } };
const PanelSlider SLIDERS[] = { { "target", "Keep it at", "°C", 5, 30, 20 } };

void loopMine() {
    const float room = sensorValue("room");
    if (isnan(room) || room > sliderValue("target") + 0.5) setSwitch("heater", false);
    else if (room < sliderValue("target") - 0.5) setSwitch("heater", true);
}
```

**A waterproof DS18B20** (libraries: "OneWire", "DallasTemperature"). Its answer takes a while, so it is asked for the
next reading each time:

```cpp
#include <OneWire.h>
#include <DallasTemperature.h>
OneWire wire(4);
DallasTemperature thermometer(&wire);

float readWater() {
    const float value = thermometer.getTempCByIndex(0);
    thermometer.requestTemperatures();
    return (value == DEVICE_DISCONNECTED_C) ? NAN : value;
}

const PanelSensor SENSORS[] = { { "water", "Water", "°C", readWater } };

void setupMine() {
    thermometer.begin();
    thermometer.setWaitForConversion(false);
    thermometer.requestTemperatures();
}
```

**A garage door**: a relay that presses the button of the door for half a second:

```cpp
void openDoor() {
    digitalWrite(26, HIGH);
    delay(500);
    digitalWrite(26, LOW);
}

const PanelButton BUTTONS[] = { { "door", "Garage door", openDoor } };

void setupMine() {
    pinMode(26, OUTPUT);
}
```

**A fan with a speed** (PWM on a pin; a slider with its own function):

```cpp
void setFan(int percent) {
    analogWrite(25, percent * 255 / 100);
}

const PanelSlider SLIDERS[] = { { "fan", "Fan", "%", 0, 100, 0, setFan } };
```

**Lights at a time of the day** (the board asks the internet for the time; the text is your time zone, from
[this list](https://github.com/nayarsystems/posix_tz_db/blob/master/zones.csv)):

```cpp
#include <time.h>
const char* TIME_ZONE = "CET-1CEST,M3.5.0,M10.5.0/3";

const PanelSwitch SWITCHES[] = { { "light", "Garden light", 14 } };
int lastMinute = -1;

void setupMine() {
#if defined(ESP8266)
    configTime(TIME_ZONE, "pool.ntp.org");
#else
    configTzTime(TIME_ZONE, "pool.ntp.org");
#endif
}

void loopMine() {
    const time_t now = time(nullptr);
    const struct tm* clock = localtime(&now);
    const int minute = clock->tm_hour * 60 + clock->tm_min;
    if (now < 1000000000 || minute == lastMinute) return; // the time is not here yet, or this minute is done
    lastMinute = minute;
    if (minute == 19 * 60) setSwitch("light", true);
    if (minute == 23 * 60 + 30) setSwitch("light", false);
}
```

**Two boards:** give each its own name in the sketch, `HOST_NAME = "kitchen"`: its page, its own network and its address
(http://kitchen.local) take it.

## 5. New firmware over Wi-Fi

1. In the Arduino IDE: Sketch > Export Compiled Binary. The file is in the `build` folder next to the sketch:
   `ozdenui-panel.ino.bin`. (Not the one with `merged`, `bootloader` or `partitions` in its name.)
2. In the panel, card "The board": New firmware > Choose a file > Install it. The board starts again, and the page opens
   by itself.

Or from a terminal: `curl -u admin:my-password -F firmware=@ozdenui-panel.ino.bin http://ozdenui-panel.local/api/update`

The board takes only a file of this sketch, for its own chip, that arrived whole. With anything else the old firmware
stays. The panel must have a password for it. It needs a board with 4 MB of flash.

## 6. The API

Everything the page does, your program can do too. With a password on the panel: HTTP Basic, the user name is `admin`.

```
curl -u admin:my-password http://ozdenui-panel.local/api/state
curl -u admin:my-password -X POST "http://ozdenui-panel.local/api/set?pump=1&dryAt=40"
```

| Request | Answer |
|---|---|
| `GET /api/state` | The values, as JSON: yours (`"soil":42,"pump":false,"dryAt":35`) and the ones of the board (below). |
| `POST /api/set?pump=1` | Changes your switches (0 / 1) and sliders, presses a button (`door=1`), the LED (`led=1`, `brightness=0...255`). The answer is the new state. |
| `GET /api/info` | The name and the chip of the board, and your lines: `sensors`, `switches`, `sliders`, `buttons`. |
| `POST /api/update` | A new firmware, as a form with a file. Errors: `no password`, `not this panel`, `cut`, `no room`, `not written`. |
| `POST /api/restart` | Answers, then restarts the board. |
| `GET /api/networks` | The Wi-Fi networks around the board. It takes 2 or 3 seconds, and the board does nothing else meanwhile. |
| `POST /api/setup` | On its own network only: joins a network (`ssid`, `pass`, `panel` in the body). `join` of the state tells how it goes. |
| `POST /api/forget` | Forgets the network, then restarts. The password of the panel stays. |

An error is `{"error":"..."}`: 401 the password, 403 a page of another site, 400 a wrong value.

The keys of the board in the state: `name`, `board`, `firmware`, `ip`, `wifi`, `ownNetwork`, `wanted` (the network it
looks for), `canForget`, `hasPassword`, `join`, `homeIp`, `rssi` (dBm), `temperature` (of the chip, ESP32), `button`,
`heap` (free bytes), `uptime` (ms), `led`, `brightness`; with no lines of your own also `touch` (ESP32) and `analog`
(A0). A key the board does not have is not there; `null` is a value that is missing now.

A slider is written into the flash 5 seconds after its last change, and only when it is another value. A program that
changes a slider every minute for years would still wear the flash out: use a switch for that.

**Home Assistant**, in `configuration.yaml`:

```yaml
rest:
  - resource: http://192.168.1.42/api/state
    username: admin
    password: my-password
    scan_interval: 10
    sensor:
      - name: "Soil moisture"
        value_template: "{{ value_json.soil }}"
        unit_of_measurement: "%"

switch:
  - platform: rest
    name: "Water pump"
    resource: http://192.168.1.42/api/set
    state_resource: http://192.168.1.42/api/state
    username: admin
    password: my-password
    headers:
      Content-Type: application/x-www-form-urlencoded
    body_on: "pump=1"
    body_off: "pump=0"
    is_on_template: "{{ value_json.pump }}"
```

## 7. When something does not work

| | |
|---|---|
| No port in the IDE | Many USB cables only charge: try another one. Some boards need the driver of their USB chip (CH340 or CP2102). |
| "Connecting...____" and the upload fails | Hold the BOOT (FLASH) button while it starts. |
| Windows: "A device attached to the system is not functioning" | The newest driver of the CH340 chip refuses some boards. Go back to an older one (many report that 3.5 works): Device Manager > Ports > the board > Driver > Roll Back Driver. |
| The network `ozdenui-panel` is not there | The board is on a network already, or the upload is not finished. Look at the Serial Monitor at 115200: it writes its address. |
| It can not join my network | The chips know only **2.4 GHz** Wi-Fi. A name for 2.4 and 5 GHz together is fine; a 5 GHz one is not in the list. |
| `ozdenui-panel.local` does not open | Some phones and networks do not know `.local` names, or need seconds for one (Chrome on a Mac can wait about 5 seconds for an ESP32, Windows asks your router first): use the number. Your router lists it, and it can give the board the same number every time. |
| I forgot the password of the panel | Hold the button of the board (BOOT or FLASH) for 5 seconds **while it runs**. It forgets the network and the password and opens its own network. |
| I want another Wi-Fi | Forget this Wi-Fi in the panel. Or do nothing: when its network is away for 15 seconds, the board opens its own (with the password of the panel). |
| "Sketch too big" | Tools > Partition Scheme > Minimal SPIFFS (1.9MB APP with OTA). Upload it once with USB. |
| A sensor shows "–" | Its function gave `NAN`: look at its wires and its pin. |

**What it is not made for:** the page is plain HTTP, as with most devices at home. Everybody on your Wi-Fi can see
the traffic, so do not open the board to the internet (no port forwarding); from outside use a VPN of your router. And a
switch in a web page is not a safety device: a heater or a pump that can do harm needs its own thermostat, fuse or float.

## 8. Your Wi-Fi in the code

If you do not want the first run, write `ozdenui-panel/arduino_secrets.h` (git leaves it alone). It wins over what the
page saved:

```c
#define SECRET_SSID "my-wifi"
#define SECRET_PASS "my-password"
#define SECRET_PANEL "a-password-for-the-panel"
```

## 9. Change the page

The page is in `web/`: plain JavaScript made with [basic.js](https://bug7a.github.io/basic.js/) and
[its components](https://bug7a.github.io/js-components/). Open `web/index.htm` in a browser: it works with no board, with
made-up values (`?new=1`: a board that is not set up yet). With [Node](https://nodejs.org):

```
node tools/make-web-files.js     # web/ -> ozdenui-panel/web_files.h, then upload the sketch (the other two need it once)
node tools/fake-board.js --own   # the page as it runs on a board: http://127.0.0.1:5600
node tools/check.js              # tries all of it in a hidden Chrome (npm install --no-save puppeteer-core)
```

| Folder | What is in it |
|---|---|
| `ozdenui-panel/` | The sketch, the page in it (`web_files.h`: made by the tool, do not edit it), and what answers to the `.local` name of an ESP8266 (`local_name.h`). |
| `web/` | The page: `panel.js` (what you see), `device.js` (asks the board), `basic/` and `comp/` (the library). |
| `tools/` | The tools above; `sketch-on-pc.js` (the sketch itself as a program of a computer, for `check.js --sketch`), `compile-all.js` (every chip). |

**With an AI assistant** (Claude Code, Codex, Cursor...): `AGENTS.md` tells it how this project works. "Add a DHT22 on pin
4 and a slider for the heater" is enough.

## What is tested

Every change runs the checks on GitHub: the sketch compiles for the four chips (Arduino core 3.x for the ESP32, 3.1.2 for the
ESP8266), and the page is tried in a browser against the ESP8266 sketch itself, running as a program: the first run,
the password, your own lines, the update, a router that goes away.

On a real board: v0.1.0 ran on an ESP8266 (ESP-12, 4 MB): the first run with a phone, the password, the LED and an update
over Wi-Fi. The ESP32, ESP32-S3 and ESP32-C3 compile, but nobody has written yet that they ran.

What no program can show is a real radio, a real relay and your phone. When your board does something else than this page
says, open an issue with its name and what the Serial Monitor writes.

## License

Apache License 2.0. Developed by [Buğra Özden](https://bug7a.github.io/). Developed with the help of Claude Code (Anthropic).
