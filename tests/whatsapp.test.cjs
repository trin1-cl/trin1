const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../dist');
const catalogSource = readFileSync(path.join(root, 'catalog.js'), 'utf8');
const whatsappSource = readFileSync(path.join(root, 'whatsapp.js'), 'utf8');

function load(number = '') {
  const elements = new Map();
  const context = vm.createContext({ document: { querySelector(selector) {
    if (!elements.has(selector)) elements.set(selector, { addEventListener() {}, removeAttribute() {} });
    return elements.get(selector);
  } } });
  vm.runInContext(catalogSource + '\n' + whatsappSource.replace("const WHATSAPP_NUMBER = '';", `const WHATSAPP_NUMBER = ${JSON.stringify(number)};`), context);
  return { context, elements };
}

test('No purchase or floating chat is enabled without a valid recipient', () => {
  for (const number of ['', '+56912345678', 'abc', '01234567', '123']) {
    const { context, elements } = load(number);
    assert.equal(vm.runInContext('productWhatsappUrl(products[0])', context), null);
    assert.equal(elements.get('#whatsapp-button').href, undefined);
  }
});

test('All products use the configured Business number and their own name and CLP price', () => {
  const { context, elements } = load('56912345678');
  const purchases = vm.runInContext('products.map(product => ({ name: product.name, price: formatPrice(product.price), url: productWhatsappUrl(product) }))', context);
  for (const purchase of purchases) {
    const url = new URL(purchase.url);
    assert.equal(url.origin, 'https://wa.me');
    assert.equal(url.pathname, '/56912345678');
    assert.equal(url.searchParams.get('text'), `¡Hola, Trin1! Quiero comprar ${purchase.name} (${purchase.price} CLP). ¿Está disponible?`);
  }
  assert.equal(new URL(elements.get('#whatsapp-button').href).pathname, '/56912345678');
});
