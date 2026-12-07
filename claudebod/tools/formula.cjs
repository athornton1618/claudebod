#!/usr/bin/env node
/* The Navy formula in the Body fat section is typeset ahead of time with KaTeX, so the page runs no maths script.
   This prints the markup that sits in deploy/claudebod/index.html inside <figure class="formula">: the formula on
   ONE line, the same line for a phone and for a desk. It fits a phone at a readable size because it is short, not
   because it is small: the three readings are W, N and H (roman capitals, which the roman face already has), and
   the board lists waist, neck and height under it with his numbers. The letters carry the class `v`, so the
   stylesheet can chalk them in the colour of those numbers. No left-hand side: the answer under it starts with "=".
   KaTeX is not kept in the repo: fetch it once and point this at it.

       npm pack katex && tar -xzf katex-*.tgz            (anywhere outside the repo)
       node claudebod/tools/formula.cjs path/to/package/dist/katex.js

   The page carries only the rules of katex.css this markup uses ("the formula" in claudebod.css) and one face,
   fonts/katex-main.woff2. A formula that needs italics, fractions or big brackets needs more of both.
   The line is 19.4 em of that face wide; the stylesheet sizes the type from that number (`--tex-w`, with a hair to
   spare), so measure again if the formula changes. Made with KaTeX 0.19.1. */
const katex = require(require("path").resolve(process.argv[2] || "katex"));
const v = (letter) => String.raw`\htmlClass{v}{\mathrm{${letter}}}`;
const line = String.raw`86.010\log_{10}(${v("W")}-${v("N")})-70.041\log_{10}${v("H")}+36.76`;
const html = katex.renderToString(line, { displayMode: true, output: "htmlAndMathml", throwOnError: true, trust: true, strict: false });
// read aloud, the letters are words again: the label below replaces the markup for a screen reader
const said = "Body fat percent = 86.010 × log10(waist − neck) − 70.041 × log10(height) + 36.76";
process.stdout.write('<div class="tex" role="math" aria-label="' + said + '">' + html + "</div>\n");
