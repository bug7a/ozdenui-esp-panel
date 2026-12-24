/* Bismillah */

/*

OzdenUI ESP Panel Website - Where it fits - v26.11 (2026-11-05; from the site of basic.js for Tauri)

An honest place for the project: what it is good for, and what other tools are better for.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const FitSection = function () {

    const L = SITE.L;
    const T = SITE.T;

    SITE.startSection({ key: "fit", color: SITE.BG_SOFT });

        SITE.sectionIntro(T.fitEyebrow, T.fitTitle);

        SITE.startGrid();
            FitSection.card(T.fitGoodTitle, T.fitGood, "check", SITE.GOOD);
            FitSection.card(T.fitOtherTitle, T.fitOther, "arrow", "#A9ABA6");
        SITE.endGrid();

        SITE.text(T.fitNote, Math.min(700, L.content), 0, 15);
        that.elem.style.textAlign = "center";
        that.elem.style.alignSelf = "center";
        that.elem.style.marginTop = (L.mobile ? 4 : 10) + "px";

    SITE.endSection();

};

// GROUP: A card with a title and a list (an icon before each line)
FitSection.card = function (title, lines, markName, markColor) {

    const L = SITE.L;
    const width = L.columns(2);
    const MARK_SIZE = 18;
    const MARK_TOP = 3; // (a line of 15 px text is about 25 px high)

    SITE.startCard({ width: width, gap: 14, hover: 0 });

        SITE.h3(title);

        lines.forEach(function (line) {
            HGroup({ width: "100%", height: "auto", align: "left top", gap: 10 });
                SITE.circleMark(markName, markColor, MARK_SIZE);
                that.css = { marginTop: MARK_TOP + "px" }; // WHY: in the middle of the first line of the text
                SITE.text(line, "auto", 0, 15);
                that.css = { flex: "1 1 0", minWidth: "0" };
            endGroup();
        });

    SITE.endCard();

};
