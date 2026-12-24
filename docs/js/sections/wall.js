/* Bismillah */

/*

OzdenUI ESP Panel Website - On the wall - v26.11 (2026-11-05)

What a board needs after the first day: an update with no cable, a password, and coming back by itself.
NOTE: the update is a feature of the first release (../plan.md); the password and coming back are in the sketch.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const WallSection = function () {

    const L = SITE.L;
    const T = SITE.T;

    const strip = SITE.startSection({ key: "wall", dark: 1 });
    strip.css = { backgroundImage: SITE.traceBackground() };

        SITE.sectionIntro(T.wallEyebrow, T.wallTitle, T.wallLead, 1);

        SITE.startGrid();
            T.wall.forEach(function (item) {
                SITE.startCard({ width: L.columns(3), gap: 12, dark: 1 });
                    SITE.iconBadge(item.icon, 1);
                    SITE.h3(item.title, 1);
                    SITE.text(item.text, "100%", 1, 15);
                SITE.endCard();
            });
        SITE.endGrid();

    SITE.endSection();

};
