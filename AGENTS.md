# OzdenUI ESP Panel: for the AI assistant

A sketch for an ESP32 or an ESP8266 that serves its own control panel. `README.md` is for the person; this file is what
you need to change the project without breaking it.

## The usual job: a sensor, a switch, a slider or a button

Change only `ozdenui-panel/ozdenui-panel.ino`, the part YOUR OWN VALUES at its top. **Never write web code for it**: the
page draws a card for every line of `SENSORS`, `SWITCHES`, `SLIDERS`, `BUTTONS`.

- The read / change / press functions stand over the list that names them. `#include` lines of a library can stand there
  too. What runs once goes into `setupMine()`, what the board decides on its own into `loopMine()`.
- A read function is called about once a second and gives a `float`; `NAN` is "no value now" (a broken sensor). Compare a
  `NAN` with `isnan()`: with `<` and `>` it is always false, and a heater would stay on.
- No long `delay()`: the page, the network and the other lines wait. Up to half a second is fine.
- The keys are letters and digits, each one once, and not a key of the board (`led`, `rssi`, `heap`... the list is in
  README, "The API"). `temperature`, `touch`, `analog`, `button` may be used by a sensor: it takes their place.
- Pins: the table in README ("Pins that are safe to use"). An ESP32 can not `analogRead()` the pins 0, 2, 4, 12 ... 15,
  25 ... 27 while Wi-Fi is on. An ESP8266 has one analog input, A0 (0 ... 1023).
- Two limits between on and off (a hysteresis) for a relay that follows a sensor.
- A slider is an `int` and is kept in the flash; do not change it from `loopMine()`.
- README, "Recipes", has complete examples (DHT22, DS18B20, thermostat, garage door, fan, time of the day). They compile.

## How it works

- `setup()` starts the switches first (a relay must not wait), then the settings, `setupMine()`, the sliders, the
  sensors, Wi-Fi, the server. `loop()` serves one request at a time and never blocks, except for a search of networks
  (2 or 3 seconds) and an update.
- The page (`web/`) is gzipped into `ozdenui-panel/web_files.h` by `node tools/make-web-files.js`. After every change in
  `web/` run it; never edit `web_files.h`. The page asks `GET /api/state` every second (no WebSocket: the web servers of
  the Arduino cores have none, and the sketch needs no library).
- `web/device.js` talks to the board, or makes values up when there is no `api/` (a page opened from the disk).
  `web/panel.js` draws. It is made with basic.js: no HTML, no CSS files; `web/basic/` and `web/comp/` are the library, do
  not edit them.
- The API is described in the header of the sketch. A change of it goes into four places: the sketch, `web/device.js`
  (with its made-up board), `tools/fake-board.js` and README.
- The board keeps its settings in one struct (`Settings`) with a mark. A change of that struct needs a new
  `SETTINGS_MARK`: else an old board would read wrong bytes. It also means that every board forgets its network with that
  update, so avoid it.
- An update over Wi-Fi is taken only when the file carries `UPDATE_MARK` with the name of this chip. Keep that check: a
  file of another chip makes a board that never starts again.
- The `.local` name of an ESP8266 is answered by `ozdenui-panel/local_name.h`, not by ESP8266mDNS: that library says
  nothing to a question for an IPv6 address, and Chrome on a Mac waits 5 seconds for it. An ESP32 uses its own ESPmDNS.
- Every time comparison goes through `isTime()` or a difference: `millis()` starts again from 0 after 49 days.

## Checks

```
node tools/make-web-files.js                       # after a change in web/
node tools/check.js                                # the page on a drawn board (seconds; npm install --no-save puppeteer-core)
arduino-cli compile --fqbn esp32:esp32:esp32:PartitionScheme=min_spiffs ozdenui-panel
arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 ozdenui-panel
node tools/sketch-on-pc.js <folder>                # the sketch as a program of this computer (arduino-cli, g++, make)
node tools/check.js --sketch <folder>              # the page on the sketch itself
```

Never write a Wi-Fi password into the sketch: `ozdenui-panel/arduino_secrets.h` is for it, and git leaves it alone.

## The code

Names that say what they do, short functions with early returns, named numbers. A comment says why, not what. English in
the code, English and Turkish on the page (`TEXTS` in `web/panel.js`: a new text goes into both).
