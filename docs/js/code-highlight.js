/* Bismillah */

/*

basic.js Website - Code Highlight - v26.09 (copy of index/code-highlight.js (repo root), plus CSS)
OzdenUI ESP Panel Website (2026-11-05): a copy of the Tauri site's, with only what this page shows: JavaScript ("js",
"json"), C++ ("cpp": CodeHighlight.cpp), the settings files ("toml", "ini", "yaml": CodeHighlight.settings) and plain
text ("text": a terminal command, no colors).

- Kod panelinin küçük, bağımlılıksız sözdizimi renklendiricisi.
- A small, dependency-free syntax highlighter for the code panel.

USAGE:
CodeHighlight.injectCss();
elem.innerHTML = CodeHighlight.highlight(text, "cpp"); // "js", "json", "cpp", "toml", "ini", "yaml", "text"

NOTE: Tam bir ayrıştırıcı değildir; renklendirme amaçlıdır. Hatalı bir belirteç en fazla o satırı etkiler.

Developer: Bugra Ozden
Email: bugra.ozden@gmail.com

*/

"use strict";

const CodeHighlight = {};

// *** TOKEN COLORS: (GitHub dark renkleri)
CodeHighlight.COLORS = {
    c: "#8B949E",   // comment
    k: "#FF7B72",   // keyword
    s: "#A5D6FF",   // string
    r: "#A5D6FF",   // regex
    n: "#79C0FF",   // number
    l: "#79C0FF",   // literal (true, null...), CONSTANT
    t: "#FFA657",   // Type / Component (PascalCase)
    f: "#D2A8FF",   // function call
    b: "#7EE787",   // basic.js name (page, that, Box, Label...)
    tag: "#7EE787", // html tag
    at: "#79C0FF",  // html attribute
    av: "#A5D6FF",  // html attribute value
    dt: "#8B949E",  // <!DOCTYPE>
    d: "#D2A8FF",   // a line of the preprocessor (#include, #define)
};

CodeHighlight.JS_KEYWORDS = new Set(("break case catch class const continue debugger default delete do else export extends finally for "
    + "from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await").split(" "));

CodeHighlight.JS_LITERALS = new Set("true false null undefined NaN Infinity".split(" "));

CodeHighlight.BASIC_NAMES = new Set(("page that prevThat basic Box Label Button Input Icon HGroup VGroup AutoLayout startBox endBox "
    + "startFlexBox endFlexBox endGroup startObject endObject startExtendedObject endExtendedObject mergeIntoIfMissing createIn "
    + "setDefaultContainerBox println Black White Alpha random waitAndRun setLoopTimer withPageZoom makeBasicObject").split(" "));

// WHY: Bu işaretlerden (veya bu kelimelerden) sonra gelen "/" bölme değil, düzenli ifadedir (regex).
CodeHighlight.REGEX_BEFORE = new Set("( , = : [ ! & | ? { } ; + - * % < > ~ ^".split(" "));
CodeHighlight.REGEX_AFTER_WORDS = new Set("return typeof case else in of new delete void throw yield await".split(" "));

CodeHighlight.RE = {
    blockComment: /\/\*[\s\S]*?(?:\*\/|$)/y,
    lineComment: /\/\/[^\n]*/y,
    string: /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\[\s\S]|[^`\\])*`?/y,
    regex: /\/(?![*\/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^\/\\\n\[])+\/[dgimsuy]*/y,
    number: /(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)(?![\w$])/y,
    ident: /[A-Za-z_$][\w$]*/y,
    space: /\s+/y,
};

CodeHighlight.escape = function (text) {
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
};

CodeHighlight.span = function (type, text) {
    return '<span class="bjs-' + type + '">' + CodeHighlight.escape(text) + '</span>';
};

CodeHighlight.highlight = function (text, language) {
    if (language == "cpp") return CodeHighlight.cpp(text);
    if (language == "toml" || language == "ini" || language == "yaml") return CodeHighlight.settings(text);
    if (language == "text") return CodeHighlight.escape(text); // a terminal command: no colors
    return CodeHighlight.js(text);
};

// *** JAVASCRIPT:
CodeHighlight.js = function (code) {

    const RE = CodeHighlight.RE;
    const span = CodeHighlight.span;
    const length = code.length;
    let out = "";
    let index = 0;
    let previous = ""; // Son anlamlı belirteç (boşluk ve yorum hariç)

    const readAt = function (regex) {
        regex.lastIndex = index;
        const match = regex.exec(code);
        return (match && match[0].length) ? match[0] : null;
    };

    // Kelimeden sonraki ilk boşluk olmayan karakter.
    const nextChar = function (from) {
        let i = from;
        while (i < length && (code[i] == " " || code[i] == "\t")) i++;
        return code[i] || "";
    };

    const regexAllowed = function () {
        return previous === "" || CodeHighlight.REGEX_BEFORE.has(previous) || CodeHighlight.REGEX_AFTER_WORDS.has(previous);
    };

    while (index < length) {

        let token = null;
        const char = code[index];

        if (char == "/" && (token = readAt(RE.blockComment))) {
            out += span("c", token);
        } else if (char == "/" && (token = readAt(RE.lineComment))) {
            out += span("c", token);
        } else if ((char == '"' || char == "'" || char == "`") && (token = readAt(RE.string))) {
            out += span("s", token);
            previous = "str";
        } else if (char == "/" && regexAllowed() && (token = readAt(RE.regex))) {
            out += span("r", token);
            previous = "regex";
        } else if (char >= "0" && char <= "9" && (token = readAt(RE.number))) {
            out += span("n", token);
            previous = "num";
        } else if ((token = readAt(RE.ident))) {
            const after = nextChar(index + token.length);
            let type = "";
            if (previous == ".") type = (after == "(") ? "f" : "";
            else if (CodeHighlight.JS_KEYWORDS.has(token)) type = "k";
            else if (CodeHighlight.JS_LITERALS.has(token)) type = "l";
            else if (CodeHighlight.BASIC_NAMES.has(token)) type = "b";
            else if (/^[A-Z][A-Z0-9_]+$/.test(token)) type = "l";
            else if (/^[A-Z]/.test(token)) type = "t";
            else if (after == "(") type = "f";
            out += (type) ? span(type, token) : token;
            previous = token;
        } else if ((token = readAt(RE.space))) {
            out += token;
        } else {
            token = char;
            out += CodeHighlight.escape(token);
            previous = token;
        }

        index += token.length;

    }

    return out;

};

// *** C++ (2026-11-05, the site of the ESP32 panel): the same scanner, the rules of an Arduino sketch.

CodeHighlight.CPP_KEYWORDS = new Set(("auto bool break case char class const continue delete do double else enum extern float for if "
    + "inline int long namespace new return short signed sizeof static struct switch template typedef unsigned using void volatile while").split(" "));

CodeHighlight.CPP_LITERALS = new Set("true false nullptr NULL HIGH LOW INPUT OUTPUT INPUT_PULLUP".split(" "));

CodeHighlight.CPP_RE = {
    blockComment: /\/\*[\s\S]*?(?:\*\/|$)/y,
    lineComment: /\/\/[^\n]*/y,
    preprocessor: /#[a-z]+[^\n]*/y,
    string: /"(?:\\.|[^"\\\n])*"?/y,
    letter: /'(?:\\.|[^'\\\n])'/y,
    number: /(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?[fFuUlL]*)(?![\w])/y,
    ident: /[A-Za-z_]\w*/y,
    space: /\s+/y,
};

