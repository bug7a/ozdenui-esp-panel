/* Bismillah */

/*

fake-board.js - OzdenUI ESP Panel v0.1

A drawn board on this computer: it answers like ozdenui-panel.ino (the same gzipped files, the same headers, the same
API, the same password and Origin checks), so the page can be tried as it runs on a board, with no board and no Arduino.
The sketch itself as a program of this computer: tools/sketch-on-pc.js (it needs arduino-cli and a compiler).

USAGE: node tools/fake-board.js                  http://127.0.0.1:5600, an ESP8266 (Wi-Fi, A0, the button)
       node tools/fake-board.js --esp32          the sensors of an ESP32 (also the temperature and touch)
       node tools/fake-board.js --new            a new board: on its own network, it has no network to join yet
       node tools/fake-board.js --password abc   a panel with this password
       node tools/fake-board.js --own            with the examples of YOUR OWN VALUES in the sketch
       node tools/fake-board.js --port 5601

A restart (POST /api/restart) closes every connection for RESTART_MS, like a board that starts again.
The first run: the password wrong-password does not join; a network joined is saved, then the own network closes.
An update (POST /api/update): it looks at the file as the sketch does, then restarts; nothing is written.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const http = require("http");
const path = require("path");
const fs = require("fs");

const PROJECT = path.resolve(__dirname, "..");
const MANIFEST = path.join(PROJECT, "build/web-files.json");
const IS_ESP32 = process.argv.includes("--esp32");
const IS_NEW = process.argv.includes("--new");
const HAS_OWN_VALUES = process.argv.includes("--own");
const PORT = Number(process.argv[process.argv.indexOf("--port") + 1]) || 5600;
const RESTART_MS = 3000;
const PWM_MAX = 255;
const PANEL_USER = "admin";
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 63;
const SCAN_MS = 1500; // WiFi.scanNetworks() stops the board for this long
const JOIN_MS = 2000;
const OWN_NETWORK_LINGER_MS = 5000; // (the sketch: 90 s)
const WRONG_PASSWORD = "wrong-password";
const CHIP = IS_ESP32 ? "esp32" : "esp8266";
const FIRMWARE_BYTE = 0xE9;

const argumentAfter = function (name) {
    const index = process.argv.indexOf(name);
    return (index > -1) ? process.argv[index + 1] : "";
};

// *** THE BOARD:

const board = {
    startedAt: Date.now(),
    restartUntil: 0,
    led: false,
    brightness: 128,
    rssi: -61,
    temperature: 47.0,
    analog: IS_ESP32 ? 1850 : 12,
    buttonUntil: 0,
    // What the page saved in the flash
    savedNetwork: IS_NEW ? "" : "home-wifi",
    panelPassword: argumentAfter("--password"),
    isOwnNetwork: IS_NEW,
    join: "",
    joinName: "",
    joinPass: "",
    joinPanel: "",
    joinEndsAt: 0,
    ownNetworkClosesAt: 0,
    forgotAt: 0,
    // The examples of the sketch
    soil: 38,
    pump: false,
    dryAt: 35,
};

const SENSORS = HAS_OWN_VALUES ? [{ key: "soil", title: "Soil moisture", unit: "%" }] : [];
const SWITCHES = HAS_OWN_VALUES ? [{ key: "pump", title: "Water pump", pin: 14 }] : [];
const SLIDERS = HAS_OWN_VALUES ? [{ key: "dryAt", title: "Water it under", unit: "%", min: 0, max: 100 }] : [];
const BUTTONS = HAS_OWN_VALUES ? [{ key: "door", title: "Garage door" }] : [];

const step = function (size) {
    return (Math.random() - 0.5) * size;
};

const clamp = function (value, min, max) {
    return Math.min(max, Math.max(min, value));
};

// The same steps as watchJoin() and watchWifi() of the sketch
const moveJoin = function () {
    const now = Date.now();
    if (board.join === "trying" && now >= board.joinEndsAt) {
        if (board.joinPass === WRONG_PASSWORD) {
            board.join = "failed";
        } else {
            board.join = "done";
            board.savedNetwork = board.joinName;
            if (board.joinPanel) board.panelPassword = board.joinPanel;
            board.ownNetworkClosesAt = now + OWN_NETWORK_LINGER_MS;
        }
        board.joinPass = "";
        board.joinPanel = "";
    }
    if (board.join === "done" && now >= board.ownNetworkClosesAt) {
        board.join = "";
        board.isOwnNetwork = false;
    }
};

// The answer of GET /api/state (the keys of stateJson() in the sketch)
const readState = function () {
    const now = Date.now();
    moveJoin();
    board.rssi = Math.round(clamp(board.rssi + step(4), -82, -42));
    board.analog = Math.round(clamp(board.analog + step(IS_ESP32 ? 260 : 6), 0, IS_ESP32 ? 4095 : 1023));
    if (Math.random() < 0.05) board.buttonUntil = now + 1200;

    const state = {
        name: "ozdenui-panel",
        board: IS_ESP32 ? "ESP32-D0WD-V3" : "ESP8266",
        firmware: "0.1.1",
        ip: board.isOwnNetwork ? "192.168.4.1" : "192.168.1.42",
        wifi: board.isOwnNetwork ? "ozdenui-panel" : board.savedNetwork,
        ownNetwork: board.isOwnNetwork,
        wanted: board.isOwnNetwork ? board.savedNetwork : "",
        canForget: board.savedNetwork.length > 0,
        hasPassword: board.panelPassword.length > 0,
        join: board.join,
    };
    if (board.join === "done") state.homeIp = "192.168.1.42";
    state.rssi = board.isOwnNetwork ? null : board.rssi;
    if (IS_ESP32) {
        board.temperature = Math.round(clamp(board.temperature + step(0.6), 41, 58) * 10) / 10;
        state.temperature = board.temperature;
    }
    // WHY: reading a pin takes it, so the sketch leaves the free pins alone when there are values of your own
    if (IS_ESP32 && !HAS_OWN_VALUES) state.touch = (Math.random() < 0.1) ? 14 : 52 + Math.round(step(6));
    if (!HAS_OWN_VALUES) state.analog = board.analog;
    state.button = (now < board.buttonUntil) ? 1 : 0;
    state.heap = IS_ESP32 ? 214000 + Math.round(step(6000)) : 41000 + Math.round(step(2000));
    state.uptime = now - board.startedAt;
    state.led = board.led;
    state.brightness = board.brightness;
    if (HAS_OWN_VALUES) {
        board.soil = Math.round(clamp(board.soil + (board.pump ? 0.8 : -0.4), 5, 95) * 10) / 10;
        // loopMine() of the example
        if (board.soil < board.dryAt) board.pump = true;
        if (board.soil > board.dryAt + 10) board.pump = false;
        state.soil = board.soil;
        state.pump = board.pump;
        state.dryAt = board.dryAt;
    }
    return state;
};

// *** WHO IS ASKING: (isFromThisPage(), isAllowed() of the sketch)

const isFromThisPage = function (request) {
    const origin = request.headers.origin || "";
    if (!origin) return true;
    return origin.endsWith("//" + request.headers.host);
};

const hasRightPassword = function (request) {
    if (!board.panelPassword) return true;
    const right = "Basic " + Buffer.from(PANEL_USER + ":" + board.panelPassword).toString("base64");
    return request.headers.authorization === right;
};

const isAllowed = function (request, response) {
    if (!isFromThisPage(request)) {
        sendJson(response, { error: "origin" }, 403);
        return false;
    }
    if (!hasRightPassword(request)) {
        sendJson(response, { error: "password" }, 401);
        return false;
    }
    return true;
};

// *** THE SERVER:

if (!fs.existsSync(MANIFEST)) {
    console.error("The page is not packed yet. First: node tools/make-web-files.js");
    process.exit(1);
}
const files = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));

const sendJson = function (response, value, status = 200) {
    response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    response.end(JSON.stringify(value));
};

const sendFile = function (request, response, address) {
    const wanted = (address.pathname === "/") ? "/index.htm" : address.pathname;
    const file = files.find(function (item) { return item.path === wanted; });
    if (!file) {
        response.writeHead(404, { "Content-Type": "text/plain" });
        response.end("Not found");
        return;
    }
    const headers = { "Cache-Control": "no-cache", "ETag": file.tag };
    if (request.headers["if-none-match"] === file.tag) {
        response.writeHead(304, headers);
        response.end();
        return;
    }
    headers["Content-Type"] = file.type;
    headers["Content-Encoding"] = "gzip";
    response.writeHead(200, headers);
    response.end(fs.readFileSync(path.join(PROJECT, "build", file.file)));
};

const startRestart = function () {
    board.restartUntil = Date.now() + RESTART_MS;
    board.startedAt = board.restartUntil;
    board.led = false;
    board.brightness = 128;
    board.pump = false; // (the slider stays: the sketch keeps it in the flash)
    console.log("restart");
};

const isPasswordLength = function (text) {
    return text.length >= PASSWORD_MIN && text.length <= PASSWORD_MAX;
};

// POST /api/setup (startJoin() of the sketch)
const startJoin = function (response, values) {
    if (!board.isOwnNetwork || board.join === "done") {
        sendJson(response, { error: "not on its own network" }, 409);
        return;
    }
    const name = values.get("ssid") || "";
    const pass = values.get("pass") || "";
    const panel = values.get("panel") || "";
    const isPassOkay = (pass.length === 0) || isPasswordLength(pass);
    const isPanelOkay = (panel.length === 0) ? (board.panelPassword.length > 0) : isPasswordLength(panel);
    if (name.length === 0 || !isPassOkay || !isPanelOkay) {
        sendJson(response, { error: "values" }, 400);
        return;
    }
    board.join = "trying";
    board.joinName = name;
    board.joinPass = pass;
    board.joinPanel = panel;
    board.joinEndsAt = Date.now() + JOIN_MS;
    console.log("join: " + name);
    sendJson(response, readState());
};

// POST /api/update (receiveUpdate() and answerUpdate() of the sketch): the file is the first part of the form
const takeUpdate = function (request, response, body) {

    const refuse = function (reason, status) {
        console.log("update refused: " + reason);
        sendJson(response, { error: reason }, status);
    };

    if (!isFromThisPage(request)) return refuse("origin", 403);
    if (!board.panelPassword) return refuse("no password", 403);
    if (!hasRightPassword(request)) return refuse("password", 401);

    const fileAt = body.indexOf("\r\n\r\n") + 4;
    const file = body.subarray(fileAt);
    if (fileAt < 4 || body.indexOf("filename=") === -1) return refuse("no file", 400);
    if (file[0] !== FIRMWARE_BYTE || file.indexOf("@ozdenui-esp-panel:" + CHIP + ";") === -1) return refuse("not this panel", 400);

    console.log("update: " + file.length + " bytes");
    sendJson(response, readState());
    startRestart();

};

const answerApi = function (request, response, route, values) {

    if (!isAllowed(request, response)) return;

    if (route === "GET /api/info") return sendJson(response, { name: "ozdenui-panel", chip: CHIP, sensors: SENSORS, switches: SWITCHES, sliders: SLIDERS, buttons: BUTTONS });
    if (route === "GET /api/state") return sendJson(response, readState());
    if (route === "POST /api/set") {
        if (values.has("led")) board.led = (values.get("led") === "1");
        if (values.has("brightness")) board.brightness = clamp(parseInt(values.get("brightness"), 10) || 0, 0, PWM_MAX);
        SWITCHES.forEach(function (item) {
            if (values.has(item.key)) board[item.key] = (values.get(item.key) === "1");
        });
        SLIDERS.forEach(function (item) {
            if (values.has(item.key)) board[item.key] = clamp(parseInt(values.get(item.key), 10) || 0, item.min, item.max);
        });
        console.log("set: " + values.toString());
        return sendJson(response, readState());
    }
    if (route === "GET /api/networks") {
        const list = [
            { name: "home-wifi", rssi: -48, isOpen: false },
            { name: "home-wifi", rssi: -70, isOpen: false },
            { name: "say \"hi\" \\ 5G", rssi: -71, isOpen: false },
            { name: "office-guest", rssi: -80, isOpen: true },
            { name: "", rssi: -60, isOpen: false },
        ];
        setTimeout(function () { sendJson(response, list); }, SCAN_MS);
        return;
    }
    if (route === "POST /api/setup") return startJoin(response, values);
    if (route === "POST /api/forget") {
        board.savedNetwork = "";
        sendJson(response, readState());
        board.isOwnNetwork = true;
        startRestart();
        return;
    }
    if (route === "POST /api/restart") {
        sendJson(response, readState());
        startRestart();
        return;
    }
    sendJson(response, { error: "not found" }, 404);

};

const server = http.createServer(function (request, response) {

    // WHY destroy: a board that starts again does not answer at all
    if (Date.now() < board.restartUntil) {
        request.socket.destroy();
        return;
    }

    const address = new URL(request.url, "http://localhost");
    const route = request.method + " " + address.pathname;

    if (!address.pathname.startsWith("/api/")) {
        sendFile(request, response, address);
        return;
    }

    // WHY both: the board reads the address and a form in the body as one list
    const parts = [];
    request.on("data", function (part) { parts.push(part); });
    request.on("end", function () {
        const body = Buffer.concat(parts);
        if (route === "POST /api/update") {
            takeUpdate(request, response, body);
            return;
        }
        const values = new URLSearchParams(address.search);
        new URLSearchParams(body.toString("utf8")).forEach(function (value, key) { values.set(key, value); });
        answerApi(request, response, route, values);
    });

});

server.listen(PORT, "127.0.0.1", function () {
    console.log("The fake board (" + (IS_ESP32 ? "ESP32" : "ESP8266") + "): http://127.0.0.1:" + PORT);
});
