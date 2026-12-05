#!/usr/bin/env node
/* The Navy formula in the Body fat section is typeset ahead of time with KaTeX, so the page runs no maths script.
   This prints the markup that sits in deploy/claudebod/index.html inside <figure class="formula">: the formula
   twice, because one setting does not suit both a desk and a phone. `tex-wide` is two lines; `tex-narrow` is four
   short ones, so that a phone can show it at a readable size (the stylesheet shows one or the other at 600 px).
   KaTeX is not kept in the repo: fetch it once and point this at it.

       npm pack katex && tar -xzf katex-*.tgz            (anywhere outside the repo)
       node claudebod/tools/formula.cjs path/to/package/dist/katex.js

   The page carries only the rules of katex.css this markup uses ("the formula" in claudebod.css) and one face,
   fonts/katex-main.woff2. A formula that needs italics, fractions or big brackets needs more of both.
   Made with KaTeX 0.19.1. */
const katex = require(require("path").resolve(process.argv[2] || "katex"));
const wide = String.raw`\begin{aligned}
\text{body fat}\ \% ={}& 86.010\,\log_{10}(\text{waist}-\text{neck})\\
&-70.041\,\log_{10}(\text{height})+36.76
\end{aligned}`;
const narrow = String.raw`\begin{aligned}
&\text{body fat}\ \% =\\
&\quad\phantom{{}-{}}86.010\,\log_{10}(\text{waist}-\text{neck})\\
&\quad{}-70.041\,\log_{10}(\text{height})\\
&\quad{}+36.76
\end{aligned}`;
const render = (tex) => katex.renderToString(tex, { displayMode: true, output: "htmlAndMathml", throwOnError: true });
process.stdout.write('<div class="tex tex-wide">' + render(wide) + '</div>\n<div class="tex tex-narrow">' + render(narrow) + "</div>\n");
