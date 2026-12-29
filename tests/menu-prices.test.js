#!/usr/bin/env node
'use strict';

/**
 * Dish price guard — every dish needs a usable price before cloud save,
 * Generate / print PDF, or website publish. Exceptions: section shared
 * prices (All £9.50), market/option price text, party coursePrices / lunch club.
 */

var fs = require('fs');
var path = require('path');
var failed = 0;

function assert(cond, msg) {
  if (!cond) {
    failed += 1;
    console.error('FAIL  ' + msg);
  } else {
    console.log('ok    ' + msg);
  }
}

var root = path.join(__dirname, '..');
var sync = require(path.join(root, 'apps-script/menu-ai/MenusSyncLogic.js'));
var page = fs.readFileSync(path.join(root, 'menus.html'), 'utf8');
var printJs = fs.readFileSync(path.join(root, 'menus-print.js'), 'utf8');
var aiGs = fs.readFileSync(path.join(root, 'apps-script/menu-ai/Code.gs'), 'utf8');

assert(typeof sync.dishHasUsablePrice === 'function', 'dishHasUsablePrice exported');
assert(typeof sync.sectionHasSharedPrice === 'function', 'sectionHasSharedPrice exported');
assert(typeof sync.findUnpricedDishes === 'function', 'findUnpricedDishes exported');
assert(typeof sync.validateMenuPrices === 'function', 'validateMenuPrices exported');

// —— dishHasUsablePrice ——
assert(sync.dishHasUsablePrice('8.95') === true, 'numeric price is priced');
assert(sync.dishHasUsablePrice('£8.50') === true, '£-prefixed price is priced');
assert(sync.dishHasUsablePrice('9.95 / 17.95') === true, 'range price is priced');
assert(sync.dishHasUsablePrice('MP') === true, 'MP market price is priced');
assert(sync.dishHasUsablePrice('market price') === true, 'market price text is priced');
assert(sync.dishHasUsablePrice('see options') === true, 'price text with option is priced');
assert(sync.dishHasUsablePrice('') === false, 'empty price is missing');
assert(sync.dishHasUsablePrice('   ') === false, 'whitespace-only price is missing');
assert(sync.dishHasUsablePrice(null) === false, 'null price is missing');
assert(sync.dishHasUsablePrice(undefined) === false, 'undefined price is missing');

// —— section shared price ——
assert(sync.sectionHasSharedPrice({ above: 'All £9.50\nto include a scoop' }) === true,
  'All £9.50 above covers the section');
assert(sync.sectionHasSharedPrice({ note: 'All below £9.50 to include ice cream' }) === true,
  'All below £9.50 note covers the section');
assert(sync.sectionHasSharedPrice({ note: 'All at £4.95' }) === true,
  'All at £4.95 covers sides/sauces style');
assert(sync.sectionHasSharedPrice({ note: '£4.95 each' }) === true,
  '£4.95 each covers the section');
assert(sync.sectionHasSharedPrice({
  note: '(12 – 2.45 pm)\nFRIES UPGRADE +£2.'
}) === false, 'stray upgrade £ does not cover sandwiches');
assert(sync.sectionHasSharedPrice({
  note: 'All served with roast potatoes, Yorkshire pudding and gravy'
}) === false, 'All served with… without a price does not cover');
assert(sync.sectionHasSharedPrice({ note: "When it's gone, it's gone" }) === false,
  'specials gone note does not cover');

// —— findUnpricedDishes / validateMenuPrices ——
var starters = [
  { id: 'a', section: 'Starters', name: 'Smoked Salmon Pâté', price: '' },
  { id: 'b', section: 'Starters', name: 'Whitebait', price: '8.50' },
  { id: 'c', section: 'Starters', name: 'Jerusalem Artichoke Soup', price: '  ' }
];
var missing = sync.findUnpricedDishes(starters, { sectionLayout: {} });
assert(missing.length === 2, 'two priceless starters are flagged');
assert(missing[0].name === 'Smoked Salmon Pâté' && missing[1].name === 'Jerusalem Artichoke Soup',
  'flags the two named starters');

var kids = [
  { id: 'k1', section: 'Little Bells', name: 'Cheesy Pasta', price: '' },
  { id: 'k2', section: 'Little Bells', name: 'Fish Fingers', price: '' }
];
var kidsLayout = {
  'Little Bells': { above: 'All £9.50\nto include a choice of one scoop of ice cream or sorbet.' }
};
assert(sync.findUnpricedDishes(kids, { sectionLayout: kidsLayout }).length === 0,
  'Little Bells All £9.50 covers unpriced kids dishes');

assert(sync.findUnpricedDishes(
  [{ section: 'Item Boost', name: 'Fish of the Day', price: 'MP' }],
  {}
).length === 0, 'MP dish is not flagged');

assert(sync.findUnpricedDishes(
  [{ section: 'Starters', name: 'Soup', price: '' }],
  { menuId: 'lunch-club' }
).length === 0, 'lunch-club course card covers unpriced dishes');

assert(sync.findUnpricedDishes(
  [{ section: 'Starters', name: 'Soup', price: '' }],
  {
    menuId: 'party',
    menuKind: 'party',
    meta: { coursePrices: '2 courses £32.95 · 3 courses £39.95' }
  }
).length === 0, 'party coursePrices covers unpriced dishes');

assert(sync.findUnpricedDishes(
  [{ section: 'Starters', name: 'Soup', price: '' }],
  { menuId: 'party', menuKind: 'party', meta: { coursePrices: '' } }
).length === 1, 'party without coursePrices still flags missing prices');

var check = sync.validateMenuPrices(starters, {});
assert(check.ok === false && /Smoked Salmon/.test(check.message) && /Jerusalem Artichoke/.test(check.message),
  'validateMenuPrices message names the missing dishes');
