  function checkerBotEvaluate(board) {
    var score = 0;
    for (var i = 0; i < 64; i++) {
      var piece = board[i];
      if (!piece) continue;
      var progress = piece < 0 ? i >> 3 : 7 - (i >> 3);
      var center = 7 - Math.abs(7 - 2 * (i % 8));
      var value = Math.abs(piece) === 2 ? 300 + center * 4 : 100 + progress * 5 + center * 2;
      score += piece < 0 ? value : -value;
    }
    return score;
  }

  function checkerBotSearch(side, depth, chain, alpha, beta, budget, rules) {
    if (budget.nodes-- <= 0 || Date.now() >= budget.until) {
      budget.expired = true;
      return checkerBotEvaluate(checkers);
    }
    var moves = chain < 0 ? checkerAll(side) : checkerMovesFrom(chain, true).map(function (m) {
      return {from: chain, to: m.to, cap: m.cap};
    });
    if (!moves.length) return side < 0 ? -10000 - depth : 10000 + depth;
    if (depth <= 0 && chain < 0) return checkerBotEvaluate(checkers);
    var best = side < 0 ? -Infinity : Infinity;
    for (var i = 0; i < moves.length; i++) {
      var score = checkerBotTry(moves[i], side, depth, alpha, beta, budget, rules);
      if (side < 0) {
        best = Math.max(best,score);
        alpha = Math.max(alpha,best);
      } else {
        best = Math.min(best,score);
        beta = Math.min(beta,best);
      }
      if (budget.expired || alpha >= beta) break;
    }
    return best;
  }

  function checkerBotTry(move, side, depth, alpha, beta, budget, rules) {
    var piece = checkers[move.from], captured = checkers[move.cap];
    var custom = checkersCustom[move.from], capturedCustom = checkersCustom[move.cap];
    var destinationCustom = checkersCustom[move.to];
    var promotion = piece === 1 && move.to < 8 || piece === -1 && move.to >= 56;
    checkers[move.from] = 0;
    checkers[move.to] = promotion ? side * 2 : piece;
    checkersCustom[move.from] = '';
    checkersCustom[move.to] = custom;
    if (move.cap >= 0) { checkers[move.cap] = 0; checkersCustom[move.cap] = ''; }
    var continuation = move.cap >= 0 && !(promotion && rules === 'english') &&
      checkerMovesFrom(move.to,true).length > 0;
    var score = checkerBotSearch(continuation ? side : -side,continuation ? depth : depth-1,
      continuation ? move.to : -1,alpha,beta,budget,rules);
    checkers[move.from] = piece;
    checkers[move.to] = 0;
    checkersCustom[move.from] = custom;
    checkersCustom[move.to] = destinationCustom;
    if (move.cap >= 0) { checkers[move.cap] = captured; checkersCustom[move.cap] = capturedCustom; }
    return score;
  }

  function checkersAIMove() {
    if (!checkersVsAI || checkersTurn !== -1 || checkersOver ||
        (InkDeck.online && InkDeck.online.selected('checkers'))) return;
    var chain = checkersSelected, moves = chain < 0 ? checkerAll(-1) :
      checkerMovesFrom(chain,true).map(function (m) { return {from:chain,to:m.to,cap:m.cap}; });
    if (!moves.length) return;
    var level = document.getElementById('checkersLevel').value;
    var rules = document.getElementById('checkersRules').value;
    var limit = {veryeasy:0,easy:1,medium:2,hard:4,master:6}[level] || 0;
    var budget = {nodes:5000, until:Date.now()+240, expired:false};
    var choice = moves[Math.floor(Math.random()*moves.length)];
    for (var depth = 1; depth <= limit; depth++) {
      var best = -Infinity, candidate = choice;
      for (var i = 0; i < moves.length; i++) {
        var score = checkerBotTry(moves[i],-1,depth,best,Infinity,budget,rules);
        if (budget.expired) break;
        if (score > best) { best=score; candidate=moves[i]; }
      }
      if (budget.expired) break;
      choice=candidate;
    }
    checkersLastFrom=choice.from; checkersLastTo=choice.to;
    checkerDo(choice,true);
  }
