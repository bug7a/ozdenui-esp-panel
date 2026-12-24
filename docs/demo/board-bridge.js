/* Bismillah */

/*

OzdenUI ESP Panel Website - The board in the browser - v26.11 (2026-11-05)

The page of the panel (panel/device.js, panel/panel.js: exact copies of ozdenui-esp-panel/web/) asks this file instead of a
board. So the demo of the site is the real page: nothing of it is drawn again here.

- In the frame of the site: the drawn board (js/sections/demo.js) sends its knob, its button and its touch pad with
  postMessage; this file answers like the sketch (ozdenui-panel.ino) and tells the site every request, so the LED of the
  drawing and the log of the site follow the page.
- Alone ("Open the page alone"): nothing sends a hand, so the made-up values of Device.readSample() move by themselves.
- The first run works here too: a new board is on its own network, shows its networks and joins one, as in the sketch.
  The button of the drawing held for 5 seconds forgets the network.

The address: ?board=esp8266 (the sensors of an ESP8266), ?lang=tr (the language of the page), ?new=1 (a new board).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const DemoBoard = {
    isInFrame: (window.parent !== window),
    knob: 0.45, // 0 ... 1
    isPressed: 0,
    isTouched: 0,
    pressedUntil: 0,
    upAt: 0, // ms: no answer before this time (the board is starting again)
    answerCount: 0,
    forgetTimer: null,
};

DemoBoard.ANSWER_DELAY_MS = 30; // a board on a home network
DemoBoard.SEARCH_MS = 1400; // WiFi.scanNetworks() stops a board for a while
DemoBoard.BUTTON_SHOW_MS = 1200; // the same as BUTTON_SHOW_MS of the sketch
DemoBoard.FORGET_HOLD_MS = 5000; // the same as FORGET_HOLD_MS of the sketch
DemoBoard.RESTART_DELAY_MS = 300; // the same as RESTART_DELAY_MS of the sketch
DemoBoard.RESTART_MS = 3000; // the same as tools/fake-board.js
DemoBoard.PAST_ANSWERS = 39; // the graphs of panel.js hold 40 values

DemoBoard.CHIPS = {
    esp32: { name: "ESP32-D0WD-V3", analogMax: 4095, heap: 214000, heapStep: 6000, hasTemperature: 1, hasTouch: 1 },
    esp8266: { name: "ESP8266", analogMax: 1023, heap: 41000, heapStep: 2000, hasTemperature: 0, hasTouch: 0 },
};

DemoBoard.address = new URLSearchParams(location.search);
DemoBoard.chip = DemoBoard.CHIPS[DemoBoard.address.get("board")] || DemoBoard.CHIPS.esp32;

// WHY: panel.js takes its language from the device; on the site the page follows the language of the site.
if (DemoBoard.address.get("lang")) {
    Object.defineProperty(navigator, "language", {
        get: function () { return DemoBoard.address.get("lang"); },
    });
}

// *** THE ANSWERS OF THE BOARD:

// The keys of stateJson() of the sketch: a sensor the chip does not have is not in the answer
DemoBoard.readState = function () {

    const state = Device.readSample();
    const chip = DemoBoard.chip;
    const noise = function (size) { return (Math.random() - 0.5) * size; };
    // WHY a slow wave and a little noise: a graph scales to its own values, so plain noise looks like a storm
    const drift = Math.sin(DemoBoard.answerCount * 0.35);

    DemoBoard.answerCount++;
    state.board = chip.name;
    state.heap = chip.heap + Math.round(noise(chip.heapStep));
    if (!chip.hasTemperature) delete state.temperature;
    if (!DemoBoard.isInFrame) return state;

    const analog = DemoBoard.knob * chip.analogMax + chip.analogMax * (drift * 0.006 + noise(0.003));
    state.analog = Math.round(basic.clamp(analog, 0, chip.analogMax));
    state.button = (DemoBoard.isPressed || Date.now() < DemoBoard.pressedUntil) ? 1 : 0;
    // WHY: on an ESP32 the value of a touch pin drops while it is touched
    if (chip.hasTouch) state.touch = Math.round((DemoBoard.isTouched ? 14 : 52) + drift * 2 + noise(1));
    return state;

};

DemoBoard.isStarting = function () {
    return Date.now() < DemoBoard.upAt;
};

// The answer of a request: the state of the board. A list: the answer of /api/networks
DemoBoard.answer = function (method, path, list = null, delay = DemoBoard.ANSWER_DELAY_MS) {
    return new Promise(function (resolve, reject) {
        setTimeout(function () {
            if (DemoBoard.isStarting()) {
                DemoBoard.tell({ kind: "request", method: method, path: path, status: 0 });
                reject(new Error("The board is starting."));
                return;
            }
            if (list) {
                DemoBoard.tell({ kind: "request", method: method, path: path, status: 200, json: JSON.stringify(list) });
                resolve(list);
                return;
            }
            const state = DemoBoard.readState();
            DemoBoard.tell({ kind: "request", method: method, path: path, status: 200, json: JSON.stringify(state), state: state });
            resolve(state);
        }, delay);
    });
};

// WHY: a page that has been open for a while. Empty graphs at the first look would say little.
// (history and METRICS are of panel.js; its start() makes the lists just before it calls Device.start())
DemoBoard.fillGraphs = function () {
    const keys = METRICS.map(function (metric) { return metric.key; }).concat(Device.info.sensors.map(function (sensor) { return sensor.key; }));
    for (let answer = 0; answer < DemoBoard.PAST_ANSWERS; answer++) {
        const state = DemoBoard.readState();
        keys.forEach(function (key) {
            if (key in state && state[key] !== null) historyOf(key).push(state[key]);
        });
    }
};

// What happens at a restart of the sketch: no answer for a while, then the first values again
DemoBoard.startAgain = function () {
    DemoBoard.upAt = Date.now() + DemoBoard.RESTART_MS;
    Device.sample.startedAt = DemoBoard.upAt;
    Device.sample.led = false;
    Device.sample.brightness = 128;
    DemoBoard.tell({ kind: "power", isOn: 0 });
    setTimeout(function () { DemoBoard.tell({ kind: "power", isOn: 1 }); }, DemoBoard.RESTART_MS);
};

// /api/forget, or the button held down: the board starts again on its own network, as a new board
DemoBoard.forgetNetwork = function () {
    Device.sample = Device.createSample(1);
    DemoBoard.startAgain();
};

// *** THE BRIDGE: device.js asks the board with these; panel.js does not know the difference

Device.start = function () {
    // WHY: alone there is no drawn board, so the values are made up, and the page says it with its own words
    Device.isSample = !DemoBoard.isInFrame;
    Device.hasInfo = true;
    // In the frame: the sketch as it comes, with no line of your own. Alone: the example of device.js
    Device.info = DemoBoard.isInFrame ? { sensors: [], switches: [], sliders: [], buttons: [] } : Device.sampleInfo();
    Device.info.chip = (DemoBoard.chip === DemoBoard.CHIPS.esp8266) ? "esp8266" : "esp32";
    Device.sample = Device.createSample();
    DemoBoard.fillGraphs();
    DemoBoard.tell({ kind: "ready" });
    return DemoBoard.answer("GET", "/api/state");
};

Device.read = function () {
    return DemoBoard.answer("GET", "/api/state");
};

Device.set = function (changes) {
    if (!DemoBoard.isStarting()) Device.setSample(changes);
    return DemoBoard.answer("POST", "/api/set?" + new URLSearchParams(changes));
};

Device.networks = function () {
    return DemoBoard.answer("GET", "/api/networks", Device.sampleNetworks(), DemoBoard.SEARCH_MS);
};

Device.join = function (name, password, panelPassword) {
    Device.joinSample(name, password);
    if (panelPassword) Device.sample.hasPassword = true;
    return DemoBoard.answer("POST", "/api/setup");
};

Device.forget = function () {
    const answer = DemoBoard.answer("POST", "/api/forget");
    // WHY a delay: the sketch answers first, then it restarts
    setTimeout(DemoBoard.forgetNetwork, DemoBoard.RESTART_DELAY_MS);
    return answer;
};

// panel.js has looked at the file (Device.whyNotFirmware): here it only takes the time of sending one
Device.update = function (file, onProgress) {
    return Device.updateSample(onProgress).then(function (state) {
        DemoBoard.answer("POST", "/api/update");
        setTimeout(DemoBoard.startAgain, DemoBoard.RESTART_DELAY_MS);
        return state;
    });
};

Device.restart = function () {
    const answer = DemoBoard.answer("POST", "/api/restart");
    // WHY a delay: the sketch answers first, then it restarts
    setTimeout(DemoBoard.startAgain, DemoBoard.RESTART_DELAY_MS);
    return answer;
};

// *** THE SITE:

DemoBoard.tell = function (message) {
    if (!DemoBoard.isInFrame) return;
    window.parent.postMessage(message, "*");
};

window.addEventListener("message", function (event) {

    if (event.source !== window.parent) return;

    const hand = event.data;
    // WHY pressedUntil: the page asks every second, so a short press must still be seen (as in the sketch)
    if (DemoBoard.isPressed && !hand.isPressed) {
        DemoBoard.pressedUntil = Date.now() + DemoBoard.BUTTON_SHOW_MS;
        clearTimeout(DemoBoard.forgetTimer);
    }
    if (!DemoBoard.isPressed && hand.isPressed) DemoBoard.forgetTimer = setTimeout(DemoBoard.forgetNetwork, DemoBoard.FORGET_HOLD_MS);
    DemoBoard.knob = hand.knob;
    DemoBoard.isPressed = hand.isPressed;
    DemoBoard.isTouched = hand.isTouched;
    if (hand.isResetPressed && !DemoBoard.isStarting()) DemoBoard.startAgain();

});
