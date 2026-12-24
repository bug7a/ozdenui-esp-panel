/* Bismillah */

/*

make-web-files.js - OzdenUI ESP Panel v0.1

Puts the page (web/) into the sketch: ozdenui-panel/web_files.h holds every file of the page gzipped, as a C array
in the flash of the board. So one upload carries the code and the page (no file system, no plugin of the IDE).
Run it again after a change in web/, then upload the sketch again.

1. The page goes to build/web/. In this repository web/ has its own basic.js and components (small files), and it is
   copied. In the repository the page is developed in (js-components), _make-standalone.sh of its root makes the same.
2. device.js and panel.js are made small (terser, downloaded with npx). With no internet they go in as they are: the page
   is a few KB larger, and nothing else changes.
3. The files the board keeps go into web_files.h with their type and an ETag; build/web-files.json lists the same
   files for tools/fake-board.js.

The board does not keep basic/font/ (the page uses the fonts of the device, see web/index.htm), comp/password-field/
(the page draws its eye: createPasswordField() in web/panel.js) and the notes of the script (_standalone.txt,
comp/_sources.txt). It keeps basic/LICENSE: the license of basic.js goes with its copies.

USAGE: node tools/make-web-files.js

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const path = require("path");
const fs = require("fs");
const zlib = require("zlib");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const PROJECT = path.resolve(__dirname, "..");
const REPO = path.resolve(PROJECT, "../../..");
const WEB = path.join(PROJECT, "web");
const BUILD = path.join(PROJECT, "build/web");
const HEADER = path.join(PROJECT, "ozdenui-panel/web_files.h");
const MANIFEST = path.join(PROJECT, "build/web-files.json");

const OWN_SCRIPTS = ["device.js", "panel.js"];
const BYTES_IN_A_LINE = 20;
const TYPES = {
    ".htm": "text/html; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".txt": "text/plain; charset=utf-8",
    "": "text/plain; charset=utf-8", // LICENSE
};

const kb = function (bytes) {
    return (bytes / 1024).toFixed(1) + " KB";
};

// *** 1. THE PAGE ON ITS OWN (build/web/)

const HAS_OWN_LIBRARY = fs.existsSync(path.join(WEB, "basic"));

const makeBuild = function () {
    if (HAS_OWN_LIBRARY) {
        fs.rmSync(BUILD, { recursive: true, force: true });
        fs.cpSync(WEB, BUILD, { recursive: true });
        return;
    }
    execFileSync(path.join(REPO, "_make-standalone.sh"), [path.relative(REPO, WEB), "--out", BUILD, "--gzip"], {
        cwd: REPO,
        stdio: "inherit",
    });
};

// *** 2. THE CODE OF THE PAGE, SMALL

const makeOwnFilesSmall = function () {
    OWN_SCRIPTS.forEach(function (name) {
        const file = path.join(BUILD, name);
        // WHY the names stay (no --toplevel): device.js and panel.js are two scripts that use each other's names
        const terser = ["--yes", "terser", file, "--compress", "--mangle", "--comments", "/Bismillah/", "--output", file];
        try {
            // WHY a shell on Windows: npx is a .cmd file there
            execFileSync("npx", terser, { stdio: "inherit", shell: process.platform === "win32" });
        } catch (error) {
            console.log("NOT MADE SMALL (no terser: is there internet?): " + name);
        }
        fs.writeFileSync(file + ".gz", zlib.gzipSync(fs.readFileSync(file), { level: 9 }));
    });
};

// *** 3. THE FILES THE BOARD KEEPS

const isKept = function (relativePath) {
    const name = path.basename(relativePath);
    if (relativePath.startsWith("basic/font/")) return false;
    if (relativePath.startsWith("comp/password-field/")) return false;
    if (name.startsWith("_") || name.startsWith(".")) return false;
    if (name.endsWith(".gz")) return false;
    return true;
};

const listFiles = function (folder, base = folder) {
    let list = [];
    fs.readdirSync(folder, { withFileTypes: true }).forEach(function (entry) {
        const full = path.join(folder, entry.name);
        if (entry.isDirectory()) {
            list = list.concat(listFiles(full, base));
            return;
        }
        list.push(path.relative(base, full).split(path.sep).join("/"));
    });
    return list.sort();
};

const readWebFile = function (relativePath) {
    const full = path.join(BUILD, relativePath);
    const type = TYPES[path.extname(relativePath).toLowerCase()];
    if (!type) throw new Error("No type for " + relativePath + ": add it to TYPES.");
    const raw = fs.readFileSync(full);
    // WHY a .gz of our own: _make-standalone.sh packs files with a known extension (LICENSE has none)
    const packed = fs.existsSync(full + ".gz") ? fs.readFileSync(full + ".gz") : zlib.gzipSync(raw, { level: 9 });
    return {
        path: "/" + relativePath,
        type: type,
        tag: "\"" + crypto.createHash("sha1").update(packed).digest("hex").slice(0, 12) + "\"",
        data: packed,
        bytes: raw.length,
    };
};

// *** 4. web_files.h

const cArray = function (data) {
    const lines = [];
    for (let start = 0; start < data.length; start += BYTES_IN_A_LINE) {
        const bytes = Array.from(data.subarray(start, start + BYTES_IN_A_LINE));
        lines.push("    " + bytes.map(function (byte) { return "0x" + byte.toString(16).padStart(2, "0"); }).join(", ") + ",");
    }
    return lines.join("\n");
};

const writeHeader = function (files) {
    const total = files.reduce(function (sum, file) { return sum + file.data.length; }, 0);
    const parts = [
        "/* Bismillah */",
        "",
        "// The files of the page, gzipped (" + files.length + " files, " + kb(total) + ").",
        "// MADE BY tools/make-web-files.js from web/: do not edit it, run that tool again.",
        "",
        "// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)",
        "// SPDX-License-Identifier: Apache-2.0",
        "",
        "#pragma once",
        "#include <Arduino.h>",
        "",
        "struct WebFile {",
        "    const char* path;",
        "    const char* type;",
        "    const char* tag; // ETag: the same file is not sent again (304)",
        "    const uint8_t* data;",
        "    size_t size;",
        "};",
        "",
    ];
    files.forEach(function (file, index) {
        parts.push("// " + file.path + " (" + kb(file.bytes) + ", gzipped " + kb(file.data.length) + ")");
        parts.push("static const uint8_t FILE_" + index + "[] PROGMEM = {");
        parts.push(cArray(file.data));
        parts.push("};");
        parts.push("");
    });
    parts.push("static const WebFile WEB_FILES[] = {");
    files.forEach(function (file, index) {
        parts.push("    { \"" + file.path + "\", \"" + file.type + "\", \"" + file.tag.replace(/"/g, "\\\"") + "\", FILE_" + index + ", sizeof(FILE_" + index + ") },");
    });
    parts.push("};");
    parts.push("static const size_t WEB_FILE_COUNT = sizeof(WEB_FILES) / sizeof(WEB_FILES[0]);");
    parts.push("");
    fs.writeFileSync(HEADER, parts.join("\n"));
};

