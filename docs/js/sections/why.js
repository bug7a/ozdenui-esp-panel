/* Bismillah */

/*

OzdenUI ESP Panel Website - Why - v26.11 (2026-11-05)

What makes the panel different: six cards.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const WhySection = function () {

    const L = SITE.L;
    const T = SITE.T;

    SITE.startSection({ key: "why" });

        SITE.sectionIntro(T.whyEyebrow, T.whyTitle);

        SITE.startGrid();

            T.why.forEach(function (item) {
                SITE.startCard({ width: L.columns(3), gap: 12 });
                    SITE.iconBadge(item.icon);
                    SITE.h3(item.title);
                    SITE.text(TEXTS.fill(item.text), "100%", 0, 15);
                SITE.endCard();
            });

        SITE.endGrid();

    SITE.endSection();

};
