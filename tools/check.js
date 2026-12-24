/* Bismillah */

/*

check.js - OzdenUI ESP Panel v0.1

Tries the page in headless Chrome as it runs on a board, and prints every check; it ends with ALL PASS, or with the
number of the failed ones (exit code 1). Run tools/make-web-files.js first.
- Your own values: a graph, a switch, a slider and a button of the sketch, and what the board gets from them.
- The first run: the networks, a wrong password, the right one, the new address, the own network closes.
- The password of the panel: the page asks, a wrong one is refused, this device remembers the right one.
- Forget this Wi-Fi: back to the own network, the password stays.
- The API: 401 with no password, 403 from another site, 200 with the password and no Origin (curl).
- The update over Wi-Fi: the wrong files are told, the right one is written, the page opens again.
- The .local name: IPv4 has an answer, and so has IPv6 ("there is none": a browser must not wait for it).
- No board: the page shows made-up values and says so.

USAGE: node tools/check.js                     against the drawn board (tools/fake-board.js): seconds
       node tools/check.js --sketch <folder>   against the sketch itself (made by tools/sketch-on-pc.js <folder>). Also
                                               what only the sketch has: the pins, the flash, the button, a router that
                                               goes away
It needs Google Chrome (or CHROME_PATH) and puppeteer-core: npm install --no-save puppeteer-core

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
const os = require("os");
const dgram = require("dgram");
const { spawn } = require("child_process");

const PROJECT = path.resolve(__dirname, "..");
// The page finds basic.js in its own folder, or in the repository it is developed in
const HAS_OWN_LIBRARY = fs.existsSync(path.join(PROJECT, "web/basic"));
const WEB_ROOT = HAS_OWN_LIBRARY ? PROJECT : path.resolve(PROJECT, "../../..");
const IS_WINDOWS = process.platform === "win32";
const MSYS_FOLDER = "C:\\msys64\\usr\\bin"; // the programs of tools/sketch-on-pc.js need its library on Windows

const sketchAt = process.argv.indexOf("--sketch");
const SKETCH = (sketchAt > -1) ? path.resolve(process.argv[sketchAt + 1] || "") : "";
const CHIP = SKETCH ? "esp8266" : "esp32";
const OTHER_CHIP = SKETCH ? "esp32" : "esp8266";

const FIRST_PORT = 5621;
const FIRST_SHIFT = 8100; // the ports of the sketch: 80 + 8100, the next one 100 more
const PANEL_PASSWORD = "panel-pass-1";
const WIFI_PASSWORD = "wifi-pass-1";
const HOME = "home-wifi";
const RESTART_MS = 500;
const KEYBOARD_WAIT_MS = 1500; // longer than the page waits after a resize, and than one question to the board
const ANSWER_MS = 15000; // how long a check waits for what must happen

const wait = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

// true as soon as test() is; false when it is not in this time
const becomes = async function (test, ms = ANSWER_MS) {
    const endsAt = Date.now() + ms;
    while (Date.now() < endsAt) {
        try {
            if (await test()) return true;
        } catch (error) { /* a board that starts again does not answer */ }
        await wait(100);
    }
    return false;
};

// *** THE TOOLS OF THIS COMPUTER:

const findPuppeteer = function () {
    const places = ["puppeteer-core", "puppeteer", path.join(WEB_ROOT, "__video/node_modules/puppeteer-core")];
    for (const place of places) {
        try {
            return require(place);
        } catch (error) { /* the next one */ }
    }
    console.error("puppeteer-core is missing: npm install --no-save puppeteer-core");
    process.exit(1);
};

const findChrome = function () {
    const places = [
        process.env.CHROME_PATH,
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
    ];
    const found = places.find(function (place) { return place && fs.existsSync(place); });
    if (found) return found;
    console.error("Google Chrome is missing: give its place in CHROME_PATH");
    process.exit(1);
};

// *** A BOARD: the drawn one, or the sketch as a program

const boards = [];

// options: { isNew, isOwn, password }
const startBoard = async function (options) {
    const board = SKETCH ? startSketch(options) : startFake(options);
    boards.push(board);
    board.address = "http://127.0.0.1:" + board.port + "/";
    await becomes(async function () { return (await ask(board, "GET", "/index.htm")).status === 200; });
    if (SKETCH && options.password) await joinHome(board, options.password);
    return board;
};

const startFake = function (options) {
    const port = FIRST_PORT + boards.length;
    const flags = ["--port", String(port), "--esp32"];
    if (options.isNew) flags.push("--new");
    if (options.isOwn) flags.push("--own");
    if (options.password) flags.push("--password", options.password);
    const child = spawn(process.execPath, [path.join(__dirname, "fake-board.js")].concat(flags), { stdio: "ignore" });
    return { port: port, stop: function () { child.kill(); } };
};

