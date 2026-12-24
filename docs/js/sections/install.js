/* Bismillah */

/*

OzdenUI ESP Panel Website - Install - v26.11 (2026-11-05)

Three ways to put it on a board: from the browser (ESP Web Tools: the firmware of firmware/manifest.json goes up over
Web Serial, and the chip is found by itself), with the Arduino IDE, from the terminal. Then what the board writes.
- WHY the installer is loaded only when the hand comes near its button: it is a third file for only those who install.
- NOTE: the firmware files come with the first release (../plan.md).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const InstallSection = function () {

    const L = SITE.L;
    const T = SITE.T;

    SITE.startSection({ key: "install", gap: L.stacked ? 30 : 40 });

        SITE.sectionIntro(T.installEyebrow, T.installTitle, T.installLead);

        InstallSection.way(T.installWays[0], InstallSection.createBrowserWay, InstallSection.createBrowserSide);
        InstallSection.way(T.installWays[1], InstallSection.createIdeLinks, InstallSection.createIdeSide);
        InstallSection.way(T.installWays[2], null, InstallSection.createTerminalSide);

        InstallSection.createAfter();

    SITE.endSection();

};

// GROUP: A way: its words on the left, its code on the right (one under the other when narrow)
InstallSection.way = function (way, createBelowWords, createSide) {

    const L = SITE.L;
    const textWidth = L.stacked ? L.content : Math.round(L.content * 0.38);
    const sideWidth = L.stacked ? L.content : L.content - textWidth - 48;

    HGroup({ width: "100%", height: "auto", align: "left top", gap: L.stacked ? 18 : 48, wrap: L.stacked ? 1 : 0, clipContent: 0 });

        VGroup({ width: textWidth, height: "auto", align: "left top", gap: 12, shrink: 0, clipContent: 0 });
            SITE.iconBadge(way.icon);
            SITE.h3(way.title);
            SITE.text(way.text, "100%", 0, 15);
            if (createBelowWords) createBelowWords();
        endGroup();

        createSide(sideWidth);

    endGroup();

};

// *** FROM THE BROWSER:

InstallSection.createBrowserWay = function () {

    const T = SITE.T;

    InstallSection.btnInstall = SITE.button({ text: T.installButton, icon: "usb", kind: "primary", onClick: InstallSection.openInstaller });
    InstallSection.btnInstall.onHoverChange(function (self, isOver) {
        if (isOver) InstallSection.loadInstaller();
    });
    SITE.text(T.installNeeds, "100%", 0, 14);

};

// GROUP: The three steps of the browser, in a card
InstallSection.createBrowserSide = function (width) {

    const L = SITE.L;
    const T = SITE.T;

    SITE.startCard({ width: width, gap: 14, padding: L.mobile ? 20 : 26, hover: 0 });
        T.installBrowserSteps.forEach(function (step, index) {
            HGroup({ width: "100%", height: "auto", align: "left top", gap: 12 });
                HowSection.number(index + 1, 28);
                SITE.text(step, "auto", 0, 15);
                that.css = { flex: "1 1 0", minWidth: "0" };
            endGroup();
        });
    SITE.endCard();

};

// The module of ESP Web Tools defines <esp-web-install-button> (one time, and only when it is needed)
InstallSection.loadInstaller = function () {
    if (!InstallSection.loading) InstallSection.loading = import(CONFIG.espWebToolsURL);
    return InstallSection.loading;
};

// WHY the click on the slot: it is how the element starts; the browser asks for a port only after a click of the hand
InstallSection.openInstaller = function () {

    const T = SITE.T;

    if (!("serial" in navigator)) {
        Toast.show({ key: "install", type: "info", messageText: T.installNoSerial });
        return;
    }

    // WHY: the windows of the installer open on <body>, under the bar of the page (its z-index is 50)
    basic.addCss("install-windows", "ewt-install-dialog, ewt-no-port-picked-dialog { position: relative; z-index: 100; }");

    InstallSection.loadInstaller().then(function () {
        if (!InstallSection.installer) {
            InstallSection.installer = document.createElement("esp-web-install-button");
            InstallSection.installer.setAttribute("manifest", CONFIG.firmwareManifest);
            InstallSection.installer.style.display = "none";
            document.body.appendChild(InstallSection.installer);
        }
        InstallSection.installer.shadowRoot.querySelector("slot").click();
    }).catch(function () {
        InstallSection.loading = null; // WHY: the next press tries again
        Toast.show({ key: "install", type: "error", messageText: T.installFailed });
    });

};

// *** THE ARDUINO IDE:

InstallSection.createIdeLinks = function () {

    const T = SITE.T;
    const open = function (url) { window.open(url, "_blank", "noopener"); };

    HGroup({ width: "100%", height: "auto", align: "left center", gap: 10, wrap: 1, clipContent: 0 });
        SITE.button({ text: T.installTemplate, icon: "github", kind: "light", height: 40, fontSize: 14, padding: 12, onClick: function () { open(CONFIG.useTemplateURL); } });
        SITE.button({ text: T.installZip, icon: "download", kind: "light", height: 40, fontSize: 14, padding: 12, onClick: function () { open(CONFIG.zipURL); } });
    endGroup();

};

InstallSection.createIdeSide = function (width) {

    const T = SITE.T;

    VGroup({ width: width, height: "auto", align: "left top", gap: 14, shrink: 0, clipContent: 0 });
        SITE.codePanel({ title: T.installUrlTitle, code: SAMPLES.boardsUrl, language: "text", width: width });
        SITE.h3(T.installSecretsTitle);
        that.css = { marginTop: "6px" };
        SITE.text(T.installSecretsText, "100%", 0, 15);
        SITE.codePanel({ title: "arduino_secrets.h", code: SAMPLES.secrets, language: "cpp", width: width });
    endGroup();

};

// *** THE TERMINAL:

InstallSection.createTerminalSide = function (width) {

    VGroup({ width: width, height: "auto", align: "left top", gap: SITE.L.gap, shrink: 0, clipContent: 0 });
        SITE.codePanel({ title: "arduino-cli", code: SAMPLES.cli, language: "text", width: width });
        SITE.codePanel({ title: "platformio.ini", code: SAMPLES.platformio, language: "ini", width: width });
    endGroup();

};

// *** AFTER THE UPLOAD:

InstallSection.createAfter = function () {

    const L = SITE.L;
    const T = SITE.T;
    const columnWidth = L.stacked ? L.content : L.columns(2);

    HGroup({ width: "100%", height: "auto", align: "left center", gap: L.gap, wrap: 1, clipContent: 0, css: { marginTop: (L.mobile ? 6 : 16) + "px" } });

        VGroup({ width: columnWidth, height: "auto", align: "left top", gap: 8 });
            SITE.h3(T.installAfterTitle);
            SITE.text(T.installAfterText, "100%", 0, 15);
        endGroup();

        SITE.codePanel({ title: T.installSerialTitle, note: "115200", code: SAMPLES.serial, language: "text", width: columnWidth, copy: 0 });

    endGroup();

};
