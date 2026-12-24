/* Bismillah */

/*

device.js - OzdenUI ESP Panel v0.1

The bridge between the page and the board.

- On the board (ozdenui-panel.ino): GET api/info gives your own sensors, switches, sliders and buttons, GET api/state
  the values as JSON, POST api/set?led=1&brightness=128 changes them, GET api/networks lists the networks,
  POST api/setup joins one, POST api/forget forgets it, POST api/restart restarts the board, POST api/update takes a new
  firmware. A sensor the board does not have is not in the answer (an ESP8266 has no touch pin and no temperature); null
  is a sensor that has no value now.
- A panel with a password: every api/ request carries it (HTTP Basic). An answer 401 is an error with isLocked; this
  device remembers a password that worked (Device.setPassword).
- Anywhere else (Live Server, a file on the disk): there is no api/, so the page shows made-up values (Device.isSample,
  the sensors of an ESP32). The page can be drawn and tried without a board. ?new=1: a board that is not set up yet.
- WHY fetch every second, not a WebSocket: the web server of the ESP32 core has no WebSocket; with fetch the sketch
  needs no library of its own.

USAGE:
Device.start().then(showState);          // the first answer decides: the board, or the sample values
Device.read().then(showState);           // the values now
Device.set({ led: 1 }).then(showState);  // a change; the answer is the new state
Device.networks().then(showNetworks);    // [{ name, rssi, isOpen }]
Device.join("home-wifi", "its-password", "a-panel-password").then(showState); // state.join tells how it goes
Device.whyNotFirmware(bytes);            // "": this file is for this board. Else the key of the reason
Device.update(file, showPercent).then(waitForTheBoard); // error.reason: what the board says

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Device = {
    isSample: false,
    sample: null, // the values of the made-up board
    info: { chip: "", sensors: [], switches: [], sliders: [], buttons: [] }, // your own values (api/info)
    hasInfo: false,
    password: "", // the password of the panel, while this device knows it
};

Device.REQUEST_TIMEOUT_MS = 2500; // a board that does not answer in this time is "not answering"
Device.SEARCH_TIMEOUT_MS = 10000; // a search stops the board for a few seconds
Device.UPDATE_TIMEOUT_MS = 180000; // a firmware of 1 MB over a weak Wi-Fi
Device.PANEL_USER = "admin"; // the user name of HTTP Basic: the page asks only for the password
Device.PASSWORD_KEY = "ozdenui_panel_password";

Device.start = function () {
    Device.password = Device.password || basic.storage.load(Device.PASSWORD_KEY) || "";
    return Device.request("api/info")
        .then(function (info) {
            Device.info = info;
            Device.hasInfo = true;
            return Device.request("api/state");
        })
        .catch(function (error) {
            // WHY: a board that is only slow, or that asks for a password, stays a board (made-up values on a real
            // board would mislead). Only a page with no api/ at all is not on a board.
            if (!Device.isNoBoardError(error)) throw error;
            Device.isSample = true;
            Device.info = Device.sampleInfo();
            Device.sample = Device.createSample();
            return Device.readSample();
        });
};

Device.isNoBoardError = function (error) {
    return error.status === 404 || location.protocol === "file:";
};

Device.read = function () {
    if (Device.isSample) return Promise.resolve(Device.readSample());
    // WHY: a slow board may not have answered api/info at the start, and the page needs your own values
    if (!Device.hasInfo) return Device.start();
    return Device.request("api/state");
};

// changes: { led: 1 }, { brightness: 128 } (0 ... 255), { pump: 1 }, { dryAt: 40 }, { door: 1 } (yours, in the sketch)
Device.set = function (changes) {
    if (Device.isSample) {
        Device.setSample(changes);
        return Promise.resolve(Device.readSample());
    }
    return Device.request("api/set?" + new URLSearchParams(changes), "POST");
};

Device.restart = function () {
    if (Device.isSample) {
        Device.sample.startedAt = Date.now();
        return Promise.resolve(Device.readSample());
    }
    return Device.request("api/restart", "POST");
};

// The networks around the board
Device.networks = function () {
    if (Device.isSample) return Promise.resolve(Device.sampleNetworks());
    return Device.request("api/networks", "GET", null, Device.SEARCH_TIMEOUT_MS);
};

// WHY in the body: an address with a password can stay in the history of a browser
Device.join = function (name, password, panelPassword) {
    if (Device.isSample) {
        Device.joinSample(name, password);
        return Promise.resolve(Device.readSample());
    }
    return Device.request("api/setup", "POST", new URLSearchParams({ ssid: name, pass: password, panel: panelPassword }));
};

Device.forget = function () {
    if (Device.isSample) {
        Device.sample = Device.createSample(1);
        return Promise.resolve(Device.readSample());
    }
    return Device.request("api/forget", "POST");
};

// *** THE UPDATE OVER WI-FI:

// Every firmware of this panel has this text with its chip in it (UPDATE_MARK of the sketch)
Device.UPDATE_MARK = "@ozdenui-esp-panel:";
Device.FIRMWARE_BYTE = 0xE9;
Device.DESCRIPTION_AT = 32; // ESP32: a firmware has these four bytes there; a merged file (for USB) has the start code
Device.DESCRIPTION_BYTES = [0x32, 0x54, 0xCD, 0xAB];

// Looks at a file before it goes to the board. WHY here too (the board checks it again): a file of the wrong kind is
// told at once and in words, not after a minute of sending.
Device.whyNotFirmware = function (bytes) {
    const chip = Device.chipOfFirmware(bytes);
    if (!chip) return "updateNotPanel";
    if (chip !== Device.info.chip) return "updateOtherChip";
    if (bytes[0] !== Device.FIRMWARE_BYTE) return "updateMerged";
    if (chip === "esp8266") return "";
    const isPlain = Device.DESCRIPTION_BYTES.every(function (byte, index) { return bytes[Device.DESCRIPTION_AT + index] === byte; });
    return isPlain ? "" : "updateMerged";
};

// "esp32", "esp8266"...; "": it is not a firmware of this panel
Device.chipOfFirmware = function (bytes) {
    const text = new TextDecoder("latin1").decode(bytes);
    const at = text.indexOf(Device.UPDATE_MARK);
    if (at === -1) return "";
    const chipAt = at + Device.UPDATE_MARK.length;
    return text.slice(chipAt, text.indexOf(";", chipAt));
};

// onProgress(percent). WHY XMLHttpRequest: fetch does not tell how much of a file is sent
Device.update = function (file, onProgress) {
    if (Device.isSample) return Device.updateSample(onProgress);
    return new Promise(function (resolve, reject) {
        const form = new FormData();
        form.append("firmware", file, file.name);
        const request = new XMLHttpRequest();
        request.open("POST", "api/update");
        const headers = Device.passwordHeaders();
        Object.keys(headers).forEach(function (name) { request.setRequestHeader(name, headers[name]); });
        request.responseType = "json";
        request.timeout = Device.UPDATE_TIMEOUT_MS;
        request.upload.onprogress = function (event) { onProgress(Math.floor(event.loaded * 100 / event.total)); };
        request.onload = function () {
            if (request.status === 200) {
                resolve(request.response);
                return;
            }
            const error = Device.answerError(request.status);
            error.reason = request.response ? request.response.error : "";
            reject(error);
        };
        request.onerror = function () { reject(new Error("The connection broke")); };
        request.ontimeout = request.onerror;
        request.send(form);
    });
};

// "" forgets it. A password is remembered on this device from the moment it works.
Device.setPassword = function (password) {
    Device.password = password;
    if (password) basic.storage.save(Device.PASSWORD_KEY, password);
    else basic.storage.remove(Device.PASSWORD_KEY);
};

// A JSON answer of the board, or an error (a page that is not the board, no answer in time, the password)
Device.request = function (address, method = "GET", body = null, timeout = Device.REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeout);
    const options = { method: method, cache: "no-store", signal: controller.signal, headers: Device.passwordHeaders() };
    if (body) options.body = body;
    return fetch(address, options)
        .then(function (response) {
            if (!response.ok) throw Device.answerError(response.status);
            return response.json();
        })
        .finally(function () {
            clearTimeout(timer);
        });
};

Device.answerError = function (status) {
    const error = new Error("HTTP " + status);
    error.status = status;
    error.isLocked = (status === 401);
    return error;
};

Device.passwordHeaders = function () {
    if (!Device.password) return {};
    // WHY TextEncoder: btoa() takes only Latin letters, and a password can have any letter
    const bytes = new TextEncoder().encode(Device.PANEL_USER + ":" + Device.password);
    return { Authorization: "Basic " + btoa(String.fromCharCode.apply(null, bytes)) };
};

// *** THE SAMPLE BOARD: values that move like the real ones

Device.SAMPLE_RESTART_MS = 1500; // after an update the board is off for a moment
Device.SAMPLE_JOIN_MS = 2500; // as long as it takes a board to join a network
Device.SAMPLE_LINGER_MS = 6000; // the own network stays this long after the first run (OWN_NETWORK_LINGER_MS is longer)
Device.SAMPLE_OWN_IP = "192.168.4.1";
Device.SAMPLE_HOME_IP = "192.168.1.42";
Device.SAMPLE_OWN_NETWORK = "ozdenui-panel";
Device.SAMPLE_WATERING = 15; // % over "Water it under": there the pump stops
Device.PASSWORD_MIN = 8;

Device.sampleInfo = function () {
    return {
        name: "ozdenui-panel",
        chip: "esp32",
        sensors: [{ key: "soil", title: "Soil moisture", unit: "%" }],
        switches: [{ key: "pump", title: "Water pump", pin: 14 }],
        sliders: [{ key: "dryAt", title: "Water it under", unit: "%", min: 0, max: 100 }],
        buttons: [{ key: "door", title: "Garage door" }],
    };
};

// isNew 1 (or ?new=1): a board that is not set up yet: it is on its own network
Device.createSample = function (isNew = new URLSearchParams(location.search).has("new")) {
    return {
        name: "ozdenui-panel",
        board: "ESP32",
        firmware: "0.1.2",
        ip: isNew ? Device.SAMPLE_OWN_IP : Device.SAMPLE_HOME_IP,
        wifi: isNew ? Device.SAMPLE_OWN_NETWORK : "home-wifi",
        ownNetwork: !!isNew,
        canForget: !isNew,
        hasPassword: !isNew,
        join: "",
        joinName: "",
        joinWorks: false,
        joinEndsAt: 0,
        ownClosesAt: 0,
        rssi: -58,
        temperature: 46.5,
        heap: 214000,
        led: false,
        brightness: 128,
        startedAt: Date.now() - 4321000, // WHY: the board has been on for a while
        buttonUntil: 0,
        soil: 42,
        pump: false,
        dryAt: 35,
    };
};

Device.setSample = function (changes) {
    const keysOf = function (list) { return list.map(function (item) { return item.key; }); };
    const switches = keysOf(Device.info.switches);
    const numbers = ["brightness"].concat(keysOf(Device.info.sliders));
    Object.keys(changes).forEach(function (key) {
        if (numbers.indexOf(key) > -1) Device.sample[key] = Number(changes[key]);
        else if (key === "led" || switches.indexOf(key) > -1) Device.sample[key] = (changes[key] == 1);
    });
};

Device.sampleNetworks = function () {
    return [
        { name: "home-wifi", rssi: -48, isOpen: false },
        { name: "neighbor-5G", rssi: -71, isOpen: false },
        { name: "office-guest", rssi: -80, isOpen: true },
    ];
};

Device.joinSample = function (name, password) {
    const sample = Device.sample;
    const network = Device.sampleNetworks().find(function (item) { return item.name === name; });
    sample.join = "trying";
    sample.joinName = name;
    sample.joinWorks = (network && network.isOpen) || password.length >= Device.PASSWORD_MIN;
    sample.joinEndsAt = Date.now() + Device.SAMPLE_JOIN_MS;
};

// The first run of the made-up board: the same steps as watchJoin() of the sketch
Device.moveSampleJoin = function (now) {
    const sample = Device.sample;
    if (sample.join === "trying" && now >= sample.joinEndsAt) {
        sample.join = sample.joinWorks ? "done" : "failed";
        sample.ownClosesAt = now + Device.SAMPLE_LINGER_MS;
    }
    if (sample.join === "done" && now >= sample.ownClosesAt) {
        sample.join = "";
        sample.ownNetwork = false;
        sample.ip = Device.SAMPLE_HOME_IP;
        sample.wifi = sample.joinName;
        sample.canForget = true;
        sample.hasPassword = true;
    }
};

// The first lines of loopMine() a plant would need: water under the slider, stop a little over it
Device.moveSamplePump = function () {
    const sample = Device.sample;
    if (sample.soil < sample.dryAt) sample.pump = true;
    else if (sample.soil > sample.dryAt + Device.SAMPLE_WATERING) sample.pump = false;
};

Device.updateSample = function (onProgress) {
    const STEP_MS = 40;
    return new Promise(function (resolve) {
        let percent = 0;
        const timer = setInterval(function () {
            percent++;
            onProgress(percent);
            if (percent < 100) return;
            clearInterval(timer);
            const state = Device.readSample();
            Device.sample.startedAt = Date.now() + Device.SAMPLE_RESTART_MS;
            resolve(state);
        }, STEP_MS);
    });
};

Device.readSample = function () {

    const sample = Device.sample;
    const now = Date.now();
    const step = function (size) { return (Math.random() - 0.5) * size; };

    Device.moveSampleJoin(now);
    Device.moveSamplePump();

    sample.rssi = Math.round(basic.clamp(sample.rssi + step(4), -82, -42));
    sample.temperature = Math.round(basic.clamp(sample.temperature + step(0.6) + (sample.led ? 0.05 : -0.03), 41, 58) * 10) / 10;
    sample.heap = 214000 + Math.round(step(6000));
    if (Math.random() < 0.05) sample.buttonUntil = now + 1200;
    // The soil dries, and the pump wets it
    sample.soil = Math.round(basic.clamp(sample.soil + (sample.pump ? 3 : -0.4) + step(0.4), 20, 90) * 10) / 10;

    const state = {
        name: sample.name,
        board: sample.board,
        firmware: sample.firmware,
        ip: sample.ip,
        wifi: sample.wifi,
        ownNetwork: sample.ownNetwork,
        wanted: "",
        canForget: sample.canForget,
        hasPassword: sample.hasPassword,
        join: sample.join,
        rssi: sample.ownNetwork ? null : sample.rssi,
        temperature: sample.temperature,
        button: (now < sample.buttonUntil) ? 1 : 0,
        heap: sample.heap,
        uptime: Math.max(0, now - sample.startedAt),
        led: sample.led,
        brightness: sample.brightness,
    };
    if (sample.join === "done") state.homeIp = Device.SAMPLE_HOME_IP;
    // Your own values, as the sketch adds them
    Device.info.sensors.forEach(function (sensor) { state[sensor.key] = sample[sensor.key]; });
    Device.info.switches.concat(Device.info.sliders).forEach(function (item) { state[item.key] = sample[item.key]; });
    return state;

};
