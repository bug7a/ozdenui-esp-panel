/* Bismillah */

/*

OzdenUI ESP Panel Website - Your sensors - v26.11 (2026-11-05)

One line for a sensor, one line for a switch: the code on the left, on the right what the page makes from it (real
components, with the same look as ozdenui-esp-panel/web/panel.js: the switch runs the pump, and the soil gets wet).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const OwnSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const columnWidth = L.stacked ? L.content : L.columns(2);

    SITE.startSection({ key: "own" });

        SITE.sectionIntro(T.ownEyebrow, T.ownTitle, T.ownLead);

        HGroup({ width: "100%", height: "auto", align: "center top", gap: L.gap, wrap: 1, clipContent: 0 });
            SITE.codePanel({ title: "ozdenui-panel.ino", code: SAMPLES.ownValues, language: "cpp", width: columnWidth });
            OwnSection.createResult(columnWidth);
        endGroup();

        // GROUP: The points
        SITE.startGrid();
        that.css = { marginTop: (L.mobile ? 12 : 24) + "px" };
            T.ownPoints.forEach(function (point) {
                OwnSection.point(point.title, point.text, L.columns(3));
            });
        SITE.endGrid();

    SITE.endSection();

};

// How wet the soil gets in a second, while the pump runs and while it does not (a value in %)
OwnSection.WET_STEP = 3;
OwnSection.DRY_STEP = 0.7;
OwnSection.SOIL_MIN = 28;
OwnSection.SOIL_MAX = 82;
OwnSection.SOIL_SCALE_MIN = 20;
OwnSection.SOIL_SCALE_MAX = 90;
OwnSection.TICK_MS = 1000;
OwnSection.WET_MARGIN = 10; // % over the slider: there the pump stops
OwnSection.POINTS = 24;

// GROUP: What the page shows, in the colors of the panel
OwnSection.createResult = function (width) {

    const L = SITE.L;
    const T = SITE.T;
    const padding = L.mobile ? 14 : 22;
    const contentWidth = width - padding * 2;
    let soil = 42;
    let isPumpOn = 0;
    let dryAt = 35;

    const surface = VGroup({ width: width, height: "auto", align: "left top", gap: 12, padding: padding, color: PARTS.PANEL.page, round: 14, border: 1, borderColor: SITE.LINE_STRONG, shrink: 0, clipContent: 0 });

        VGroup({ width: "100%", height: "auto", align: "left top", gap: 1 });
            Label({ text: T.ownResultTitle, fontSize: 14, bold: 1, textColor: SITE.TEXT });
            Label({ text: T.ownResultHint, fontSize: 13, textColor: SITE.TEXT_SOFT });
        endGroup();

        // A graph for the sensor
        const history = [];
        for (let point = 0; point < OwnSection.POINTS; point++) {
            history.push(Math.round(58 - point * OwnSection.DRY_STEP));
        }
        soil = history[history.length - 1];

        const graph = SparkLineBox({
            width: contentWidth,
            height: 176,
            titleText: T.ownSoil,
            valueText: soil + " %",
            lineColor: "#2E9E74",
            values: history,
            maxPoints: OwnSection.POINTS,
            minValue: OwnSection.SOIL_SCALE_MIN,
            maxValue: OwnSection.SOIL_SCALE_MAX,
            showTrend: 0,
            valueFormat: function (value) { return value + " %"; },
            shrink: 0,
            style: {
                box: { color: PARTS.PANEL.card, border: 1, borderColor: PARTS.PANEL.line, round: 14 },
                text: { padding: 14 },
                title: { fontSize: 13, textColor: PARTS.PANEL.soft },
                valueText: { fontSize: 24, textColor: PARTS.PANEL.text },
                graph: { height: 92, padding: 10, dotRingColor: PARTS.PANEL.card },
            },
        });

        // A switch for the pin
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, padding: [16, 12], color: PARTS.PANEL.card, round: 14, border: 1, borderColor: PARTS.PANEL.line, clipContent: 0 });
            VGroup({ width: "auto", height: "auto", align: "left top", gap: 2, grow: 1, css: { minWidth: "0px" } });
                Label({ text: T.ownPump, fontSize: 18, bold: 1, textColor: PARTS.PANEL.text });
                Label({ text: T.ownPumpNote, fontSize: 13, textColor: PARTS.PANEL.soft });
            endGroup();
            const togglePump = Toggle({
                value: 0,
                shrink: 0,
                onChange: function (self) {
                    isPumpOn = self.value;
                    showAnswer();
                },
            });
        endGroup();

        // A slider for a number the board works with
        SliderField({
            width: contentWidth,
            labelText: T.ownDryAt,
            value: dryAt,
            minValue: 0,
            maxValue: 100,
            unitText: " %",
            onChange: function (self) {
                dryAt = self.value;
                showAnswer();
            },
        });

        // LABEL: The new keys in the answer of the board
        const lblAnswer = Label({ width: "100%", text: "", fontSize: L.mobile ? 12 : 13, textColor: "#A5D6FF", color: SITE.CODE_BG, round: 10, selectable: 1, css: { padding: "11px 14px", boxSizing: "border-box", fontFamily: SITE.MONO, whiteSpace: "normal", overflowWrap: "anywhere" } });

    endGroup();

    const showAnswer = function () {
        lblAnswer.plainText = 'GET /api/state  { ..., "soil": ' + Math.round(soil) + ', "pump": ' + (isPumpOn ? "true" : "false") + ', "dryAt": ' + dryAt + " }";
    };

    // loopMine() of the sample beside it
    const decide = function () {
        if (soil < dryAt && !isPumpOn) togglePump.setValue(1);
        if (soil > dryAt + OwnSection.WET_MARGIN && isPumpOn) togglePump.setValue(0);
    };

    // The soil gets wet slowly, and dries more slowly
    surface.every(OwnSection.TICK_MS, function () {
        const step = isPumpOn ? OwnSection.WET_STEP : -OwnSection.DRY_STEP;
        soil = basic.clamp(soil + step, OwnSection.SOIL_MIN, OwnSection.SOIL_MAX);
        const value = Math.round(soil);
        graph.addValue(value);
        graph.setValueText(value + " %");
        decide();
        showAnswer();
    });

    showAnswer();

    return surface;

};

// GROUP: A point: its title and its text
OwnSection.point = function (title, text, width) {

    VGroup({ width: width, height: "auto", align: "left top", gap: 4 });
        SITE.h3(title);
        that.fontSize = 17;
        SITE.text(text, "100%", 0, 15);
    endGroup();

};
