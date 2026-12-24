/* Bismillah */

/*

compile-all.js - OzdenUI ESP Panel v0.1

Compiles the sketch for every chip, side by side, and puts the firmware files into firmware/:
  ozdenui-panel-esp32.bin            for an update over Wi-Fi (the card "Update" of the panel)
  ozdenui-panel-esp32.merged.bin     for the first upload with USB (from the browser, or esptool at the address 0x0)
  (the same for esp32s3 and esp32c3; an esp8266 has one file for both)
  sizes.json                         how much of the flash and the memory each one takes, and of which sketch it is
A Wi-Fi of yours in ozdenui-panel/arduino_secrets.h never gets into these files. It stops when a chip does not compile, or when a file does not carry the mark an update looks for.

USAGE: node tools/compile-all.js                 every chip
       node tools/compile-all.js esp32 esp8266   only these
       node tools/compile-all.js --examples      the sketch with the examples of YOUR OWN VALUES (it writes no files)
       node tools/compile-all.js --is-fresh      it compiles nothing: are the files of firmware/ of the sketch of now?
       node tools/compile-all.js --work <folder> where the builds are kept (default: build/firmware)

It needs arduino-cli with the cores esp8266:esp8266 and esp32:esp32 (ARDUINO_CLI: its path, when it is not in PATH).

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { spawn, execFileSync } = require("child_process");

const PROJECT = path.resolve(__dirname, "..");
const SKETCH = path.join(PROJECT, "ozdenui-panel");
const SKETCH_FILES = ["ozdenui-panel.ino", "local_name.h", "web_files.h"];
const FIRMWARE = path.join(PROJECT, "firmware");
const SIZES_FILE = path.join(FIRMWARE, "sizes.json");
const CLI = process.env.ARDUINO_CLI || "arduino-cli";

// WHY dio: every flash chip can do it, and these files go to boards nobody here has seen
// WHY min_spiffs: two rooms of 1.9 MB for the firmware (the usual ones are 1.3 MB): an update over Wi-Fi with your own
// libraries fits too. The panel keeps no files, so it does not miss the room.
const CHIPS = {
    esp32: "esp32:esp32:esp32:FlashMode=dio,PartitionScheme=min_spiffs",
    esp32s3: "esp32:esp32:esp32s3:FlashMode=dio,PartitionScheme=min_spiffs",
    esp32c3: "esp32:esp32:esp32c3:FlashMode=dio,PartitionScheme=min_spiffs",
    esp8266: "esp8266:esp8266:nodemcuv2",
};

const args = process.argv.slice(2);
const isExamples = args.includes("--examples");
const workIndex = args.indexOf("--work");
const work = path.resolve(workIndex > -1 ? args[workIndex + 1] : path.join(PROJECT, "build/firmware"));
const asked = args.filter(function (name) { return CHIPS[name]; });
const chips = asked.length ? asked : Object.keys(CHIPS);

// WHY a copy: these files are for everybody, and arduino_secrets.h next to the sketch would put your Wi-Fi password into them
const copySketch = function () {
    const folder = path.join(work, "sketch/ozdenui-panel");
    fs.rmSync(folder, { recursive: true, force: true });
    fs.mkdirSync(folder, { recursive: true });
    SKETCH_FILES.forEach(function (name) { fs.copyFileSync(path.join(SKETCH, name), path.join(folder, name)); });
    return folder;
};

// WHY not the dates of the files: a copy of the project and tools/make-web-files.js give new ones to the same content
const readSketchMark = function (folder) {
    const hash = crypto.createHash("sha256");
    SKETCH_FILES.forEach(function (name) { hash.update(fs.readFileSync(path.join(folder, name))); });
    return hash.digest("hex").slice(0, 16);
};

const readSizesFile = function () {
    return fs.existsSync(SIZES_FILE) ? JSON.parse(fs.readFileSync(SIZES_FILE, "utf8")) : {};
};

if (args.includes("--is-fresh")) {
    const sizes = readSizesFile();
    const mark = readSketchMark(SKETCH);
    const oldChips = chips.filter(function (chip) { return !sizes[chip] || sizes[chip].sketch !== mark; });
    console.log(oldChips.length ? "Not of the sketch of now: " + oldChips.join(", ") + " (node tools/compile-all.js)" : "Fresh.");
    process.exit(oldChips.length ? 1 : 0);
}

// "used 364300 / 1048576 bytes", "Sketch uses 1062301 bytes (81%) of program storage space. Maximum is 1310720 bytes."
const readSizes = function (text) {
    const esp32Flash = /Sketch uses (\d+) bytes .*?Maximum is (\d+) bytes/s.exec(text);
    const esp32Ram = /Global variables use (\d+) bytes .*?Maximum is (\d+) bytes/s.exec(text);
    const esp8266Flash = /Code in flash[^\n]*?used (\d+) \/ (\d+) bytes/.exec(text);
    const esp8266Ram = /Variables and constants in RAM[^\n]*?used (\d+) \/ (\d+) bytes/.exec(text);
    const numbers = function (match) { return match ? { used: Number(match[1]), total: Number(match[2]), percent: Math.round(match[1] * 100 / match[2]) } : null; };
    return { flash: numbers(esp32Flash || esp8266Flash), ram: numbers(esp32Ram || esp8266Ram) };
};

const compile = function (chip, sketchFolder) {
    return new Promise(function (resolve) {
        const startedAt = Date.now();
        const buildFolder = path.join(work, chip + (isExamples ? "-examples" : ""));
        fs.mkdirSync(buildFolder, { recursive: true });
        const child = spawn(CLI, ["compile", "--no-color", "--fqbn", CHIPS[chip], "--build-path", buildFolder, sketchFolder]);
        let text = "";
        child.stdout.on("data", function (part) { text += part; });
        child.stderr.on("data", function (part) { text += part; });
        child.on("error", function (error) { resolve({ chip: chip, isOk: false, text: error.message }); });
        child.on("close", function (code) {
            resolve({ chip: chip, isOk: code === 0, text: text, buildFolder: buildFolder, sizes: readSizes(text), seconds: Math.round((Date.now() - startedAt) / 1000) });
        });
    });
};

const keepFiles = function (result) {
    const made = path.join(result.buildFolder, "ozdenui-panel.ino");
    const target = path.join(FIRMWARE, "ozdenui-panel-" + result.chip);
    fs.copyFileSync(made + ".bin", target + ".bin");
    if (result.chip !== "esp8266") fs.writeFileSync(target + ".merged.bin", withoutEmptyEnd(fs.readFileSync(made + ".merged.bin")));
};

// WHY: the file is made as long as the whole flash (4 MB), and three quarters of it is the empty byte 0xFF
const withoutEmptyEnd = function (data) {
    const FLASH_SECTOR = 0x1000;
    let end = data.length;
    while (end > 0 && data[end - 1] === 0xFF) end--;
    return data.subarray(0, Math.ceil(end / FLASH_SECTOR) * FLASH_SECTOR);
};

const hasUpdateMark = function (result) {
    return fs.readFileSync(path.join(result.buildFolder, "ozdenui-panel.ino.bin")).includes("@ozdenui-esp-panel:" + result.chip + ";");
};

(async function () {

    let sketchFolder = copySketch();
    const sketchMark = readSketchMark(sketchFolder);
    if (isExamples) {
        execFileSync(process.execPath, [path.join(__dirname, "example-sketch.js"), path.join(work, "examples")]);
        sketchFolder = path.join(work, "examples/ozdenui-panel");
    }

    const results = await Promise.all(chips.map(function (chip) { return compile(chip, sketchFolder); }));
    let failures = 0;
    if (!isExamples) fs.mkdirSync(FIRMWARE, { recursive: true });
    const sizes = readSizesFile();

    results.forEach(function (result) {
        if (!result.isOk) {
            failures++;
            console.log("  FAIL  " + result.chip + "\n" + result.text.split("\n").filter(function (line) { return /error|Error|not found/.test(line); }).slice(0, 20).join("\n"));
            return;
        }
        if (!hasUpdateMark(result)) {
            failures++;
            console.log("  FAIL  " + result.chip + ": its file has no mark for an update over Wi-Fi");
            return;
        }
        const flash = result.sizes.flash;
        const ram = result.sizes.ram;
        console.log("  ok    " + result.chip.padEnd(8) + " flash " + Math.round(flash.used / 1024) + " KB (" + flash.percent + "%), memory " + Math.round(ram.used / 1024) + " KB (" + ram.percent + "%), " + result.seconds + " s");
        if (isExamples) return;
        keepFiles(result);
        sizes[result.chip] = Object.assign({ sketch: sketchMark }, result.sizes);
    });

    if (!isExamples) fs.writeFileSync(SIZES_FILE, JSON.stringify(sizes, null, 2) + "\n");
    console.log(failures ? failures + " FAILED" : "ALL COMPILED");
    process.exit(failures ? 1 : 0);

})();