const writeManifest = function (files) {
    const list = files.map(function (file) {
        return { path: file.path, type: file.type, tag: file.tag, file: "web" + file.path + ".gz", bytes: file.bytes, gzipBytes: file.data.length };
    });
    // WHY the .gz of LICENSE too: the fake board reads every file from build/web/ like the board reads web_files.h
    files.forEach(function (file) {
        const full = path.join(BUILD, file.path.slice(1) + ".gz");
        if (!fs.existsSync(full)) fs.writeFileSync(full, file.data);
    });
    fs.writeFileSync(MANIFEST, JSON.stringify(list, null, 2) + "\n");
};

// *** MAIN:

makeBuild();
makeOwnFilesSmall();
const files = listFiles(BUILD).filter(isKept).map(readWebFile);
writeHeader(files);
writeManifest(files);

console.log("");
console.log("The files of the board:");
files.forEach(function (file) {
    console.log("  " + file.path.padEnd(28) + kb(file.bytes).padStart(10) + "  ->" + kb(file.data.length).padStart(10));
});
const raw = files.reduce(function (sum, file) { return sum + file.bytes; }, 0);
const packed = files.reduce(function (sum, file) { return sum + file.data.length; }, 0);
console.log("  " + "together".padEnd(28) + kb(raw).padStart(10) + "  ->" + kb(packed).padStart(10));
console.log("Written: " + path.relative(PROJECT, HEADER) + ", " + path.relative(PROJECT, MANIFEST));
