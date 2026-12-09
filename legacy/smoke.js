const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  try {
    for (const [width,height] of [[768,1004],[1024,748]]) {
      const page = await browser.newPage({viewport:{width,height}, hasTouch:true});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(pathToFileURL(path.resolve(process.argv[2], 'index.html')).href);
      for (const [game, board] of [['ttt','tttBoard'],['chess','chessBoard'],['checkers','checkersBoard'],['wordle','wordleBoard'],['snake','snakeBoard'],['sudoku','sudokuBoard']]) {
        await page.locator('.menuButton[data-game="'+game+'"]').tap();
        await page.waitForFunction(id => document.getElementById(id).childElementCount > 0, board);
        if (game === 'ttt') {
          await page.locator('#tttBoard > div').first().tap();
          assert.equal(await page.locator('#tttBoard > div').first().textContent(), 'X');
        }
        await page.locator('#back').tap();
      }
      assert.equal(await page.locator('.menuButton[data-game="kindleai"]').count(), 0);
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('Legacy: six game launchers and touch input at both iPad orientations');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