// Its flash, its pins and what it sees are files in a folder of its own (tools/sketch-on-pc/board.cpp)
const startSketch = function (options) {

    const shift = FIRST_SHIFT + boards.length * 100;
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "esp-panel-"));
    const program = path.join(SKETCH, (options.isOwn ? "panel-own" : "panel-empty") + (IS_WINDOWS ? ".exe" : ""));
    const environment = Object.assign({}, process.env, { BOARD_CONTROL: path.join(folder, "board.txt").split(path.sep).join("/") });
    if (IS_WINDOWS) environment.Path = MSYS_FOLDER + ";" + process.env.Path;
    let child = null;
    let isStopped = false;

    // A restart of the board ends the program: it is started again, as the power does
    const run = function () {
        child = spawn(program, ["-s", String(shift)], { cwd: folder, env: environment, stdio: "ignore" });
        child.on("exit", function () {
            board.starts++;
            if (!isStopped) setTimeout(run, RESTART_MS);
        });
    };

    const board = {
        port: 80 + shift,
        starts: 1,
        stop: function () {
            isStopped = true;
            child.kill();
        },
        // Ex: { router: 0 }: the home network is away
        sees: function (values) {
            fs.writeFileSync(path.join(folder, "board.txt"), Object.keys(values).map(function (key) { return key + " " + values[key]; }).join("\n") + "\n");
        },
        pins: function () { return readText(path.join(folder, "pins.txt")).trim().split(/\r?\n/); },
        written: function () { return fs.existsSync(path.join(folder, "update.bin")) ? fs.readFileSync(path.join(folder, "update.bin")) : null; },
        clean: function () { fs.rmSync(folder, { recursive: true, force: true }); },
    };
    board.sees({ router: 1, button: 0, phones: 0 });
    run();
    return board;

};

const readText = function (file) {
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
};

// The first run with no page: the board joins the home network and gets its password
const joinHome = async function (board, password) {
    await ask(board, "POST", "/api/setup", {}, "ssid=" + HOME + "&pass=" + WIFI_PASSWORD + "&panel=" + password);
    await becomes(async function () { return (await readState(board, password)).ownNetwork === false; });
};

// A request as curl or another site sends it
const ask = function (board, method, address, headers = {}, body = null) {
    return new Promise(function (resolve, reject) {
        const options = { host: "127.0.0.1", port: board.port, method: method, path: address, headers: Object.assign({}, headers), agent: false };
        if (body !== null) {
            options.headers["Content-Length"] = Buffer.byteLength(body);
            if (!options.headers["Content-Type"]) options.headers["Content-Type"] = "application/x-www-form-urlencoded";
        }
        const request = http.request(options, function (response) {
            let text = "";
            response.on("data", function (part) { text += part; });
            response.on("end", function () { resolve({ status: response.statusCode, body: text, headers: response.headers }); });
        });
        request.on("error", reject);
        request.setTimeout(ANSWER_MS, function () { request.destroy(new Error("no answer")); });
        if (body !== null) request.write(body);
        request.end();
    });
};

const basicHeader = function (password) {
    return { Authorization: "Basic " + Buffer.from("admin:" + password).toString("base64") };
};

const readState = async function (board, password = "") {
    return JSON.parse((await ask(board, "GET", "/api/state", password ? basicHeader(password) : {})).body);
};

// *** THE PAGE:

const openPage = async function (browser, address, report, language = "en") {
    const context = await browser.createBrowserContext();
    const tab = await context.newPage();
    await tab.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await tab.evaluateOnNewDocument(function (language) {
        Object.defineProperty(navigator, "language", { get: function () { return language; } });
    }, language);
    tab.on("pageerror", function (error) { report.problems.push("error: " + error.message); });
    // WHY: a warning of basic.js is a mistake of the page (Ex: a style name that is not there any more)
    tab.on("console", function (message) { if (message.type().startsWith("warn")) report.problems.push("warning: " + message.text()); });
    tab.on("requestfailed", function (request) {
        // WHY not api/: a question on the way when the board starts again has no answer, and the page asks again
        if (request.url().indexOf("/api/") === -1) report.problems.push("not loaded: " + request.url() + " " + request.failure().errorText);
    });
    await tab.goto(address, { waitUntil: "load" });
    await becomes(function () { return tab.evaluate(function () { return !!view.scrollBox; }); });
    return tab;
};

const typeInto = async function (tab, fieldPath, text) {
    await tab.evaluate(function (fieldPath, text) {
        const field = fieldPath.split(".").reduce(function (object, key) { return object[key]; }, { view: view }).input.inputElement;
        field.value = text;
        field.dispatchEvent(new Event("input"));
    }, fieldPath, text);
};

