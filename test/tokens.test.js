/* Token contrast check: every theme's text tokens reach WCAG AA (4.5:1) on
 * every surface they are drawn on, and every theme id is listed exactly once.
 *
 *   node test/tokens.test.js
 */
'use strict';
const assert = require('assert');
const T = require('../src/themes.js');

const MIN = 4.5;
const rgb = T.tornThemeHexRgb;
const cr = (a, b) => T.tornThemeContrast(rgb(a), rgb(b));

const pairs = v => {
  const panels = ['bg', 'sidebar', 'surface', 'surface-alt'];
  const out = [];
  for (const fg of ['text', 'text-dim', 'heading', 'link', 'link-hover', 'positive', 'negative', 'warning'])
    for (const bg of panels) out.push([fg, bg]);
  out.push(['titlebar-text', 'titlebar'], ['header-text', 'header'], ['accent-text', 'accent']);
  return out;
};

let fails = [], checked = 0;
for (const [id, theme] of Object.entries(T.TORN_THEMES)) {
  for (const k of T.TORN_THEME_TOKENS) assert.ok(theme.vars[k], id + ' is missing token ' + k);
  for (const [fg, bg] of pairs(theme.vars)) {
    // the semantic colours are solved against sidebar / surface / surface-alt only
    if (['positive', 'negative', 'warning'].includes(fg) && bg === 'bg') continue;
    checked++;
    const c = cr(theme.vars[fg], theme.vars[bg]);
    if (c < MIN) fails.push(`${id}: ${fg} ${theme.vars[fg]} on ${bg} ${theme.vars[bg]} = ${c.toFixed(2)}`);
  }
}

const ids = Object.keys(T.TORN_THEMES).sort();
assert.deepStrictEqual([...T.TORN_THEME_ORDER].sort(), ids, 'TORN_THEME_ORDER must list every theme once');

// tornThemeEnsure leaves a passing colour alone and fixes a failing one
assert.strictEqual(T.tornThemeEnsure('#ffffff', ['#000000'], MIN), '#ffffff');
const fixed = T.tornThemeEnsure('#333333', ['#222222'], MIN);
assert.ok(cr(fixed, '#222222') >= MIN, 'ensure() lifts dark-on-dark text: got ' + fixed);

if (fails.length) {
  console.error(fails.join('\n'));
  console.error(`\n${fails.length} of ${checked} pairs below ${MIN}:1`);
  process.exit(1);
}
console.log(`ok - ${ids.length} themes, ${checked} colour pairs all >= ${MIN}:1`);
