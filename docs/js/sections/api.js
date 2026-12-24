/* Bismillah */

/*

OzdenUI ESP Panel Website - API - v26.11 (2026-11-05)

The requests of the board and the keys of its answer (ozdenui-esp-panel/readme.md), with an answer and two curl lines.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const ApiSection = function () {

    const L = SITE.L;
    const T = SITE.T;
    const columnWidth = L.stacked ? L.content : L.columns(2);

    SITE.startSection({ key: "api", color: SITE.BG_SOFT });

        SITE.sectionIntro(T.apiEyebrow, T.apiTitle, T.apiLead);

        // GROUP: The requests and the curl lines on the left, an answer on the right
        HGroup({ width: "100%", height: "auto", align: "center top", gap: L.gap, wrap: 1, clipContent: 0 });

            VGroup({ width: columnWidth, height: "auto", align: "left top", gap: L.gap, shrink: 0, clipContent: 0 });

                PARTS.table({
                    width: columnWidth,
                    columns: [
                        { title: T.apiRoutesColumns[0], share: 0.46, mono: 1 },
                        { title: T.apiRoutesColumns[1], share: 0.54 },
                    ],
                    rows: T.apiRoutes,
                });

                SITE.codePanel({ title: "terminal", code: SAMPLES.curl, language: "text", width: columnWidth });

            endGroup();

            SITE.codePanel({ title: "GET /api/state", code: SAMPLES.state, language: "json", width: columnWidth });

        endGroup();

        ApiSection.createKeys(L);

        SITE.text(T.apiNote, Math.min(760, L.content), 0, 14);
        that.css = { textAlign: "center", alignSelf: "center" };

    SITE.endSection();

};

// GROUP: The keys of the answer (two tables side by side on a wide screen)
ApiSection.createKeys = function (L) {

    const T = SITE.T;
    const isTwoTables = !L.stacked;
    const half = Math.ceil(T.apiKeys.length / 2);
    const lists = isTwoTables ? [T.apiKeys.slice(0, half), T.apiKeys.slice(half)] : [T.apiKeys];
    const width = isTwoTables ? L.columns(2) : L.content;

    HGroup({ width: "100%", height: "auto", align: "center top", gap: L.gap, wrap: 1, clipContent: 0, css: { marginTop: (L.mobile ? 6 : 14) + "px" } });

        lists.forEach(function (rows) {
            PARTS.table({
                width: width,
                columns: [
                    { title: T.apiKeysColumns[0], share: 0.34, mono: 1 },
                    { title: T.apiKeysColumns[1], share: 0.66 },
                ],
                rows: rows,
            });
        });

    endGroup();

};
