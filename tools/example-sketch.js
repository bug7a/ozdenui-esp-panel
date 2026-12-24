/* Bismillah */

/*

example-sketch.js - OzdenUI ESP Panel v0.1

Writes a copy of the sketch in which the examples of "YOUR OWN VALUES" are real lines (their // are taken away): a
sensor, a switch, a slider, a button and their functions. The checks compile and run this copy too, so the examples a
person reads in the sketch are code that works.

USAGE: node tools/example-sketch.js <folder>     writes <folder>/ozdenui-panel/ (the sketch and its files)

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const path = require("path");
const fs = require("fs");

const SKETCH_FOLDER = path.resolve(__dirname, "../ozdenui-panel");
const EXAMPLE_PIN = "26"; // of openDoor(): a pin the ESP8266 does not have
const PIN_OF_BOTH_CHIPS = "5";

const folder = process.argv[2];
if (!folder) {
    console.error("Give a folder: node tools/example-sketch.js <folder>");
    process.exit(1);
}

let sketch = fs.readFileSync(path.join(SKETCH_FOLDER, "ozdenui-panel.ino"), "utf8");
const start = sketch.indexOf("// float readSoil() {");
const end = sketch.indexOf("// Once, when the board starts.");
if (start < 0 || end < start) throw new Error("The examples of the sketch are not where they were.");

const examples = sketch.slice(start, end)
    .replace(/^\/\/ ?(?=float |void |    \w|\}|$)/gm, "") // the functions
    .replace(/^    \/\/ (?=\{ ")/gm, "    ") // the lines of the lists
    .split("(" + EXAMPLE_PIN + ",").join("(" + PIN_OF_BOTH_CHIPS + ",")
    .replace("analogRead(34)", "analogRead(A0)");
sketch = sketch.slice(0, start) + examples + sketch.slice(end);

// The lines of the notes of setupMine() and loopMine(), for the same example
const replaceOnce = function (old, text) {
    if (sketch.split(old).length !== 2) throw new Error("Not found once: " + old);
    sketch = sketch.replace(old, text);
};
replaceOnce("void setupMine() {\n", "void setupMine() {\n    pinMode(" + PIN_OF_BOTH_CHIPS + ", OUTPUT);\n");
replaceOnce("void loopMine() {\n", "void loopMine() {\n    if (sensorValue(\"soil\") < sliderValue(\"dryAt\")) setSwitch(\"pump\", true);\n"
    + "    if (sensorValue(\"soil\") > sliderValue(\"dryAt\") + 10) setSwitch(\"pump\", false);\n");

const target = path.join(folder, "ozdenui-panel");
fs.mkdirSync(target, { recursive: true });
fs.writeFileSync(path.join(target, "ozdenui-panel.ino"), sketch);
["local_name.h", "web_files.h"].forEach(function (name) {
    fs.copyFileSync(path.join(SKETCH_FOLDER, name), path.join(target, name));
});
console.log("Written: " + target);
