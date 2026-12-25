import { expect, it } from 'vitest';
import postcss from 'postcss';
import scopeCss, { scope } from '../../tools/scope-css.mjs';

const run = (css: string, file: string) => postcss([scopeCss()]).process(css, { from: file }).css;

it('keeps the rules of a game to that game and leaves the weight of selectors alone', () => {
  expect(scope('.stage > .ui > .dn', 'x')).toBe('.stage > .ui > .dn:where(.game-x *)');
  expect(scope('.a:is(.b, .c)::before, .d:hover', 'x')).toBe('.a:is(.b, .c):where(.game-x *)::before, .d:hover:where(.game-x *)');
  expect(scope('.game-x .ui h2', 'x')).toBe('.game-x .ui h2');
});
it('two games may use the same names for animations', () => {
  const css = run('@keyframes up { from { top: 0; } } .a { animation: up 1s ease-in-out, spin 2s; }', '/r/src/games/x/ui/ui.css');
  expect(css).toBe('@keyframes x-up { from { top: 0; } } .a:where(.game-x *) { animation: x-up 1s ease-in-out, spin 2s; }');
});
it('the shell stays shared', () => { expect(run('.key { top: 0; }', '/r/src/shell/shell.css')).toBe('.key { top: 0; }'); });
