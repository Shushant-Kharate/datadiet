// Invented form that copies the layout of FB_PUBLIC_LOAD_DATA_ seen on live pages.
const choice = (text, other = 0) => [text, null, null, null, other];
const row = (id, title, required, checkbox = 0) =>
  [id, [['Good'], ['Bad']], required, [title], null, null, null, null, null, null, null, [checkbox]];

const ITEMS = [
  [101, 'Full\nname', null, 0, [[1, null, 1]]],
  [102, 'About you', 'Section text', 6],
  [103, 'Gender', 'Pick one', 2, [[2, [choice('Female'), choice('Male'), choice('', 1)], 0]]],
  [104, null, null, 11, null, null, ['image-id', 0, [1, 1, 0]]],
  [105, 'Rate us', 'Be honest', 7, [row(3, 'Food', 0), row(4, 'Venue', 1)]],
  [106, 'Page two', null, 8],
  [107, 'Days free', null, 7, [row(5, 'Week 1', 0, 1)]],
  [108, 'Date of birth', null, 9, [[6, null, 1, null, null, null, null, [0, 1]]]],
  [109, 'Resume', null, 13, [[7, null, 0]]],
  [110, 'Stars \u2605 "quoted" \\ back', null, 18, [[8, [['1'], ['2']], 0]]],
  [111, 'Clip', null, 12, null],
  [112, null, null, 99, [[9, null, 0]]],
];

export function loadData({ emailSetting = 1, items = ITEMS } = {}) {
  const form = ['Welcome to the "demo" form ]; </b>\nSecond line', items, ['Thanks', 1, 0, 0, 0]];
  form[8] = 'Demo  form [2027]';
  form[10] = [null, null, null, 2, null, null, emailSetting];
  return [null, form, '/forms', 'Document name', null, null, null, '', null, 0, 0, null, '', 0, 'e/demo', 0, '[]', 0, 0, 0];
}

/** Google escapes angle brackets inside the script. */
export const page = (data = loadData()) =>
  `<!DOCTYPE html><title>x</title><script>var a=[1];</script><script nonce="n">var FB_PUBLIC_LOAD_DATA_ = ${JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e')};</script><p>]]</p>`;
