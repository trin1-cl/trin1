const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const catalog = vm.runInNewContext(`${readFileSync(path.join(root, 'dist/catalog.js'), 'utf8')}\n({ categories, products, getProducts, formatPrice });`);

test('Every product has a unique ID, a valid category and photos; all supplied photos are used once', () => {
  const { products, categories } = catalog;
  assert.equal(products.length, 28);
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
  const photos = [];
  for (const product of products) {
    assert(categories.some(c => c.id === product.category));
    assert(product.name && product.summary && product.description && product.images.length);
    assert(Number.isSafeInteger(product.price) && product.price > 0);
    for (const image of product.images) {
      assert(image.alt);
      assert(/^[a-z0-9-]+\.webp$/.test(image.src));
      photos.push(image.src);
    }
  }
  assert.equal(photos.length, 41);
  assert.equal(new Set(photos).size, 41);
  assert.deepEqual([...photos].sort(), readdirSync(path.join(root, 'dist/assets/products')).sort());
});

test('Search handles accents, case, multiple words and category combinations', () => {
  const { products, categories, getProducts } = catalog;
  assert.equal(getProducts().length, products.length);
  for (const category of categories) {
    const matches = getProducts(category.id);
    assert(matches.length > 0);
    assert(matches.every(product => product.category === category.id));
  }
  assert.equal(getProducts('todo', 'PLATANO')[0].id, 'mordedor-platano');
  assert.equal(getProducts('todo', 'silicona jirafa')[0].id, 'mordedor-jirafa');
  assert.equal(getProducts('todo', '  cangrejo  recargable  ').length, 1);
  assert.equal(getProducts('alimentacion', 'cangrejo').length, 0);
  assert.equal(getProducts('todo', 'producto inexistente').length, 0);
  assert.equal(getProducts('estimulacion', '12 a 36')[0].id, 'tarjetas-12-36');
});

test('All 28 prices match the approved CLP price list', () => {
  const expected = {"peluche-mordedor": 9000, "mordedor-jirafa": 2600, "mordedor-control": 3000, "mordedor-platano": 2600, "mordedor-choclo": 2000, "mordedor-pulsera": 1200, "mordedor-llaves": 2600, "pelota-mordedor": 7400, "cangrejo-recargable": 14000, "pelotas-sensoriales": 4600, "pelota-sonajero": 7400, "spinners": 7000, "ventosa-calabaza": 13000, "sonajero-calcetin": 5100, "sonajero-mano": 4000, "chupete-helado": 3000, "set-cubiertos": 3400, "set-silicona": 14000, "tazon-ventosa": 3600, "pulpo-bano": 7400, "tortuga-bano": 1500, "tortuga-recargable": 13600, "aspirador-nasal": 2000, "pinza-manta": 1000, "tarjetas-0-3": 2000, "tarjetas-3-6": 2000, "tarjetas-6-12": 2000, "tarjetas-12-36": 2000};
  assert.deepEqual(Object.fromEntries(catalog.products.map(product => [product.id, product.price])), expected);
  assert.equal(catalog.formatPrice(1000), '$1.000');
  assert.equal(catalog.formatPrice(14000), '$14.000');
});
