/* Bismillah */

/*

sketch-on-pc.js - OzdenUI ESP Panel v0.1

Builds the real sketch as a program of this computer, with no board: the Arduino core of the ESP8266 has a host
emulation (its own web server, its own flash settings, real sockets), and tools/sketch-on-pc/board.cpp gives it what it
does not have: networks, a button, pins, a flash. tools/check.js --sketch then opens the page on it.
WHY: tools/fake-board.js is written after the sketch; here the sketch itself answers. (The ESP32 has no such emulation.)

USAGE: node tools/sketch-on-pc.js <work folder>
  <work folder>/panel-empty(.exe)   the sketch as it is
  <work folder>/panel-own(.exe)     with the examples of YOUR OWN VALUES (tools/example-sketch.js)
Give a folder with no space in its path (make can not read one). The first build takes about a minute, the next ones
seconds. RUN IT BY HAND: panel-own -s 8000, then http://127.0.0.1:8080

It needs arduino-cli with the core esp8266:esp8266, g++ and make. On Windows: MSYS2 (C:/msys64, pacman -S gcc make).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const path = require("path");
const fs = require("fs");
const os = require("os");
const { execFileSync } = require("child_process");

const PROJECT = path.resolve(__dirname, "..");
const BOARD_FILE = path.join(__dirname, "sketch-on-pc/board.cpp");
const IS_WINDOWS = process.platform === "win32";
const MSYS_BASH = "C:/msys64/usr/bin/bash.exe";
const EXE = IS_WINDOWS ? ".exe" : "";
// MSYS2 has no such socket options. (The second one is only used with a chosen network card, which is not given here.)
const MISSING_ON_WINDOWS = IS_WINDOWS ? " -DSO_REUSEPORT=SO_REUSEADDR -DSO_BINDTODEVICE=0" : "";
const CLI = process.env.ARDUINO_CLI || "arduino-cli";

if (!process.argv[2] || /\s/.test(path.resolve(process.argv[2]))) {
    console.error("Give a work folder with no space in its path: node tools/sketch-on-pc.js <work folder>");
    process.exit(1);
}
const WORK = path.resolve(process.argv[2]);
const CORE_COPY = path.join(WORK, "core");
const HOST = path.join(CORE_COPY, "tests/host");

// The functions of the emulation that board.cpp writes again
const REPLACED = {
    "HostWiring.cpp": ["digitalWrite", "analogWrite", "analogRead", "digitalRead"],
    "Arduino.cpp": ["esp_suspend"],
    "MockEsp.cpp": ["EspClass::flashEraseSector", "EspClass::flashWrite", "EspClass::flashRead", "EspClass::getFreeSketchSpace", "eboot_command_write"],
    "user_interface.cpp": [
        "wifi_get_opmode", "wifi_set_opmode", "wifi_set_opmode_current", "wifi_station_get_config", "wifi_station_set_config_current",
        "wifi_station_connect", "wifi_station_disconnect", "wifi_station_get_connect_status", "wifi_station_get_rssi",
        "wifi_softap_get_station_num", "wifi_station_scan",
    ],
};

// The waits of the sketch, shorter: a check must not take minutes
const SHORT_WAITS = {
    "WIFI_WAIT_MS = 15000": "WIFI_WAIT_MS = 2500",
    "RETRY_EVERY_MS = 60000": "RETRY_EVERY_MS = 1500",
    "OWN_NETWORK_LINGER_MS = 90000": "OWN_NETWORK_LINGER_MS = 5000",
    "FORGET_HOLD_MS = 5000": "FORGET_HOLD_MS = 1500",
    "SLIDER_SAVE_MS = 5000": "SLIDER_SAVE_MS = 800",
};

const replaceOnce = function (text, old, fresh) {
    if (text.split(old).length !== 2) throw new Error("Not found once: " + old);
    return text.replace(old, function () { return fresh; });
};

// A path as make reads it: C:\x -> /c/x
const makePath = function (file) {
    const full = path.resolve(file).split(path.sep).join("/");
    return IS_WINDOWS ? full.replace(/^([A-Za-z]):/, function (all, drive) { return "/" + drive.toLowerCase(); }) : full;
};

const runInShell = function (command) {
    if (IS_WINDOWS) execFileSync(MSYS_BASH, ["-lc", command], { stdio: "inherit", env: Object.assign({}, process.env, { MSYSTEM: "MSYS" }) });
    else execFileSync("bash", ["-c", command], { stdio: "inherit" });
};

// *** THE CORE: a copy with the replaced functions taken out

const findCore = function () {
    const data = JSON.parse(execFileSync(CLI, ["config", "dump", "--format", "json"], { encoding: "utf8" }));
    const config = data.config || data;
    const home = (config.directories && config.directories.data) || {
        darwin: path.join(os.homedir(), "Library/Arduino15"),
        win32: path.join(process.env.LOCALAPPDATA || "", "Arduino15"),
    }[process.platform] || path.join(os.homedir(), ".arduino15");
    const versions = path.join(home, "packages/esp8266/hardware/esp8266");
    const version = fs.readdirSync(versions).filter(function (name) { return /^\d/.test(name); }).sort().pop();
    return path.join(versions, version);
};

// From the first line of a function to the } under it. Every form of the name goes (flashRead is there twice)
const takeFunctionOut = function (text, name) {
    const lines = text.split("\n");
    const kept = [];
    const firstLine = new RegExp("^(\\s*)[A-Za-z].*\\b" + name + "\\s*\\(");
    let indent = null;
    let count = 0;
    lines.forEach(function (line) {
        const found = (indent === null) && !/;\s*$/.test(line) && firstLine.exec(line);
        if (found) {
            count++;
            if (!/\}\s*$/.test(line)) indent = found[1];
            return;
        }
        if (indent === null) {
            kept.push(line);
            return;
        }
        if (line.replace(/\s+$/, "") === indent + "}") indent = null;
    });
    if (count === 0) throw new Error("The core has no " + name + "() any more: look at tools/sketch-on-pc.js");
    return kept.join("\n");
};

// WHY: a browser opens six connections at once. A board keeps them in a line; here the line was one long, and Windows
// refuses the others.
const makeRoomForABrowser = function () {
    const file = path.join(HOST, "common/MockWiFiServerSocket.cpp");
    fs.writeFileSync(file, replaceOnce(fs.readFileSync(file, "utf8"), "listen(sock, 1)", "listen(sock, 16)"));
};

// WHY: the C library of a new Linux (glibc 2.38) has strlcpy() and strlcat(), and the emulation declares and writes its
// own: the compiler stops at the two.
const useStrlOfLinux = function () {
    const file = path.join(HOST, "common/mock.h");
    const declared = /^[ \t]*size_t strlcat\([^;]*;\s*size_t strlcpy\([^;]*;[ \t]*$/m;
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const own = declared.exec(text);
    if (!own) throw new Error("mock.h has no strlcat() and strlcpy() any more: look at tools/sketch-on-pc.js");
    const chosen = "#if defined(__GLIBC__) && (__GLIBC__ > 2 || __GLIBC_MINOR__ >= 38)\n#define HAVE_STRLCAT\n#define HAVE_STRLCPY\n#else\n" + own[0] + "\n#endif";
    // string.h first: __GLIBC__ comes with it
    fs.writeFileSync(file, "#include <string.h>\n" + text.replace(own[0], function () { return chosen; }));
};

const makeCoreCopy = function () {

    if (fs.existsSync(HOST)) return;
    const core = findCore();
    console.log("The core: " + core);

    ["cores", "libraries", "tests/host", "tools/sdk/include", "tools/sdk/lwip2/include", "variants/generic", "bootloaders/eboot"].forEach(function (folder) {
        fs.cpSync(path.join(core, folder), path.join(CORE_COPY, folder), { recursive: true });
    });

    Object.keys(REPLACED).forEach(function (name) {
        const file = path.join(HOST, "common", name);
        let text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
        REPLACED[name].forEach(function (functionName) { text = takeFunctionOut(text, functionName); });
        // board.cpp calls the one of the core too, by this name
        if (name === "user_interface.cpp") text = text.replace(/\bwifi_get_ip_info\(uint8/, "core_wifi_get_ip_info(uint8");
        fs.writeFileSync(file, text);
    });
    makeRoomForABrowser();
    useStrlOfLinux();

};

// *** THE SKETCH: as arduino-cli gives it to the compiler (with the prototypes of its functions)

const makeProgram = function (name, sketchFolder) {

    let code = execFileSync(CLI, ["compile", "--preprocess", "--fqbn", "esp8266:esp8266:generic", sketchFolder], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
    Object.keys(SHORT_WAITS).forEach(function (old) { code = replaceOnce(code, old, SHORT_WAITS[old]); });
    // WHY: the folder of the original sketch is another one, and an error must still show the line of the code here
    code = code.replace(/^#line .*$/gm, "");

    const folder = path.join(WORK, "sketches", name); // WHY not in WORK: only on Windows the program has another name (.exe)
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, name + ".ino"), code);
    ["local_name.h", "web_files.h"].forEach(function (file) {
        fs.copyFileSync(path.join(PROJECT, "ozdenui-panel", file), path.join(folder, file));
    });

    const target = makePath(path.join(folder, name));
    runInShell("cd " + makePath(HOST) + " && make -s -j" + os.cpus().length + " FORCE32=0 OPTZ=-O1"
        + " USERCFLAGS='-w" + MISSING_ON_WINDOWS + " -I" + makePath(folder) + "' USERCXXSOURCES=" + makePath(path.join(CORE_COPY, "board.cpp")) + " " + target);
    // The Makefile keeps what it builds under bin/, in the whole path of the target
    fs.copyFileSync(path.join(HOST, "bin", target + EXE), path.join(WORK, name + EXE));
    console.log("Made: " + path.join(WORK, name + EXE));

};

// *** MAIN:

makeCoreCopy();
fs.copyFileSync(BOARD_FILE, path.join(CORE_COPY, "board.cpp"));
execFileSync(process.execPath, [path.join(__dirname, "example-sketch.js"), path.join(WORK, "own-sketch")], { stdio: "inherit" });
makeProgram("panel-empty", path.join(PROJECT, "ozdenui-panel"));
makeProgram("panel-own", path.join(WORK, "own-sketch/ozdenui-panel"));
