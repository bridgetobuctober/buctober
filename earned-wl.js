// Earned Wins (EW) and Earned Losses (EL), shared by pitching.html, pitching-splits.html, player.html and tests/earned-wl-test.html.
//
// Wins and losses are a team stat. The earned record keeps only the starts where the pitcher earned the result:
//   EW: 5.0+ IP, 3 or fewer ER, his team ahead by 1+ when he left, and it never gave up that lead (no tie, no deficit) afterwards.
//   EL: 4+ ER (any IP), his team behind by 1+ when he left, and it never tied or led afterwards.
// Every other start is a no-decision. Relief appearances are left out.
// "When he left" = the score after the last play where he was the pitcher (matchup.pitcher.id).
window.EarnedWL=(()=>{
  const TEAM=134,VER=1,CK="pghEWL:";
  // only what the rules need from /api/v1.1/game/{pk}/feed/live
  const FIELDS="gameData,datetime,officialDate,teams,home,away,id,liveData,plays,allPlays,result,awayScore,homeScore,matchup,pitcher,boxscore,players,person,fullName,pitchers,stats,pitching,inningsPitched,earnedRuns,gamesStarted,wins,losses";
  const ipOuts=ip=>{const[a,b]=String(ip||"0").split(".");return(+a||0)*3+(+b||0)};

  // plays: liveData.plays.allPlays; returns 1 = EW, -1 = EL, 0 = no-decision
  function decide(plays,pitcherId,isHome,outs,er){
    let last=-1;
    for(let i=0;i<plays.length;i++){const m=plays[i].matchup;if(m&&m.pitcher&&m.pitcher.id===pitcherId)last=i}
    if(last<0)return 0;
    let h=0,a=0;const diff=[];
    for(const p of plays){if(p.result){h=p.result.homeScore??h;a=p.result.awayScore??a}diff.push(isHome?h-a:a-h)}
    const left=diff[last];let lo=left,hi=left;
    for(let i=last+1;i<diff.length;i++){if(diff[i]<lo)lo=diff[i];if(diff[i]>hi)hi=diff[i]}
    if(outs>=15&&er<=3&&left>=1&&lo>=1)return 1;
    if(er>3&&left<=-1&&hi<=-1)return -1;
    return 0;
  }

  // the team's starter in one game: {pk, date, id, name, outs, er, W, L, dec}
  function fromFeed(feed,teamId=TEAM){
    const gd=feed.gameData,ld=feed.liveData,isHome=gd.teams.home.id===teamId;
    const bx=ld.boxscore.teams[isHome?"home":"away"],id=(bx.pitchers||[])[0];
    if(id==null)return null;
    const pl=(bx.players||{})["ID"+id]||{},s=(pl.stats||{}).pitching||{};
    const outs=ipOuts(s.inningsPitched),er=s.earnedRuns||0;
    return {pk:gd.game?gd.game.pk:undefined,date:gd.datetime&&gd.datetime.officialDate,id,name:(pl.person||{}).fullName||String(id),
      outs,er,W:s.wins||0,L:s.losses||0,dec:decide(ld.plays.allPlays||[],id,isHome,outs,er)};
  }

  // every final Pirates game of a season, one small record per start, saved per season;
  // finished games never change, so later visits only fetch new ones.
  // returns {starts:[{d, id, name, dec}], stale, missing}; onProgress(done, total) while downloading
  const getJSON=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
  async function loadSeason(season,onProgress){
    let cache=null;try{cache=JSON.parse(localStorage.getItem(CK+season))}catch(e){}
    if(!cache||cache.v!==VER)cache={v:VER,games:{}};
    let stale=false,list=[];
    try{
      const sch=await getJSON(`https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=${TEAM}&season=${season}&gameType=R&fields=dates,games,gamePk,officialDate,status,codedGameState`);
      for(const d of sch.dates||[])for(const g of d.games)if(g.status&&g.status.codedGameState==="F")list.push({pk:g.gamePk,d:g.officialDate});
    }catch(e){stale=true;list=Object.keys(cache.games).map(pk=>({pk:+pk}))}
    const todo=list.filter(g=>!cache.games[g.pk]);
    if(todo.length&&!stale){
      let i=0,done=0;if(onProgress)onProgress(0,todo.length);
      async function worker(){while(i<todo.length){const g=todo[i++];
        try{const r=fromFeed(await getJSON(`https://statsapi.mlb.com/api/v1.1/game/${g.pk}/feed/live?fields=${FIELDS}`));
          cache.games[g.pk]=r?[g.d,r.id,r.name,r.dec]:[g.d,0,"",0]}catch(e){stale=true}
        done++;if(onProgress)onProgress(done,todo.length)}}
      await Promise.all([1,2,3,4].map(worker));
      try{localStorage.setItem(CK+season,JSON.stringify(cache))}catch(e){}
    }
    const starts=list.filter(g=>cache.games[g.pk]).map(g=>{const c=cache.games[g.pk];return{d:c[0],id:c[1],name:c[2],dec:c[3]}}).filter(s=>s.id);
    return {starts,stale,missing:list.length-starts.length};
  }

  // one pitcher's starts for any team, over the given seasons (used by player.html).
  // Game logs say which games he started; each start's play-by-play is read once and saved per pitcher
  // in localStorage (pghEWLp:<id>, about 10 bytes a start). Pirates starts already saved by the
  // pitching page (pghEWL:YYYY) are reused. Returns {starts:[{season, team, dec}], stale}.
  async function loadPitcher(pid,seasons,onProgress){
    const key="pghEWLp:"+pid;
    let cache=null;try{cache=JSON.parse(localStorage.getItem(key))}catch(e){}
    if(!cache||cache.v!==VER)cache={v:VER,games:{}};
    let stale=false;const starts=[];
    const logs=await Promise.all(seasons.map(y=>getJSON(`https://statsapi.mlb.com/api/v1/people/${pid}/stats?stats=gameLog&group=pitching&season=${y}`).catch(()=>{stale=true;return null})));
    logs.forEach((r,i)=>{if(!r)return;(((r.stats||[])[0]||{}).splits||[]).forEach(s=>{
      if(+s.stat.gamesStarted>0&&s.game&&(!s.gameType||s.gameType==="R"))
        starts.push({pk:s.game.gamePk,season:String(seasons[i]),team:s.team?s.team.name:"",teamId:s.team&&s.team.id});
    })});
    const teamCache={};
    const fromTeam=g=>{
      if(g.teamId!==TEAM)return null;
      if(!(g.season in teamCache)){let t=null;try{t=JSON.parse(localStorage.getItem(CK+g.season))}catch(e){}teamCache[g.season]=t&&t.v===VER?t.games:null}
      const c=teamCache[g.season]&&teamCache[g.season][g.pk];
      return c&&c[1]===pid?c[3]:null;
    };
    const todo=starts.filter(g=>{
      if(cache.games[g.pk]!=null)return false;
      const t=fromTeam(g);if(t!=null){cache.games[g.pk]=t;return false}
      return true;
    });
    if(todo.length){
      let i=0,done=0;if(onProgress)onProgress(0,todo.length);
      async function worker(){while(i<todo.length){const g=todo[i++];
        try{
          const feed=await getJSON(`https://statsapi.mlb.com/api/v1.1/game/${g.pk}/feed/live?fields=${FIELDS},status,abstractGameState`);
          const r=fromFeed(feed,g.teamId);
          // only finished games are saved (a game in progress could still change)
          if(((feed.gameData||{}).status||{}).abstractGameState==="Final")cache.games[g.pk]=r&&r.id===pid?r.dec:0;
        }catch(e){stale=true}
        done++;if(onProgress)onProgress(done,todo.length)}}
      await Promise.all([1,2,3,4].map(worker));
    }
    try{localStorage.setItem(key,JSON.stringify(cache))}catch(e){}
    return {starts:starts.filter(g=>cache.games[g.pk]!=null).map(g=>({season:g.season,team:g.team,dec:cache.games[g.pk]})),stale};
  }

  const TIP="Earned W-L, starts only. EW: 5+ IP, 3 or fewer ER, left with the lead and the team never gave it up. EL: 4+ ER, left behind and the team never tied or led again. Every other start is a no-decision.";
  return {decide,fromFeed,loadSeason,loadPitcher,ipOuts,FIELDS,TIP};
})();
