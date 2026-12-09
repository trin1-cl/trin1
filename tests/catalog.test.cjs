const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const catalog = vm.runInNewContext(`${readFileSync(path.join(root, 'dist/catalog.js'), 'utf8')}\n({ categories, products, getProducts, formatPrice });`);

test('Every product has a unique ID, a valid category and photos; all supplied photos are used once', () => {
  const { products, categories } = catalog;
  assert.equal(products.length, 48);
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
  assert.equal(photos.length, 72);
  assert.equal(new Set(photos).size, 72);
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

test('All 48 prices match the CLP price list and end in 990', () => {
  const expected = {"peluche-mordedor": 8990, "mordedor-jirafa": 2990, "mordedor-control": 2990, "mordedor-platano": 2990, "mordedor-choclo": 1990, "mordedor-pulsera": 990, "mordedor-llaves": 2990, "pelota-mordedor": 6990, "cangrejo-recargable": 13990, "pelotas-sensoriales": 4990, "pelota-sonajero": 6990, "spinners": 6990, "ventosa-calabaza": 12990, "sonajero-calcetin": 4990, "sonajero-mano": 3990, "chupete-helado": 2990, "set-cubiertos": 2990, "set-silicona": 13990, "tazon-ventosa": 3990, "pulpo-bano": 6990, "tortuga-bano": 1990, "tortuga-recargable": 13990, "aspirador-nasal": 1990, "pinza-manta": 990, "tarjetas-0-3": 1990, "tarjetas-3-6": 1990, "tarjetas-6-12": 1990, "tarjetas-12-36": 1990};
  Object.assign(expected, {"mordedor-mano-silicona": 3990, "mordedor-guantes": 1990, "mordedor-pinguino": 2990, "mordedor-conejo": 1990, "mordedor-juguete-sonajero": 990, "mordedor-silicona-sonajero": 2990, "mordedor-leon": 2990, "mordedor-mono": 2990, "libro-tela-bebe": 5990, "babero-silicona": 3990, "babero-manga-larga": 3990, "mordedor-bebe-pelota": 5990, "peluche-apego-conejo": 7990, "peluche-conejo-bebe": 4990, "sombrilla-coche": 6990, "colchoneta-estimulacion": 2990, "juguete-mordedor": 6990, "pelota-estimulacion-mordedor": 4990, "set-molde-helado": 4990, "cubo-estimulacion": 5990});
  assert.deepEqual(Object.fromEntries(catalog.products.map(product => [product.id, product.price])), expected);
  assert(catalog.products.every(product => product.price % 1000 === 990));
  assert.equal(catalog.formatPrice(13990), '$13.990');
  assert.equal(catalog.formatPrice(1000), '$1.000');
  assert.equal(catalog.formatPrice(14000), '$14.000');
});