// The keyboard of a phone makes the window shorter: the field under the finger must stay, with its text
const staysWithKeyboard = async function (tab, fieldPath) {
    await tab.evaluate(function (fieldPath) {
        window.fieldInUse = fieldPath.split(".").reduce(function (object, key) { return object[key]; }, { view: view }).input.inputElement;
        window.fieldInUse.focus();
    }, fieldPath);
    await tab.keyboard.type("abc");
    await tab.setViewport({ width: 390, height: 430, deviceScaleFactor: 1 });
    await wait(KEYBOARD_WAIT_MS);
    const isThere = await tab.evaluate(function () {
        return window.innerHeight === 430 && document.activeElement === window.fieldInUse && window.fieldInUse.value === "abc";
    });
    await tab.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await typeInto(tab, fieldPath, "");
    return isThere;
};

const clickJoin = function (tab) {
    return tab.evaluate(function () { view.wifi.btnJoin.press(); });
};

// Chooses the home network, also when the list is not there yet
const chooseHome = async function (tab) {
    await becomes(function () { return tab.evaluate(function () { return (wifiForm.networks || []).length > 0; }); });
    await tab.evaluate(function (name) {
        wifiForm.chosen = name;
        showNetworks();
    }, HOME);
};

const statusText = function (tab) {
    return tab.evaluate(function () { return view.lblStatus.plainText; });
};

// Nothing of the page is cut at the right edge of a phone
const isCut = function (tab) {
    return tab.evaluate(function () {
        return Array.from(document.querySelectorAll("body *")).some(function (elem) {
            const place = elem.getBoundingClientRect();
            return place.width > 0 && place.right > window.innerWidth + 1;
        });
    });
};

// *** A FIRMWARE: the real one when it is compiled (tools/compile-all.js), else a small file with the parts the board
// looks at

const makeFirmware = function (chip, { isMerged = false, isSmall = false } = {}) {
    const realFile = path.join(PROJECT, "firmware/ozdenui-panel-" + chip + (isMerged ? ".merged" : "") + ".bin");
    if (!isSmall && fs.existsSync(realFile)) return fs.readFileSync(realFile);
    const mark = Buffer.from("@ozdenui-esp-panel:" + chip + ";");
    const data = Buffer.alloc(6000, 7);
    mark.copy(data, 3000);
    if (chip !== "esp8266") {
        const head = Buffer.alloc(isMerged ? 0x2000 : 32);
        head[0] = 0xE9;
        return Buffer.concat([head, Buffer.from([0x32, 0x54, 0xCD, 0xAB]), data]);
    }
    // The start code (4 KB), then a header and one part: its address, its size, its bytes
    const start = Buffer.alloc(0x1000);
    start[0] = 0xE9;
    const header = Buffer.from([0xE9, 1, 0, 0, 0, 0, 0, 0]);
    const part = Buffer.alloc(8);
    part.writeUInt32LE(data.length, 4);
    return Buffer.concat([start, header, part, data, Buffer.alloc(8)]);
};

const sendFirmware = async function (board, file, headers) {
    const LINE = "----esp-panel-check";
    const body = Buffer.concat([
        Buffer.from("--" + LINE + "\r\nContent-Disposition: form-data; name=\"firmware\"; filename=\"new.bin\"\r\nContent-Type: application/octet-stream\r\n\r\n"),
        file,
        Buffer.from("\r\n--" + LINE + "--\r\n"),
    ]);
    const answer = await ask(board, "POST", "/api/update", Object.assign({ "Content-Type": "multipart/form-data; boundary=" + LINE }, headers), body);
    return answer.status + " " + (JSON.parse(answer.body).error || "written");
};

// *** YOUR OWN VALUES:

