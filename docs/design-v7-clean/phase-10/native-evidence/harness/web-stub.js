// Scratch RN-web preview stub for native-only modules. Every export is a no-op component/function.
const noop = () => null;
const p = new Proxy(noop, {
  get: (t, k) => (k === '__esModule' ? true : (k === 'then' || k === 'prototype' || k === 'isReactComponent' || k === '$$typeof' || typeof k === 'symbol') ? undefined : p),
  set: () => true,
  defineProperty: () => true,
  apply: () => null,
  construct: () => ({}),
});
module.exports = p;