CodeHighlight.cpp = function (code) {

    const RE = CodeHighlight.CPP_RE;
    const span = CodeHighlight.span;
    const length = code.length;
    let out = "";
    let index = 0;

    const readAt = function (regex) {
        regex.lastIndex = index;
        const match = regex.exec(code);
        return (match && match[0].length) ? match[0] : null;
    };

    const identType = function (token, after) {
        if (CodeHighlight.CPP_KEYWORDS.has(token)) return "k";
        if (CodeHighlight.CPP_LITERALS.has(token)) return "l";
        if (/^[A-Z][A-Z0-9_]+$/.test(token)) return "l";
        if (/^[A-Z]/.test(token)) return "t";
        if (after == "(") return "f";
        return "";
    };

    while (index < length) {

        let token = null;
        const char = code[index];

        if (char == "/" && (token = readAt(RE.blockComment) || readAt(RE.lineComment))) {
            out += span("c", token);
        } else if (char == "#" && (token = readAt(RE.preprocessor))) {
            out += span("d", token);
        } else if (char == '"' && (token = readAt(RE.string))) {
            out += span("s", token);
        } else if (char == "'" && (token = readAt(RE.letter))) {
            out += span("s", token);
        } else if (/[0-9]/.test(char) && (token = readAt(RE.number))) {
            out += span("n", token);
        } else if ((token = readAt(RE.ident))) {
            const type = identType(token, code[index + token.length] || "");
            out += (type) ? span(type, token) : token;
        } else if ((token = readAt(RE.space))) {
            out += token;
        } else {
            token = char;
            out += CodeHighlight.escape(token);
        }

        index += token.length;

    }

    return out;

};

// *** SETTINGS FILES (TOML, YAML): a comment, a [section], a key before = or :, a string, a number. Line by line.
CodeHighlight.settings = function (code) {

    const span = CodeHighlight.span;
    const escape = CodeHighlight.escape;

    const valueHtml = function (value) {
        return value.replace(/("(?:\\.|[^"\\])*"|'[^']*')|(\b\d[\d.]*\b)|([^"'\d]+|.)/g, function (all, string, number, other) {
            if (string) return span("s", string);
            if (number) return span("n", number);
            return escape(other);
        });
    };

    return String(code).split("\n").map(function (line) {
        const comment = /^(\s*)(#.*)$/.exec(line);
        if (comment) return comment[1] + span("c", comment[2]);
        const section = /^(\s*)(\[[^\]]*\])\s*$/.exec(line);
        if (section) return section[1] + span("t", section[2]);
        const pair = /^(\s*-?\s*)([\w.-]+)(\s*[=:])(.*)$/.exec(line);
        if (pair) return escape(pair[1]) + span("at", pair[2]) + escape(pair[3]) + valueHtml(pair[4]);
        return valueHtml(line);
    }).join("\n");

};

// *** CSS:
// WHY: Belirteç renkleri satır içi stil ile de verilebilirdi, ama binlerce satırda sınıf adı çok daha kısa.
CodeHighlight.injectCss = function () {

    if (document.getElementById("bjs-code-css")) return;

    let css = "";
    for (let type in CodeHighlight.COLORS) {
        css += ".bjs-" + type + "{color:" + CodeHighlight.COLORS[type] + ";}";
    }
    css += ".bjs-c{font-style:italic;}";

    const style = document.createElement("style");
    style.id = "bjs-code-css";
    style.textContent = css;
    document.head.appendChild(style);

};