const checkOwnValues = async function (browser, report) {

    const board = await startBoard({ isOwn: 1 });
    const tab = await openPage(browser, board.address, report);

    report(await statusText(tab) === "Live", "the page says Live");
    const keys = await tab.evaluate(function () { return Object.keys(view.graphs).join(","); });
    const expected = SKETCH ? "soil,rssi,button" : "soil,rssi,temperature,button";
    report(keys === expected, "a graph for the line of SENSORS, in front of the ones of the board; no free pin is read (" + keys + ")");

    const soilTitle = await tab.evaluate(function () { return view.graphs.soil.lblTitle.plainText; });
    const soilValue = await tab.evaluate(function () { return view.graphs.soil.lblValueText.plainText; });
    report(soilTitle === "Soil moisture", "its title comes from the sketch");
    report(/^\d+(\.\d+)? %$/.test(soilValue), "its value has its unit (" + soilValue + ")");

    await tab.evaluate(function () { view.switches.pump.setValue(1); });
    report(await becomes(async function () { return (await readState(board)).pump === true; }), "a switch reaches the board");
    if (SKETCH) report(board.pins().includes("14 1"), "and its pin is HIGH");
    await wait(2000); // WHY: for 1.5 s after a change the page does not listen to the board
    report(await tab.evaluate(function () { return view.switches.pump.value == 1; }), "and it stays on after the next answers");
    await ask(board, "POST", "/api/set?pump=0");

    report(await tab.evaluate(function () { return view.sliders.dryAt.value; }) === 35, "a slider shows the value of the board");
    await tab.evaluate(function () { view.sliders.dryAt.setValue(55); });
    report(await becomes(async function () { return (await readState(board)).dryAt === 55; }), "and a change of it reaches the board");
    report(await becomes(async function () { return (await readState(board)).pump === true; }), "the soil is under it now: the board turns the pump on by itself (loopMine)");
    if (SKETCH) {
        board.sees({ analog: 1500 }); // 85 %
        report(await becomes(async function () { return (await readState(board)).pump === false; }), "the soil is wet: it turns the pump off");
        board.sees({ analog: 2400 });
    }
    await ask(board, "POST", "/api/set?dryAt=900");
    report((await readState(board)).dryAt === 100, "a value over its end stays at its end");
    report(await becomes(function () { return tab.evaluate(function () { return view.sliders.dryAt.value === 100; }); }), "a change from somewhere else comes to the page");

    await tab.evaluate(function () { view.buttons.door.press(); });
    report(await becomes(function () { return tab.evaluate(function () { return view.buttons.door.tone === "green"; }); }), "a button turns green: the board has the press");
    if (SKETCH) report(await becomes(function () { return board.pins().join(",").endsWith("5 1,5 0"); }), "and its function ran (" + board.pins().slice(-2).join(", ") + ")");
    report(await becomes(function () { return tab.evaluate(function () { return view.buttons.door.tone === ""; }); }), "then it is gray again");

    await tab.evaluate(function () { view.toggleLed.setValue(1); });
    report(await becomes(async function () { return (await readState(board)).led === true; }), "the LED answers");

    if (SKETCH) {
        await ask(board, "POST", "/api/set?dryAt=20");
        await ask(board, "POST", "/api/restart");
        await becomes(function () { return board.starts > 1; });
        report(await becomes(async function () { return (await readState(board)).dryAt === 20; }), "after a restart the slider is where it was");
        report((await readState(board)).pump === false, "and the switch is off");
    }

    report(!(await isCut(tab)), "nothing is cut on a phone");

};

// *** THE FIRST RUN:

