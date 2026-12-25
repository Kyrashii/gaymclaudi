/** Splits a selector list at its top-level commas. */
function list(selector) {
  const out = ['']; let depth = 0, quote = '';
  for (const c of selector) {
    if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--;
    if (c === ',' && !depth && !quote) out.push(''); else out[out.length - 1] += c;
  }
  return out.map((s) => s.trim());
}

/** `.pf-card b::before` becomes `.pf-card b:where(.game-pfiffikus *)::before`. `:where` adds no weight, so the order of rules stays as written. */
export function scope(selector, slug) {
  return list(selector).map((s) => {
    if (s.includes(`.game-${slug}`)) return s;
    const pseudo = s.search(/::[\w-]+(\([^)]*\))?(:[\w-]+(\([^)]*\))?)*$/), end = pseudo < 0 ? s.length : pseudo;
    return `${s.slice(0, end) || '*'}:where(.game-${slug} *)${s.slice(end)}`;
  }).join(', ');
}

/** The build puts the CSS of every game on every game page. This PostCSS plugin keeps the rules and animations of src/games/<slug>/ to that game. */
export default function scopeCss() {
  return {
    postcssPlugin: 'scope-games',
    Once(root) {
      const slug = /src\/games\/([^/]+)\//.exec(root.source?.input.file?.replaceAll('\\', '/') ?? '')?.[1];
      if (!slug) return;
      const names = new Map();
      root.walkAtRules(/keyframes$/, (a) => { names.set(a.params, `${slug}-${a.params}`); a.params = names.get(a.params); });
      root.walkRules((rule) => {
        const up = rule.parent;
        // Steps of an animation are no selectors, and a nested rule inherits the scope of the one around it.
        if (up.type === 'rule' || /keyframes$/.test(up.name ?? '')) return;
        rule.selector = scope(rule.selector, slug);
      });
      if (names.size) root.walkDecls(/^animation(-name)?$/, (d) => { d.value = d.value.replace(/(?<![\w-])[a-zA-Z][\w-]*/g, (w) => names.get(w) ?? w); });
    },
  };
}