assert(sync.validateMenuPrices(
  [{ section: 'Mains', name: 'Pie', price: '16.95' }],
  {}
).ok === true, 'fully priced menu validates ok');

// —— applyMenuSave rejects missing prices ——
(function () {
  var current = {
    updatedAt: 1000,
    book: {
      main: [
        { id: '1', section: 'Mains', name: 'Live Dish 1', price: '10' },
        { id: '2', section: 'Mains', name: 'Live Dish 2', price: '11' },
        { id: '3', section: 'Mains', name: 'Live Dish 3', price: '12' },
        { id: '4', section: 'Mains', name: 'Live Dish 4', price: '13' },
        { id: '5', section: 'Mains', name: 'Live Dish 5', price: '14' },
        { id: '6', section: 'Mains', name: 'Live Dish 6', price: '15' },
        { id: '7', section: 'Mains', name: 'Live Dish 7', price: '16' },
        { id: '8', section: 'Mains', name: 'Live Dish 8', price: '17' }
      ]
    },
    metaBook: {},
    includes: {},
    promoBank: [],
    promoTicks: {},
    promoDeck: { order: [], used: [] },
    sectionLayout: { main: {} },
    dishCatalogue: [],
    extraMenus: [],
    extraSections: [],
    menuVersions: { main: 3 }
  };
  var rejected = sync.applyMenuSave(current, {
    menuId: 'main',
    expectedVersion: 3,
    dishes: [
      { id: '1', section: 'Starters', name: 'Smoked Salmon Pâté', price: '' },
      { id: '2', section: 'Starters', name: 'Whitebait', price: '8.50' },
      { id: '3', section: 'Mains', name: 'Pie', price: '16.95' },
      { id: '4', section: 'Mains', name: 'Fish', price: '17.95' },
      { id: '5', section: 'Mains', name: 'Steak', price: '24.95' },
      { id: '6', section: 'Mains', name: 'Burger', price: '18.95' },
      { id: '7', section: 'Mains', name: 'Curry', price: '16.95' },
      { id: '8', section: 'Mains', name: 'Pasta', price: '15.95' },
      { id: '9', section: 'Starters', name: 'Jerusalem Artichoke Soup', price: '' }
    ],
    sectionLayout: {}
  });
  assert(rejected.ok === false && rejected.error === 'missing_prices',
    'applyMenuSave rejects missing_prices');
  assert(rejected.rejected === true && /Smoked Salmon/.test(rejected.message || ''),
    'applyMenuSave missing_prices message names the dish');
  assert(current.book.main[0].name === 'Live Dish 1',
    'rejected save does not mutate the live book');

  var kidsSave = sync.applyMenuSave(current, {
    menuId: 'main',
    expectedVersion: 3,
    dishes: [
      { id: '1', section: 'Little Bells', name: 'Cheesy Pasta', price: '' },
      { id: '2', section: 'Mains', name: 'Pie', price: '16.95' },
      { id: '3', section: 'Mains', name: 'Fish', price: '17.95' },
      { id: '4', section: 'Mains', name: 'Steak', price: '24.95' },
      { id: '5', section: 'Mains', name: 'Burger', price: '18.95' },
      { id: '6', section: 'Mains', name: 'Curry', price: '16.95' },
      { id: '7', section: 'Mains', name: 'Pasta', price: '15.95' },
      { id: '8', section: 'Mains', name: 'Salad', price: '14.95' }
    ],
    sectionLayout: {
      'Little Bells': { above: 'All £9.50\nto include a scoop.' }
    }
  });
  assert(kidsSave.ok === true, 'applyMenuSave allows kids covered by All £9.50');
})();

// —— UI / print / publish wiring ——
assert(page.indexOf('dish-row-no-price') !== -1, 'menus.html highlights priceless dishes');
assert(page.indexOf('price-block-banner') !== -1, 'menus.html shows in-app price block banner');
assert(page.indexOf('showPriceBlockGate_') !== -1, 'menus.html has stylised price gate modal');
assert(page.indexOf('unpricedOnSheet_') !== -1, 'menus.html checks unpriced dishes before generate');
assert(page.indexOf('Publishing is blocked until prices are added') !== -1,
  'banner says publishing is blocked until prices are added');
assert(!/showPriceBlockGate_[\s\S]{0,40}alert\(/.test(page.split('function showPriceBlockGate_')[1] || ''),
  'price gate does not use native alert');
assert(page.indexOf("error === 'missing_prices'") !== -1,
  'cloud save surfaces missing_prices without wiping local edits');
assert(page.indexOf('menuKind: menu.kind') !== -1 || page.indexOf('menuKind: menu.kind ||') !== -1,
  'save payload includes menuKind for party/lunch exceptions');

assert(printJs.indexOf('unpricedOnThisSheet_') !== -1, 'print preview checks prices before Save');
assert(printJs.indexOf('showPriceBlockInPreview_') !== -1, 'print preview uses in-app price modal');
assert(printJs.indexOf('missingPrices=unpricedOnThisSheet_') !== -1 ||
  printJs.indexOf('var missingPrices=unpricedOnThisSheet_()') !== -1,
  'Save click runs the price check');

assert(aiGs.indexOf('validateMenuPrices') !== -1,
  'publishSavedMenu_ server-side validates dish prices');
assert(aiGs.indexOf('missing_prices') !== -1 || /validateMenuPrices/.test(aiGs),
  'Apps Script publish path uses the shared price guard');

if (failed) {
  console.error('\n' + failed + ' failure(s)');
  process.exit(1);
}
console.log('\nAll menu-prices tests passed.');