const checkFirstRun = async function (browser, report) {

    const board = await startBoard({ isNew: 1 });
    const tab = await openPage(browser, board.address, report);

    report(await tab.evaluate(function () { return !!view.wifi; }), "a new board shows the Wi-Fi card");
    report(await tab.evaluate(function () { return lastState.ownNetwork === true && view.graphs.rssi.lblValueText.plainText === "–"; }), "on its own network it has no signal to show");
    report(await tab.evaluate(function () { return view.update.visible == 0; }), "and no update: it has no password yet");

    if (SKETCH) {
        const phone = await ask(board, "GET", "/generate_204", { Host: "connectivitycheck.gstatic.com" });
        report(phone.status === 302 && phone.headers.location === "http://192.168.4.1/", "a phone that joins is sent to the page");
    }

    await becomes(function () { return tab.evaluate(function () { return (wifiForm.networks || []).length > 0; }); });
    const names = await tab.evaluate(function () { return wifiForm.networks.map(function (network) { return network.name; }).join(","); });
    report(names === "home-wifi,say \"hi\" \\ 5G,office-guest", "the networks: the strongest first, each name once, no hidden one (" + names + ")");

    report(await staysWithKeyboard(tab, "view.wifi.fieldPassword"), "the keyboard of a phone opens: the field stays, with its text");
    await tab.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 });
    report(await becomes(function () { return tab.evaluate(function () { return view.builtWidth === 844; }); }), "a phone that is turned gets the page of its new width");
    await tab.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await becomes(function () { return tab.evaluate(function () { return view.builtWidth === 390; }); });

    await clickJoin(tab);
    report(await tab.evaluate(function () { return view.wifi.lblResult.plainText === tx("chooseNetwork"); }), "Join with no network asks for one");

    await chooseHome(tab);
    await clickJoin(tab);
    report(await tab.evaluate(function () { return view.wifi.lblResult.plainText === tx("needWifiPassword"); }), "a locked network needs a password");

    await typeInto(tab, "view.wifi.fieldPassword", "wrong-password");
    await clickJoin(tab);
    report(await tab.evaluate(function () { return view.wifi.lblResult.plainText === tx("needPanelPassword"); }), "and the panel needs its own password");

    await typeInto(tab, "view.wifi.fieldPanel", PANEL_PASSWORD);
    await clickJoin(tab);
    report(await becomes(function () { return tab.evaluate(function () { return lastState.join === "trying" && view.wifi.btnJoin.waiting == 1; }); }), "the page shows that it is trying");
    report(await becomes(function () { return tab.evaluate(function () { return view.wifi.lblResult.plainText === tx("joinFailed").replace("{name}", "home-wifi"); }); }), "a wrong password says so");
    report((await ask(board, "GET", "/api/state")).status === 200, "and nothing is saved: the panel has no password yet");

    await typeInto(tab, "view.wifi.fieldPassword", WIFI_PASSWORD);
    await clickJoin(tab);
    const homeIp = SKETCH ? "127.0.0.1" : "192.168.1.42";
    report(await becomes(function () {
        return tab.evaluate(function (homeIp) {
            const text = view.wifi ? view.wifi.lblResult.plainText : "";
            return text.indexOf("http://ozdenui-panel.local") > -1 && text.indexOf(homeIp) > -1;
        }, homeIp);
    }), "the right one: it reads the new address, although the board now asks for the password");
    report(await tab.evaluate(function () { return !isLoginOpen; }), "and the page does not ask the password it has just given");

    report(await becomes(function () { return tab.evaluate(function () { return view.wifi === null && lastState.ownNetwork === false; }); }), "the own network closes: the card goes");
    report(await tab.evaluate(function () { return view.rows.network.plainText === "home-wifi"; }), "and it is on the new network");
    report(await tab.evaluate(function () { return view.update.visible == 1 && !!view.btnUpdate; }), "now it takes an update");

    // The password
    report.title("The password of the panel");
    const noPassword = await ask(board, "GET", "/api/state");
    report(noPassword.status === 401, "the API asks for it (" + noPassword.status + ")");
    const withPassword = await ask(board, "GET", "/api/state", basicHeader(PANEL_PASSWORD));
    report(withPassword.status === 200, "and curl -u admin:... reads it (" + withPassword.status + ")");
    const fromAnotherSite = await ask(board, "POST", "/api/restart", Object.assign({ Origin: "https://evil.example" }, basicHeader(PANEL_PASSWORD)));
    report(fromAnotherSite.status === 403, "a page of another site is refused, even with the password (" + fromAnotherSite.status + ")");
    const fromThisPage = await ask(board, "POST", "/api/set?led=0", Object.assign({ Origin: "http://127.0.0.1:" + board.port }, basicHeader(PANEL_PASSWORD)));
    report(fromThisPage.status === 200, "this page is not (" + fromThisPage.status + ")");
    const fileAsked = await ask(board, "GET", "/index.htm");
    report(fileAsked.status === 200, "the files of the page need no password: they are only code");

    const reload = async function () {
        await tab.reload({ waitUntil: "load" });
        await becomes(function () { return tab.evaluate(function () { return !!view.scrollBox; }); });
    };
    await reload();
    report(await tab.evaluate(function () { return !isLoginOpen && !!view.rows; }), "this device remembers the password");

    await tab.evaluate(function () { Device.setPassword(""); });
    await reload();
    report(await tab.evaluate(function () { return isLoginOpen && !!view.fieldLogin; }), "another device: the page asks for it");

    report(await staysWithKeyboard(tab, "view.fieldLogin"), "and its field stays when the keyboard opens");

    await typeInto(tab, "view.fieldLogin", "not-the-password");
    await tab.evaluate(function () { view.btnLogin.press(); });
    report(await becomes(function () { return tab.evaluate(function () { return isLoginOpen && view.lblLogin.plainText === tx("loginWrong"); }); }), "a wrong one is refused");

    await typeInto(tab, "view.fieldLogin", PANEL_PASSWORD);
    await tab.evaluate(function () { view.btnLogin.press(); });
    report(await becomes(function () { return tab.evaluate(function () { return !isLoginOpen && !!view.toggleLed && lastState.ownNetwork === false; }); }), "the right one opens the panel");
    await wait(1300);
    report(await statusText(tab) === "Live", "and it stays live");

    // Forget
    report.title("Forget this Wi-Fi");
    report(await tab.evaluate(function () { return lastState.canForget === true; }), "the page can forget a network it saved");
    await tab.evaluate(function () { forgetNetwork(); });
    report(await becomes(function () { return tab.evaluate(function () { return view.lblBoardNote.visible == 1; }); }), "it says what happens now");
    report(await becomes(function () { return tab.evaluate(function () { return !!view.wifi && lastState.ownNetwork === true && lastState.canForget === false; }); }), "the board is back on its own network, with the card");
    report(await tab.evaluate(function () { return lastState.hasPassword === true && !isLoginOpen; }), "the password stays");
    report(!(await isCut(tab)), "nothing is cut on a phone");

};

// *** THE UPDATE:

