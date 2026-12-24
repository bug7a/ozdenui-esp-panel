/* Bismillah */

/*

OzdenUI ESP Panel Website - Samples - v26.11 (2026-11-05)

The code of the page (shown, not run). SAMPLES.routes is ozdenui-esp-panel/ozdenui-panel/ozdenui-panel.ino and SAMPLES.poll
ozdenui-esp-panel/web/panel.js, a little shorter: change them together.
SAMPLES.ownValues is the top of the sketch with its examples, SAMPLES.platformio its platformio.ini, a little shorter.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const SAMPLES = {};

// *** HOW IT WORKS

SAMPLES.routes = [
    '// ozdenui-panel/ozdenui-panel.ino',
    'void startServer() {',
    '    server.on("/api/info", HTTP_GET, sendInfo);',
    '    server.on("/api/state", HTTP_GET, sendState);',
    '    server.on("/api/set", HTTP_POST, setValues);',
    '    server.on("/api/update", HTTP_POST, answerUpdate, receiveUpdate);',
    '    server.onNotFound(sendWebFile); // a file of the page',
    '    server.begin();',
    '}',
    '',
    '// A file of the page: the gzipped bytes, as they are',
    'server.sendHeader("Content-Encoding", "gzip");',
    'server.send_P(200, file->type, (PGM_P) file->data, file->size);',
].join("\n");

SAMPLES.poll = [
    '// web/panel.js: every second, ask and draw',
    'const poll = function () {',
    '    if (isReading) return; // a slow board gets no queue',
    '    isReading = true;',
    '    Device.read()',
    '        .then(applyState)',
    '        .catch(onReadFailed)',
    '        .finally(function () { isReading = false; });',
    '};',
    '',
    '// A switch on the page: a POST, the answer is the new state',
    'Device.set({ led: 1 }).then(applyState);',
].join("\n");

// *** YOUR OWN VALUES

SAMPLES.ownValues = [
    '// At the top of the sketch: one line for each',
    '',
    'float readSoil() {',
    '    return constrain(map(analogRead(34), 3300, 1200, 0, 100), 0, 100); // %',
    '}',
    '',
    'const PanelSensor SENSORS[] = {',
    '    // key    title            unit  read',
    '    { "soil", "Soil moisture", "%",  readSoil },',
    '};',
    '',
    'const PanelSwitch SWITCHES[] = {',
    '    // key    title         pin',
    '    { "pump", "Water pump", 14 },',
    '};',
    '',
    'const PanelSlider SLIDERS[] = {',
    '    // key     title             unit  min  max  start',
    '    { "dryAt", "Water it under", "%",  0,   100, 35 },',
    '};',
    '',
    '// The board waters on its own, also when no page is open',
    'void loopMine() {',
    '    const float soil = sensorValue("soil");',
    '    if (soil < sliderValue("dryAt")) setSwitch("pump", true);',
    '    if (soil > sliderValue("dryAt") + 10) setSwitch("pump", false);',
    '}',
].join("\n");

SAMPLES.makeWebFiles = 'node tools/make-web-files.js';

// *** INSTALL

SAMPLES.boardsUrl = 'https://arduino.esp8266.com/stable/package_esp8266com_index.json';

SAMPLES.secrets = [
    '// ozdenui-panel/arduino_secrets.h',
    '#define SECRET_SSID "my-wifi"',
    '#define SECRET_PASS "my-password"',
    '#define SECRET_PANEL "a-password-for-the-panel"',
].join("\n");

SAMPLES.cli = [
    '# An ESP32',
    'arduino-cli core install esp32:esp32',
    'arduino-cli compile --fqbn esp32:esp32:esp32:PartitionScheme=min_spiffs ozdenui-panel',
    'arduino-cli upload -p /dev/ttyUSB0 --fqbn esp32:esp32:esp32:PartitionScheme=min_spiffs ozdenui-panel',
    '',
    '# An ESP8266 (NodeMCU)',
    'arduino-cli config add board_manager.additional_urls ' + SAMPLES.boardsUrl,
    'arduino-cli core update-index',
    'arduino-cli core install esp8266:esp8266',
    'arduino-cli compile --fqbn esp8266:esp8266:nodemcuv2 ozdenui-panel',
    'arduino-cli upload -p /dev/ttyUSB0 --fqbn esp8266:esp8266:nodemcuv2 ozdenui-panel',
].join("\n");

SAMPLES.platformio = [
    '; platformio.ini (in the repository)',
    '[platformio]',
    'src_dir = ozdenui-panel',
    '',
    '[env:esp32]',
    'platform = espressif32',
    'board = esp32dev',
    'framework = arduino',
    'board_build.partitions = min_spiffs.csv',
    '',
    '[env:esp8266]',
    'platform = espressif8266',
    'board = nodemcuv2',
    'framework = arduino',
    '',
    '; pio run -e esp32 -t upload',
].join("\n");

// What the sketch writes on a new board (the printf lines of ozdenui-panel.ino)
SAMPLES.serial = [
    'ozdenui-panel 0.1.2 (ESP32-D0WD-V3)',
    'Its own network: ozdenui-panel (password: 12345678)',
    'Open http://ozdenui-panel.local or http://192.168.4.1',
].join("\n");

// *** API

SAMPLES.state = [
    '{',
    '    "name": "ozdenui-panel",',
    '    "board": "ESP32-D0WD-V3",',
    '    "firmware": "0.1.2",',
    '    "ip": "192.168.1.42",',
    '    "wifi": "home-wifi",',
    '    "ownNetwork": false,',
    '    "wanted": "",',
    '    "canForget": true,',
    '    "hasPassword": true,',
    '    "join": "",',
    '    "rssi": -58,',
    '    "temperature": 46.5,',
    '    "button": 0,',
    '    "heap": 214000,',
    '    "uptime": 4321000,',
    '    "led": false,',
    '    "brightness": 128,',
    '    "soil": 42,',
    '    "pump": false,',
    '    "dryAt": 35',
    '}',
].join("\n");

SAMPLES.curl = [
    '# Read the values',
    'curl -u admin:my-password http://ozdenui-panel.local/api/state',
    '',
    '# The LED on, at half brightness',
    'curl -u admin:my-password -X POST \\',
    '    "http://ozdenui-panel.local/api/set?led=1&brightness=128"',
    '',
    '# A new firmware',
    'curl -u admin:my-password -F firmware=@ozdenui-panel.ino.bin \\',
    '    http://ozdenui-panel.local/api/update',
].join("\n");
