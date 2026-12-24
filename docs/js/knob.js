/* Bismillah */

/*

Knob and TouchPad - v26.11 (OzdenUI ESP Panel Website, 2026-11-05)

The two parts wired to the drawn board of the demo.

Knob (the potentiometer on A0):
- Turn it with the mouse or a finger: the angle of the pointer around its middle moves it, so it does not jump when you
  take it from anywhere. Arrows, Home and End on the keyboard (role="slider").

TouchPad (the copper pad on GPIO 4):
- onChange(isTouched) while a finger or the mouse is on it; Space or Enter on the keyboard.

USAGE:
const knob = Knob({ value: 0.45, ariaLabel: "Analog input", onChange: function (self) { println(self.value); } });
const pad = TouchPad({ width: 120, height: 88, ariaLabel: "Touch", onChange: function (isTouched) { } });
pad.setEnabled(0);

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

// Default values:
const KnobDefaults = {
    width: 100,
    height: 100,
    value: 0.45, // 0 ... 1
    lineColor: "#A98BFF",
    ariaLabel: "",
    onChange: function (self) { },
};

const Knob = function (params = {}) {

    mergeIntoIfMissing(params, KnobDefaults);

    // BOX: Component container
    const box = startObject(params);
    box.cursor = "grab";
    box.role = "slider";
    box.tabIndex = 0;
    box.aria = { label: params.ariaLabel, valuemin: 0, valuemax: 100 };
    box.css = { touchAction: "none" }; // WHY: a finger on the knob must not scroll the page
    box.setFocusRing(SITE.ACCENT);

    // *** PRIVATE VARIABLES:
    const TURN_START = -135; // degrees from the top
    const TURN_RANGE = 270;
    const KEY_STEP = 0.02;
    const BODY_INSET = 0.2; // of the width
    let isTurning = 0;
    let lastAngle = 0;

    // *** PRIVATE FUNCTIONS:

    // The ring: the track and its filled part (pathLength 100: the dash is the value in %)
    const ringSvg = function () {
        const arc = "M18.9 81.1A44 44 0 1 1 81.1 81.1";
        const common = 'd="' + arc + '" fill="none" stroke-width="6" stroke-linecap="round" pathLength="100"';
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" style="display:block">'
            + "<path " + common + ' stroke="rgba(255, 255, 255, 0.14)"/>'
            + "<path " + common + ' stroke="' + box.lineColor + '" stroke-dasharray="' + (box.value * 100) + ' 200"/>'
            + "</svg>";
    };

    const paint = function () {
        box.lblRing.text = ringSvg();
        box.body.rotate = TURN_START + box.value * TURN_RANGE;
        box.aria = { valuenow: Math.round(box.value * 100) };
    };

    const pointerAngle = function (event) {
        const place = box.elem.getBoundingClientRect();
        const x = event.clientX - (place.left + place.width / 2);
        const y = event.clientY - (place.top + place.height / 2);
        return Math.atan2(x, -y) * 180 / Math.PI;
    };

    // The shortest way from one angle to the other (-180 ... 180)
    const angleBetween = function (from, to) {
        let difference = to - from;
        if (difference > 180) difference -= 360;
        if (difference < -180) difference += 360;
        return difference;
    };

    const changeValue = function (value) {
        const newValue = basic.clamp(value, 0, 1);
        if (newValue === box.value) return;
        box.value = newValue;
        paint();
        box.onChange(box);
    };

    // *** OBJECT VIEW:

    // LABEL: The ring
    box.lblRing = Label({ left: 0, top: 0, width: "100%", height: "100%", text: "" });

    // BOX: The body of the knob, with its line (it turns)
    const bodyLeft = Math.round(params.width * BODY_INSET);
    const bodySize = params.width - bodyLeft * 2;
    box.body = startBox(bodyLeft, bodyLeft, bodySize, bodySize, {
        color: "#262D31",
        round: bodySize / 2,
        border: 1,
        borderColor: White(0.16),
        boxShadow: "0 6px 14px rgba(0, 0, 0, 0.4)",
    });
        Box(bodySize / 2 - 2.5, 7, 5, Math.round(bodySize * 0.28), { color: "white", round: 3 });
    endBox();

    // *** OBJECT INIT CODE:

    box.on("pointerdown", function (self, event) {
        event.preventDefault();
        isTurning = 1;
        lastAngle = pointerAngle(event);
        box.cursor = "grabbing";
        box.elem.focus({ preventScroll: true });
    });

    box.listenTo(window, "pointermove", function (self, event) {
        if (!isTurning) return;
        const angle = pointerAngle(event);
        const turned = angleBetween(lastAngle, angle);
        lastAngle = angle;
        changeValue(box.value + turned / TURN_RANGE);
    });

    const stopTurning = function () {
        isTurning = 0;
        box.cursor = "grab";
    };
    box.listenTo(window, "pointerup", stopTurning);
    box.listenTo(window, "pointercancel", stopTurning);

    box.on("keydown", function (self, event) {
        const moves = {
            ArrowRight: box.value + KEY_STEP,
            ArrowUp: box.value + KEY_STEP,
            ArrowLeft: box.value - KEY_STEP,
            ArrowDown: box.value - KEY_STEP,
            Home: 0,
            End: 1,
        };
        if (!(event.key in moves)) return;
        event.preventDefault();
        changeValue(moves[event.key]);
    });

    paint();

    return endObject(box);

};

// Default values:
const TouchPadDefaults = {
    width: 120,
    height: 88,
    lineColor: "#31C8C8",
    ariaLabel: "",
    onChange: function (isTouched) { },
};

const TouchPad = function (params = {}) {

    mergeIntoIfMissing(params, TouchPadDefaults);

    // BOX: Component container
    const box = startObject(params);
    box.color = "#B9872E";
    box.round = 12;
    box.border = 2;
    box.borderColor = "#E0B45C";
    box.cursor = "pointer";
    box.role = "button";
    box.tabIndex = 0;
    box.aria = { label: params.ariaLabel, pressed: false };
    box.css = { touchAction: "none" }; // WHY: a finger on the pad must not scroll the page
    box.setFocusRing(SITE.ACCENT);
    box.setMotion("background-color 0.12s, box-shadow 0.12s, opacity 0.2s");

    // *** PRIVATE VARIABLES:
    let isTouched = 0;
    let isEnabled = 1;

    // *** PRIVATE FUNCTIONS:

    const paint = function () {
        box.color = isTouched ? "#E0B45C" : "#B9872E";
        box.boxShadow = isTouched ? "0 0 0 4px " + box.lineColor : "none";
        box.aria = { pressed: isTouched === 1 };
    };

    const setTouched = function (value) {
        if (!isEnabled || isTouched === value) return;
        isTouched = value;
        paint();
        box.onChange(value);
    };

    const isPressKey = function (event) {
        return event.key == " " || event.key == "Enter";
    };

    // *** PUBLIC FUNCTIONS:

    // USAGE: pad.setEnabled(0)
    box.setEnabled = function (value) {
        setTouched(0);
        isEnabled = value ? 1 : 0;
        box.opacity = isEnabled ? 1 : 0.28;
        box.cursor = isEnabled ? "pointer" : "default";
        box.tabIndex = isEnabled ? 0 : -1;
    };

    // *** OBJECT VIEW:

    // LABEL: The lines of a finger on the pad
    Label({
        left: 0,
        top: 0,
        width: "100%",
        height: "100%",
        text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 88" width="100%" height="100%" style="display:block" fill="none" stroke="rgba(60, 38, 0, 0.42)" stroke-width="2.4" stroke-linecap="round">'
            + '<path d="M44 58c-2-6-3-11-3-16a19 19 0 0 1 38 0c0 6-1 11-3 16"/><path d="M52 62c-2-7-3-13-3-20a11 11 0 0 1 22 0c0 7-1 13-3 20"/><path d="M60 40c0 9 0 16-1 24"/>'
            + "</svg>",
    });

    // *** OBJECT INIT CODE:

    box.on("pointerdown", function (self, event) {
        event.preventDefault(); // WHY: a long press on a phone must not open its menu
        setTouched(1);
    });
    box.listenTo(window, "pointerup", function () { setTouched(0); });
    box.listenTo(window, "pointercancel", function () { setTouched(0); });
    box.on("keydown", function (self, event) {
        if (!isPressKey(event)) return;
        event.preventDefault();
        setTouched(1);
    });
    box.on("keyup", function (self, event) {
        if (isPressKey(event)) setTouched(0);
    });

    return endObject(box);

};