const checkUpdate = async function (browser, report) {

    const open = await startBoard({});
    const good = makeFirmware(CHIP);
    report(await sendFirmware(open, good, {}) === "403 no password", "a panel with no password takes none");
    open.stop();

    const board = await startBoard({ password: PANEL_PASSWORD });
    const headers = basicHeader(PANEL_PASSWORD);
    report(await sendFirmware(board, good, {}) === "401 password", "with no password: refused");
    report(await sendFirmware(board, good, Object.assign({ Origin: "https://evil.example" }, headers)) === "403 origin", "from another site: refused");
    report(await sendFirmware(board, makeFirmware(OTHER_CHIP, { isSmall: true }), headers) === "400 not this panel", "a file of another chip: refused");
    // WHY two answers: the real file of an ESP32 is longer than the room of an ESP8266, so it can end there first
    const realAnswer = await sendFirmware(board, makeFirmware(OTHER_CHIP), headers);
    report(["400 not this panel", "400 no room"].includes(realAnswer), "and its real file too (" + realAnswer + ")");
    report(await sendFirmware(board, Buffer.alloc(9000, 1), headers) === "400 not this panel", "a file that is no firmware: refused");
    if (SKETCH) report(await sendFirmware(board, good.subarray(0, good.length - 900), headers) === "400 cut", "a file with its end cut off: refused");
    if (SKETCH) report(board.written() === null && board.starts === 1, "after all of them the old firmware still runs");

    const tab = await openPage(browser, board.address, report);
    await tab.evaluate(function (password) {
        Device.password = password;
        Device.setPassword(password);
    }, PANEL_PASSWORD);
    await tab.reload({ waitUntil: "load" });
    await becomes(function () { return tab.evaluate(function () { return !!view.btnUpdate; }); });

    // A file as if it was chosen in the window of the computer
    const choose = function (file, name) {
        return tab.evaluate(function (letters, name) {
            const bytes = Uint8Array.from(atob(letters), function (letter) { return letter.charCodeAt(0); });
            lookAtFirmware(new File([bytes], name));
        }, file.toString("base64"), name);
    };
    const updateNote = function () { return tab.evaluate(function () { return view.lblUpdate.visible == 1 ? view.lblUpdate.plainText : ""; }); };

    await choose(Buffer.alloc(9000, 1), "photo.bin");
    report(await becomes(async function () { return (await updateNote()).indexOf("not a firmware of this panel") > -1; }, 3000), "the page tells a file that is something else");
    await choose(makeFirmware(OTHER_CHIP), "other.bin");
    report(await becomes(async function () { return (await updateNote()).indexOf("another chip (" + OTHER_CHIP + ")") > -1; }, 3000), "a file of another chip");
    if (!SKETCH) {
        await choose(makeFirmware(CHIP, { isMerged: true }), "x.merged.bin");
        report(await becomes(async function () { return (await updateNote()).indexOf("first upload with USB") > -1; }, 3000), "and the file for USB");
    }
    report(await tab.evaluate(function () { return updateForm.step === ""; }), "none of them can be installed");

    await choose(good, "new.bin");
    report(await becomes(function () { return tab.evaluate(function () { return updateForm.step === "ready"; }); }, 3000), "the right one can (" + await updateNote() + ")");
    report(!(await isCut(tab)), "nothing is cut on a phone");
    await tab.evaluate(function () {
        window.isOldPage = true;
        view.btnUpdate.press();
    });
    report(await becomes(function () { return tab.evaluate(function () { return !window.isOldPage && !!view.rows && lastState !== null; }); }, 20000), "the board starts again, and the page opens by itself");
    if (SKETCH) {
        const written = board.written();
        // WHY from 4: the core writes the flash mode of the board into the first bytes
        report(written !== null && written.length === good.length && written.subarray(4).equals(good.subarray(4)), "and the whole file is written");
    }

};

// *** A BOARD ON A WALL: a router that goes away, somebody who forgot the password

