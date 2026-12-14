(function () {
  'use strict';
  var games = {
    pong: ['Pong', InkArcade.Pong, 'Przeciągnij paletkę. Wygrywa gracz, który zdobędzie 7 punktów.'],
    bricks: ['Paletka i cegły', InkArcade.Breakout, 'Dotknij planszy, by wystrzelić piłkę. Przeciągaj paletkę.'],
    fleet: ['Obrona galaktyki', InkArcade.Invaders, 'Przesuwaj statek palcem. Przytrzymaj, żeby strzelać.'],
    glider: ['Skrzydła', InkArcade.Flappy, 'Dotykaj planszy, by podbić szybowiec i przelecieć przez szczeliny.'],
    runner: ['Pustynny bieg', Runner, 'Dotknij planszy, by przeskoczyć nad przeszkodą.']
  };
  var board = document.getElementById('legacyCanvas'), ctx = board.getContext('2d');
  var page = document.getElementById('legacyArcade'), status = document.getElementById('legacyScore');
  var hint = document.getElementById('legacyHint'), start = document.getElementById('legacyStart');
  var mode, game, frame = 0, last = 0, input = {};

  function Runner() {
    this.x = 65; this.y = 413; this.vy = 0;
    this.distance = 0; this.score = 0; this.next = .9;
    this.rocks = []; this.over = false;
  }
  Runner.prototype.jump = function () {
    if (this.y === 413) this.vy = -425;
  };
  Runner.prototype.update = function (dt) {
    var speed = 155 + Math.min(150, this.distance * 2);
    this.distance += dt * 5;
    this.score = Math.floor(this.distance);
    this.vy += 1040 * dt;
    this.y = Math.min(413, this.y + this.vy * dt);
    if (this.y === 413) this.vy = 0;
    this.next -= dt;
    if (this.next <= 0) {
      this.rocks.push({x: 362, w: 17 + Math.random() * 14, h: 20 + Math.random() * 22});
      this.next = .75 + Math.random() * .75;
    }
    for (var i = this.rocks.length - 1; i >= 0; i--) {
      var rock = this.rocks[i];
      rock.x -= speed * dt;
      if (rock.x < -32) this.rocks.splice(i, 1);
      else if (this.x + 19 > rock.x && this.x < rock.x + rock.w && this.y + 23 > 436 - rock.h) this.over = true;
    }
  };

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function disk(x, y, r, color) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
  }
  function draw() {
    var g = game;
    box(0, 0, 360, 520, '#101e34');
    if (mode === 'pong' || mode === 'bricks') {
      if (mode === 'pong') {
        for (var y = 8; y < 520; y += 22) box(178,y,4,10,'#3a526e');
        box(g.bot-42,30,84,10,'#ffb16b');
      } else {
        g.bricks.forEach(function (b, i) {
          if (b.hp) box(b.x,b.y,b.w,b.h,b.hp>1?'#fff0a2':['#60d4c2','#ffc275','#b4a0f4'][Math.floor(i/8)%3]);
        });
      }
      box(g.player-42,480,84,10,'#69dfd5');
      disk(g.x,g.y,6,'#fff');
    } else if (mode === 'fleet') {
      for (var i=0;i<32;i++) box((i*93)%360,(i*71)%520,2,2,'#57718e');
      g.enemies.forEach(function (e) {
        disk(e.x+12,e.y+8,10,'#c7a6ff'); box(e.x,e.y+9,e.w,4,'#c7a6ff');
      });
      box(g.player-12,480,24,12,g.shield?'#fff':'#66e8d1');
      box(g.player-4,471,8,16,'#66e8d1');
      g.bullets.forEach(function (b) { box(b.x-2,b.y,4,11,'#99ffe9'); });
      g.shots.forEach(function (b) { disk(b.x,b.y,4,'#ff986e'); });
    } else if (mode === 'glider') {
      g.pipes.forEach(function (p) {
        box(p.x,0,48,p.gap-78,'#42638d'); box(p.x,p.gap+78,48,442-p.gap,'#42638d');
      });
      ctx.beginPath(); ctx.moveTo(98,g.y); ctx.lineTo(76,g.y-9); ctx.lineTo(81,g.y); ctx.lineTo(76,g.y+9);
      ctx.closePath(); ctx.fillStyle='#ffe2a0'; ctx.fill();
    } else {
      disk(286,124,39,'#ffce87');
      box(0,436,360,84,'#645147');
      box(0,436,360,3,'#ffce87');
      g.rocks.forEach(function (r) { box(r.x,436-r.h,r.w,r.h,'#db9474'); });
      box(g.x,g.y,19,20,'#69dfd5'); box(g.x+3,g.y+20,4,3,'#69dfd5'); box(g.x+12,g.y+20,4,3,'#69dfd5');
    }
    var score = mode === 'pong' ? g.score+' : '+g.enemy : String(g.score);
    if (g.lives !== undefined) score += ' · Życia '+g.lives+' · Poziom '+Math.min(g.level,10);
    var label = g.over ? (g.won?'Wygrana · ':'Koniec · ')+score : score;
    if (status.textContent !== label) status.textContent = label;
  }
  function tick(now) {
    frame = 0;
    if (page.className.indexOf('active') < 0 || !game) return;
    if (last) game.update(Math.min(.035,(now-last)/1000),input);
    last = now;
    draw();
    if (!game.over) frame = requestAnimationFrame(tick);
    else start.textContent = 'ZAGRAJ PONOWNIE';
  }
  function play() {
    if (frame) cancelAnimationFrame(frame);
    game = new games[mode][1]();
    last = 0; input = {}; draw();
    start.textContent = 'OD NOWA';
    frame = requestAnimationFrame(tick);
  }
  start.onclick = play;
  function steer(e, first) {
    e.preventDefault();
    if (!game || game.over) {
      if (!first) return;
      play();
    }
    var touch = e.touches ? e.touches[0] : e;
    var bounds = board.getBoundingClientRect();
    input.x = (touch.clientX-bounds.left)*360/bounds.width;
    if (first) {
      input.fire = true;
      if (mode === 'runner') game.jump();
      if (mode === 'glider') game.flap();
    }
  }
  board.addEventListener('touchstart',function (e) { steer(e,true); });
  board.addEventListener('touchmove',function (e) { steer(e,false); });
  board.addEventListener('touchend',function () { input.fire=false; });
  board.addEventListener('touchcancel',function () { input.fire=false; });
  board.onmousedown = function (e) { steer(e,true); };
  board.onmousemove = function (e) { if (e.buttons) steer(e,false); };
  window.addEventListener('mouseup',function () { input.fire=false; });
  document.addEventListener('visibilitychange',function () {
    last=0;
    if (document.hidden) input={};
  });
  document.getElementById('back').addEventListener('click',function () {
    if (frame) cancelAnimationFrame(frame);
    frame=0; game=null;
  });
  Object.keys(games).forEach(function (key) {
    document.getElementById('arcade-'+key).onclick=function () {
      mode=key;
      InkDeck.show('legacyArcade');
      document.getElementById('legacyGameTitle').textContent=games[key][0];
      hint.textContent=games[key][2];
      document.getElementById('title').textContent=games[key][0];
      game=null; status.textContent=''; start.textContent='START';
      box(0,0,360,520,'#101e34');
    };
  });
}());
