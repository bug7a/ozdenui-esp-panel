/* Bismillah */

/*

OzdenUI ESP Panel Website - Hero - v26.11 (2026-11-05)

The title of the page, its two buttons and the facts, on the traces of a circuit board. The demo comes right under it.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const HeroSection = function (params = {}) {

    mergeIntoIfMissing(params, { onNavClick: function (key) { } });

    const L = SITE.L;
    const T = SITE.T;

    const strip = SITE.startSection({ key: "top", color: "transparent", align: "center top", gap: L.mobile ? 18 : 22 });
    strip.css = {
        paddingTop: (L.headerH + (L.mobile ? 40 : 56)) + "px",
        paddingBottom: (L.mobile ? 36 : 44) + "px",
        // A light behind the title: the blue of the LED and the cyan of the page, faint
        backgroundImage: "radial-gradient(ellipse 50% 45% at 50% 0%, rgba(90, 176, 255, 0.2), rgba(90, 176, 255, 0) 70%),"
            + " radial-gradient(ellipse 40% 40% at 85% 25%, rgba(91, 186, 193, 0.1), rgba(91, 186, 193, 0) 70%)",
    };

        // GROUP: The pill of the version
        HGroup({ width: "auto", height: "auto", align: "left center", gap: 8, padding: [14, 7], color: "rgba(90, 176, 255, 0.12)", round: 100, border: 1, borderColor: "rgba(90, 176, 255, 0.34)" });

            HeroSection.createLed();
            SITE.label(TEXTS.fill(T.heroEyebrow), { fontSize: 13, textColor: "#BFE0FF" });

        endGroup();

        // LABEL: The title
        SITE.h1(T.heroTitle, 1, Math.min(1040, L.content));
        that.css = { textAlign: "center" };

        // LABEL: The lead
        SITE.lead(TEXTS.fill(T.heroLead), Math.min(760, L.content), 1, 1);

        // GROUP: The buttons
        HGroup({ width: "auto", height: "auto", align: "center center", gap: 12, wrap: 1, clipContent: 0, css: { marginTop: "6px", maxWidth: "100%" } });

            SITE.button({ text: T.heroPrimary, icon: "play", kind: "primary", onClick: function () { params.onNavClick("demo"); } });
            SITE.button({ text: T.heroSecondary, icon: "usb", kind: "ghost-dark", onClick: function () { params.onNavClick("install"); } });

        endGroup();

        // GROUP: The facts
        HGroup({ width: "100%", height: "auto", align: "center center", gap: L.mobile ? 10 : 22, wrap: 1 });

            T.heroFacts.forEach(function (fact) {
                HGroup({ width: "auto", height: "auto", align: "left center", gap: 7 });
                    SITE.circleMark("check", SITE.ACCENT_TEXT, 17);
                    SITE.label(TEXTS.fill(fact), { fontSize: 14, textColor: SITE.ON_DARK_SOFT });
                endGroup();
            });

        endGroup();

    SITE.endSection();

};

// BOX: A small blue LED that breathes (off with prefers-reduced-motion)
HeroSection.createLed = function () {
    Box({ width: 8, height: 8, round: 4, color: SITE.LED, shrink: 0, boxShadow: "0 0 8px 2px rgba(90, 176, 255, 0.8)" });
    that.elem.classList.add("bjs-breathe");
};
