/* Bismillah */

/*

OzdenUI ESP Panel Website - Boards - v26.11 (2026-11-05)

What the page shows on each chip: the #if lines of the sketch (HAS_TEMPERATURE, HAS_TOUCH) as a table.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const BoardsSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const tableWidth = Math.min(860, L.content);

    SITE.startSection({ key: "boards", align: "center top" });

        SITE.sectionIntro(T.boardsEyebrow, T.boardsTitle, T.boardsLead);

        PARTS.table({
            width: tableWidth,
            columns: [
                { title: T.boardsColumns[0], share: L.mobile ? 0.4 : 0.46 },
                { title: T.boardsColumns[1], share: L.mobile ? 0.2 : 0.18 },
                { title: T.boardsColumns[2], share: L.mobile ? 0.21 : 0.16 },
                { title: T.boardsColumns[3], share: L.mobile ? 0.19 : 0.2, align: "right" },
            ],
            rows: T.boardsRows.map(BoardsSection.rowOf),
            rowHeight: 60,
            padding: L.mobile ? 8 : 16,
        });

        SITE.text(T.boardsNote, Math.min(760, L.content), 0, 14);
        that.css = { textAlign: "center" };

    SITE.endSection();

};

// The cells of a chip: its name with its boards, its two sensors, the range of its analog input
BoardsSection.rowOf = function (row) {
    return [
        function () { BoardsSection.chipCell(row); },
        function () { BoardsSection.stateCell(row.temperature); },
        function () { BoardsSection.stateCell(row.touch); },
        BoardsSection.analogText(row),
    ];
};

BoardsSection.analogText = function (row) {
    return SITE.L.mobile ? row.analog.split(" ... ")[1] : row.analog;
};

BoardsSection.chipCell = function (row) {
    VGroup({ width: "100%", height: "auto", align: "left top", gap: 1, css: { minWidth: "0px" } });
        Label({ text: row.chip, fontSize: 15, bold: 1, textColor: SITE.INK });
        Label({ text: row.boards, width: "100%", fontSize: 12, textColor: SITE.TEXT_SOFT, css: { whiteSpace: "normal", lineHeight: "1.35" } });
    endGroup();
};

// ICON: A check, or a gray line. WHY aria: it must not be only a color for a screen reader either
BoardsSection.stateCell = function (hasIt) {
    const T = SITE.T;
    SITE.circleMark(hasIt ? "check" : "minus", hasIt ? SITE.GOOD : "#C4C7C2", 20);
    that.role = "img";
    that.aria = { label: hasIt ? T.boardsYes : T.boardsNo };
};
