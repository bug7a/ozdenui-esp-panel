/* Bismillah */

/*

OzdenUI ESP Panel Website - Demo - v26.11 (2026-11-05)

The real page of the panel in a phone (demo/index.htm, in an iframe), and a drawn board it talks to: its button, a touch
pad and a knob on one side, the LED that follows the switch of the phone on the other, and the requests between them.
- WHY an iframe: panel.js is a page of its own (it uses the global page and start). So the demo is the real code, and it
  follows the panel: tools/copy-panel.js.
- demo/board-bridge.js answers in the place of the board and tells this file every request (postMessage).
- "First run": the same page as a new board shows it: on its own network, with its Wi-Fi card.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const DemoSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const view = {};
    DemoSection.view = view;

    const strip = SITE.startSection({ key: "demo", color: "transparent", align: "center top", gap: 0 });
    strip.css = { paddingTop: (L.mobile ? 16 : 20) + "px" };

        SITE.sectionIntro(T.demoEyebrow, T.demoTitle, T.demoLead, 1);

        // GROUP: The stage
        view.stage = VGroup({
            width: L.content,
            height: "auto",
            align: "left top",
            gap: DemoSection.GAP,
            padding: L.mobile ? 0 : DemoSection.STAGE_PADDING,
            color: L.mobile ? "transparent" : SITE.DARK_SOFT,
            round: 24,
            clipContent: 0,
        });
        if (!L.mobile) {
            that.border = 1;
            that.borderColor = SITE.ON_DARK_LINE;
        }

            DemoSection.createTopRow();

            if (L.desktop) DemoSection.createWideStage();
            else DemoSection.createNarrowStage();

        endGroup();

    SITE.endSection();

    view.stage.listenTo(window, "message", DemoSection.onMessage);
    DemoSection.showChip();

};

// *** SETTINGS:

DemoSection.GAP = 16;
DemoSection.STAGE_PADDING = 24;
DemoSection.LINK_SIZE = 64; // px: the room of the line between the board and the phone
DemoSection.PHONE_WIDTH = 330;
DemoSection.PAGE_WIDTH = 375; // px: the page in the phone is laid out for this phone, then scaled to the frame
DemoSection.ADDRESS_BAR_HEIGHT = 40;
DemoSection.PACKET_MS = 420;
DemoSection.FILE_LINE_MS = 70; // the files of the page, one after the other in the log, when the page opens
DemoSection.LOG_LINES = { wide: 4, narrow: 5 };

// *** STATE: (it stays when the page is built again)
DemoSection.chipName = "esp32";
DemoSection.isNewBoard = 0; // 1: the page shows the first run
DemoSection.hand = { knob: 0.45, isPressed: 0, isTouched: 0 };
DemoSection.ledIsOn = 0;
DemoSection.ledBrightness = 128;

// *** VIEW:

// GROUP: Which board, and the page on its own
DemoSection.createTopRow = function () {

    const view = DemoSection.view;
    const T = SITE.T;

    HGroup({ width: "100%", height: "auto", align: "left center", gap: 10, wrap: 1, clipContent: 0 });

        view.btnEsp32 = SmartButton({
            styleName: "ozdenDark",
            labelText: "ESP32",
            height: 38,
            style: { label: { fontSize: 15, fontFamily: SITE.BOLD }, layout: { padding: [14, 0] } },
            onClick: function () { DemoSection.chooseChip("esp32"); },
        });
        view.btnEsp8266 = SmartButton({
            styleName: "ozdenDark",
            labelText: "ESP8266",
            height: 38,
            style: { label: { fontSize: 15, fontFamily: SITE.BOLD }, layout: { padding: [14, 0] } },
            onClick: function () { DemoSection.chooseChip("esp8266"); },
        });

        view.btnNew = SmartButton({
            styleName: "ozdenDark",
            labelText: T.demoFirstRun,
            height: 38,
            style: { label: { fontSize: 15, fontFamily: SITE.BOLD }, layout: { padding: [14, 0] } },
            onClick: DemoSection.startNewBoard,
        });

        view.lblChipNote = Label({ text: "", fontSize: 13, textColor: SITE.ON_DARK_SOFT, grow: 1, width: "auto", css: { flexBasis: "260px", whiteSpace: "normal", lineHeight: "1.45" } });

        SITE.button({ text: T.demoOpenAlone, icon: "expand", kind: "plain-dark", height: 38, fontSize: 14, padding: 10, onClick: DemoSection.openAlone });

    endGroup();

};

// The board, its parts and the log on the left, the phone on the right
DemoSection.createWideStage = function () {

    const L = SITE.L;
    const innerWidth = L.content - DemoSection.STAGE_PADDING * 2 - 2;
    const leftWidth = innerWidth - DemoSection.LINK_SIZE - DemoSection.PHONE_WIDTH;
    const tileWidth = Math.floor((leftWidth - DemoSection.GAP) / 2);
    const boardHeight = BoardDrawing.heightAt(leftWidth);
    const TILE_HEIGHT = 136;
    const LOG_HEIGHT = 190;
    const phoneHeight = boardHeight + TILE_HEIGHT + LOG_HEIGHT + DemoSection.GAP * 2;

    HGroup({ width: "100%", height: "auto", align: "left top", gap: 0, clipContent: 0 });

        // GROUP: The board, its parts and the log
        VGroup({ width: leftWidth, height: phoneHeight, align: "left top", gap: DemoSection.GAP, clipContent: 0 });
            DemoSection.createBoardHolder(leftWidth);
            HGroup({ width: "100%", height: TILE_HEIGHT, align: "left top", gap: DemoSection.GAP, clipContent: 0 });
                DemoSection.createKnobTile(tileWidth, TILE_HEIGHT, 0);
                DemoSection.createPadTile(tileWidth, TILE_HEIGHT, 0);
            endGroup();
            DemoSection.createLog(leftWidth, LOG_HEIGHT, DemoSection.LOG_LINES.wide);
        endGroup();

        DemoSection.createLink(0, boardHeight);
        DemoSection.createPhone(DemoSection.PHONE_WIDTH, phoneHeight);

    endGroup();

};

// One under the other: the hand first, so that the phone is under the fingers that move it
DemoSection.createNarrowStage = function () {

    const L = SITE.L;
    const innerWidth = L.mobile ? L.content : L.content - DemoSection.STAGE_PADDING * 2 - 2;
    const tileWidth = Math.floor((innerWidth - DemoSection.GAP) / 2);
    const TILE_HEIGHT = L.mobile ? 212 : 136;
    const phoneWidth = Math.min(innerWidth, 380);
    const phoneHeight = Math.round(phoneWidth * 1.9);

    VGroup({ width: "100%", height: "auto", align: "center top", gap: DemoSection.GAP, clipContent: 0 });

        DemoSection.createBoardHolder(innerWidth);

        HGroup({ width: "100%", height: TILE_HEIGHT, align: "left top", gap: DemoSection.GAP, clipContent: 0 });
            DemoSection.createKnobTile(tileWidth, TILE_HEIGHT, L.mobile);
            DemoSection.createPadTile(tileWidth, TILE_HEIGHT, L.mobile);
        endGroup();

        DemoSection.createLink(1, DemoSection.LINK_SIZE);
        DemoSection.createPhone(phoneWidth, phoneHeight);
        DemoSection.createLog(innerWidth, "auto", DemoSection.LOG_LINES.narrow);

    endGroup();

};

// BOX: The place of the board (the board is drawn again when another chip is chosen)
DemoSection.createBoardHolder = function (width) {
    const view = DemoSection.view;
    view.boardWidth = width;
    view.boardHolder = Box({ width: width, height: BoardDrawing.heightAt(width), color: "transparent", shrink: 0, clipContent: 0 });
};

DemoSection.createBoard = function () {

    const view = DemoSection.view;
    const T = SITE.T;
    const chip = BoardDrawing.CHIPS[DemoSection.chipName];

    if (view.board) view.board.remove();

    createIn(view.boardHolder, function () {
        view.board = BoardDrawing({
            left: 0,
            top: 0,
            chipName: DemoSection.chipName,
            width: view.boardWidth,
            pressText: T.boardPress,
            flashHint: T.boardFlashHint.replace("{name}", chip.flashName),
            resetHint: T.boardResetHint.replace("{name}", chip.resetName),
            onFlashChange: function (isDown) {
                DemoSection.hand.isPressed = isDown;
                DemoSection.sendHand();
            },
            onResetPress: function () {
                DemoSection.sendHand({ isResetPressed: 1 });
            },
        });
    });

};

// GROUP: A dark tile for a part wired to the board: the part and its words (side by side, or one under the other)
DemoSection.startTile = function (width, height, isVertical) {
    return (isVertical ? VGroup : HGroup)({
        width: width,
        height: height,
        align: isVertical ? "center center" : "left center",
        gap: isVertical ? 8 : 16,
        padding: [isVertical ? 10 : 18, 12],
        color: "rgba(255, 255, 255, 0.04)",
        round: 16,
        border: 1,
        borderColor: SITE.ON_DARK_LINE,
        clipContent: 0,
    });
};

// GROUP: The words of a tile: its name and its pin, what to do, and the value of the board
DemoSection.createTileWords = function (title, hint, signalColor, isVertical) {

    const view = DemoSection.view;
    let valueLabel = null;

    // WHY flexBasis 0: the words take the room that is left and wrap in it, however long the language makes them
    VGroup({ width: isVertical ? "100%" : "auto", height: "auto", align: isVertical ? "center top" : "left top", gap: 4, grow: isVertical ? 0 : 1, css: isVertical ? { minWidth: "0px" } : { minWidth: "0px", flexBasis: "0px" } });

        HGroup({ width: "auto", height: "auto", align: "left center", gap: 7 });
            Box({ width: 9, height: 9, round: 5, color: signalColor, shrink: 0 });
            SITE.label(title, { fontSize: 14, textColor: SITE.ON_DARK, bold: 1 });
        endGroup();

        const lblHint = Label({ text: hint, width: "100%", fontSize: 13, textColor: SITE.ON_DARK_SOFT, css: { whiteSpace: "normal", lineHeight: "1.4" } });
        if (isVertical) lblHint.css = { textAlign: "center" };

        valueLabel = Label({ text: "–", fontSize: 22, textColor: "white", bold: 1, css: { fontFamily: SITE.MONO, fontVariantNumeric: "tabular-nums" } });

    endGroup();

    return { lblHint: lblHint, lblValue: valueLabel };

};

DemoSection.createKnobTile = function (width, height, isVertical) {

    const view = DemoSection.view;
    const T = SITE.T;
    const KNOB_SIZE = isVertical ? 96 : 104;

    DemoSection.startTile(width, height, isVertical);

        view.knob = Knob({
            width: KNOB_SIZE,
            height: KNOB_SIZE,
            value: DemoSection.hand.knob,
            lineColor: BoardDrawing.SIGNALS.analog,
            ariaLabel: T.knobTitle,
            shrink: 0,
            onChange: function (self) {
                DemoSection.hand.knob = self.value;
                DemoSection.sendHand();
            },
        });

        view.knobWords = DemoSection.createTileWords(T.knobTitle, T.knobHint, BoardDrawing.SIGNALS.analog, isVertical);

    endGroup();

};

DemoSection.createPadTile = function (width, height, isVertical) {

    const view = DemoSection.view;
    const T = SITE.T;

    DemoSection.startTile(width, height, isVertical);

        view.pad = TouchPad({
            width: isVertical ? 112 : 116,
            height: isVertical ? 96 : 88,
            lineColor: BoardDrawing.SIGNALS.touch,
            ariaLabel: T.padTitle,
            shrink: 0,
            onChange: function (isTouched) {
                DemoSection.hand.isTouched = isTouched;
                DemoSection.sendHand();
            },
        });

        view.padWords = DemoSection.createTileWords(T.padTitle, T.padHint, BoardDrawing.SIGNALS.touch, isVertical);

    endGroup();

};

// GROUP: The line between the board and the phone, with a dot that runs on it at every request (isVertical: down)
DemoSection.createLink = function (isVertical, length) {

    const view = DemoSection.view;
    const DOT_SIZE = 8;
    const lineLength = DemoSection.LINK_SIZE;

    view.isLinkVertical = isVertical;
    view.linkLength = lineLength - DOT_SIZE;

    VGroup({ width: isVertical ? "100%" : lineLength, height: length, align: "center center", shrink: 0, clipContent: 0 });

        const line = Box({
            width: isVertical ? 2 : lineLength,
            height: isVertical ? lineLength : 2,
            color: "transparent",
            clipContent: 0,
            css: { backgroundImage: "linear-gradient(" + (isVertical ? "180deg" : "90deg") + ", " + SITE.ON_DARK_FAINT + " 50%, transparent 50%)", backgroundSize: isVertical ? "2px 8px" : "8px 2px" },
        });

        createIn(line, function () {
            view.packet = Box(isVertical ? -3 : 0, isVertical ? 0 : -3, DOT_SIZE, DOT_SIZE, { color: SITE.ACCENT, round: DOT_SIZE / 2, opacity: 0 });
        });

    endGroup();

};

// GROUP: A phone: its frame, the address of the board and the page (an iframe)
DemoSection.createPhone = function (width, height) {

    const view = DemoSection.view;
    const BEZEL = 9;
    const screenWidth = width - BEZEL * 2 - 2;
    const screenHeight = height - BEZEL * 2 - 2;
    const pageHeight = screenHeight - DemoSection.ADDRESS_BAR_HEIGHT;
    const scale = screenWidth / DemoSection.PAGE_WIDTH;

    VGroup({
        width: width,
        height: height,
        align: "left top",
        padding: BEZEL,
        color: "#050807",
        round: 40,
        border: 1,
        borderColor: White(0.2),
        shrink: 0,
        boxShadow: "0 30px 70px rgba(0, 0, 0, 0.55), 0 0 60px rgba(91, 186, 193, 0.07)",
    });

        VGroup({ width: screenWidth, height: screenHeight, align: "left top", color: "#F4F5F2", round: 31, clipContent: 1 });

            // GROUP: The address bar of the browser of the phone
            HGroup({ width: "100%", height: DemoSection.ADDRESS_BAR_HEIGHT, align: "center center", shrink: 0, padding: [14, 0] });
                view.lblAddress = Label({ text: CONFIG.projectName + ".local", fontSize: 12, textColor: Black(0.62), color: Black(0.06), round: 12, padding: [14, 5], css: { fontFamily: SITE.MONO } });
            endGroup();

            // BOX: The page (raw HTML: basic.js has no iframe object)
            const screen = Box({ width: screenWidth, height: pageHeight, color: "#F4F5F2", clipContent: 1, shrink: 0 });
            view.frame = DemoSection.createFrame(pageHeight, scale);
            screen.elem.appendChild(view.frame);

        endGroup();

    endGroup();

};

DemoSection.createFrame = function (pageHeight, scale) {
    const frame = document.createElement("iframe");
    frame.title = SITE.T.demoFrameTitle;
    // WHY pointer-events: basic.css gives every box pointer-events: none, and the frame inherits it
    frame.style.cssText = "position:absolute; left:0; top:0; border:0; pointer-events:auto; transform-origin:0 0;"
        + "width:" + DemoSection.PAGE_WIDTH + "px; height:" + Math.round(pageHeight / scale) + "px; transform:scale(" + scale + ");";
    return frame;
};

// GROUP: The requests between the phone and the board
DemoSection.createLog = function (width, height, lineCount) {

    const view = DemoSection.view;
    const T = SITE.T;
    const L = SITE.L;

    VGroup({ width: width, height: height, align: "left top", gap: 8, padding: [14, 12], color: SITE.CODE_BG, round: 16, border: 1, borderColor: SITE.CODE_LINE, shrink: 0 });

        HGroup({ width: "100%", height: "auto", align: "left center", gap: 10 });
            SITE.label(T.logTitle, { fontSize: 12, textColor: SITE.CODE_TEXT, bold: 1 });
            if (!L.mobile) {
                SITE.spacer();
                SITE.label(T.logNote, { fontSize: 12, textColor: SITE.CODE_SOFT });
            }
        endGroup();

        VGroup({ width: "100%", height: "auto", align: "left top", gap: 2 });
            view.logRows = [];
            for (let row = 0; row < lineCount; row++) {
                view.logRows.push(Label({ width: "100%", text: "", fontSize: L.mobile ? 11 : 12, textColor: SITE.CODE_SOFT, ellipsis: 1, css: { fontFamily: SITE.MONO, whiteSpace: "pre", lineHeight: "18px", minHeight: "18px" } }));
            }
        endGroup();

        // WHY only on a wide screen: the answer takes seven lines on a phone
        view.lblAnswer = null;
        if (L.desktop) {
            view.lblAnswer = Label({ width: "100%", height: 48, text: "", fontSize: 11, textColor: "#A5D6FF", css: { fontFamily: SITE.MONO, whiteSpace: "normal", wordBreak: "break-all", lineHeight: "16px", opacity: "0.72" } });
        }

    endGroup();

    view.logLines = [];

};

// *** THE CHIP:

DemoSection.chooseChip = function (name) {
    if (DemoSection.chipName === name && !DemoSection.isNewBoard) return;
    DemoSection.chipName = name;
    DemoSection.isNewBoard = 0;
    DemoSection.showChip();
};

DemoSection.startNewBoard = function () {
    DemoSection.isNewBoard = 1;
    DemoSection.showChip();
};

// The buttons and the words over the stage
DemoSection.paintChoice = function () {
    const view = DemoSection.view;
    const T = SITE.T;
    const isEsp32 = (DemoSection.chipName === "esp32");
    view.btnEsp32.setTone(isEsp32 ? "cyan" : "");
    view.btnEsp8266.setTone(isEsp32 ? "" : "cyan");
    view.btnNew.setTone(DemoSection.isNewBoard ? "yellow" : "");
    view.lblChipNote.text = DemoSection.isNewBoard ? T.demoNewNote : T.demoChipNotes[DemoSection.chipName];
};

// The board, the buttons, the tiles and the page of the chosen chip
DemoSection.showChip = function () {

    const view = DemoSection.view;
    const T = SITE.T;
    const isEsp32 = (DemoSection.chipName === "esp32");

    DemoSection.paintChoice();

    DemoSection.hand.isPressed = 0;
    DemoSection.hand.isTouched = 0;
    DemoSection.ledIsOn = 0;
    DemoSection.ledBrightness = 128;

    DemoSection.createBoard();
    view.pad.setEnabled(isEsp32);
    view.padWords.lblHint.text = isEsp32 ? T.padHint : T.padNone;
    view.padWords.lblValue.plainText = "–";
    view.frame.src = DemoSection.pageAddress();

};

DemoSection.pageAddress = function () {
    const newBoard = DemoSection.isNewBoard ? "&new=1" : "";
    return CONFIG.demoPath + "?board=" + DemoSection.chipName + "&lang=" + SITE.lang + newBoard;
};

DemoSection.openAlone = function () {
    window.open(DemoSection.pageAddress(), "_blank", "noopener");
};

// *** THE MESSAGES OF THE PAGE: (demo/board-bridge.js)

DemoSection.onMessage = function (self, event) {

    const view = DemoSection.view;
    if (event.source !== view.frame.contentWindow) return;
    const message = event.data;

    if (message.kind === "ready") {
        DemoSection.sendHand();
        DemoSection.showPageFiles();
    } else if (message.kind === "power") {
        view.board.setPower(message.isOn);
    } else if (message.kind === "request") {
        DemoSection.showRequest(message);
    }

};

DemoSection.sendHand = function (extra = {}) {
    const frame = DemoSection.view.frame;
    if (!frame.contentWindow) return;
    frame.contentWindow.postMessage(Object.assign({}, DemoSection.hand, extra), "*");
};

DemoSection.showRequest = function (message) {

    const view = DemoSection.view;
    const isChange = (message.method === "POST");

    DemoSection.runPacket(isChange);

    if (message.status === 0) {
        DemoSection.addLogLine(message.method, message.path, SITE.T.logNoAnswer, isChange);
        return;
    }

    DemoSection.addLogLine(message.method, message.path, "200  " + message.json.length + " B", isChange);
    if (view.lblAnswer) view.lblAnswer.plainText = message.json;
    if (message.state) DemoSection.showState(message.state);

};

// What the drawing shows from the answer of the board
DemoSection.showState = function (state) {

    const view = DemoSection.view;

    view.board.setLed(state.led, state.brightness);
    view.knobWords.lblValue.plainText = String(state.analog);
    if (state.touch !== undefined) view.padWords.lblValue.plainText = String(state.touch);
    view.lblAddress.plainText = state.ownNetwork ? state.ip : CONFIG.projectName + ".local";

    // WHY: the first run is over: the words over the stage must not tell about it any more
    if (DemoSection.isNewBoard && !state.ownNetwork) {
        DemoSection.isNewBoard = 0;
        DemoSection.paintChoice();
    }

};

// WHY: the phone first asks for the files of the page; the log shows them with their real sizes, one after the other
DemoSection.showPageFiles = function () {
    const view = DemoSection.view;
    CONFIG.pageFiles.forEach(function (file, index) {
        view.stage.after(index * DemoSection.FILE_LINE_MS, function () {
            DemoSection.addLogLine("GET", file.path, "200  " + TEXTS.kilobytes(file.gzipBytes), 0);
        });
    });
};

DemoSection.addLogLine = function (method, path, result, isChange) {

    const view = DemoSection.view;
    const PATH_ROOM = SITE.L.mobile ? 26 : 34;

    view.logLines.push({ text: method.padEnd(5) + path.padEnd(PATH_ROOM) + " " + result, isChange: isChange });
    if (view.logLines.length > view.logRows.length) view.logLines.shift();

    view.logRows.forEach(function (row, index) {
        const line = view.logLines[index];
        row.plainText = line ? line.text : "";
        row.textColor = (line && line.isChange) ? SITE.ACCENT : SITE.CODE_SOFT;
    });

};

// The dot goes from the phone to the board and comes back
DemoSection.runPacket = function (isChange) {

    const view = DemoSection.view;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const place = function (distance) {
        return view.isLinkVertical ? "translateY(" + distance + "px)" : "translateX(" + distance + "px)";
    };
    const phoneEnd = place(view.linkLength);
    const boardEnd = place(0);
    const peak = isChange ? 1 : 0.7;

    view.packet.color = isChange ? "white" : SITE.ACCENT;
    view.packet.elem.animate([
        { transform: phoneEnd, opacity: 0 },
        { transform: phoneEnd, opacity: peak, offset: 0.1 },
        { transform: boardEnd, opacity: peak, offset: 0.5 },
        { transform: phoneEnd, opacity: peak, offset: 0.9 },
        { transform: phoneEnd, opacity: 0 },
    ], { duration: DemoSection.PACKET_MS, easing: "ease-in-out" });

};