const checkLongLife = async function (browser, report) {

    const board = await startBoard({ password: PANEL_PASSWORD });

    board.sees({ router: 0 });
    report(await becomes(async function () { return (await readState(board, PANEL_PASSWORD)).ownNetwork === true; }), "the router is away: the board opens its own network");
    report((await readState(board, PANEL_PASSWORD)).wanted === HOME, "and says which one it looks for");
    report((await ask(board, "GET", "/api/state")).status === 401, "the password stays");

    board.sees({ router: 1, phones: 1 });
    await wait(4000); // WHY: longer than two tries of the sketch
    report((await readState(board, PANEL_PASSWORD)).ownNetwork === true, "the router is back, but a phone is on the board: it waits for it");
    board.sees({ router: 1, phones: 0 });
    report(await becomes(async function () { return (await readState(board, PANEL_PASSWORD)).ownNetwork === false; }), "the phone is gone: it is on the home network again");

    board.sees({ button: 1 });
    await wait(700);
    board.sees({ button: 0 });
    await wait(1200);
    report(board.starts === 1, "a short press of the button forgets nothing");
    board.sees({ button: 1 });
    await becomes(function () { return board.starts > 1; });
    board.sees({ button: 0 });
    report(await becomes(async function () {
        const state = await readState(board);
        return state.ownNetwork === true && state.hasPassword === false && state.wanted === "";
    }), "a long one forgets the network and the password: a new board again");

    // It must live with what a broken program or a curious person sends
    const strange = ["/api/set?brightness=-5", "/api/set?brightness=99999999999", "/api/set?led=", "/api/nothing"];
    for (const address of strange) await ask(board, "POST", address);
    const state = await readState(board);
    report(state.brightness >= 0 && state.brightness <= 255, "strange values: the brightness stays in 0 ... 255 (" + state.brightness + ")");
    report((await ask(board, "POST", "/api/update")).status === 400, "an update with no file is refused");
    report((await ask(board, "POST", "/api/setup", {}, "ssid=&pass=")).status === 400, "a setup with no network is refused");
    report((await ask(board, "GET", "/../arduino_secrets.h")).status !== 200, "and only the files of the page are given");

};

// *** NO BOARD:

// *** THE .LOCAL NAME (only the sketch answers to it):

const LOCAL_NAME = "ozdenui-panel.local";
const NAMES_ADDRESS = "224.0.0.251"; // mDNS: everybody on the network hears it
const NAMES_PORT = 5353;
const TYPE_A = 1;
const TYPE_AAAA = 28; // an IPv6 address
const HOME_ADDRESS = Buffer.from([127, 0, 0, 1]);
const ONLY_ADDRESS = Buffer.from([0, 1, 0x40]); // the end of an NSEC record: of all the types, only A

const nameQuestion = function (name, type) {
    const parts = name.split(".").map(function (part) { return Buffer.concat([Buffer.from([part.length]), Buffer.from(part)]); });
    return Buffer.concat([Buffer.from([0, 9, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0])].concat(parts, [Buffer.from([0, 0, type, 0, 1])]));
};

const isThisComputer = function (address) {
    return Object.values(os.networkInterfaces()).flat().some(function (one) { return one.address === address; });
};

// Sends the packets, then waits for an answer that is right: true or false
// port 0: as a program that knows only the usual DNS. 5353: as the computers and the phones do
const hearsName = async function (port, packets, isRight) {
    const socket = dgram.createSocket({ type: "udp4", reuseAddr: true });
    let hasHeard = false;
    socket.on("error", function () { });
    // WHY only from here: a real board on the same network answers to the same name
    socket.on("message", function (answer, from) {
        const isAnswer = answer.length > 12 && (answer[2] & 0x80) !== 0;
        if (isAnswer && isThisComputer(from.address) && isRight(answer)) hasHeard = true;
    });
    await new Promise(function (resolve) { socket.bind(port, resolve); });
    if (port === NAMES_PORT) socket.addMembership(NAMES_ADDRESS);
    const isHeard = await becomes(async function () {
        packets.forEach(function (packet) { socket.send(packet, NAMES_PORT, NAMES_ADDRESS); });
        await wait(200);
        return hasHeard;
    }, 5000);
    socket.close();
    return isHeard;
};

const checkLocalName = async function (browser, report) {

    await startBoard({ password: PANEL_PASSWORD });
    const address = nameQuestion(LOCAL_NAME, TYPE_A);
    const newAddress = nameQuestion(LOCAL_NAME, TYPE_AAAA);

    report(await hearsName(0, [address], function (answer) { return answer.subarray(-4).equals(HOME_ADDRESS); }), LOCAL_NAME + " has its address");
    report(await hearsName(0, [newAddress], function (answer) { return answer.readUInt16BE(6) === 0 && (answer[3] & 15) === 0; }), "no IPv6 address: it says so at once");
    report(await hearsName(NAMES_PORT, [newAddress], function (answer) {
        return answer.includes(HOME_ADDRESS) && answer.subarray(-3).equals(ONLY_ADDRESS);
    }), "also to the computers and the phones, with the address they need");
    report(await hearsName(0, [nameQuestion("OZDENUI-Panel.Local", TYPE_A)], function (answer) { return answer.subarray(-4).equals(HOME_ADDRESS); }), "large letters are the same name");

    const head = [0, 9, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];
    const broken = [
        head,
        head.concat([0xC0, 12, 0, 1, 0, 1]), // a name that jumps to itself
        head.concat([63, 97, 97]), // a part longer than the packet
        head.concat([0xC0]),
        Array.from(address.subarray(0, address.length - 3)),
    ].map(function (bytes) { return Buffer.from(bytes); });
    report(await hearsName(0, broken.concat([address]), function (answer) { return answer.subarray(-4).equals(HOME_ADDRESS); }), "a broken question does not stop it");

};

