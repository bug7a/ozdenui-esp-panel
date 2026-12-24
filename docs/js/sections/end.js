/* Bismillah */

/*

OzdenUI ESP Panel Website - The last word - v26.11 (2026-11-05)

A short line and the two buttons of the top, before the footer.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const EndSection = function (params = {}) {

    mergeIntoIfMissing(params, { onNavClick: function (key) { } });

    const L = SITE.L;
    const T = SITE.T;

    const strip = SITE.startSection({ key: "end", dark: 1, align: "center top", gap: 14, padY: L.mobile ? 56 : 88 });
    strip.css = { backgroundImage: "radial-gradient(ellipse 45% 60% at 50% 50%, rgba(90, 176, 255, 0.14), rgba(90, 176, 255, 0) 70%), " + SITE.traceBackground() };

        SITE.h2(T.endTitle, 1, 1);
        SITE.lead(T.endLead, Math.min(620, L.content), 1, 1);

        HGroup({ width: "auto", height: "auto", align: "center center", gap: 12, wrap: 1, clipContent: 0, css: { marginTop: "10px", maxWidth: "100%" } });
            SITE.button({ text: T.heroSecondary, icon: "usb", kind: "primary", onClick: function () { params.onNavClick("install"); } });
            SITE.button({ text: T.heroPrimary, icon: "play", kind: "ghost-dark", onClick: function () { params.onNavClick("demo"); } });
        endGroup();

    SITE.endSection();

};
