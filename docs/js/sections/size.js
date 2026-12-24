/* Bismillah */

/*

OzdenUI ESP Panel Website - Size - v26.11 (2026-11-05)

The measures: every file the board keeps, with its gzipped size as a bar (one series, so one color; every value is
written beside its bar), how much of the board it takes (meters) and why the page has no font of its own (one bar in the
color of the page beside a gray one).
The numbers are in js/config.js.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const SizeSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const textWidth = L.stacked ? L.content : Math.round(L.content * 0.36);
    const tableWidth = L.stacked ? L.content : L.content - textWidth - 48;

    SITE.startSection({ key: "size" });

        // GROUP: The words and the meters on the left, the files on the right (one under the other when narrow)
        HGroup({ width: "100%", height: "auto", align: "left top", gap: L.stacked ? 24 : 48, wrap: 1, clipContent: 0 });

            VGroup({ width: textWidth, height: "auto", align: "left top", gap: 14, clipContent: 0 });

                SITE.eyebrow(T.sizeEyebrow);
                SITE.h2(TEXTS.fill(T.sizeTitle));
                SITE.lead(T.sizeLead, "100%");

                Box({ width: 1, height: 4, color: "transparent", shrink: 0 });
                PARTS.meter(T.sizeFlash, TEXTS.fill(T.sizeFlashValue) + " · " + TEXTS.percent(CONFIG.flashShare), CONFIG.flashShare / 100, textWidth);
                PARTS.meter(T.sizeRam, TEXTS.percent(CONFIG.ramShare), CONFIG.ramShare / 100, textWidth);

                SITE.text(TEXTS.fill(T.sizeNote), "100%", 0, 14);

            endGroup();

            VGroup({ width: tableWidth, height: "auto", align: "left top", gap: L.gap, clipContent: 0 });
                SizeSection.createFiles(tableWidth);
                SizeSection.createCompare(tableWidth);
            endGroup();

        endGroup();

    SITE.endSection();

};

// GROUP: The files in a table
SizeSection.createFiles = function (width) {

    const L = SITE.L;
    const T = SITE.T;
    const files = CONFIG.pageFiles.slice().sort(function (a, b) { return b.gzipBytes - a.gzipBytes; });
    const biggest = files[0].gzipBytes;
    const totalRaw = files.reduce(function (sum, file) { return sum + file.bytes; }, 0);
    const totalGzip = files.reduce(function (sum, file) { return sum + file.gzipBytes; }, 0);
    const VALUE_WIDTH = L.mobile ? 58 : 66;
    const CELL_GAPS = 16; // the two gaps of a cell: bar, free room, value

    const gzipCell = function (bytes, isTotal) {
        return function (cellWidth) {
            const barRoom = cellWidth - VALUE_WIDTH - CELL_GAPS;
            if (!isTotal) PARTS.bar(barRoom * bytes / biggest);
            SITE.spacer();
            Label({ text: TEXTS.kilobytes(bytes), width: VALUE_WIDTH, fontSize: L.mobile ? 13 : 14, bold: isTotal ? 1 : 0, textColor: SITE.TEXT, shrink: 0, css: { textAlign: "right", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } });
        };
    };

    // WHY only the name on a phone: comp/components.min.js does not fit on one line there
    const rows = files.map(function (file) {
        const name = L.mobile ? file.path.split("/").pop() : file.path.slice(1);
        return [name, TEXTS.kilobytes(file.bytes), gzipCell(file.gzipBytes, 0)];
    });
    rows.push([T.sizeTotal, TEXTS.kilobytes(totalRaw), gzipCell(totalGzip, 1)]);

    PARTS.table({
        width: width,
        columns: [
            { title: T.sizeColumns[0], share: L.mobile ? 0.44 : 0.4, mono: 1 },
            { title: T.sizeColumns[1], share: L.mobile ? 0.2 : 0.15, align: "right" },
            { title: T.sizeColumns[2], share: L.mobile ? 0.36 : 0.45 },
        ],
        rows: rows,
        rowHeight: L.mobile ? 42 : 44,
        padding: L.mobile ? 8 : 14,
        lastIsTotal: 1,
    });

};

// GROUP: The whole page beside one font
SizeSection.createCompare = function (width) {

    const L = SITE.L;
    const T = SITE.T;
    const PAGE_KB = parseInt(CONFIG.pageSize);
    const FONT_KB = parseInt(CONFIG.fontSize);
    const padding = L.mobile ? 18 : 22;
    const barRoom = width - padding * 2 - 2;

    const addBar = function (title, valueText, share, color) {
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 6 });
            HGroup({ width: "100%", height: "auto", align: "left center" });
                SITE.label(title, { fontSize: 14, textColor: SITE.TEXT_SOFT });
                SITE.spacer();
                SITE.label(valueText, { fontSize: 14, textColor: SITE.INK, bold: 1 });
            endGroup();
            PARTS.bar(barRoom * share, color);
        endGroup();
    };

    SITE.startCard({ width: width, gap: 12, padding: padding, hover: 0 });

        SITE.h3(T.sizeCompareTitle);
        addBar(T.sizeComparePage, CONFIG.pageSize, PAGE_KB / FONT_KB, SITE.MARK);
        addBar(T.sizeCompareFont, CONFIG.fontSize, 1, "#B8BCB6");
        SITE.text(TEXTS.fill(T.sizeCompareNote), "100%", 0, 14);

    SITE.endCard();

};
