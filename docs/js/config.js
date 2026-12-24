/* Bismillah */

/*

OzdenUI ESP Panel Website - Config - v26.11 (2026-11-05)

The values of the site in one place: the brand, the links, the facts and the state of the project.
The site is the sister of webpage-tauri and webpage-game-ui (the same theme, header and build).

THE SITE IS WRITTEN FOR THE FIRST RELEASE (the user, 2026-11-05): it shows every feature the project must have when it
is published. What is still missing in ozdenui-esp-panel is listed in ../plan.md ("What the site promises"): the project and
the site are published only when that list is done.
The name (the user, 2026-11-06): "OzdenUI ESP Panel", the repository ozdenui-esp-panel.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const CONFIG = {

    // *** BRAND:
    brandName: "OzdenUI ESP Panel",
    projectName: "ozdenui-panel", // the name of the sketch, of the network of the board and of its .local address
    logoFile: "assets/ozdenui-esp-panel-dark.svg", // the logo of OzdenUI ESP PANEL (375 x 128), its version for the dark bar

    // *** PATHS: (relative to this page)
    rootPath: "./",
    demoPath: "demo/index.htm",
    firmwareManifest: "firmware/manifest.json",

    // *** THE PROJECT:
    version: "0.1.0",
    // The repository is opened at the release (../plan.md): until then these links lead nowhere
    githubURL: "https://github.com/bug7a/ozdenui-esp-panel",
    useTemplateURL: "https://github.com/bug7a/ozdenui-esp-panel/generate",
    zipURL: "https://github.com/bug7a/ozdenui-esp-panel/archive/refs/heads/main.zip",

    // *** LINKS:
    basicjsURL: "https://bug7a.github.io/basic.js/", // the site of basic.js
    handbookURL: "https://bug7a.github.io/basic.js-handbook/",
    componentsURL: "https://bug7a.github.io/js-components/",
    authorURL: "https://bug7a.github.io/",
    arduinoIdeURL: "https://www.arduino.cc/en/software",
    // WHY a fixed version: the page runs this code in the visitor's browser; a new version is chosen on purpose
    espWebToolsURL: "https://unpkg.com/esp-web-tools@10.4.0/dist/web/install-button.js?module",

    // *** FACTS: (measured 2026-12-24, ozdenui-esp-panel/firmware/sizes.json and ozdenui-esp-panel/build/web-files.json)
    // WHY  : a number and its unit stay on one line
    pageSize: "53 KB", // gzipped, as the board sends it. Also in index.htm (description, <noscript>) and js/texts.js
    fontSize: "119 KB", // Open Sans (regular and bold, as WOFF2)
    fontTimes: 2, // the font is more than twice the page
    flashUsed: "360 KB", // the sketch with the page (ESP8266; arduino-cli: code in flash)
    flashTotal: "1 MB", // its program space
    flashShare: 35, // %
    ramShare: 39, // %
    historySize: 40, // the values a graph keeps while the page is open (HISTORY_SIZE in panel.js)
    license: "Apache 2.0",

    // The files the board keeps: bytes, and bytes gzipped (the same as ozdenui-esp-panel/build/web-files.json)
    pageFiles: [
        { path: "/index.htm", bytes: 1500, gzipBytes: 687 },
        { path: "/basic/basic.min.js", bytes: 49068, gzipBytes: 15540 },
        { path: "/basic/basic.min.css", bytes: 4135, gzipBytes: 1053 },
        { path: "/comp/components.min.js", bytes: 87115, gzipBytes: 24421 },
        { path: "/device.js", bytes: 6948, gzipBytes: 2675 },
        { path: "/panel.js", bytes: 30000, gzipBytes: 9865 },
        { path: "/basic/LICENSE", bytes: 608, gzipBytes: 412 },
    ],

    // *** THE SECTIONS OF THE HEADER:
    navKeys: ["demo", "why", "how", "install", "api"],

    // *** LANGUAGE:
    defaultLanguage: "en", // "tr", "en"
    languageStorageKey: "bjsesp32_lang",

    // *** SEO:
    // The published address of this page: GitHub Pages of the repository above. Written in index.htm and sitemap.xml too.
    siteURL: "https://bug7a.github.io/ozdenui-esp-panel/",
    ogImage: "images/og.jpg",

    // *** BEHAVIOR:
    rebuildOnResizeDelay: 180, // ms: the page is built again when the width changes

};
