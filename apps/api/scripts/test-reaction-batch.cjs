const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { Prisma } = require('@prisma/client');
const { randomUUID } = require('node:crypto');

// Load both sides from source without a build or a running database.
require.extensions['.ts'] = (mod, file) => {
  const { outputText } = ts.transpileModule(require('node:fs').readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true },
  });
  mod._compile(outputText, file);
};
const { OrdersService } = require('../src/orders/orders.service.ts');
const { planQuantities, chargePerOrder } = require('../../web/src/orderBatch.ts');

function fixture(balance = 1000000) {
  const rates = { like: 12001, love: 14002, care: 16003 };
  const orders = [];
  let previous;
  const tx = {
    $queryRaw: async () => [],
    orderBatch: { findUnique: () => previous, create: ({data}) => { previous = data; } },
    service: { findFirst: ({where: {id}}) => ({
      id, min: 50, max: 5000, sellingRate: new Prisma.Decimal(rates[id]), providerRate: new Prisma.Decimal(1),
    }) },
    wallet: { findUniqueOrThrow: () => ({balance: new Prisma.Decimal(balance), reserved: 0}) },
    systemSetting: { findUnique: () => null },
    order: { findMany: () => orders },
  };
  const service = new OrdersService({ $transaction: run => run(tx) });
  service.insertOrder = async (_, user, link, quantity, key, quote) => {
    orders.push({link, quantity, charge: quote.charge.toNumber()});
  };
  const key = randomUUID();
  const submit = (overrides = {}) => service.createBatch('user', key, {
    serviceIds: Object.keys(rates), links: ['a','b'], quantity: 1000,
    splitQuantity: true, expectedRates: rates, ...overrides,
  });
  return { submit, orders, rates };
}

test('client and API agree on allocation and charges for each link', async () => {
  for (const expected of [[1000], [500,500], [334,333,333]]) {
    const {submit, orders, rates} = fixture();
    const serviceIds = Object.keys(rates).slice(0, expected.length);
    const plan = planQuantities(serviceIds.map(() => ({min:50,max:5000})), 1000);
    assert.deepEqual(plan.quantities, expected);
    await submit({serviceIds});
    await submit({serviceIds});
    assert.deepEqual(orders, ['a','b'].flatMap(link => expected.map((quantity,i) => ({
      link, quantity, charge: chargePerOrder(rates[serviceIds[i]], quantity),
    }))));
  }
});
test('invalid quantities or insufficient balance create no orders', async () => {
  const {submit, orders} = fixture(1);
  await assert.rejects(submit({quantity:149}), e => e.code === 'ORDER_QUANTITY_OUT_OF_RANGE');
  await assert.rejects(submit(), e => e.code === 'INSUFFICIENT_BALANCE');
  assert.equal(orders.length, 0);
});
test('legacy batch retries retain per-service quantities', async () => {
  const {submit, orders} = fixture();
  await submit({splitQuantity:undefined});
  assert.deepEqual(orders.map(o => o.quantity), Array(6).fill(1000));
  await assert.rejects(submit(), /Batch contents changed/);
});
test('different service limits include the remainder in the allowed total', () => {
  const services = [{min:51,max:100},{min:50,max:99}];
  for (const total of [100,101,199,200,101.5]) {
    const plan = planQuantities(services,total);
    assert.equal(plan.valid, total === 101 || total === 199);
  }
});
