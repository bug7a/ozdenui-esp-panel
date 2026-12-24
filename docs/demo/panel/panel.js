/* Bismillah */

/*

panel.js - OzdenUI ESP Panel v0.1

The page an ESP32 or an ESP8266 serves (ozdenui-panel/ozdenui-panel.ino). It asks the board for its values every second
(device.js) and draws them:
- a live graph for every sensor, yours first (SENSORS of the sketch; SparkLineBox);
- a card for what you chose: a switch for a pin (SWITCHES; Toggle), a slider for a number (SLIDERS; SliderField), a
  button for a function (BUTTONS; SmartButton);
- the LED, the board, a restart, and a new firmware over Wi-Fi;
- on its own network, a card that connects the board to your Wi-Fi; with a password, a card that asks for it.
Phone first; English or Turkish, by the language of the device.

TRY IT WITH NO BOARD: open web/index.htm in a browser: the values are made up, everything answers. ?new=1: a board that
is not set up yet. tools/fake-board.js: the page as it runs on a board.

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-esp-panel/

Copyright 2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// *** VARIABLES:

const PAGE_COLOR = "#F4F5F2";
const CARD_COLOR = "#FFFFFF";
const LINE_COLOR = Black(0.08);
const TEXT_COLOR = Black(0.82);
const TEXT_SOFT = Black(0.55);
const CHOSEN_COLOR = "#DFF3F4";
const CHOSEN_MARK_COLOR = "#1496A3";
const GOOD_TEXT_COLOR = "#1F7A57";
const BAD_TEXT_COLOR = "#B4482A";
const STATUS_COLORS = { live: "#2E9E74", sample: "#D9A400", wait: "#9A9A9A", lost: "#E5564A" };
// Your own sensors, in this order
const OWN_COLORS = ["#2E9E74", "#D9A400", "#0E6FB8", "#C2410C", "#7A5AF8", "#0E9A9A"];

const MAX_WIDTH = 880;
const WIDE_WIDTH = 640; // px: up to four graphs in a row from this width, two below it
const LOGIN_WIDTH = 420;
const SIDE = 16;
const GAP = 14;
const CARD_ROUND = 14;
const CARD_PADDING = 18;
const CARD_BORDERS = 2;
const GRAPH_HEIGHT = 132;
const HISTORY_SIZE = 40; // the points of a graph
const POLL_EVERY_MS = 1000;
const SEND_DELAY_MS = 120; // a slider is sent this long after its last move
const PRESSED_SHOW_MS = 900; // a button of yours stays green this long: the board has the press
const USER_CHANGE_MS = 1500; // a value the user just changed is not taken back from the board for this long
const PWM_MAX = 255;
const PASSWORD_MIN = 8; // the same as PASSWORD_MIN of the sketch (a Wi-Fi password: 8 ... 63 letters)
const PASSWORD_MAX = 63;
const STRONG_SIGNAL = -60; // dBm
const WEAK_SIGNAL = -75;

// The small marks of the Wi-Fi card (drawn: no file for the board to send)
const lineIcon = function (paths, size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:block">' + paths + "</svg>";
};
const LOCK_ICON = lineIcon('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', 13);
const CHECK_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" style="display:block"><circle cx="12" cy="12" r="11" fill="' + CHOSEN_MARK_COLOR + '"/><path d="M7.6 12.4l3 3 5.8-6.4" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SIGNAL_LINES = {
    strong: '<path d="M4 9.5a12 12 0 0 1 16 0"/><path d="M7.5 13a7 7 0 0 1 9 0"/><path d="M12 17h.01" stroke-width="3.2"/>',
    middle: '<path d="M7.5 13a7 7 0 0 1 9 0"/><path d="M12 17h.01" stroke-width="3.2"/>',
    weak: '<path d="M12 17h.01" stroke-width="3.2"/>',
};
const eyeIcon = function (isOpen) {
    const slash = isOpen ? "" : '<path d="M4 4l16 16"/>';
    const paths = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + slash;
    return "data:image/svg+xml;utf8," + encodeURIComponent(lineIcon(paths, 24));
};

// The graphs of the board: their key in the answer of the board, their color, how a value is written (min, max: a fixed
// range). Your own sensors come in front of them (ownMetrics)
const METRICS = [
    { key: "rssi", title: "wifi", color: "#2F6FED", format: function (value) { return value + " dBm"; } },
    { key: "temperature", title: "temperature", color: "#F28C33", format: function (value) { return formatDecimal(value, 1) + " °C"; } },
    { key: "touch", title: "touch", color: "#0E9A9A", format: function (value) { return String(value); } },
    { key: "analog", title: "analog", color: "#8B5CF0", format: function (value) { return String(value); } },
    { key: "button", title: "button", color: "#E0457B", min: 0, max: 1, format: function (value) { return value ? tx("pressed") : tx("released"); } },
];

const LANG = (navigator.language || "").toLowerCase().indexOf("tr") === 0 ? "tr" : "en";
const TEXTS = {
    en: {
        connecting: "Connecting…",
        live: "Live",
        sample: "Sample values",
        lost: "No answer",
        sampleNote: "There is no board here, so the values are made up. Upload the sketch to an ESP32 or an ESP8266 and open its address.",
        wifi: "Wi-Fi signal",
        temperature: "Chip temperature",
        touch: "Touch · GPIO 4",
        analog: "Analog input · A0",
        button: "Button",
        pressed: "Pressed",
        released: "Up",
        led: "LED",
        ledNote: "The LED of the board",
        brightness: "Brightness",
        board: "The board",
        uptime: "On for",
        memory: "Free memory",
        address: "Address",
        network: "Network",
        ownNetwork: "its own ({name})",
        firmware: "Firmware",
        restart: "Restart",
        restartAsk: "Click again to restart.",
        forget: "Forget this Wi-Fi",
        forgetAsk: "Click again to forget it.",
        forgotten: "The board forgot this network and opens its own: {name}. Join it with the password of this panel to choose another one.",
        update: "New firmware",
        updateNote: "A .bin file of this sketch, over Wi-Fi.",
        updateChoose: "Choose a file",
        updateAgain: "Choose another file",
        updateInstall: "Install it",
        updateReady: "{name} ({size}) is for this board.",
        updateSending: "Sending: {percent} %. Keep this page open.",
        updateStarting: "Installed. The board starts again: this page opens by itself.",
        updateDone: "Installed. The board has started again.",
        updateNoPassword: "New firmware over Wi-Fi: this panel needs a password first (SECRET_PANEL in the sketch).",
        updateNotPanel: "This file is not a firmware of this panel. In the Arduino IDE: Sketch > Export Compiled Binary, then the file that ends with .ino.bin.",
        updateOtherChip: "This file is for another chip ({chip}). This board is an {own}.",
        updateMerged: "This file is for the first upload with USB. Choose the one without \"merged\" in its name.",
        updateCut: "The file did not arrive whole. The old firmware is still there: try again.",
        updateNoRoom: "The file does not fit into this board. The old firmware is still there.",
        page: "This page: {size}, opened in {time}",
        made: "Made with basic.js",
        none: "–",
        pin: "GPIO {pin}",
        wifiTitle: "Connect this board",
        wifiNote: "It is on its own network now. Choose yours, and it stays there.",
        wifiWanted: "It can not find {name}, so it opened its own network, and it keeps trying. You can choose another one here.",
        wifiSearching: "Looking for networks…",
        wifiNone: "No network found.",
        wifiAgain: "Search again",
        wifiPassword: "Wi-Fi password",
        panelPassword: "A password for this panel",
        panelPasswordKeep: "Empty: it stays the same",
        showPassword: "Show the password",
        hidePassword: "Hide the password",
        passwordShort: "At least 8 letters.",
        chooseNetwork: "Choose a network first.",
        needWifiPassword: "This network needs a password of at least 8 letters.",
        needPanelPassword: "Write a password for this panel, at least 8 letters.",
        join: "Join",
        joining: "Joining {name}… If this page stops answering, go back to your own Wi-Fi and open {address}.",
        joined: "It joined {name}. Go back to your own Wi-Fi and open {address}.",
        joinFailed: "It could not join {name}. Check the password and try again.",
        loginTitle: "This panel has a password",
        loginPassword: "Password",
        loginOpen: "Open",
        loginWrong: "Wrong password.",
        loginLost: "No answer from the board.",
    },
    tr: {
        connecting: "Bağlanıyor…",
        live: "Canlı",
        sample: "Örnek değerler",
        lost: "Cevap yok",
        sampleNote: "Burada bir kart yok, değerler uydurma. Yazılımı bir ESP32'ye ya da ESP8266'ya yükle ve adresini aç.",
        wifi: "Wi-Fi sinyali",
        temperature: "Çip sıcaklığı",
        touch: "Dokunma · GPIO 4",
        analog: "Analog giriş · A0",
        button: "Düğme",
        pressed: "Basılı",
        released: "Bırakıldı",
        led: "LED",
        ledNote: "Kartın LED'i",
        brightness: "Parlaklık",
        board: "Kart",
        uptime: "Açık kalma",
        memory: "Boş bellek",
        address: "Adres",
        network: "Ağ",
        ownNetwork: "kendi ağı ({name})",
        firmware: "Yazılım",
        restart: "Yeniden başlat",
        restartAsk: "Yeniden başlatmak için bir daha bas.",
        forget: "Bu Wi-Fi'yi unut",
        forgetAsk: "Unutmak için bir daha bas.",
        forgotten: "Kart bu ağı unuttu ve kendi ağını açıyor: {name}. Başka bir ağ seçmek için ona bu panelin şifresiyle gir.",
        update: "Yeni yazılım",
        updateNote: "Bu yazılımın .bin dosyası, Wi-Fi üzerinden.",
        updateChoose: "Dosya seç",
        updateAgain: "Başka dosya seç",
        updateInstall: "Kur",
        updateReady: "{name} ({size}) bu kart için.",
        updateSending: "Gönderiliyor: %{percent}. Bu sayfayı kapatma.",
        updateStarting: "Kuruldu. Kart yeniden başlıyor: bu sayfa kendiliğinden açılacak.",
        updateDone: "Kuruldu. Kart yeniden başladı.",
        updateNoPassword: "Wi-Fi üzerinden yeni yazılım için bu panelin önce bir şifresi olmalı (yazılımda SECRET_PANEL).",
        updateNotPanel: "Bu dosya bu panelin yazılımı değil. Arduino IDE'de: Taslak > Derlenmiş Binary'yi Dışa Aktar, sonra .ino.bin ile biten dosya.",
        updateOtherChip: "Bu dosya başka bir çip için ({chip}). Bu kart bir {own}.",
        updateMerged: "Bu dosya USB ile ilk yükleme için. Adında \"merged\" olmayanı seç.",
        updateCut: "Dosya tam gelmedi. Eski yazılım yerinde duruyor: yeniden dene.",
        updateNoRoom: "Dosya bu karta sığmıyor. Eski yazılım yerinde duruyor.",
        page: "Bu sayfa: {size}, {time} içinde açıldı",
        made: "basic.js ile yapıldı",
        none: "–",
        pin: "GPIO {pin}",
        wifiTitle: "Bu kartı bağla",
        wifiNote: "Şu an kendi ağında. Kendi ağını seç, orada kalsın.",
        wifiWanted: "{name} ağını bulamıyor, bu yüzden kendi ağını açtı ve denemeyi sürdürüyor. Buradan başka bir ağ da seçebilirsin.",
        wifiSearching: "Ağlar aranıyor…",
        wifiNone: "Ağ bulunamadı.",
        wifiAgain: "Yeniden ara",
        wifiPassword: "Wi-Fi şifresi",
        panelPassword: "Bu panel için bir şifre",
        panelPasswordKeep: "Boş: aynı kalır",
        showPassword: "Şifreyi göster",
        hidePassword: "Şifreyi gizle",
        passwordShort: "En az 8 harf.",
        chooseNetwork: "Önce bir ağ seç.",
        needWifiPassword: "Bu ağ en az 8 harfli bir şifre istiyor.",
        needPanelPassword: "Bu panel için en az 8 harfli bir şifre yaz.",
        join: "Bağlan",
        joining: "{name} ağına bağlanıyor… Bu sayfa cevap vermezse kendi Wi-Fi'ne dön ve {address} adresini aç.",
        joined: "{name} ağına bağlandı. Kendi Wi-Fi'ne dön ve {address} adresini aç.",
        joinFailed: "{name} ağına bağlanamadı. Şifreyi denetleyip yeniden dene.",
        loginTitle: "Bu panelin şifresi var",
        loginPassword: "Şifre",
        loginOpen: "Aç",
        loginWrong: "Şifre yanlış.",
        loginLost: "Karttan cevap yok.",
    },
};

const tx = function (key) {
    return TEXTS[LANG][key];
};

const view = {}; // the objects of the page (made again when the width changes)
const history = {}; // key -> the last values of a graph (kept when the page is made again)
// The Wi-Fi card: what is written stays when the page is made again
const wifiForm = { networks: null, isSearching: false, chosen: "", password: "", panelPassword: "", newPassword: "" };
// The update: what is chosen stays when the page is made again. step: "", "ready", "sending", "starting"
const updateForm = { step: "", file: null, message: "", isBad: 0, acceptedAt: 0 };
let lastState = null;
let status = "wait";
let isReading = false;
let isLoginOpen = false;
let isApplyingState = false; // WHY: Toggle.setValue() calls onChange; a value from the board must not go back to it
let userChangedAt = 0;
const sendTimers = {}; // a slider each
let resizeTimer = null;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    METRICS.forEach(function (metric) { history[metric.key] = []; });

    page.onResize(function () {
        resizeTimer = waitAndRun(resizeTimer, buildForNewWidth, 150);
    });

    // WHY the view after the first answer: it tells which sensors the board has (no cards that come and go)
    Device.start()
        .then(applyState, onFirstAnswerFailed)
        .finally(function () {
            setInterval(poll, POLL_EVERY_MS);
        });

};

const onFirstAnswerFailed = function (error) {
    if (error.isLocked) {
        openLogin(Device.password ? tx("loginWrong") : "");
        return;
    }
    buildView();
    setStatus("lost");
};

const poll = function () {
    // WHY: a slow board must not get a queue of questions; a search stops it for a few seconds anyway
    if (isReading || isLoginOpen || wifiForm.isSearching || updateForm.step === "sending") return;
    isReading = true;
    Device.read()
        .then(applyState)
        .catch(onReadFailed)
        .finally(function () { isReading = false; });
};

const onReadFailed = function (error) {
    // WHY: the board saves the new password in the moment it joins the network, and from then on it asks for it. The
    // phone must still read "joined" and the new address, so this is not a wrong password.
    if (error.isLocked && wifiForm.newPassword) {
        Device.setPassword(wifiForm.newPassword);
        wifiForm.newPassword = "";
        return;
    }
    if (error.isLocked) {
        openLogin(tx("loginWrong"));
        return;
    }
    setStatus(updateForm.step === "starting" ? "wait" : "lost"); // WHY: a board that starts again is not lost
};

const buildForNewWidth = function () {
    // WHY not for a new height: the keyboard of a phone makes the window shorter, and a page made again there takes the
    // field away from under it (the keyboard closes, nothing can be written)
    if (page.width === view.builtWidth) return;
    if (isLoginOpen) buildLogin();
    else buildView();
};

// *** VIEW:

const buildView = function () {

    if (view.scrollBox) view.scrollBox.remove();

    view.builtWidth = page.width;
    const contentWidth = Math.min(MAX_WIDTH, page.width - SIDE * 2);
    view.metrics = metricsOf(lastState);
    view.shape = shapeOf(lastState);

    // BOX: The page scrolls in it (page itself does not scroll)
    view.scrollBox = startBox(0, 0, "100%", "100%", { color: "transparent", scrollY: 1 });

        // GROUP: The column of the page
        VGroup({ width: "100%", height: "auto", align: "center top", gap: GAP, padding: [SIDE, 22], clipContent: 0 });

            createHeader(contentWidth);
            createSampleNote(contentWidth);
            createWifiCard(contentWidth);
            createGraphs(contentWidth);
            createOwnCard(contentWidth);
            if (lastState && "led" in lastState) createLedCard(contentWidth);
            createBoardCard(contentWidth);
            createFooter(contentWidth);

        endGroup();

    endBox();

    setStatus(status);
    if (lastState) applyState(lastState, 0);

};

const createHeader = function (width) {

    // GROUP: The name of the board and the state of the connection
    HGroup({ width: width, height: "auto", align: "left center", gap: 12, padding: [2, 4] });

        VGroup({ width: "auto", height: "auto", align: "left top", gap: 2, grow: 1 });
        that.css = { minWidth: "0px", flex: "1 1 0px" }; // WHY: a long name gets its "...", and the state stays on the screen
            view.lblName = Label({ text: tx("none"), fontSize: 26, bold: 1, textColor: TEXT_COLOR, ellipsis: 1, css: { maxWidth: "100%" } });
            view.lblSubtitle = Label({ text: tx("none"), fontSize: 14, textColor: TEXT_SOFT, ellipsis: 1, css: { maxWidth: "100%" } });
        endGroup();

        // GROUP: Status pill
        view.status = HGroup({ hug: 1, gap: 8, padding: [12, 7], round: 100, color: CARD_COLOR, align: "left center", shrink: 0 });
        that.border = 1;
        that.borderColor = LINE_COLOR;
            view.statusDot = Box({ width: 9, height: 9, round: 5, color: STATUS_COLORS.wait });
            view.lblStatus = Label({ text: tx("connecting"), fontSize: 14, bold: 1, textColor: TEXT_COLOR });
        endGroup();

    endGroup();

};

const createSampleNote = function (width) {
    view.sampleNote = Label({ width: width, text: tx("sampleNote"), fontSize: 14, textColor: "#7A5C00", color: "#FFF4D1", round: 12, padding: [14, 12] });
    view.sampleNote.css = { whiteSpace: "normal", lineHeight: "1.5", boxSizing: "border-box" };
    view.sampleNote.visible = Device.isSample ? 1 : 0;
};

const createGraphs = function (width) {

    view.graphs = {};
    const metrics = view.metrics;
    const columns = (width >= WIDE_WIDTH) ? wideColumns(metrics.length) : 2;
    if (metrics.length === 0) return; // WHY: an empty group would still take a gap

    // GROUP: The graphs (up to four in a row; the cards of a row that is not full share its width)
    HGroup({ width: width, height: "auto", align: "left top", gap: GAP, wrap: 1, clipContent: 0 });

        metrics.forEach(function (metric, index) {
            const rowStart = index - (index % columns);
            const cardsInRow = Math.min(columns, metrics.length - rowStart);
            const graph = SparkLineBox({
                width: Math.floor((width - GAP * (cardsInRow - 1)) / cardsInRow),
                height: GRAPH_HEIGHT,
                titleText: metric.ownTitle || tx(metric.title),
                valueText: tx("none"),
                lineColor: metric.color,
                minValue: (metric.min === undefined) ? null : metric.min,
                maxValue: metric.max || 0,
                maxPoints: HISTORY_SIZE,
                showTrend: 0,
                valueFormat: metric.format,
                style: {
                    box: { color: CARD_COLOR, border: 1, borderColor: LINE_COLOR, round: CARD_ROUND },
                    text: { padding: 14 },
                    title: { fontSize: 13, textColor: TEXT_SOFT },
                    valueText: { fontSize: 24, textColor: TEXT_COLOR },
                    graph: { height: 52, padding: 10, dotRingColor: CARD_COLOR },
                },
            });
            // WHY: SparkLineBox pulls the value up to the title (-6 px) for the tall lines of Open Sans; the fonts of
            // the device have shorter lines (see index.htm)
            graph.lblTitle.css = { marginBottom: "-3px" };
            graph.setValues(historyOf(metric.key));
            view.graphs[metric.key] = graph;
        });

    endGroup();

};

// Graphs in a row on a wide screen: all of them up to four; more in rows as equal as they can be (5: 3 + 2)
const wideColumns = function (count) {
    if (count <= 4) return count;
    return Math.min(4, Math.ceil(count / 2));
};

// A card for what the sketch lets the page change (SWITCHES, SLIDERS, BUTTONS). None: no card.
const createOwnCard = function (width) {

    const info = Device.info;
    const innerWidth = cardInnerWidth(width);
    view.switches = {};
    view.sliders = {};
    view.buttons = {};
    if (info.switches.length + info.sliders.length + info.buttons.length === 0) return;

    startCard(width);
        info.switches.forEach(createOwnSwitch);
        info.sliders.forEach(function (item) { createOwnSlider(item, innerWidth); });
        createOwnButtons(info.buttons, innerWidth);
    endCard();

};

const createOwnSwitch = function (item) {
    // GROUP: A switch and its name
    HGroup({ width: "100%", height: "auto", align: "left center", gap: 12 });
        VGroup({ width: "auto", height: "auto", align: "left top", gap: 2, grow: 1 });
        that.css = { minWidth: "0px" };
            Label({ text: basic.escapeHtml(item.title), fontSize: 18, bold: 1, textColor: TEXT_COLOR, ellipsis: 1 });
            Label({ text: tx("pin").replace("{pin}", item.pin), fontSize: 13, textColor: TEXT_SOFT });
        endGroup();
        view.switches[item.key] = Toggle({
            value: 0,
            shrink: 0,
            onChange: function (self) { onSwitchChange(item.key, self); },
        });
    endGroup();
};

const createOwnSlider = function (item, innerWidth) {
    const onChange = function (self) {
        onSliderChange(item.key, function () { return self.value; });
    };
    view.sliders[item.key] = SliderField({
        width: innerWidth,
        labelText: item.title,
        value: item.min,
        minValue: item.min,
        maxValue: item.max,
        unitText: item.unit ? " " + item.unit : "",
        onChange: onChange,
        onChangeEnd: onChange,
    });
};

// Two in a row; an odd one at the end takes the whole row
const createOwnButtons = function (buttons, innerWidth) {

    const BUTTON_GAP = 10;
    if (buttons.length === 0) return;

    HGroup({ width: "100%", height: "auto", align: "left top", gap: BUTTON_GAP, wrap: 1, clipContent: 0 });
        buttons.forEach(function (item, index) {
            const isAlone = (index === buttons.length - 1) && (index % 2 === 0);
            view.buttons[item.key] = SmartButton({
                width: isAlone ? innerWidth : Math.floor((innerWidth - BUTTON_GAP) / 2),
                labelText: item.title,
                onClick: function (self) { pressOwnButton(item.key, self); },
                style: { label: { fontSize: 16 } },
            });
        });
    endGroup();

};

const createLedCard = function (width) {

    startCard(width);

        // GROUP: The LED and its switch
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 12 });
            VGroup({ width: "auto", height: "auto", align: "left top", gap: 2, grow: 1 });
            that.css = { minWidth: "0px" };
                Label({ text: tx("led"), fontSize: 18, bold: 1, textColor: TEXT_COLOR });
                Label({ text: tx("ledNote"), fontSize: 13, textColor: TEXT_SOFT, ellipsis: 1 });
            endGroup();
            view.toggleLed = Toggle({ value: 0, onChange: onLedChange });
            view.toggleLed.shrink = 0;
        endGroup();

        view.sliderBrightness = SliderField({
            width: cardInnerWidth(width),
            labelText: tx("brightness"),
            value: 50,
            minValue: 0,
            maxValue: 100,
            unitText: " %",
            onChange: onBrightnessChange,
            onChangeEnd: onBrightnessChange,
        });

    endCard();

};

const createBoardCard = function (width) {

    const innerWidth = cardInnerWidth(width);
    const canForget = !!(lastState && lastState.canForget);
    const BUTTON_GAP = 10;

    startCard(width);

        Label({ text: tx("board"), fontSize: 18, bold: 1, textColor: TEXT_COLOR });

        view.rows = {};
        ["uptime", "memory", "address", "network", "firmware"].forEach(function (key) {
            view.rows[key] = infoRow(tx(key));
        });

        // GROUP: Its two buttons. WHY Forget only when it can: a network in the code can not be forgotten from here
        HGroup({ width: "100%", height: "auto", align: "left top", gap: BUTTON_GAP, wrap: 1, clipContent: 0 });
            const buttonWidth = canForget ? Math.floor((innerWidth - BUTTON_GAP) / 2) : innerWidth;
            SmartButton({ width: buttonWidth, tone: "orange", labelText: tx("restart"), ask: tx("restartAsk"), onClick: restartBoard, style: { label: { fontSize: 16 } } });
            if (canForget) {
                SmartButton({ width: buttonWidth, labelText: tx("forget"), ask: tx("forgetAsk"), onClick: forgetNetwork, style: { label: { fontSize: 16 } } });
            }
        endGroup();

        view.lblBoardNote = Label({ width: "100%", text: "", fontSize: 14, textColor: TEXT_SOFT });
        view.lblBoardNote.css = { whiteSpace: "normal", lineHeight: "1.45" };
        view.lblBoardNote.visible = 0;

        // GROUP: The update over Wi-Fi (made again at every step of it)
        view.update = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, clipContent: 0 });
        endGroup();

    endCard();

    showUpdate();

};

const createFooter = function (width) {

    // GROUP: How big the page is, and how fast it opened (WHY: the board must open it in under 2 seconds)
    VGroup({ width: width, height: "auto", align: "center top", gap: 4, padding: [0, 8] });
        view.lblPage = Label({ text: "", fontSize: 13, textColor: TEXT_SOFT });
        Label({ text: tx("made"), fontSize: 13, textColor: Black(0.38) });
    endGroup();

    showPageCost();

};

// GROUP: A white card (it stays open: endCard() closes it)
const startCard = function (width) {
    return VGroup({ width: width, height: "auto", align: "left top", gap: 14, padding: CARD_PADDING, color: CARD_COLOR, round: CARD_ROUND, border: 1, borderColor: LINE_COLOR, clipContent: 0 });
};

const endCard = function () {
    endGroup();
};

// The room inside a card of this width
const cardInnerWidth = function (width) {
    return width - CARD_PADDING * 2 - CARD_BORDERS;
};

// GROUP: "On for   1 h 12 min": the label at the left, its value at the right (the value is returned)
const infoRow = function (text) {
    let value = null;
    HGroup({ width: "100%", height: "auto", align: "left center", gap: 12 });
    that.css = { borderTop: "1px solid " + LINE_COLOR, paddingTop: "12px" };
        Label({ text: text, fontSize: 15, textColor: TEXT_SOFT });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        value = Label({ text: tx("none"), fontSize: 15, textColor: TEXT_COLOR, bold: 1, ellipsis: 1 });
        value.css = { minWidth: "0px" };
    endGroup();
    return value;
};

// A password field: its eye is drawn here (WHY: the eye of the page, the same as the one of the site)
const createPasswordField = function (width, title, placeholder, minimum, onChange) {
    return PasswordField({
        styleName: "ozden",
        width: width,
        titleText: title,
        placeholder: placeholder,
        required: 0,
        maxLength: PASSWORD_MAX,
        minLength: minimum,
        minLengthWarningText: tx("passwordShort"),
        mustUseNumber: 0,
        mustUseLetter: 0,
        showPasswordIconFile: eyeIcon(1),
        hidePasswordIconFile: eyeIcon(0),
        showPasswordHintText: tx("showPassword"),
        hidePasswordHintText: tx("hidePassword"),
        onChange: onChange,
    });
};

// *** THE WI-FI CARD: on its own network, it connects the board to yours

const createWifiCard = function (width) {

    view.wifi = null;
    if (!lastState || !lastState.ownNetwork) return;

    const innerWidth = cardInnerWidth(width);
    const hasPassword = lastState.hasPassword;
    const wifi = {};
    view.wifi = wifi;

    startCard(width);

        Label({ text: tx("wifiTitle"), fontSize: 18, bold: 1, textColor: TEXT_COLOR });

        wifi.lblNote = Label({ width: "100%", text: tx("wifiNote"), fontSize: 14, textColor: TEXT_SOFT });
        wifi.lblNote.css = { whiteSpace: "normal", lineHeight: "1.45" };

        // GROUP: The networks (made again after every search)
        wifi.list = VGroup({ width: "100%", height: "auto", align: "left top", gap: 2 });
        endGroup();

        wifi.fieldPassword = createPasswordField(innerWidth, tx("wifiPassword"), "", 0, function () {
            wifiForm.password = wifi.fieldPassword.getValue();
        });
        wifi.fieldPassword.setValue(wifiForm.password);

        wifi.fieldPanel = createPasswordField(innerWidth, tx("panelPassword"), hasPassword ? tx("panelPasswordKeep") : "", PASSWORD_MIN, function () {
            wifiForm.panelPassword = wifi.fieldPanel.getValue();
        });
        wifi.fieldPanel.setValue(wifiForm.panelPassword);

        wifi.btnJoin = SmartButton({ width: "100%", tone: "cyan", labelText: tx("join"), onClick: joinChosenNetwork, style: { label: { fontSize: 18 } } });

        wifi.lblResult = Label({ width: "100%", text: "", fontSize: 14, textColor: TEXT_SOFT });
        wifi.lblResult.css = { whiteSpace: "normal", lineHeight: "1.45" };
        wifi.lblResult.visible = 0;

    endCard();

    showNetworks();
    if (wifiForm.networks === null) searchNetworks();

};

const searchNetworks = function () {

    if (wifiForm.isSearching) return;
    wifiForm.isSearching = true;
    showNetworks();

    Device.networks()
        .then(function (networks) { wifiForm.networks = cleanNetworks(networks); })
        .catch(function () { wifiForm.networks = []; })
        .finally(function () {
            wifiForm.isSearching = false;
            showNetworks();
        });

};

// The strongest first, each name once (a network can have many transmitters), no hidden networks
const cleanNetworks = function (networks) {
    const names = {};
    return networks
        .filter(function (network) { return network.name.length > 0; })
        .sort(function (a, b) { return b.rssi - a.rssi; })
        .filter(function (network) {
            if (names[network.name]) return false;
            names[network.name] = 1;
            return true;
        });
};

const showNetworks = function () {

    if (!view.wifi) return;

    view.wifi.list.children.forEach(function (child) { child.remove(); });

    createIn(view.wifi.list, function () {

        if (wifiForm.isSearching) {
            Label({ text: tx("wifiSearching"), fontSize: 14, textColor: TEXT_SOFT, css: { padding: "8px 0px" } });
            return;
        }

        const networks = wifiForm.networks || [];
        if (networks.length === 0) Label({ text: tx("wifiNone"), fontSize: 14, textColor: TEXT_SOFT, css: { padding: "8px 0px" } });
        networks.forEach(createNetworkRow);

        createLink(tx("wifiAgain"), searchNetworks);

    });

};

// LABEL: A link, not a button: it is rarely needed
const createLink = function (text, onClick) {
    const label = Label({ text: text, fontSize: 14, bold: 1, textColor: CHOSEN_MARK_COLOR, cursor: "pointer", role: "button", tabIndex: 0, css: { padding: "8px 2px" } });
    label.on("click", onClick);
    label.on("keydown", function (self, event) { runWithKey(event, onClick); });
    return label;
};

// Enter and Space press what is not a real button
const runWithKey = function (event, action) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    action();
};

// GROUP: A row of the networks: a mark when it is chosen, its name, a lock, its signal
// WHY not ItemList (the default list of new pages): 7 KB more on the flash of a board, for three rows
const createNetworkRow = function (network) {

    const isChosen = (network.name === wifiForm.chosen);

    const row = HGroup({ width: "100%", height: 44, align: "left center", gap: 8, padding: [10, 0], round: 8, color: isChosen ? CHOSEN_COLOR : "transparent", cursor: "pointer", role: "button", tabIndex: 0, aria: { pressed: isChosen } });

        Label({ width: 16, height: 16, text: isChosen ? CHECK_ICON : "", shrink: 0 });
        Label({ text: basic.escapeHtml(network.name), fontSize: 15, bold: isChosen ? 1 : 0, textColor: TEXT_COLOR, ellipsis: 1, grow: 1, css: { minWidth: "0px", flexBasis: "0px" } });
        if (!network.isOpen) Label({ width: 13, height: 13, text: LOCK_ICON, shrink: 0 });
        Label({ width: 16, height: 16, text: signalIcon(network.rssi), shrink: 0 });

    endGroup();

    const choose = function () {
        wifiForm.chosen = network.name;
        showNetworks();
    };
    row.on("click", choose);
    row.on("keydown", function (self, event) { runWithKey(event, choose); });

};

const signalIcon = function (rssi) {
    if (rssi >= STRONG_SIGNAL) return lineIcon(SIGNAL_LINES.strong, 16);
    if (rssi >= WEAK_SIGNAL) return lineIcon(SIGNAL_LINES.middle, 16);
    return lineIcon(SIGNAL_LINES.weak, 16);
};

const joinChosenNetwork = function () {

    const wifi = view.wifi;
    const problem = findJoinProblem();
    if (problem) {
        showJoinMessage(problem, BAD_TEXT_COLOR);
        return;
    }

    wifi.btnJoin.setWaiting(1);
    wifiForm.newPassword = wifiForm.panelPassword;
    Device.join(wifiForm.chosen, wifiForm.password, wifiForm.panelPassword)
        .then(applyState)
        .catch(onJoinRefused);

};

const findJoinProblem = function () {
    if (!wifiForm.chosen) return tx("chooseNetwork");
    const network = (wifiForm.networks || []).find(function (item) { return item.name === wifiForm.chosen; });
    const needsPassword = !(network && network.isOpen);
    const passwordLength = wifiForm.password.length;
    if (passwordLength > 0 && passwordLength < PASSWORD_MIN) return tx("needWifiPassword");
    if (needsPassword && passwordLength === 0) return tx("needWifiPassword");
    const panelLength = wifiForm.panelPassword.length;
    if (panelLength > 0 && panelLength < PASSWORD_MIN) return tx("needPanelPassword");
    if (panelLength === 0 && !lastState.hasPassword) return tx("needPanelPassword");
    return "";
};

const onJoinRefused = function (error) {
    if (error.isLocked) {
        openLogin(tx("loginWrong"));
        return;
    }
    view.wifi.btnJoin.setWaiting(0);
    showJoinMessage(nameInText(tx("joinFailed"), wifiForm.chosen, ""), BAD_TEXT_COLOR);
};

const showJoinMessage = function (text, color) {
    const label = view.wifi.lblResult;
    label.plainText = text;
    label.textColor = color;
    label.visible = text ? 1 : 0;
};

const nameInText = function (text, name, address) {
    return text.replace("{name}", name).replace("{address}", address);
};

// How the first run goes: "trying", "done", "failed"
const showJoinState = function (state) {

    const wifi = view.wifi;
    if (!wifi) return;

    const name = wifiForm.chosen || state.wanted;
    const localAddress = "http://" + state.name + ".local";

    if (state.wanted && !state.join) wifi.lblNote.plainText = tx("wifiWanted").replace("{name}", state.wanted);

    wifi.btnJoin.setWaiting(state.join === "trying" ? 1 : 0);

    if (state.join === "trying") {
        showJoinMessage(nameInText(tx("joining"), name, localAddress), TEXT_SOFT);
    } else if (state.join === "done") {
        showJoinMessage(nameInText(tx("joined"), name, localAddress + " · http://" + state.homeIp), GOOD_TEXT_COLOR);
        wifi.btnJoin.setEnabled(0);
    } else if (state.join === "failed" && name) {
        showJoinMessage(nameInText(tx("joinFailed"), name, ""), BAD_TEXT_COLOR);
    }

};

// *** THE PASSWORD OF THE PANEL:

const openLogin = function (message) {
    isLoginOpen = true;
    view.loginMessage = message;
    buildLogin();
};

// A card that asks for the password, instead of the page
const buildLogin = function () {

    if (view.scrollBox) view.scrollBox.remove();
    view.shape = ""; // WHY: after the password the page must be made again, whatever the board says

    view.builtWidth = page.width;
    const cardWidth = Math.min(LOGIN_WIDTH, page.width - SIDE * 2);

    // BOX: The page scrolls in it
    view.scrollBox = startBox(0, 0, "100%", "100%", { color: "transparent", scrollY: 1 });

        VGroup({ width: "100%", height: "auto", align: "center top", gap: GAP, padding: [SIDE, 60], clipContent: 0 });

            startCard(cardWidth);

                Label({ text: basic.escapeHtml(nameInAddress()), fontSize: 22, bold: 1, textColor: TEXT_COLOR });
                Label({ text: tx("loginTitle"), fontSize: 14, textColor: TEXT_SOFT });

                view.fieldLogin = createPasswordField(cardInnerWidth(cardWidth), tx("loginPassword"), "", 0, function () { });
                view.btnLogin = SmartButton({ width: "100%", tone: "cyan", labelText: tx("loginOpen"), onClick: submitLogin, style: { label: { fontSize: 18 } } });

                view.lblLogin = Label({ width: "100%", text: view.loginMessage || "", fontSize: 14, textColor: BAD_TEXT_COLOR });
                view.lblLogin.css = { whiteSpace: "normal" };

            endCard();

        endGroup();

    endBox();

    view.fieldLogin.input.inputElement.addEventListener("keydown", function (event) {
        if (event.key === "Enter") view.btnLogin.press();
    });
    view.fieldLogin.input.inputElement.focus();

};

// The name of the board before it tells it: http://kitchen.local -> kitchen
const nameInAddress = function () {
    const host = location.hostname;
    return host.endsWith(".local") ? host.slice(0, -".local".length) : "ozdenui-panel";
};

const submitLogin = function () {

    const password = view.fieldLogin.getValue();
    if (!password) return;

    view.btnLogin.setWaiting(1);
    Device.password = password;

    Device.start()
        .then(function (state) {
            Device.setPassword(password);
            isLoginOpen = false;
            view.loginMessage = "";
            applyState(state);
        })
        .catch(function (error) {
            if (error.isLocked) Device.setPassword("");
            view.btnLogin.setWaiting(0);
            view.lblLogin.plainText = error.isLocked ? tx("loginWrong") : tx("loginLost");
        });

};

// *** THE UPDATE OVER WI-FI: a new firmware from this page

const showUpdate = function () {

    if (!view.update || view.update.isRemoved) return;
    view.update.children.forEach(function (child) { child.remove(); });
    // WHY nothing on its own network with no password: that board is in its first run, and the card above asks for one
    const canUpdate = !!(lastState && lastState.hasPassword);
    view.update.visible = (canUpdate || (lastState && !lastState.ownNetwork)) ? 1 : 0;
    if (!lastState || view.update.visible == 0) return;

    createIn(view.update, function () {

        if (!canUpdate) {
            updateText(tx("updateNoPassword"), TEXT_SOFT);
            return;
        }

        // GROUP: Its name and its button
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, clipContent: 0 });
        that.css = { borderTop: "1px solid " + LINE_COLOR, paddingTop: "14px" };
            VGroup({ width: "auto", height: "auto", align: "left top", gap: 2, grow: 1 });
            that.css = { minWidth: "0px", flex: "1 1 0px" };
                Label({ text: tx("update"), fontSize: 15, bold: 1, textColor: TEXT_COLOR });
                updateText(tx("updateNote"), TEXT_SOFT, 13);
            endGroup();
            createUpdateButton();
        endGroup();

        view.lblUpdate = updateText(updateForm.message, updateForm.isBad ? BAD_TEXT_COLOR : TEXT_SOFT);
        view.lblUpdate.visible = updateForm.message ? 1 : 0;

        if (updateForm.step === "ready") createLink(tx("updateAgain"), chooseFirmware);

    });

};

const createUpdateButton = function () {
    const isReady = (updateForm.step === "ready");
    view.btnUpdate = SmartButton({
        tone: isReady ? "cyan" : "",
        labelText: isReady ? tx("updateInstall") : tx("updateChoose"),
        onClick: isReady ? installFirmware : chooseFirmware,
        style: { label: { fontSize: 16 } },
    });
    view.btnUpdate.shrink = 0;
    if (updateForm.step === "sending" || updateForm.step === "starting") view.btnUpdate.setWaiting(1);
};

const updateText = function (text, color, fontSize = 14) {
    const label = Label({ width: "100%", text: "", fontSize: fontSize, textColor: color, css: { whiteSpace: "normal", lineHeight: "1.45", overflowWrap: "anywhere" } });
    label.plainText = text;
    return label;
};

const setUpdateStep = function (step, message, isBad = 0) {
    updateForm.step = step;
    updateForm.message = message;
    updateForm.isBad = isBad;
    showUpdate();
};

const chooseFirmware = function () {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".bin,application/octet-stream"; // WHY both: a phone may not know .bin
    input.addEventListener("change", function () {
        if (input.files.length > 0) lookAtFirmware(input.files[0]);
    });
    input.click();
};

const lookAtFirmware = function (file) {
    file.arrayBuffer().then(function (buffer) {
        const bytes = new Uint8Array(buffer);
        const problem = Device.whyNotFirmware(bytes);
        if (problem) {
            const text = tx(problem).replace("{chip}", Device.chipOfFirmware(bytes)).replace("{own}", Device.info.chip);
            setUpdateStep("", text, 1);
            return;
        }
        updateForm.file = file;
        const size = Math.round(file.size / 1024) + " KB";
        setUpdateStep("ready", tx("updateReady").replace("{name}", file.name).replace("{size}", size));
    });
};

const installFirmware = function () {

    const showPercent = function (percent) {
        updateForm.message = tx("updateSending").replace("{percent}", percent);
        view.lblUpdate.plainText = updateForm.message;
    };

    setUpdateStep("sending", tx("updateSending").replace("{percent}", 0));
    Device.update(updateForm.file, showPercent)
        .then(function () {
            updateForm.acceptedAt = Date.now();
            setUpdateStep("starting", tx("updateStarting"));
            setStatus("wait");
        })
        .catch(onUpdateRefused);

};

const onUpdateRefused = function (error) {
    const texts = { "no room": "updateNoRoom", "not this panel": "updateNotPanel", "no password": "updateNoPassword" };
    setUpdateStep("", tx(texts[error.reason] || "updateCut"), 1);
    if (error.isLocked) openLogin(tx("loginWrong"));
};

// The board answers again with the new firmware: its page can be a new one too
// WHY not "it is on for a shorter time than before": a board updated in its first seconds can be on for longer when it
// answers again, and the page would wait for ever
const hasStartedAgain = function (state) {
    return state.uptime < Date.now() - updateForm.acceptedAt;
};

const finishUpdate = function () {
    setUpdateStep("", tx("updateDone"));
    if (!Device.isSample) setTimeout(function () { location.reload(); }, 1200);
};

// *** THE STATE OF THE BOARD:

// isNewAnswer 0: the same state on a page made again (its points are in the history already)
const applyState = function (state, isNewAnswer = 1) {

    if (isLoginOpen) return;

    lastState = state;
    if (updateForm.step === "starting" && hasStartedAgain(state)) finishUpdate();
    // WHY: the first answer tells which sensors the board has (the page is made for them)
    if (!view.scrollBox || shapeOf(state) !== view.shape) buildView();
    setStatus(Device.isSample ? "sample" : "live");
    view.sampleNote.visible = Device.isSample ? 1 : 0;

    document.title = state.name;
    view.lblName.plainText = state.name;
    view.lblSubtitle.plainText = state.board + " · " + state.ip;

    view.metrics.forEach(function (metric) {
        showMetric(metric, state[metric.key], isNewAnswer);
    });

    view.rows.uptime.plainText = formatUptime(state.uptime);
    view.rows.memory.plainText = Math.round(state.heap / 1024) + " KB";
    view.rows.address.plainText = state.ip;
    view.rows.network.plainText = state.ownNetwork ? tx("ownNetwork").replace("{name}", state.name) : state.wifi;
    view.rows.firmware.plainText = state.firmware;

    showJoinState(state);

    // WHY: a value the user has just changed is not set back while its answer is on the way
    if (Date.now() - userChangedAt < USER_CHANGE_MS) return;
    isApplyingState = true;
    if ("led" in state) {
        setToggle(view.toggleLed, state.led);
        view.sliderBrightness.setValue(Math.round(state.brightness * 100 / PWM_MAX), 1);
    }
    Object.keys(view.switches).forEach(function (key) { setToggle(view.switches[key], state[key]); });
    Object.keys(view.sliders).forEach(function (key) { view.sliders[key].setValue(state[key], 1); });
    isApplyingState = false;

};

const setToggle = function (toggle, isOn) {
    const value = isOn ? 1 : 0;
    if (toggle.value != value) toggle.setValue(value);
};

// The graphs a board gets: your sensors, then the sensors in its answer (an ESP8266 has no touch pin and no temperature)
// that yours do not take the place of (Ex: your own "temperature")
const metricsOf = function (state) {
    if (!state) return [];
    const ownKeys = Device.info.sensors.map(function (sensor) { return sensor.key; });
    const boardMetrics = METRICS.filter(function (metric) { return metric.key in state && ownKeys.indexOf(metric.key) === -1; });
    return ownMetrics().concat(boardMetrics);
};

const ownMetrics = function () {
    return Device.info.sensors.map(function (sensor, index) {
        return {
            key: sensor.key,
            ownTitle: basic.escapeHtml(sensor.title),
            color: OWN_COLORS[index % OWN_COLORS.length],
            format: function (value) { return formatOwnValue(value, sensor.unit); },
        };
    });
};

const keysOf = function (metrics) {
    return metrics.map(function (metric) { return metric.key; }).join(",");
};

// What the cards of the page depend on: when it changes, the page is made again
const shapeOf = function (state) {
    if (!state) return "";
    return [keysOf(metricsOf(state)), state.ownNetwork, state.canForget, state.hasPassword].join("|");
};

const historyOf = function (key) {
    if (!history[key]) history[key] = [];
    return history[key];
};

// A value of a graph: null when its sensor has no value now (Ex: the Wi-Fi signal on the own network of the board)
const showMetric = function (metric, value, isNewAnswer) {
    const graph = view.graphs[metric.key];
    if (value === null || value === undefined) {
        graph.setValueText(tx("none"));
        return;
    }
    graph.setValueText(metric.format(value));
    if (!isNewAnswer) return;
    const points = historyOf(metric.key);
    points.push(value);
    if (points.length > HISTORY_SIZE) points.shift();
    graph.addValue(value);
};

const setStatus = function (name) {
    status = name;
    if (!view.status || view.status.isRemoved) return;
    const texts = { wait: tx("connecting"), live: tx("live"), sample: tx("sample"), lost: tx("lost") };
    view.statusDot.color = STATUS_COLORS[name];
    view.lblStatus.plainText = texts[name];
};

// *** ACTIONS:

const onLedChange = function (self) {
    if (isApplyingState) return;
    sendChange({ led: self.value });
};

const onBrightnessChange = function (self) {
    onSliderChange("brightness", function () { return Math.round(self.value * PWM_MAX / 100); });
};

const onSliderChange = function (key, readValue) {
    if (isApplyingState) return;
    userChangedAt = Date.now();
    sendTimers[key] = waitAndRun(sendTimers[key], function () {
        sendChange({ [key]: readValue() });
    }, SEND_DELAY_MS);
};

const onSwitchChange = function (key, self) {
    if (isApplyingState) return;
    sendChange({ [key]: self.value });
};

// Green for a moment: the board has the press (it runs the function right after its answer)
const pressOwnButton = function (key, button) {
    sendChange({ [key]: 1 }).then(function (isSent) {
        if (!isSent || button.isRemoved) return;
        button.setTone("green");
        button.after(PRESSED_SHOW_MS, function () { button.setTone(""); });
    });
};

// The promise gives true when the board has it
const sendChange = function (changes) {
    userChangedAt = Date.now();
    return Device.set(changes)
        .then(function (state) {
            lastState = state;
            setStatus(Device.isSample ? "sample" : "live");
            return true;
        })
        .catch(function (error) {
            onReadFailed(error);
            return false;
        });
};

const restartBoard = function () {
    Device.restart().catch(onReadFailed);
    setStatus("wait");
};

const forgetNetwork = function () {
    Device.forget().catch(onReadFailed);
    setStatus("wait");
    view.lblBoardNote.plainText = tx("forgotten").replace("{name}", lastState.name);
    view.lblBoardNote.visible = 1;
};

// *** TEXTS:

// 46.5 -> "46.5" (tr: "46,5")
const formatDecimal = function (value, digits) {
    return value.toLocaleString(LANG, { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

// A value of your own sensor: 41 and "%" -> "41 %"; 21.54 and "°C" -> "21.5 °C" (tr: "21,5 °C"); 3.28 and "V" -> "3.28 V"
const formatOwnValue = function (value, unit) {
    const text = value.toLocaleString(LANG, { maximumFractionDigits: (Math.abs(value) < 10) ? 2 : 1 });
    return unit ? text + " " + basic.escapeHtml(unit) : text;
};

// 4321000 ms -> "1 h 12 min" (tr: "1 sa 12 dk")
const formatUptime = function (milliseconds) {
    const minutes = Math.floor(milliseconds / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const units = (LANG == "tr") ? { d: "g", h: "sa", m: "dk", s: "sn" } : { d: "d", h: "h", m: "min", s: "s" };
    if (days > 0) return days + " " + units.d + " " + (hours % 24) + " " + units.h;
    if (hours > 0) return hours + " " + units.h + " " + (minutes % 60) + " " + units.m;
    if (minutes > 0) return minutes + " " + units.m;
    return Math.floor(milliseconds / 1000) + " " + units.s;
};

// The bytes the page took (as sent: gzipped on the board) and the time it took to open
const showPageCost = function () {
    const navigation = performance.getEntriesByType("navigation")[0];
    if (!navigation || !navigation.loadEventEnd) {
        setTimeout(showPageCost, 300); // WHY: start() runs before the load event ends
        return;
    }
    // WHY not "fetch": the questions of every second are not the page
    const files = [navigation].concat(performance.getEntriesByType("resource").filter(function (entry) {
        return entry.initiatorType != "fetch";
    }));
    const bytes = files.reduce(function (sum, entry) { return sum + (entry.transferSize || 0); }, 0);
    const size = (bytes > 0) ? Math.round(bytes / 1024) + " KB" : tx("none");
    const time = formatDecimal(navigation.loadEventEnd / 1000, 2) + ((LANG == "tr") ? " sn" : " s");
    view.lblPage.plainText = tx("page").replace("{size}", size).replace("{time}", time);
};
