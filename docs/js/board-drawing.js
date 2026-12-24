/* Bismillah */

/*

BoardDrawing - v26.11 (OzdenUI ESP Panel Website, 2026-11-05)

UI COMPONENT TEMPLATE
- A development board, drawn: its circuit, pins and chips are one SVG (it scales with the width); its two push buttons
  and its LEDs are objects over the SVG, so they can be pressed and can shine.
- chipName: "esp32" (a DevKit V1 with 30 pins) or "esp8266" (a NodeMCU). The pins are in their real places. The pins the
  sketch uses have the colors of their graphs on the panel (BoardDrawing.SIGNALS).
- The flash button (BOOT, FLASH) is held down with the mouse, a finger or the keyboard: onFlashChange(isDown).
- The reset button (EN, RST) restarts the board: onResetPress().
- WHY the LED follows brightness / 255 and not its square as in the sketch: the sketch squares it for the eye, because a
  LED gives light in a straight line; the colors of a screen are already made for the eye.

USAGE:
const board = BoardDrawing({ chipName: "esp32", width: 760, onFlashChange: function (isDown) { } });
board.setLed(1, 128);     // on, brightness 0 ... 255
board.setPower(0);        // the board is starting again: its LEDs go out
BoardDrawing.heightAt(760);

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

// Default values:
const BoardDrawingDefaults = {
    chipName: "esp32",
    width: 760,
    pressText: "Press",
    flashHint: "",
    resetHint: "",
    onFlashChange: function (isDown) { },
    onResetPress: function () { },
};

const BoardDrawing = function (params = {}) {

    mergeIntoIfMissing(params, BoardDrawingDefaults);

    const chip = BoardDrawing.CHIPS[params.chipName];
    const scaleBy = params.width / BoardDrawing.WIDTH;

    params.height = BoardDrawing.heightAt(params.width);

    // BOX: Component container
    const box = startObject(params);
    box.clipContent = 0;

    // *** PRIVATE VARIABLES:
    const MIN_TOUCH_SIZE = 44; // px: a finger can press it, however small the drawing is
    const PRESSED_SCALE = 0.82;
    const LENS_OFF = 0.12;
    let isFlashDown = 0;
    let isLedOn = 0;
    let ledBrightness = 128;
    let isPowerOn = 1;

    // *** PRIVATE FUNCTIONS:

    const at = function (value) {
        return Math.round(value * scaleBy);
    };

    // BOX: A round light over the drawing: its lens and the glow around it (they do not take the mouse)
    const createLight = function (place, color, glowSize) {
        const light = {};
        light.glow = Box(at(place.x) - at(glowSize) / 2, at(place.y) - at(glowSize) / 2, at(glowSize), at(glowSize), {
            color: "transparent",
            round: at(glowSize) / 2,
            css: { backgroundImage: "radial-gradient(closest-side, " + color + ", transparent)" },
        });
        light.glow.setMotion("opacity 0.15s");
        light.lens = Box(at(place.x - 8), at(place.y - 5), at(16), at(10), { color: color, round: 2 });
        light.lens.setMotion("opacity 0.15s");
        return light;
    };

    // GROUP: A push button: its metal base and its round cap, in the middle of a place large enough for a finger
    const createPushButton = function (place, hint) {

        const hitSize = Math.max(MIN_TOUCH_SIZE, at(BoardDrawing.BUTTON_SIZE));
        const button = startBox(at(place.x) - hitSize / 2, at(place.y) - hitSize / 2, hitSize, hitSize, {
            color: "transparent",
            clipContent: 0,
            cursor: "pointer",
            role: "button",
            tabIndex: 0,
            aria: { label: hint },
            css: { touchAction: "none" }, // WHY: a finger on the button must not scroll the page
        });
        button.setFocusRing(SITE.ACCENT);

            const baseSize = at(BoardDrawing.BUTTON_SIZE);
            const capSize = at(BoardDrawing.BUTTON_SIZE * 0.62);
            Box((hitSize - baseSize) / 2, (hitSize - baseSize) / 2, baseSize, baseSize, { color: "#AEB4B9", round: at(6) });
            button.cap = Box((hitSize - capSize) / 2, (hitSize - capSize) / 2, capSize, capSize, { color: "#15191C", round: capSize / 2 });
            button.cap.setMotion("transform 0.08s, background-color 0.08s");

        endBox();

        return button;

    };

    const paintButton = function (button, isDown) {
        button.cap.css = { transform: isDown ? "scale(" + PRESSED_SCALE + ")" : "scale(1)" };
        button.cap.color = isDown ? "#2A3035" : "#15191C";
    };

    const paintLights = function () {
        const shine = (isPowerOn && isLedOn) ? ledBrightness / 255 : 0;
        box.ledLight.glow.opacity = shine;
        box.ledLight.lens.opacity = Math.max(LENS_OFF, shine);
        box.powerLight.glow.opacity = isPowerOn ? 0.75 : 0;
        box.powerLight.lens.opacity = isPowerOn ? 1 : LENS_OFF;
    };

    const pressFlash = function () {
        if (isFlashDown) return;
        isFlashDown = 1;
        paintButton(box.btnFlash, 1);
        box.lblPress.visible = 0;
        box.ringPress.visible = 0;
        box.onFlashChange(1);
    };

    const releaseFlash = function () {
        if (!isFlashDown) return;
        isFlashDown = 0;
        paintButton(box.btnFlash, 0);
        box.onFlashChange(0);
    };

    const pressReset = function () {
        paintButton(box.btnReset, 1);
        box.after(BoardDrawing.RESET_SHOW_MS, function () { paintButton(box.btnReset, 0); });
        box.onResetPress();
    };

    const isPressKey = function (event) {
        return event.key == " " || event.key == "Enter";
    };

    // *** PUBLIC FUNCTIONS:

    // USAGE: board.setLed(1, 128)
    box.setLed = function (isOn, brightness) {
        isLedOn = isOn ? 1 : 0;
        ledBrightness = brightness;
        paintLights();
    };

    // USAGE: board.setPower(0)
    box.setPower = function (isOn) {
        isPowerOn = isOn ? 1 : 0;
        paintLights();
    };

    // *** OBJECT VIEW:

    // LABEL: The circuit (it does not take the mouse)
    Label({ left: 0, top: 0, width: "100%", height: "100%", text: BoardDrawing.svg(chip) });

    box.powerLight = createLight(chip.powerLight, "#FF5A4F", 44);
    box.ledLight = createLight(chip.ledLight, SITE.LED, 150);

    box.btnReset = createPushButton(BoardDrawing.RESET_PLACE, params.resetHint);
    box.btnFlash = createPushButton(BoardDrawing.FLASH_PLACE, params.flashHint);

    // BOX: A ring that calls the hand to the flash button (until the first press)
    box.ringPress = Box(
        at(BoardDrawing.FLASH_PLACE.x - BoardDrawing.BUTTON_SIZE / 2),
        at(BoardDrawing.FLASH_PLACE.y - BoardDrawing.BUTTON_SIZE / 2),
        at(BoardDrawing.BUTTON_SIZE),
        at(BoardDrawing.BUTTON_SIZE),
        { color: "transparent", round: at(BoardDrawing.BUTTON_SIZE) / 2, border: 2, borderColor: BoardDrawing.SIGNALS.button }
    );
    that.elem.classList.add("bjs-pulse");

    // LABEL: "Press", at the right of the flash button
    box.lblPress = Label({
        left: at(BoardDrawing.FLASH_PLACE.x + BoardDrawing.BUTTON_SIZE / 2 + 12),
        top: at(BoardDrawing.FLASH_PLACE.y) - 12,
        height: 24,
        text: params.pressText,
        fontSize: 12,
        bold: 1,
        textColor: "#2A0A16",
        color: BoardDrawing.SIGNALS.button,
        round: 12,
        padding: [10, 0],
        lineHeight: 24,
        css: { whiteSpace: "nowrap" },
    });

    // *** OBJECT INIT CODE:

    box.btnFlash.on("pointerdown", function (self, event) {
        event.preventDefault(); // WHY: a long press on a phone must not open its menu
        pressFlash();
    });
    box.btnFlash.on("keydown", function (self, event) {
        if (!isPressKey(event)) return;
        event.preventDefault();
        pressFlash();
    });
    box.btnFlash.on("keyup", function (self, event) {
        if (isPressKey(event)) releaseFlash();
    });
    box.listenTo(window, "pointerup", releaseFlash);
    box.listenTo(window, "pointercancel", releaseFlash);

    box.btnReset.on("click", pressReset);
    box.btnReset.on("keydown", function (self, event) {
        if (!isPressKey(event)) return;
        event.preventDefault();
        pressReset();
    });

    paintLights();

    return endObject(box);

};

// *** THE SIZES OF THE DRAWING:

BoardDrawing.WIDTH = 760;
BoardDrawing.HEIGHT = 300;
BoardDrawing.BUTTON_SIZE = 54;
BoardDrawing.RESET_PLACE = { x: 106, y: 74 };
BoardDrawing.FLASH_PLACE = { x: 106, y: 226 };
BoardDrawing.RESET_SHOW_MS = 180;

BoardDrawing.heightAt = function (width) {
    return Math.round(width * BoardDrawing.HEIGHT / BoardDrawing.WIDTH);
};

// The colors of the pins the sketch uses: the colors of their graphs on the panel, lighter for the dark board
BoardDrawing.SIGNALS = {
    led: "#5AB0FF",
    touch: "#31C8C8",
    analog: "#A98BFF",
    button: "#F2689A",
};

BoardDrawing.CHIPS = {
    esp32: {
        titleLines: ["ESP32", "DevKit"],
        module: "ESP32-WROOM-32",
        moduleNote: "Wi-Fi · Bluetooth",
        moduleLeft: 372,
        shieldLeft: 384,
        shieldWidth: 240,
        moduleFontSize: 19,
        usbChip: "CP2102",
        resetName: "EN",
        flashName: "BOOT",
        // From the USB (left) to the antenna (right): the 30 pins of a DevKit V1
        pinsTop: ["VIN", "GND", "D13", "D12", "D14", "D27", "D26", "D25", "D33", "D32", "D35", "D34", "VN", "VP", "EN"],
        pinsBottom: ["3V3", "GND", "D15", "D2", "D4", "RX2", "TX2", "D5", "D18", "D19", "D21", "RX0", "TX0", "D22", "D23"],
        marked: { VP: "analog", D2: "led", D4: "touch" },
        // The blue LED of GPIO 2 is next to the USB
        powerLight: { x: 158, y: 118 },
        ledLight: { x: 158, y: 182 },
        ledLabel: "IO2",
        ledLabelPlace: { x: 172, y: 186 },
    },
    esp8266: {
        titleLines: ["NodeMCU"],
        module: "ESP-12E",
        moduleNote: "ESP8266EX · Wi-Fi",
        moduleLeft: 420,
        shieldLeft: 432,
        shieldWidth: 196,
        moduleFontSize: 25,
        usbChip: "CH340",
        resetName: "RST",
        flashName: "FLASH",
        // From the USB (left) to the antenna (right)
        pinsTop: ["VIN", "GND", "RST", "EN", "3V3", "GND", "CLK", "SD0", "CMD", "SD1", "SD2", "SD3", "RSV", "RSV", "A0"],
        pinsBottom: ["3V3", "GND", "TX", "RX", "D8", "D7", "D6", "D5", "GND", "3V3", "D4", "D3", "D2", "D1", "D0"],
        marked: { A0: "analog", D4: "led", D3: "button" },
        // The blue LED of GPIO 2 is on the module, near the antenna
        powerLight: { x: 158, y: 118 },
        ledLight: { x: 642, y: 80 },
        ledLabel: "",
        ledLabelPlace: { x: 0, y: 0 },
    },
};

// *** THE SVG:

BoardDrawing.svg = function (chip) {

    const MASK = "#0E2A24";
    const MASK_DARK = "#0A1512";
    const COPPER = SITE.COPPER;
    const SILK = "rgba(255, 255, 255, 0.62)";
    const SILK_FAINT = "rgba(255, 255, 255, 0.36)";
    const METAL = "#C3C9CE";
    const MODULE_TOP = 62;
    const MODULE_BOTTOM = 238;
    const MODULE_RIGHT = 736;
    const PIN_LEFT = 120;
    const PIN_STEP = 41.4;
    const PIN_TOP_Y = 18;
    const PIN_BOTTOM_Y = 282;

    const parts = [];

    const rect = function (x, y, width, height, round, fill, extra = "") {
        parts.push('<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" rx="' + round + '" fill="' + fill + '" ' + extra + "/>");
    };

    const circle = function (x, y, radius, fill, extra = "") {
        parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" fill="' + fill + '" ' + extra + "/>");
    };

    const text = function (x, y, content, size, fill, extra = "") {
        parts.push('<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" ' + extra + ">" + content + "</text>");
    };

    const line = function (path, color, width, extra = "") {
        parts.push('<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="' + width + '" ' + extra + "/>");
    };

    const pinX = function (index) {
        return PIN_LEFT + index * PIN_STEP;
    };

    // The traces: from a pin into the module. WHY beside the pin, not under it: its name is under it
    const drawTraces = function (pins, pinY, direction) {
        let busLine = 0;
        pins.forEach(function (name, index) {
            const x = pinX(index);
            const sideX = x + 14;
            if (sideX < chip.moduleLeft) {
                const busY = pinY + direction * (32 + busLine * 7);
                busLine++;
                line("M" + (x + 8) + " " + pinY + "H" + sideX + "V" + busY + "H" + chip.moduleLeft, COPPER, 2, 'stroke-opacity="0.26" stroke-linejoin="round"');
                return;
            }
            const moduleEdge = (direction > 0) ? MODULE_TOP : MODULE_BOTTOM;
            line("M" + (x + 8) + " " + pinY + "H" + sideX + "V" + moduleEdge, COPPER, 2, 'stroke-opacity="0.26" stroke-linejoin="round"');
        });
    };

    const drawPins = function (pins, pinY, labelY) {
        pins.forEach(function (name, index) {
            const x = pinX(index);
            const signal = chip.marked[name] ? BoardDrawing.SIGNALS[chip.marked[name]] : "";
            if (signal) circle(x, pinY, 13.5, "none", 'stroke="' + signal + '" stroke-width="2.5"');
            rect(x - 8, pinY - 8, 16, 16, 3, COPPER);
            circle(x, pinY, 4, MASK_DARK);
            if (signal) text(x, labelY, name, 15, signal, 'text-anchor="middle" font-weight="700"');
            else text(x, labelY, name, 12.5, SILK, 'text-anchor="middle"');
        });
    };

    const drawHole = function (x, y) {
        circle(x, y, 8, MASK_DARK, 'stroke="' + COPPER + '" stroke-width="3"');
    };

    const drawSmallPart = function (x, y, isCapacitor) {
        if (isCapacitor) {
            rect(x, y, 20, 11, 2, "#B98F5A");
            rect(x, y, 4, 11, 1, METAL);
            rect(x + 16, y, 4, 11, 1, METAL);
            return;
        }
        rect(x, y, 18, 10, 1.5, "#20262A");
        rect(x, y, 3, 10, 1, METAL);
        rect(x + 15, y, 3, 10, 1, METAL);
    };

    const drawPushButtonName = function (x, y, name) {
        text(x, y, name, 13, SILK, 'font-weight="700"');
    };

    const drawChip = function (x, y, size, name) {
        for (let step = 0; step < 4; step++) {
            const place = 8 + step * ((size - 16) / 3);
            rect(x - 5, y + place - 2, size + 10, 4, 1, "#7E868C");
            rect(x + place - 2, y - 5, 4, size + 10, 1, "#7E868C");
        }
        rect(x, y, size, size, 3, "#14181B");
        circle(x + 9, y + 9, 3, "#343A3F");
        text(x + size / 2, y + size / 2 + 4, name, 11, SILK_FAINT, 'text-anchor="middle"');
    };

    const drawModule = function () {

        const shieldRight = chip.shieldLeft + chip.shieldWidth;
        const antennaLeft = shieldRight + 18;

        rect(chip.moduleLeft, MODULE_TOP, MODULE_RIGHT - chip.moduleLeft, MODULE_BOTTOM - MODULE_TOP, 6, "#10161A");

        // The pads along the edges of the module
        for (let x = chip.shieldLeft; x < shieldRight - 8; x += 22) {
            rect(x, MODULE_TOP - 3, 11, 9, 1.5, COPPER);
            rect(x, MODULE_BOTTOM - 6, 11, 9, 1.5, COPPER);
        }

        // The metal cover
        rect(chip.shieldLeft, MODULE_TOP + 8, chip.shieldWidth, 160, 6, METAL);
        rect(chip.shieldLeft + 6, MODULE_TOP + 14, chip.shieldWidth - 12, 148, 4, "none", 'stroke="rgba(0, 0, 0, 0.12)" stroke-width="1.5"');
        const middleX = chip.shieldLeft + chip.shieldWidth / 2;
        text(middleX, 144, chip.module, chip.moduleFontSize, "#343A3F", 'text-anchor="middle" font-weight="700"');
        text(middleX, 168, chip.moduleNote, 13, "rgba(0, 0, 0, 0.5)", 'text-anchor="middle"');

        // The antenna: a line on the circuit
        const antennaWidth = MODULE_RIGHT - antennaLeft - 14;
        let path = "M" + antennaLeft + " " + (MODULE_TOP + 22);
        for (let row = 0; row < 5; row++) {
            path += "h" + ((row % 2) ? -antennaWidth + 16 : antennaWidth - (row ? 16 : 0));
            path += "v28";
        }
        path += "h" + (-antennaWidth + 16);
        line(path, COPPER, 5, 'stroke-linejoin="round" stroke-linecap="round"');

    };

    // THE BOARD:
    rect(28, 0, 732, BoardDrawing.HEIGHT, 14, MASK);
    rect(29, 1, 730, BoardDrawing.HEIGHT - 2, 13, "none", 'stroke="rgba(255, 255, 255, 0.08)"');

    drawTraces(chip.pinsTop, PIN_TOP_Y, 1);
    drawTraces(chip.pinsBottom, PIN_BOTTOM_Y, -1);
    line("M74 138H212M74 162H212", COPPER, 2, 'stroke-opacity="0.26"');

    drawHole(46, 18);
    drawHole(46, 282);
    drawHole(744, 18);
    drawHole(744, 282);

    drawPins(chip.pinsTop, PIN_TOP_Y, 45);
    drawPins(chip.pinsBottom, PIN_BOTTOM_Y, 265);

    // The USB connector comes out of the board
    rect(0, 112, 76, 76, 4, "#AEB4B9");
    rect(0, 124, 34, 52, 2, "#2A2F33");
    rect(4, 140, 24, 20, 2, "#4A5157");

    drawChip(210, 118, 64, chip.usbChip);
    rect(298, 102, 44, 30, 2, "#14181B");
    rect(304, 94, 32, 10, 1, "#7E868C");

    drawSmallPart(176, 90, 1);
    drawSmallPart(176, 212, 1);
    drawSmallPart(226, 96, 0);
    drawSmallPart(226, 196, 0);
    drawSmallPart(254, 96, 0);
    drawSmallPart(254, 196, 1);
    drawSmallPart(300, 142, 0);
    drawSmallPart(326, 142, 1);

    drawPushButtonName(82, 118, chip.resetName);
    drawPushButtonName(82, 192, chip.flashName);
    text(172, 122, "PWR", 11, SILK_FAINT);
    if (chip.ledLabel) text(chip.ledLabelPlace.x, chip.ledLabelPlace.y, chip.ledLabel, 11, SILK_FAINT);

    // WHY in lines: the room between the chips and the module is narrow
    const TITLE_TOP = 176;
    const TITLE_LINE = 17;
    chip.titleLines.forEach(function (titleLine, index) {
        text(292, TITLE_TOP + index * TITLE_LINE, titleLine, 14, SILK, 'font-weight="700"');
    });
    text(292, TITLE_TOP + chip.titleLines.length * TITLE_LINE, CONFIG.projectName, 10, SILK_FAINT);

    drawModule();

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + BoardDrawing.WIDTH + " " + BoardDrawing.HEIGHT
        + '" width="100%" height="100%" style="display:block" font-family="' + SITE.MONO.replace(/'/g, "") + '" role="img"><title>' + chip.titleLines.join(" ") + "</title>" + parts.join("") + "</svg>";

};
