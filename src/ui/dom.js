/** Small DOM helpers. All text goes in as text nodes; nothing here parses HTML. */

export const $ = (id) => document.getElementById(id);

/**
 * Create an element. Strings in `children` become text nodes.
 * @param {string} tag
 * @param {Record<string, any>} [props] attributes; `onclick`-style keys add listeners
 * @param {...(Node|string|number|null|false|undefined|Array)} children
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Replace everything inside `el`. */
export function fill(el, ...children) {
  el.replaceChildren();
  append(el, children);
}

const SVG = 'http://www.w3.org/2000/svg';
const ICONS = {
  ok: 'M3 8.500l3.200 3.200L13 4.800',
  review: 'M8 3.200v5.600M8 12.200v.6',
  excess: 'M4 4l8 8M12 4l-8 8',
  none: 'M3.500 8h9',
};

/** Decorative line icon; always sits next to a text label. */
export function icon(name) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', ICONS[name]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.200');
  path.setAttribute('stroke-linecap', 'round');
  svg.append(path);
  return svg;
}

export const chip = (kind, label) => h('span', { class: `chip chip-${kind}` }, icon(kind), label);

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const LEVEL_TEXT = { green: 'Low risk', amber: 'Medium risk', red: 'High risk' };

export const STATUS_TEXT = {
  excess: 'Not needed',
  review: 'Check',
  ok: 'Needed',
  none: 'Not personal data',
};

/** Legal references: citation always visible, wording on demand. */
export function refsList(refs) {
  if (!refs || !refs.length) return null;
  return h(
    'details',
    { class: 'refs' },
    h('summary', {}, 'Legal reference: ', refs.map((r) => r.cite).join('; ')),
    refs.map((r) => h('p', {}, h('strong', {}, r.cite), ': ', r.text)),
  );
}

/** Copy text, reporting the outcome on the button that was pressed. */
export async function copyText(text, button, announce) {
  const original = button.dataset.label || button.textContent;
  button.dataset.label = original;
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = h('textarea', { class: 'sr-only', 'aria-hidden': 'true' });
    area.value = text;
    document.body.append(area);
    area.select();
    ok = document.execCommand('copy');
    area.remove();
    button.focus();
  }
  button.textContent = ok ? 'Copied' : 'Select the text and copy it';
  announce(ok ? 'Copied to clipboard.' : 'Copying was blocked. Select the text and copy it.');
  setTimeout(() => {
    button.textContent = original;
  }, 2500);
}
