const fs = require('fs');
const path = require('path');
const out = process.argv[2];
if (!out) throw Error('Usage: node legacy/prepare.js OUTPUT_DIRECTORY');
const src = path.resolve(__dirname, '../extensions/InkDeck/app');
const read = (file) => fs.readFileSync(path.join(src, file), 'utf8');
let app = read('app.js');
const start = app.indexOf('  var aiConversation=');
const end = app.indexOf('  InkDeck.onlineAdapter=', start);
if (start < 0 || end < 0) throw Error('Missing AI section');
app = app.slice(0, start) + app.slice(end);
for (const name of ['drawEnd', 'drawCancel']) {
  const marker = 'function ' + name + '(e){';
  if (!app.includes(marker)) throw Error('Missing draw handler');
  app = app.replace(marker, marker + 'if(!drawing&&!drawTouching)return;');
}
let html = read('main.page')
  .replace('<title>InkDeck</title>', '<title>InkDeck Legacy</title>')
  .replace('Gry, pisanie i narzędzia offline', 'InkDeck Legacy · 1.0 beta 1')
  .replace('</head>', '<link rel="stylesheet" href="legacy.css"></head>')
  .replace('KINDLEWRITER<span>', 'InkWriter<span>');
for (const script of ['settings-loader', 'multiplayer', 'updater', 'plugins-loader']) {
  html = html.replace('<script src="' + script + '.js"></script>', '');
}
html = html.replace(/<button\b[^>]*data-(?:game="(?:files|updates|kindleai|plugins)"|category="plugins")[^>]*>[\s\S]*?<\/button>/g, '');
fs.mkdirSync(path.join(out, 'assets'), {recursive:true});
for (const file of ['style.css', 'new-games.js', 'extra-games.js']) fs.writeFileSync(path.join(out, file), read(file));
fs.writeFileSync(path.join(out, 'app.js'), app);
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(src, 'assets/inkdeck-logo.png'), path.join(out, 'assets/inkdeck-logo.png'));
fs.copyFileSync(path.join(__dirname, 'legacy.css'), path.join(out, 'legacy.css'));
