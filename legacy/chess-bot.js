  function chessAIMove() {
    chessAITimer = null;
    if (!chessVsAI || chessTurn !== 'b' || chessOver) return;
    var moves = chessAll('b',chess);
    if (!moves.length) return;
    var level = document.getElementById('chessLevel').value;
    var limit = {veryeasy:1,easy:2,medium:2,hard:3,master:4}[level] || 2;
    var mistakes = {veryeasy:.55,easy:.22,medium:.05,hard:.01,master:0};
    chessEngineDeadline = Date.now()+380;
    moves.sort(function (a,b) { return Number(!!chess[b.to])-Number(!!chess[a.to]); });
    var ranking = moves.map(function (move) { return {move:move,score:0}; });
    for (var depth=1;depth<=limit;depth++) {
      var scored=[];
      for (var i=0;i<ranking.length;i++) {
        var move=ranking[i].move, next=engineBoardMove(chess,move,true);
        var score=engineSearch(next,'w',depth-1,-999999,999999);
        var repeats=engineRepeatCount(next,'w');
        if (repeats) score-=repeats>1?1800:320;
        if (move.from===chessAILastTo && move.to===chessAILastFrom && !chess[move.to]) score-=90;
        scored.push({move:move,score:score});
        if (Date.now()>=chessEngineDeadline) break;
      }
      if (scored.length!==moves.length && depth>1) break;
      if (scored.length) ranking=scored.sort(function (a,b) { return b.score-a.score; });
      if (Date.now()>=chessEngineDeadline) break;
    }
    var index=Math.random()<(mistakes[level]||0) ? Math.floor(Math.random()*Math.min(ranking.length,5)) : 0;
    var pick=ranking[index].move;
    chessAILastFrom=chessLastFrom=pick.from;
    chessAILastTo=chessLastTo=pick.to;
    chessDo(pick.from,pick.to);
  }
