// Optional integration tests. Run from the project root with Playwright and Chrome.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('requestfailed', (r) => errors.push(r.url().slice(0, 80)));
    const open = async () => {
      await p.goto(process.argv[2] || 'http://127.0.0.1:4173/hollow-signal/');
      await p.locator('[data-do="open:new"]').waitFor();
    };
    const click = (id) =>
      p
        .locator('[data-do="' + id + '"]')
        .first()
        .click();
    const key = (k) => p.keyboard.press(k);
    const press = async (k, ms) => {
      await p.keyboard.down(k);
      await p.waitForTimeout(ms);
      await p.keyboard.up(k);
    };
    const text = () => p.locator('body').innerText();
    const snap = async (k) => {
      if (process.env.SHOTS)
        await p.screenshot({ path: path.resolve(process.env.SHOTS, k + '.jpg'), quality: 90 });
    };
    await open();
    await snap('menu');
    await click('open:settings');
    await click('option:music');
    await click('back');
    await click('open:new');
    await p.fill('#seed', 'WILLOW');
    await click('start');
    await p.waitForTimeout(600);
    await key('e');
    await p.waitForTimeout(300);
    assert.match(await text(), /Make your tools/);
    await key('c');
    await click('make:axe');
    await click('make:pick');
    await key('Escape');
    await p.mouse.move(553, 257);
    await press('a', 300);
    await p.waitForTimeout(150);
    await key('e');
    await p.waitForTimeout(200);
    assert.match(await text(), /FLIGHT RECORDER/i);
    await key('Escape');
    for (const tab of ['i', 'c', 'b', 't', 'm', 'j', 'p']) {
      await key(tab);
      await p.waitForTimeout(120);
      assert.ok(await p.locator('#content').isVisible());
    }
    await key('m');
    await click('site:2');
    await key('Escape');
    await key('Escape');
    await click('save');
    const download = p.waitForEvent('download');
    await click('export');
    const f = await download;
    const data = JSON.parse(require('node:fs').readFileSync(await f.path(), 'utf8'));
    assert.equal(data.seed, 'WILLOW');
    assert.equal(data.bag.axe, 1);
    assert.equal(data.logs[0], 0);
    assert.equal(data.waypoint.x, -17);
    await click('quit');
    await open();
    await click('load:' + data.id);
    await p.waitForTimeout(400);
    assert.match(await text(), /Build a campfire/i);
    await key('Escape');
    await click('quit');
    await click('open:saves');
    await p.setInputFiles('#file', 'examples/Riverside-works.json');
    await p.waitForTimeout(1300);
    await snap('works');
    await key('p');
    await p.waitForTimeout(100);
    assert.match(await text(), /Metal plate/i);
    await snap('stats');
    await key('Escape');
    await p.mouse.click(747, 435);
    await p.waitForTimeout(260);
    await snap('machine');
    assert.match(await text(), /Throttle/);
    await click('upgrade');
    await click('toggle');
    await click('toggle');
    await p.selectOption('#rate', '0.75');
    await key('Escape');
    await key('t');
    await click('learn:signal');
    await key('b');
    assert.equal(await p.locator('[data-do="place:lab"]').count(), 1);
    await key('Escape');
    // Complete the last era with genuine inventory transactions and grid connections.
    const place = async (id, x, y) => {
      await key('b');
      await click('place:' + id);
      await p.mouse.click(683 + x * 64, 384 + (y - 1) * 64);
      await key('Escape');
      await p.waitForTimeout(180);
    };
    await place('lab', 1, 0);
    await key('c');
    for (let i = 0; i < 4; i++) await click('make:part');
    for (let i = 0; i < 3; i++) await click('make:core');
    await key('Escape');
    await place('relay', 0, 0);
    await place('cable', 0, -1);
    await place('generator', -1, 0);
    await p.mouse.click(619, 320);
    await click('put:coal');
    await key('Escape');
    await p.waitForTimeout(750);
    await key('l');
    await snap('links');
    await key('l');
    await p.mouse.click(683, 320);
    await click('transmit');
    await click('end:stay');
    assert.match(await text(), /birdsong/);
    await click('back');
    await key('Escape');
    await key('j');
    assert.match(await text(), /birdsong/);
    await key('Escape');
    await key('m');
    await click('deposits');
    await snap('minerals');
    await key('Escape');
    await key('Escape');
    await click('quit');
    await click('open:saves');
    await p.setInputFiles('#file', await f.path());
    await p.waitForTimeout(450);
    assert.match(await text(), /Build a campfire/i);
    await key('Escape');
    await click('quit');
    await p.setViewportSize({ width: 820, height: 560 });
    await snap('compact');
    await click('open:new');
    await click('start');
    await p.waitForTimeout(600);
    await snap('small');
    assert.deepEqual(errors, []);
    console.log(
      'Browser checks passed. New world, salvage, tools, log, menus, waypoint, save, export, reload, import, powered factory, machine configuration, research, building, relay, ending, post-story play and small viewport.',
    );
  } catch (e) {
    console.log((await browser.contexts()[0]?.pages()[0]?.locator('body').innerText())?.slice(-850));
    throw e;
  } finally {
    console.log('Page errors', errors);
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
