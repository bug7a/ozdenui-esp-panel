/* Bismillah */

/*

OzdenUI ESP Panel Website - How it works - v26.11 (2026-11-05)

Three steps, then the routes of the sketch next to the question of the page (the real code, a little shorter).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const HowSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const columnWidth = L.stacked ? L.content : L.columns(2);

    SITE.startSection({ key: "how", color: SITE.BG_SOFT });

        SITE.sectionIntro(T.howEyebrow, T.howTitle, T.howLead);

        // GROUP: The steps
        SITE.startGrid();
            T.howSteps.forEach(function (step, index) {
                HowSection.step(index + 1, step.title, step.text, L.columns(3));
            });
        SITE.endGrid();

        // GROUP: The sketch and the page (one under the other on a phone and a tablet)
        HGroup({ width: "100%", height: "auto", align: "center top", gap: L.gap, wrap: 1, clipContent: 0, css: { marginTop: (L.mobile ? 12 : 22) + "px" } });

            SITE.codePanel({ title: "C++", note: "ozdenui-panel/", code: SAMPLES.routes, language: "cpp", width: columnWidth });
            SITE.codePanel({ title: "JavaScript", note: "web/", code: SAMPLES.poll, language: "js", width: columnWidth });

        endGroup();

    SITE.endSection();

};

// GROUP: A step: its number, its title and its text
HowSection.step = function (number, title, text, width) {

    VGroup({ width: width, height: "auto", align: "left top", gap: 10 });

        HowSection.number(number);
        SITE.h3(title);
        SITE.text(text, "100%", 0, 15);

    endGroup();

};

// LABEL: The number of a step in a circle
HowSection.number = function (number, size = 34) {

    Label({ text: String(number), width: size, height: size, fontSize: Math.round(size * 0.45), textColor: SITE.DARK, color: SITE.ACCENT, round: size / 2, bold: 1, shrink: 0, css: { display: "flex", alignItems: "center", justifyContent: "center" } });

    return that;

};
