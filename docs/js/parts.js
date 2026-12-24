/* Bismillah */

/*

OzdenUI ESP Panel Website - Parts - v26.11 (2026-11-05)

The pieces only this site repeats: a table made of labels, a meter, a bar, the top of a drawn phone.

USAGE:
PARTS.table({ width: 600, columns: [{ title: "File", share: 0.5, mono: 1 }], rows: [["/index.htm"]] });
PARTS.meter("RAM", "37%", 0.37, 320);
PARTS.startPhoneTop(300, 280, "ozdenui-panel.local");   ...   PARTS.endPhoneTop();

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const PARTS = {};

// *** TABLE:

// GROUP: A table in a white card. columns: { title, share (of the width), align: "right", mono: 1 }.
// rows: an array of cells for each row: a text (HTML), or a function (cellWidth) that makes its own objects in the cell.
PARTS.table = function (params = {}) {

    const L = SITE.L;

    mergeIntoIfMissing(params, {
        width: 600,
        columns: [],
        rows: [],
        rowHeight: L.mobile ? 44 : 48,
        padding: L.mobile ? 10 : 16,
        fontSize: L.mobile ? 13 : 14,
        lastIsTotal: 0,
    });

    const BORDERS = 2;
    const innerWidth = params.width - BORDERS;
    const widths = params.columns.map(function (column) {
        return Math.floor(innerWidth * column.share);
    });

    const table = VGroup({ width: params.width, height: "auto", align: "left top", gap: 0, color: SITE.CARD, round: 16, border: 1, borderColor: SITE.LINE, clipContent: 1, shrink: 0, role: "table" });

        PARTS.tableRow(params, widths, params.columns.map(function (column) { return column.title; }), "head");

        params.rows.forEach(function (cells, index) {
            const isLast = (index === params.rows.length - 1);
            PARTS.tableRow(params, widths, cells, (isLast && params.lastIsTotal) ? "total" : "row", isLast);
        });

    endGroup();

    return table;

};

// GROUP: A row of a table. kind: "head", "row", "total"
PARTS.tableRow = function (params, widths, cells, kind, isLast = 0) {

    const isHead = (kind === "head");
    const isStrong = (kind === "total");

    const row = HGroup({
        width: "100%",
        height: "auto",
        align: "left center",
        gap: 0,
        color: isHead ? Black(0.03) : "transparent",
        role: "row",
        css: { minHeight: (isHead ? 38 : params.rowHeight) + "px" },
    });
    if (!isLast) row.css = { borderBottom: "1px solid " + SITE.LINE };
    if (kind === "row") {
        row.onHoverChange(function (self, isOver) { self.color = isOver ? Black(0.025) : "transparent"; });
    }

        cells.forEach(function (cell, index) {
            PARTS.tableCell(params, params.columns[index], widths[index], cell, isHead, isStrong);
        });

    endGroup();

    return row;

};

PARTS.tableCell = function (params, column, width, cell, isHead, isStrong) {

    const isRight = (column.align === "right");
    const role = isHead ? "columnheader" : "cell";

    if (typeof cell === "function") {
        // GROUP: A cell with its own objects
        HGroup({ width: width, height: "auto", align: isRight ? "right center" : "left center", gap: 8, padding: [params.padding, 6], shrink: 0, role: role, clipContent: 0 });
            cell(width - params.padding * 2);
        endGroup();
        return;
    }

    const isMono = (column.mono && !isHead && !isStrong);

    Label({
        text: cell,
        width: width,
        fontSize: (isHead ? 12 : (isMono ? params.fontSize - 1 : params.fontSize)),
        textColor: isHead ? SITE.TEXT_SOFT : SITE.TEXT,
        bold: (isHead || isStrong) ? 1 : 0,
        shrink: 0,
        role: role,
        selectable: isHead ? 0 : 1,
        css: {
            padding: "9px " + (isHead ? Math.min(params.padding, 8) : params.padding) + "px",
            boxSizing: "border-box",
            textAlign: isRight ? "right" : "left",
            whiteSpace: (isRight || isHead) ? "nowrap" : "normal",
            overflowWrap: "anywhere",
            lineHeight: "1.45",
            fontVariantNumeric: isRight ? "tabular-nums" : "normal",
        },
    });
    if (isMono) that.css = { fontFamily: SITE.MONO };
    if (!isHead) that.elem.classList.add("bjs-text");

};

// *** A MARK OF A CHART: (one series: one color; the end of the bar is round, its base is square)

// BOX: A horizontal bar
PARTS.bar = function (width, color = SITE.MARK, height = 12) {
    return Box({ width: Math.max(2, Math.round(width)), height: height, color: color, shrink: 0, css: { borderRadius: "0px 4px 4px 0px" } });
};

// GROUP: A meter: its name and value over a bar. share: 0 ... 1
PARTS.meter = function (title, valueText, share, width) {

    VGroup({ width: width, height: "auto", align: "left top", gap: 8, shrink: 0 });

        HGroup({ width: "100%", height: "auto", align: "left center", gap: 10 });
            Label({ text: title, fontSize: 14, textColor: SITE.TEXT_SOFT, grow: 1, width: "auto", css: { flexBasis: "0px", whiteSpace: "normal", lineHeight: "1.35" } });
            Label({ text: valueText, fontSize: 15, bold: 1, textColor: SITE.INK, shrink: 0, css: { whiteSpace: "nowrap" } });
        endGroup();

        // BOX: The track: a lighter step of the color of the bar
        Box({ width: "100%", height: 10, color: SITE.MARK_TRACK, round: 5, shrink: 0, role: "meter", aria: { valuenow: Math.round(share * 100), valuemin: 0, valuemax: 100, label: title } });
        createIn(that, function () {
            Box({ left: 0, top: 0, width: (share * 100) + "%", height: "100%", color: SITE.MARK, round: 5 });
        });

    endGroup();

};

// *** A DRAWN PHONE:

// The colors of the panel page (ozdenui-esp-panel/web/panel.js)
PARTS.PANEL = {
    page: "#F4F5F2",
    card: "#FFFFFF",
    line: Black(0.08),
    text: Black(0.82),
    soft: Black(0.55),
    live: "#2E9E74",
};

// GROUP: The top of a phone, cut by the bottom of its card: its frame and the address of its browser (2 groups stay
// open: the objects of its screen go into them; PARTS.endPhoneTop() closes them). address "": no browser (the settings).
PARTS.startPhoneTop = function (width, height, address = "") {

    const BEZEL = 8;
    const screenWidth = width - BEZEL * 2;

    // GROUP: The frame
    VGroup({ width: width, height: height, align: "left top", padding: [BEZEL, 0], color: "#111614", round: 0, shrink: 0, css: { paddingTop: BEZEL + "px", borderRadius: "30px 30px 0px 0px", alignSelf: "center" } });

        // GROUP: The screen
        VGroup({ width: screenWidth, height: height - BEZEL, align: "left top", gap: 12, padding: [14, 0], color: PARTS.PANEL.page, clipContent: 1, shrink: 0, css: { borderRadius: "22px 22px 0px 0px" } });

            if (address) {
                HGroup({ width: "100%", height: 36, align: "center center", shrink: 0, css: { marginBottom: "-2px" } });
                    Label({ text: address, fontSize: 11, textColor: Black(0.62), color: Black(0.06), round: 12, padding: [12, 5], css: { fontFamily: SITE.MONO, whiteSpace: "nowrap" } });
                endGroup();
            } else {
                Box({ width: 1, height: 20, color: "transparent", shrink: 0 });
            }

    return screenWidth - 28; // the width of the content of the screen

};

PARTS.endPhoneTop = function () {
        endGroup();
    endGroup();
};
