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
app = app.replace('    var i, panels = document.getElementsByClassName', "    if(id!=='life')lifeStop();\n    var i, panels = document.getElementsByClassName");
const botStart = app.indexOf('  function checkersAIMove()');
const botEnd = app.indexOf('  function renderCheckers()', botStart);
if (botStart < 0 || botEnd < 0) throw Error('Missing checkers bot');
app = app.slice(0, botStart) + fs.readFileSync(path.join(__dirname, 'checkers-bot.js'), 'utf8') + app.slice(botEnd);
app = app.replace('if(aiChain)setTimeout(function(){var n=more[Math.floor(Math.random()*more.length)];checkerDo({from:move.to,to:n.to,cap:n.cap},true);},300);',
  'if(aiChain)setTimeout(checkersAIMove,300);');
const chessStart = app.indexOf('  function chessAIMove()');
const chessEnd = app.indexOf('  function renderChess()', chessStart);
if (chessStart < 0 || chessEnd < 0) throw Error('Missing chess bot');
app = app.slice(0, chessStart) + fs.readFileSync(path.join(__dirname, 'chess-bot.js'), 'utf8') + app.slice(chessEnd);
app = app.replace("b.join('')+'|'","b.join(',')+'|'").replace("state.board.join('')+'|'","state.board.join(',')+'|'");
app = app.replace(/^  var chessLevelBox=.*\n/m, '');
const arcadeMenu = [
  ['pong','PONG','mecz z botem'],
  ['bricks','PALETKA I CEGŁY','odbijaj piłkę i rozbijaj cegły'],
  ['fleet','OBRONA GALAKTYKI','strzelanka kosmiczna'],
  ['glider','SKRZYDŁA','przeleć przez szczeliny'],
  ['runner','PUSTYNNY BIEG','przeskakuj przeszkody']
].map(([id,title,caption]) =>
  '<button class="menuButton" data-category="games" id="arcade-'+id+'">'+title+'<span>'+caption+'</span></button>').join('');
const arcadePage = '<div id="legacyArcade" class="page"><div class="bar"><span id="legacyGameTitle"></span><span id="legacyScore" role="status"></span></div><canvas id="legacyCanvas" width="360" height="520" aria-label="Plansza gry"></canvas><p class="hint" id="legacyHint"></p><button id="legacyStart">START</button></div>';
let html = read('main.page')
  .replace('<title>InkDeck</title>', '<title>InkDeck Legacy</title>')
  .replace('Gry, pisanie i narzędzia offline', 'InkDeck Legacy · 1.1')
  .replace('</head>', '<link rel="stylesheet" href="legacy.css"></head>')
  .replace('KINDLEWRITER<span>', 'InkWriter<span>');
for (const script of ['settings-loader', 'updater', 'plugins-loader']) {
  html = html.replace('<script src="' + script + '.js"></script>', '');
}
html = html.replace(/<button\b[^>]*data-(?:game="(?:files|updates|kindleai|plugins)"|category="plugins")[^>]*>[\s\S]*?<\/button>/g, '');
html = html.replace('<div id="menuItems">','<div id="menuItems">'+arcadeMenu)
  .replace('<script>window.InkDeck=',arcadePage+'<script>window.InkDeck=')
  .replace('</body>','<script src="arcade-engine.js"></script><script src="arcade.js"></script></body>')
  .replace(/Z KINDLEM/g,'Z BOTEM').replace('gra z Kindle lub dla dwóch osób','bot, 2 osoby lub internet');
let online = read('multiplayer.js');
online = online.replace('function detach(){','function detach(preserveResult){')
  .replace("InkDeck.onlineAdapter.reset(game);message(game,label('Tryb lokalny.','Local mode.'));",
    "if(preserveResult){InkDeck.onlineAdapter.afterOnline(game);}else{InkDeck.onlineAdapter.reset(game);message(game,label('Tryb lokalny.','Local mode.'));}")
  .replace("if(data.game==='chess'&&!clockTimer)clockTimer=setInterval(clockTick,1000);",
    "if(data.state.over){detach(true);return;}if(data.game==='chess'&&!clockTimer)clockTimer=setInterval(clockTick,1000);");
app = app.replace('    select:function(game,pos)',"    afterOnline:function(game){if(game==='ttt')tttVsAI=true;else if(game==='chess')chessVsAI=true;else checkersVsAI=true;},\n    select:function(game,pos)");
online = online.replace('Kindle nie obsłużył połączenia z serwerem','iPad nie obsłużył połączenia z serwerem');
let engine = fs.readFileSync(path.join(__dirname,'../ios/web/arcade-engine.js'),'utf8');
engine = engine.slice(0,engine.indexOf('  var shapes=')) +
  engine.slice(engine.indexOf('  function Invaders()'),engine.indexOf('  function MathGame(')) +
  '  return {Pong:Pong,Breakout:Breakout,Invaders:Invaders,Flappy:Flappy};\n}));\n';
engine = engine.replace(/Math\.hypot\(this.vx,this.vy\)/g,'Math.sqrt(this.vx*this.vx+this.vy*this.vy)')
  .replace('var k=this.enemies.findIndex(function(e){return b.x>=e.x&&b.x<=e.x+e.w&&b.y>=e.y&&b.y<=e.y+e.h;});',
    'var k=-1;for(var j=0;j<this.enemies.length;j++){var e=this.enemies[j];if(b.x>=e.x&&b.x<=e.x+e.w&&b.y>=e.y&&b.y<=e.y+e.h){k=j;break;}}');
fs.mkdirSync(path.join(out, 'assets'), {recursive:true});
for (const file of ['style.css', 'extra-games.js']) fs.writeFileSync(path.join(out, file), read(file));
const newGames = read('new-games.js').replace('function snakeStep(){', "function snakeStep(){if(byId('snake').className.indexOf('active')<0||document.hidden)return;");
fs.writeFileSync(path.join(out, 'new-games.js'), newGames);
fs.writeFileSync(path.join(out, 'app.js'), app);
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(src, 'assets/inkdeck-logo.png'), path.join(out, 'assets/inkdeck-logo.png'));
fs.copyFileSync(path.join(__dirname, 'legacy.css'), path.join(out, 'legacy.css'));
fs.writeFileSync(path.join(out,'multiplayer.js'),online);
fs.writeFileSync(path.join(out,'arcade-engine.js'),engine);
fs.copyFileSync(path.join(__dirname,'arcade.js'),path.join(out,'arcade.js'));