const checkNoBoard = async function (browser, report) {

    const types = { ".htm": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css" };
    const server = http.createServer(function (request, response) {
        const file = path.join(WEB_ROOT, decodeURIComponent(new URL(request.url, "http://x").pathname));
        fs.readFile(file, function (error, data) {
            if (error) {
                response.writeHead(404);
                response.end();
                return;
            }
            response.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
            response.end(data);
        });
    });
    await new Promise(function (resolve) { server.listen(0, "127.0.0.1", 2048, resolve); });
    const webPage = "http://127.0.0.1:" + server.address().port + "/" + path.relative(WEB_ROOT, path.join(PROJECT, "web/index.htm")).split(path.sep).join("/");

    let tab = await openPage(browser, webPage, report, "tr");
    report(await statusText(tab) === "Örnek değerler", "made-up values, and it says so (" + await statusText(tab) + ")");
    report(await tab.evaluate(function () { return !!view.graphs.soil && !!view.switches.pump && !!view.sliders.dryAt && !!view.buttons.door; }), "with an example of your own values");
    report(!(await isCut(tab)), "nothing is cut on a phone");
    await tab.evaluate(function () { view.lblName.plainText = "greenhouse-behind-the-house"; });
    report(!(await isCut(tab)), "a long name of a board leaves room for the state");
    await tab.evaluate(function (letters) {
        Device.sample.hasPassword = true;
        lastState.hasPassword = true;
        updateForm.file = new File([Uint8Array.from(atob(letters), function (letter) { return letter.charCodeAt(0); })], "new.bin");
        installFirmware();
    }, makeFirmware("esp32", { isSmall: true }).toString("base64"));
    report(await becomes(function () { return tab.evaluate(function () { return updateForm.step === "starting"; }); }), "an update of the made-up board is sent");
    report(await becomes(function () { return tab.evaluate(function () { return updateForm.step === "" && updateForm.message === tx("updateDone"); }); }), "and it ends");
    await tab.close();

    tab = await openPage(browser, webPage + "?new=1", report);
    await chooseHome(tab);
    report(await tab.evaluate(function () { return !!view.wifi && wifiForm.networks.length === 3; }), "?new=1: a board that is not set up yet");
    await typeInto(tab, "view.wifi.fieldPassword", WIFI_PASSWORD);
    await typeInto(tab, "view.wifi.fieldPanel", PANEL_PASSWORD);
    await clickJoin(tab);
    report(await becomes(function () { return tab.evaluate(function () { return lastState.join === "done"; }); }), "its first run works with no board too");

    server.close();
    server.closeAllConnections();

};

// *** MAIN:

const CHECKS = [
    { title: "Your own values", run: checkOwnValues },
    { title: "The first run", run: checkFirstRun },
    { title: "The update over Wi-Fi", run: checkUpdate },
    { title: "A board on a wall", run: checkLongLife, isSketchOnly: true },
    { title: "The .local name", run: checkLocalName, isSketchOnly: true },
    { title: "No board", run: checkNoBoard },
];

let failures = 0;

// The checks run at the same time, each on a board of its own; the lines of each are printed together
const runCheck = async function (browser, check) {
    const lines = [check.title + ":"];
    const report = function (isOk, text) {
        lines.push((isOk ? "  ok    " : "  FAIL  ") + text);
        if (!isOk) failures++;
    };
    report.title = function (text) { lines.push(text + ":"); };
    report.problems = [];
    try {
        await check.run(browser, report);
    } catch (error) {
        report(false, "the check stopped: " + error.message);
    }
    report(report.problems.length === 0, "no error on the page" + (report.problems.length ? ": " + report.problems.join("; ") : ""));
    console.log(lines.join("\n"));
};

(async function () {

    if (!SKETCH && !fs.existsSync(path.join(PROJECT, "build/web-files.json"))) {
        console.error("The page is not packed yet. First: node tools/make-web-files.js");
        process.exit(1);
    }

    const browser = await findPuppeteer().launch({ executablePath: findChrome(), headless: "new", args: ["--no-sandbox"] });
    console.log(SKETCH ? "THE SKETCH ITSELF (" + SKETCH + ")" : "THE DRAWN BOARD (tools/fake-board.js)");

    const checks = CHECKS.filter(function (check) { return SKETCH || !check.isSketchOnly; });
    await Promise.all(checks.map(function (check) { return runCheck(browser, check); }));

    await browser.close();
    boards.forEach(function (board) { board.stop(); });
    await wait(300); // WHY: Windows keeps the folder of a program that is just ending
    boards.forEach(function (board) { if (board.clean) board.clean(); });

    console.log(failures ? failures + " FAILED" : "ALL PASS");
    process.exit(failures ? 1 : 0);

})().catch(function (error) {
    console.error(error);
    boards.forEach(function (board) { board.stop(); });
    process.exit(1);
});
