/* Bismillah */

/*

OzdenUI ESP Panel Website - First run - v26.11 (2026-11-05)

The Wi-Fi of a new board in three steps, each with the top of a phone: the settings of the phone, the page of the board,
the panel at its new address. The phones are plain basic.js objects (no pictures): they speak the language of the page.
The real card is createWifiCard() of ozdenui-esp-panel/web/panel.js: change them together. The demo of the page runs it.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const SetupSection = function () {

    const L = SITE.L;
    const T = SITE.T;

    SITE.startSection({ key: "setup", color: SITE.BG_SOFT });

        SITE.sectionIntro(T.setupEyebrow, T.setupTitle, T.setupLead);

        SITE.startGrid();
            SetupSection.card(1, T.setupSteps[0], "", SetupSection.drawSettings);
            SetupSection.card(2, T.setupSteps[1], "192.168.4.1", SetupSection.drawChooser);
            SetupSection.card(3, T.setupSteps[2], CONFIG.projectName + ".local", SetupSection.drawPanel);
        SITE.endGrid();

        SITE.text(T.setupNote, Math.min(760, L.content), 0, 14);
        that.css = { textAlign: "center", alignSelf: "center", marginTop: (L.mobile ? 4 : 10) + "px" };

    SITE.endSection();

};

SetupSection.PHONE_HEIGHT = 348;

// GROUP: A card: the number, the words and the top of a phone that the bottom of the card cuts
SetupSection.card = function (number, step, address, drawScreen) {

    const L = SITE.L;
    const width = L.columns(3);
    const padding = L.mobile ? 22 : 26;
    const phoneWidth = Math.min(300, width - padding * 2);

    SITE.startCard({ width: width, gap: 12, padding: padding, hover: 0 });
    that.css = { paddingBottom: "0px", overflow: "hidden" };

        HowSection.number(number);
        SITE.h3(step.title);
        SITE.text(step.text, "100%", 0, 15);
        that.css = { flexGrow: "1" }; // WHY: the phones of a row start at the same height

        Box({ width: 1, height: 4, color: "transparent", shrink: 0 });

        const contentWidth = PARTS.startPhoneTop(phoneWidth, SetupSection.PHONE_HEIGHT, address);
            drawScreen(contentWidth);
        PARTS.endPhoneTop();

    SITE.endCard();

};

// GROUP: A row of a list of networks: its name, a mark on the left, its lock and its signal on the right
SetupSection.networkRow = function (name, isChosen, note = "") {

    HGroup({ width: "100%", height: 42, align: "left center", gap: 8, padding: [10, 0], color: isChosen ? "#DFF3F4" : "transparent", round: 8, shrink: 0 });

        if (isChosen) SITE.circleMark("check", SITE.MARK, 16);
        else Box({ width: 16, height: 16, color: "transparent", shrink: 0 });

        VGroup({ width: "auto", height: "auto", align: "left top", gap: 0, grow: 1, css: { minWidth: "0px" } });
            Label({ text: name, fontSize: 14, bold: isChosen ? 1 : 0, textColor: PARTS.PANEL.text, ellipsis: 1, css: { maxWidth: "100%" } });
            if (note) Label({ text: note, fontSize: 11, textColor: PARTS.PANEL.soft });
        endGroup();

        SITE.icon("padlock", Black(0.42), 13, 2.4);
        SITE.icon("signal", Black(0.55), 16, 2.4);

    endGroup();

};

// The settings of the phone: the network of the board is in the list
SetupSection.drawSettings = function (width) {

    const P = SITE.T.setupPhone;

    Label({ text: P.settings, fontSize: 24, bold: 1, textColor: PARTS.PANEL.text });
    Label({ text: P.networks, fontSize: 12, textColor: PARTS.PANEL.soft, css: { marginBottom: "-6px" } });

    VGroup({ width: width, height: "auto", align: "left top", gap: 2, padding: 4, color: PARTS.PANEL.card, round: 12, shrink: 0 });
        SetupSection.networkRow(CONFIG.projectName, 1, P.connected);
        SetupSection.networkRow("home-wifi", 0);
        SetupSection.networkRow("neighbor-5G", 0);
        SetupSection.networkRow("office-guest", 0);
    endGroup();

};

// GROUP: A field of the card, with dots in it: the look of TextField "ozden", drawn
SetupSection.field = function (title) {

    VGroup({ width: "100%", height: 54, align: "left center", gap: 3, padding: [12, 0], color: "#F6F6F6", round: 8, border: 1, borderColor: Black(0.05), shrink: 0 });
        Label({ text: title, fontSize: 12, bold: 1, textColor: Black(0.62) });
        Label({ text: "••••••••", fontSize: 14, textColor: PARTS.PANEL.text });
    endGroup();

};

// The page the board serves on its own network: the networks around it and the two passwords
SetupSection.drawChooser = function (width) {

    const P = SITE.T.setupPhone;

    VGroup({ width: width, height: "auto", align: "left top", gap: 7, padding: 12, color: PARTS.PANEL.card, round: 14, border: 1, borderColor: PARTS.PANEL.line, shrink: 0 });

        Label({ text: P.title, fontSize: 16, bold: 1, textColor: PARTS.PANEL.text });
        SetupSection.networkRow("home-wifi", 1);
        SetupSection.field(P.wifiPassword);
        SetupSection.field(P.panelPassword);

        // LABEL: The button of the form (drawn: nothing to press here)
        Label({ width: "100%", height: 38, text: P.join, fontSize: 15, bold: 1, textColor: Black(0.82), color: SITE.ACCENT, round: 4, lineHeight: 38, shrink: 0, css: { textAlign: "center", marginTop: "2px" } });

    endGroup();

};

// The panel, at home
SetupSection.drawPanel = function (width) {

    const P = SITE.T.setupPhone;
    const GAP = 10;
    const graphWidth = Math.floor((width - GAP) / 2);

    // GROUP: The name and the state of the connection
    HGroup({ width: width, height: "auto", align: "left center", gap: 8, shrink: 0 });
        VGroup({ width: "auto", height: "auto", align: "left top", gap: 1, grow: 1, css: { minWidth: "0px" } });
            Label({ text: CONFIG.projectName, fontSize: 18, bold: 1, textColor: PARTS.PANEL.text, ellipsis: 1, css: { maxWidth: "100%" } });
            Label({ text: "192.168.1.42", fontSize: 12, textColor: PARTS.PANEL.soft });
        endGroup();
        HGroup({ hug: 1, gap: 6, padding: [10, 5], round: 100, color: PARTS.PANEL.card, align: "left center", border: 1, borderColor: PARTS.PANEL.line, shrink: 0 });
            Box({ width: 8, height: 8, round: 4, color: PARTS.PANEL.live });
            Label({ text: P.live, fontSize: 12, bold: 1, textColor: PARTS.PANEL.text });
        endGroup();
    endGroup();

    HGroup({ width: width, height: "auto", align: "left top", gap: GAP, shrink: 0 });
        SetupSection.graph(P.signal, "-58 dBm", "#2F6FED", [-61, -60, -62, -59, -58, -60, -57, -59, -58, -56, -58], graphWidth);
        SetupSection.graph(P.analog, "1850", "#8B5CF0", [1500, 1620, 1580, 1710, 1660, 1790, 1740, 1860, 1800, 1880, 1850], graphWidth);
    endGroup();

    // GROUP: The LED, with the same switch as on the panel
    HGroup({ width: width, height: 56, align: "left center", padding: [12, 0], color: PARTS.PANEL.card, round: 12, border: 1, borderColor: PARTS.PANEL.line, shrink: 0, clipContent: 0 });
        Label({ text: P.led, fontSize: 15, bold: 1, textColor: PARTS.PANEL.text, grow: 1, width: "auto" });
        Toggle({ value: 1, width: 56, height: 32, shrink: 0 });
    endGroup();

};

// A graph of the panel: the same component and the same look as ozdenui-esp-panel/web/panel.js, standing still
SetupSection.graph = function (title, valueText, color, values, width) {

    const graph = SparkLineBox({
        width: width,
        height: 104,
        titleText: title,
        valueText: valueText,
        lineColor: color,
        values: values,
        maxPoints: values.length,
        showTrend: 0,
        hover: 0,
        animated: 0,
        shrink: 0,
        style: {
            box: { color: PARTS.PANEL.card, border: 1, borderColor: PARTS.PANEL.line, round: 12 },
            text: { padding: 10 },
            title: { fontSize: 11, textColor: PARTS.PANEL.soft },
            valueText: { fontSize: 18, textColor: PARTS.PANEL.text },
            graph: { height: 36, padding: 8, dotRingColor: PARTS.PANEL.card },
        },
    });
    graph.lblTitle.css = { marginBottom: "0px" }; // WHY: SparkLineBox pulls the value up for large text; here it is small

    return graph;

};
