/* Bismillah */

/*

OzdenUI ESP Panel Website - Questions - v26.11 (2026-11-05; from the site of basic.js for Tauri)

Short questions and answers, in two columns of cards (one on a phone).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const FaqSection = function () {

    const L = SITE.L;
    const T = SITE.T;

    SITE.startSection({ key: "faq" });

        SITE.sectionIntro(T.faqEyebrow, T.faqTitle);

        SITE.startGrid();
            T.faq.forEach(function (item) {
                SITE.startCard({ width: L.columns(2), gap: 10, hover: 0 });
                    HGroup({ width: "100%", height: "auto", align: "left top", gap: 12 });
                        SITE.icon("help", SITE.ACCENT_TEXT, 20, 2);
                        that.css = { marginTop: "2px" };
                        SITE.h3(item.q, 0, "auto");
                        that.css = { flex: "1 1 0", minWidth: "0" };
                    endGroup();
                    SITE.text(TEXTS.fill(item.a), "100%", 0, 15);
                SITE.endCard();
            });
        SITE.endGrid();

    SITE.endSection();

};
