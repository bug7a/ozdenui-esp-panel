/* Bismillah */

/*

OzdenUI ESP Panel Website - Footer - v26.11 (2026-11-05; from the site of basic.js for Tauri)

The dark end of the page: the logo, one line about the project, the links and the license.
GitHub is shown only when it exists (CONFIG.githubURL).

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const FooterSection = function () {

    const L = SITE.L;
    const T = SITE.T;

    const strip = SITE.startSection({ key: "footer", dark: 1, gap: 0, padY: L.mobile ? 44 : 64 });
    strip.css = { borderTop: "1px solid " + SITE.ON_DARK_LINE };

        // GROUP: The logo, the words and the links
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 16, wrap: 1 });

            FooterSection.brand();

            SITE.text(TEXTS.fill(T.footerText) + " " + T.footerMade, "auto", 1, 13);
            that.elem.style.flex = "1 1 280px";

            // GROUP: The links
            HGroup({ width: "auto", height: "auto", align: "left center", gap: 18, wrap: 1 });
            that.elem.style.maxWidth = "100%"; // WHY: on a phone the links go on to a second line (they left the screen)
                FooterSection.links().forEach(function (item) {
                    FooterSection.link(item.text, item.url, 14);
                });
            endGroup();

        endGroup();

        // GROUP: The copyright and the author
        HGroup({ width: "auto", height: "auto", align: "left center", gap: 4 });
        that.elem.style.marginTop = "18px";
            SITE.label("© 2026", { fontSize: 12, textColor: SITE.ON_DARK_FAINT });
            const author = FooterSection.link("Bugra Ozden", CONFIG.authorURL, 12);
            author.elem.style.textDecoration = "underline";
        endGroup();

    SITE.endSection();

};

// GROUP: The logo of OzdenUI ESP PANEL
FooterSection.brand = function () {

    const brand = HGroup({ width: "auto", height: "auto", align: "left center", gap: 10 });

        SITE.logo(46);

    endGroup();

    return brand;

};

// The links: the ones that do not exist yet are left out
FooterSection.links = function () {

    const T = SITE.T;
    const links = [
        { text: T.navBasicJs, url: CONFIG.basicjsURL },
        { text: T.navHandbook, url: CONFIG.handbookURL },
        { text: T.navComponents, url: CONFIG.componentsURL },
        { text: "Arduino IDE", url: CONFIG.arduinoIdeURL },
    ];

    if (CONFIG.githubURL) links.push({ text: "GitHub", url: CONFIG.githubURL });

    return links;

};

// LABEL: A link on the dark ground (it opens in a new tab)
FooterSection.link = function (text, url, fontSize) {

    const link = SITE.label(text, { fontSize: fontSize, textColor: SITE.ON_DARK_SOFT });
    link.role = "link";
    link.tabIndex = 0;
    link.elem.style.cursor = "pointer";

    const open = function () { window.open(url, "_blank", "noopener"); };

    link.on("mouseenter", function () { link.textColor = "#FFFFFF"; });
    link.on("mouseleave", function () { link.textColor = SITE.ON_DARK_SOFT; });
    link.on("click", open);
    link.on("keydown", function (self, event) {
        if (event.key == "Enter") open();
    });

    return link;

};
