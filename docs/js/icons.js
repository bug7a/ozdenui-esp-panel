/* Bismillah */

/*

OzdenUI ESP Panel Website - Icons - v26.11 (2026-11-05)

The icons of the cards and of the states, in the two styles of 02-comp-examples/smart-button-alternatif.htm (the style
the user keeps for new icons, bugra-rules.md):
- Two-tone (a thing): a big light shape and strong details on it; a part that comes out of the shape is written first.
- Circle mark (a state): a full circle and one white mark.
Both: a 24 x 24 grid, flat colors, round line ends, nothing thinner than 1.6; the colors are placeholders in the text.

USAGE:
that.load(ICONS.twoTone("chip", ICONS.ON_LIGHT.light, ICONS.ON_LIGHT.strong));
that.load(ICONS.circle("check", "#3F9A6C", "white"));

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const ICONS = {};

// The two colors of a two-tone icon, on each ground
ICONS.ON_LIGHT = { light: "#A9DDE1", strong: "#1B6C74" };
ICONS.ON_DARK = { light: "#2C5A5E", strong: "#A5E3E8" };

ICONS.LINE = 'fill="none" stroke="STRONG" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

ICONS.TWO_TONE = {
    // No package to install: a box with a cross
    box: '<rect x="3.5" y="8" width="17" height="13.5" rx="2.5" fill="LIGHT"/><rect x="2.5" y="3.5" width="19" height="6.5" rx="2" fill="LIGHT"/><path d="M9.8 12.4l4.4 4.6M14.2 12.4l-4.4 4.6" ' + ICONS.LINE + '/>',
    // No cloud: a cloud, crossed out
    cloudOff: '<path d="M6.8 20a4.8 4.8 0 0 1-.6-9.56A5.8 5.8 0 0 1 17.3 12a4 4 0 0 1 .2 8z" fill="LIGHT"/><path d="M5.5 3.5l13 18" ' + ICONS.LINE + '/>',
    graph: '<rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="LIGHT"/><path d="M6.5 15l3.5-3.8 2.8 2.6L17.5 8.6" ' + ICONS.LINE + '/>',
    chip: '<path d="M8.5 2.5v3M12 2.5v3M15.5 2.5v3M8.5 18.5v3M12 18.5v3M15.5 18.5v3M2.5 8.5h3M2.5 12h3M2.5 15.5h3M18.5 8.5h3M18.5 12h3M18.5 15.5h3" ' + ICONS.LINE + '/><rect x="4.5" y="4.5" width="15" height="15" rx="3" fill="LIGHT"/><rect x="9" y="9" width="6" height="6" rx="1.4" fill="STRONG"/>',
    phone: '<rect x="5.5" y="1.5" width="13" height="21" rx="3.5" fill="LIGHT"/><path d="M10.4 5h3.2" ' + ICONS.LINE + '/><circle cx="12" cy="18.4" r="1.7" fill="STRONG"/>',
    play: '<circle cx="12" cy="12" r="10.5" fill="LIGHT"/><path d="M9.8 7.8v8.4l6.6-4.2z" fill="STRONG" stroke="STRONG" stroke-width="1.6" stroke-linejoin="round"/>',
    wifi: '<circle cx="12" cy="12" r="10.5" fill="LIGHT"/><path d="M6.2 10.4a8.4 8.4 0 0 1 11.6 0M8.9 13.4a4.5 4.5 0 0 1 6.2 0" ' + ICONS.LINE + '/><circle cx="12" cy="16.6" r="1.7" fill="STRONG"/>',
    upload: '<circle cx="12" cy="12" r="10.5" fill="LIGHT"/><path d="M12 17V8M8 11.6l4-4 4 4" ' + ICONS.LINE + '/>',
    lock: '<path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="STRONG" stroke-width="2.2"/><rect x="3.5" y="10" width="17" height="12" rx="3" fill="LIGHT"/><circle cx="12" cy="15" r="1.9" fill="STRONG"/><path d="M12 15.5v3" ' + ICONS.LINE + '/>',
    // It comes back by itself: an arrow around the circle
    refresh: '<circle cx="12" cy="12" r="10.5" fill="LIGHT"/><path d="M17 12a5 5 0 1 1-1.5-3.6L17 10M17 6.4V10h-3.6" ' + ICONS.LINE + '/>',
    // Installed from the browser: a window with an arrow that comes down
    browser: '<rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="LIGHT"/><path d="M2.5 8.5h19" ' + ICONS.LINE + '/><path d="M12 11v6M9.2 14.4L12 17l2.8-2.6" ' + ICONS.LINE + '/>',
    code: '<rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="LIGHT"/><path d="M9.2 8.5L5.8 12l3.4 3.5M14.8 8.5l3.4 3.5-3.4 3.5" ' + ICONS.LINE + '/>',
    terminal: '<rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="LIGHT"/><path d="M6.5 8.5l3.5 3.5-3.5 3.5M12.5 16h5" ' + ICONS.LINE + '/>',
};

ICONS.MARKS = {
    check: '<path d="M7.6 12.4l3 3 5.8-6.4" fill="none" stroke="MARK" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    minus: '<path d="M8 12h8" stroke="MARK" stroke-width="2.4" stroke-linecap="round"/>',
    arrow: '<path d="M6.8 12h10M12.8 8l4 4-4 4" fill="none" stroke="MARK" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
};

ICONS.address = function (body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + body + "</svg>");
};

ICONS.twoTone = function (name, lightColor, strongColor) {
    return ICONS.address(ICONS.TWO_TONE[name].split("LIGHT").join(lightColor).split("STRONG").join(strongColor));
};

ICONS.circle = function (mark, circleColor, markColor) {
    return ICONS.address('<circle cx="12" cy="12" r="11" fill="' + circleColor + '"/>' + ICONS.MARKS[mark].split("MARK").join(markColor));
};
