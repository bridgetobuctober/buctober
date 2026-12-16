# Pirates Stats App

A lightweight, ad-free Pittsburgh Pirates stats app for Windows. The owner streams live, and the MLB website's ads and video slow his PC enough to make his camera lag, so this app must stay **light**: plain HTML/CSS/JS, no frameworks, no build step, no ads, no autoplaying media.

Built as a preview in Claude (chat) on Dec 1–2, 2026. **Next phase: make every page pull live data from the MLB Stats API** (see "Live data plan" below).

## Files

| File | View |
|---|---|
| `hitting.html` | Hitting stats (start page) |
| `pitching.html` | Pitching stats |
| `hitting-splits.html` | Hitting splits: combine any number of split dropdowns (**live** from the API) |
| `pitching-splits.html` | Pitching splits: the same, from the pitchers' side (**live** from the API) |
| `schedule.html` | Schedule (**live** from the API) |
| `roster.html` | Roster (depth chart, 40-man, active, transactions) |
| `standings.html` | MLB standings (divisions and wild card) |
| `prospects.html` | MLB Pipeline's Pirates Top 30 prospects (reads `data/prospects.js`) |
| `update-prospects.ps1` | Downloads the prospect lists into `data/prospects.js` (the launcher runs it once a day) |
| `earned-wl.js` | Earned W-L rules and loaders, shared by `pitching.html`, `pitching-splits.html`, `player.html` and the test (loaded with a `<script>` tag) |
| `tests/earned-wl-test.html` | Unit test for Earned W-L: open it in Edge; checks the rules on made-up games and Paul Skenes' 2025 starts |
| `player.html` | One player's profile (opened by clicking a name anywhere; **live** from the API and Savant) |
| `player-link.js` | Shared name-link helper `PL.a(name, id)`, loaded on every page that lists players |
| `player-contracts.js` | Contract status, service time, options, FA year and salaries per player id. **Generated** by `update-contracts.py`; don't edit by hand |
| `update-contracts.py` | Builds `player-contracts.js` from Ethan Hullihen's spreadsheet `data/Pirates Spreadsheets.xlsx` ("Future Start" tab). Run `python update-contracts.py` after replacing the spreadsheet (needs `openpyxl`) |
| `game.html` | One game: Box score, Plays, Videos, Recap (opened from the schedule; **already live** from the API) |
| `index.html` | Forwards to `hitting.html` (the website's front door) |
| `.github/workflows/pages.yml` | Publishes the site to GitHub Pages on each push to `main` and daily at 10:00 UTC; a Windows job runs `update-prospects.ps1` first so the site gets a fresh `data/prospects.js` (if it fails, the rest still publishes) |
| `Pirates Stats.cmd` | Launcher: opens `hitting.html` in an Edge `--app` window with its own profile (`%LOCALAPPDATA%\PiratesStatsApp`), so it has no tabs, extensions or address bar; then runs `update-prospects.ps1 -MaxAgeHours 20` hidden in the background |

Each page is a single self-contained HTML file with inline CSS and JS (shared scripts: `earned-wl.js`, `player-link.js`, `player-contracts.js`). The data is currently **embedded** as JS arrays or CSV strings (a snapshot pulled Dec 1, 2026). The menu links between pages with relative `href`s and opens them in the same window.

## Website (decided Dec 12, 2026)

- Shared as a **public GitHub Pages site**, linked from the show's Patreon as "something we built", not listed as a paid tier perk (keeps it fan use under MLB's non-commercial terms). Not promoted elsewhere.
- Every page carries `<meta name="robots" content="noindex, nofollow">` so search engines don't list it. Keep it on new pages. No `robots.txt` block on purpose: crawlers must be able to read the noindex tag.
- Only the pages, the shared `.js` files (`earned-wl.js`, `player-link.js`, `player-contracts.js`), `Images/` and `data/prospects.js` are published (see the workflow); notes like this file stay in the repo only.

## Design rules (owner's choices, keep them)

- **Background** `#333333`; **text** `#DDDDDD`.
- **Gold `#997E3B`** is the main accent: rules under headers, active tabs and buttons, sort arrows, labels.
- **Red `#AB1E2E`** is for very light, sparing use only ("a little goes a long way"). Current uses:
  - a 2px underline on the team leader in each stat column
  - the "Today" line in the schedule table
  - the wild card cut line
  - "No longer on 40-man" tags
  - the top (good) end of the Statcast percentile chart on player pages (owner's OK, Dec 12, 2026)
- Supporting greys: line `#454545`, alternate row `#383838`, bar/header `#2b2b2b`, dim text `#9a9a9a`. Dark theme only.
- **Fonts** (Google Fonts): Barlow Condensed 700 for titles, Barlow Semi Condensed for numbers and tables (`tabular-nums`), Barlow for body text. Owner wants clean, not generic, and nothing that looks AI-made.
- **Header**: sticky bar with a ☰ menu button on the left, page title ("**Pirates** Hitting" with "Pirates" in gold), and an as-of note on the right.
- **Menu** (slide-out drawer), in this order: Hitting stats, Pitching stats, Hitting splits, Pitching splits | Roster, Schedule, Standings, Top 30 Prospects | About (Soon). Standings replaced "Latest news".
- **Row highlighting**, the same on every table:
  - Clicking a row turns it gold with black text.
  - Dragging across rows highlights a range; Ctrl-click toggles one row; Shift-click highlights a range from the last row picked.
  - Clicking the only highlighted row clears it; Esc clears.
  - On touch devices, a tap toggles a row.
  - Highlights are keyed by player or team name, so they carry across tabs and re-sorts.
- **Filter + Clear** (hitting and pitching pages): when rows are highlighted, a bar shows "N highlighted · Filter · Clear". Filter shows only the highlighted players, across time-frame tabs, until Clear or Esc.
- **Sortable columns** on the stat pages: click a header to sort; the first click shows the "best" values first (lowest ERA/WHIP/FIP/BB%/IRS%, highest everything else); a second click flips it.
- Tables scroll sideways on narrow screens, with a sticky first (name) column.
- **Avoid a CSS class named `sel` on anything except highlighted rows.** A dropdown label once used `.sel` and broke row highlighting; dropdown labels now use `.dd`.

## Pages

### Hitting (`hitting.html`)
- **Time-frame tabs:** 2026 (season) | Past week (last 7 days) | Last 15 games (the team's last 15 games) | Last 90 days. There is also a Min PA dropdown.
- **Standard table:** Player, Pos, G, PA, AB, R, H, 2B, 3B, HR, RBI, BB, SO, SB, CS, AVG, OBP, SLG, OPS, plus a totals row.
- **Advanced table:** PA, BB%, K%, BB/K, ISO, BABIP, wOBA (estimated, using linear weights .69 uBB / .72 HBP / .88 1B / 1.25 2B / 1.59 3B / 2.04 HR), XBH, TB, AB/HR, HBP, SB%, P/PA.
- All rates are computed from counting stats, so the shorter time frames work the same way.
- **Future:** Baseball Savant / Statcast section below Advanced.

### Hitting splits (`hitting-splits.html`)
- The owner's key ask: pick several splits at once (e.g. Home games + vs. Left + Pre All-Star) and see them all applied, with a team **Totals** row.
- **The MLB API can't combine splits** (`sitCodes=h,vl` returns each split separately; `combineSits` is ignored, checked Dec 3, 2026). So the page downloads every final game's play-by-play (`/api/v1.1/game/{pk}/feed/live?fields=…`, ~15 KB gzipped each), boils it down to one record per PA (plus runs, SB, CS) and adds them up itself.
- Saved in `localStorage` per season (`pghSplits:YYYY`, bump `VER` when the record format changes); later visits only fetch new games. Chosen dropdowns are saved in `pghSplitF`.
- **Dropdowns**, one per heading (MLB's single "Game" and "At-Bat" lists are split up so they can be combined):
  - Game: Home/Away, Day/Night, Surface, Month, All-Star, Day of week, Opponent (vs. NL / AL / NL Central / each team), Result (won, lost, after a win/loss, one-run, extra-inning games)
  - At-Bat: Batting (L/R), Pitcher (vs. L/R), Pitcher role (starter/reliever), Score (ahead, behind, tied, late & close), Inning, Outs, Runners, Count
  - Lineup: Batting order, Position
- Season dropdown (2015 to now), Min PA, Reset splits; same tables, sorting, highlighting and Filter/Clear as the hitting page. Totals = the whole team in that split (ignores Min PA; with Filter on, just the filtered players).
- **Checked against MLB's own single splits for 2026** (60 sitCodes): PA, AB, H, 2B, 3B, HR, BB, SO, RBI match exactly. Rules learned from that check:
  - Outs, runners and score are read **at the final pitch** (after any steal or pickoff during the at-bat), not at the start.
  - Count splits use the count **before the final pitch**; an intentional walk counts as ahead (3-0).
  - Late & close = 7th inning or later with the score within one run.
  - A pinch hitter who enters with two strikes and strikes out leaves the K with the batter he replaced (walks similar with the count in the batter's favour).
  - A strike-'em-out-throw-'em-out runner is charged with a CS.
  - In at-bat splits G counts games with a PA in that split; MLB shows R/SB/CS as 0 there, but this page counts them in the situation they happened.
  - Known small gaps: season CS 27 vs MLB 29; one bench player's G (Callihan 37 vs 40).

### Pitching splits (`pitching-splits.html`)
- Same idea and engine as Hitting splits, read from the Pirates pitchers' side: one record per batter faced (plus runs charged, and pitches/outs outside a finished PA). Separate cache: `pghPSplits:YYYY` (its own `VER`), dropdowns in `pghPSplitF`.
- **Dropdowns:** Game (same as hitting) | Outing: Role (as starter / as reliever, per outing), Days of rest (from his previous Pirates outing: none, 1–4, 5+), Part of outing (first inning pitched, first batter faced), Pitch count (1–15 … 121+, first 75 / 76+, first 100 / 101+) | At-Bat: Batter (vs. L/R), Batting order (opponent's slot), Score, Inning, Outs, Runners, Count (pitcher ahead/behind).
- Same Standard and Advanced columns as the pitching page, plus opponents' AVG/OBP/SLG/OPS in Advanced; IR/IRS/IRS% appear when As reliever is picked. Role column = season role (SP if GS ≥ half of G; POS from the player's `primaryPosition`).
- EW / EL (same rules as the pitching page) are worked out while parsing each game and stored with the outing (VER 5 added them). Like W/L they need whole games, so they're "—" with at-bat splits; pitchers with no starts in the split also show "—".
- W, L, SV, HLD, BS, GS and IR/IRS come from each game's boxscore pitching line, so they only show without at-bat splits (otherwise "—").
- **Checked against MLB's pitching splits for 2026:** season, home, as starter and as reliever match on every stat for every pitcher. In at-bat splits BF, H, HR, BB, SO match; outs are within ~0.5%.
  - Runs are charged to `runners[].details.responsiblePitcher`, earned from `details.earned`.
  - GO/AO = balls in play that weren't hits (outs, fielder's choices and errors), split by `hitData.trajectory` (anything with "ground" is a GO).
  - Pitches are credited to whoever was on the mound when thrown (pitching changes can come mid at-bat).
  - MLB's "first batter" split covers every outing, starters included. MLB's count splits count pitches *at* that count, so P/IP there differs; PA stats match.
  - Days of rest can't be checked (MLB returns nothing for `dr1`–`dr5` at team level) and only counts Pirates outings.

### Pitching (`pitching.html`)
- Same tabs as hitting, plus All | Starters | Relievers buttons and a Min IP dropdown.
- **Role rule:** SP if games started ≥ half of games in that time frame, otherwise RP; position players who pitched are POS.
- **Standard table:** W, L, ERA, G, GS, SV, HLD, BS, IP, H, R, ER, HR, BB, SO, HBP, WHIP.
- **Advanced table:** IP, BF, K%, BB%, K-BB%, K/9, BB/9, HR/9, H/9, K/BB, FIP (constant 3.10), BABIP (ignores sacrifices), GO/AO, Strike%, P/IP.
- **Relievers only:** also IR, IRS, IRS% (`inheritedRunners`, `inheritedRunnersScored`).
- IP comes from the API as a string like `"150.1"`; convert it to outs for any math.
- **EW / EL (Earned Wins / Earned Losses)**, owner's custom stat, right after W and L. Starts only; relievers show "—".
  - EW: IP ≥ 5.0, ER ≤ 3, team ahead by 1+ when he left, and the team's lead never drops below 1 afterwards.
  - EL: ER > 3 (any IP), team behind by 1+ when he left, and the team never ties or leads afterwards.
  - Anything else (including leaving with the game tied) is a no-decision. "When he left" = score after the last play where `matchup.pitcher.id` is him; IP/ER from that game's boxscore line.
  - The rest of the page is still the snapshot, but EW/EL load **live** (`earned-wl.js`): one schedule call, then one trimmed `feed/live` per final game for the Pirates' starter, saved in `localStorage` as `pghEWL:YYYY` (~8 KB a season; only new games are fetched). Time-frame tabs count starts by date. Matched to the snapshot by player name.
  - Test case (`tests/earned-wl-test.html`): Paul Skenes 2025 is 10-10, earned 10-3 (EL 4/8, 6/25, 8/12; EW = his 10 W games). 2026: team earned 40-25, Skenes 10-5.

### Schedule (`schedule.html`)
- **Live** from the API since Dec 16, 2026, with the real date (Eastern). `?today=YYYY-MM-DD` pretends it's another day, for checking views against a past week.
- **Tabs:** Full season | Last 7 days | Month (dropdown plus ‹ › arrows; March is folded into April like Baseball-Reference) | Next 7 days | Next 14 days. A **Season** dropdown (2012 to next season) shows with Full season and Month.
- **Default season:** this year; once this year's last game has passed and MLB has posted next year's schedule, next year (so in the winter it opens on the coming season). Month defaults to the current month in season, else the first (upcoming) or last (past) month. Only the tab is remembered (`pghSchedView`).
- **Data:** one schedule call per season, `gameType=R&hydrate=decisions,linescore,probablePitcher&fields=…` (~200 KB unzipped). Saved trimmed in `localStorage` `pghSched:YYYY`; a season saved 2+ days after its last game, all final, is never fetched again. On an API error the saved copy is shown and the header says "Offline · saved …". Refresh link in the header.
  - Postponed games are listed under `dates[].date` (the original day); their `officialDate` is the makeup date. `status.startTimeTBD` games show "Time TBD" (their `gameDate` is a placeholder, e.g. 4:33 AM).
  - Old seasons can take 5+ s the first time (MLB builds them); 2019 did.
- **Full season and Month:** a Baseball-Reference-style table with Gm#, Date, @, Opp, W/L, R, RA, Inn, W-L, Streak, Win, Loss, Save.
  - **Inn** is blank for 9-inning games and shows the final inning otherwise (extras, or a shortened game). **W/L** shows "W-wo" / "L-wo" for walk-offs, like B-Ref (owner, Dec 14, 2026).
  - Both come from the schedule's `hydrate=linescore`: innings = number of linescore innings; walk-off = the home team won, batted in the last inning, and wasn't ahead before that half-inning. Checked: all 24 of 2026's marks match the old snapshot.
  - Upcoming rows show time (ET), ballpark and probables instead. A game in progress shows "Live · Top 5th · score" with a Box link.
  - A red "Today" divider separates played and upcoming games.
  - Postponed games are dimmed rows.
- **Last 7 days cards:** final score, team records, W/L/SV pitchers and every HR.
  - Each name has a season-total count right after that game: `W Bubba Chandler (8)`, `SV Mason Montgomery (13)`, `HR Ryan O'Hearn (18)` (two in a game: `(17, 18)`).
  - The counts come from each card's box score, `/api/v1/game/{pk}/boxscore?fields=…` (~20 KB): `stats.batting.homeRuns` for who homered, `seasonStats` for the totals. The schedule's `scoringplays` hydrate is no use here (its descriptions are unfilled templates). Saved per game in `pghSchedBox` (last 60). Checked against the old snapshot for Sep 8–13, 2026: all match.
- **Next 7 and Next 14 days cards:** teams with records entering the game, ballpark, time (ET), and probables with W-L in parentheses. Today's games count as "next" until final.
  - Probables' W-L: one `/api/v1/people?personIds=…&hydrate=stats(group=[pitching],type=[season],season=YYYY)` call (the schedule's `probablePitcher(stats(...))` hydrate returns nothing; checked Dec 16, 2026). All teams combined.
- When a card view is empty (offseason), it says when the last game was and when the next one is ("Opening Day" for game 1).
- A gold left edge on a card marks a home game.

### Game (`game.html`)
- Opened from the schedule: the **Box ›** link on a played row, double-clicking a played row, or clicking a Last 7 days card. URL is `game.html?date=YYYY-MM-DD&g=N` (`g` = game of a doubleheader); the page looks up the `gamePk` from the schedule API. `game.html?pk=…` also works.
- Header has a back arrow (`history.back()`, falls back to `schedule.html`) left of the ☰ menu. Title is "Away at Home" with Pirates in gold.
- Top: line score (R H E, team records after the game) and W / L / SV with the pitcher's record.
- **Tabs** (kept in the URL hash, e.g. `#plays`): Box score | Plays | Videos | Recap.
  - **Box score:** each team's batters (AB R H RBI HR BB K LOB, season AVG/OPS; subs indented with their a-/b- notes) and pitchers (IP H R ER BB K HR PC-ST, ERA, decision note), plus the API's batting/baserunning/fielding notes and game info. Rows highlight like every other table.
  - **Plays:** by half-inning with R/H/E/LOB, substitutions and steals as dim lines, scoring plays with a gold edge and the score; each at-bat has a collapsible pitch list (pitch, type, mph, count, ABS challenges). All plays / Scoring plays chips.
  - **Videos** and **Recap** use `/api/v1/game/{pk}/content` and load only when their tab is opened. Videos show 480px-wide thumbnails (grid columns at least 400px); clicking one opens a popup player (a native `<dialog>`, like baseball.theater) with the title, "N of M", ‹ › buttons (arrow keys work too) and ✕. Esc or a click outside closes it, and closing clears the video's `src` so the download stops. A video loads only when opened (mp4Avc playback). The recap keeps only paragraphs and plain links from the MLB.com article (embeds and scripts are dropped).
- Box score and plays come from `/api/v1.1/game/{pk}/feed/live`. A Refresh button shows for games that aren't final.

### Player (`player.html`, added Dec 12, 2026)
- **Every player name links here** (stat pages, splits, roster tables and depth chart, schedule W/L/SV/HR/probables, prospects, game box score and decisions) through `player-link.js`: `PL.a(name, id)` makes `player.html?id=…` when the page has the MLB id, else `?name=…`. A capture-phase `pointerdown` listener stops row highlighting when the click/tap is on a name; clicking anywhere else on the row still highlights. Schedule cards ignore clicks on names (so they don't open the box score). **Use `PL.a` for player names on any new page.**
- Name lookup: `/api/v1/people/search?names=…&sportIds=1,11,12,13,14,16&hydrate=currentTeam`, exact match ignoring accents, Pirates org first, then active.
- Layout: big "NAME #num" (name in all caps), position under it (pitchers: Starting/Relief by this season's GS ≥ half of G). Then Profile | season tiles + Last 7 Days + Last 10 Games side by side, then Full Season, Career, Statcast percentiles, Top 10 Lists, Salaries (only when `player-contracts.js` has salaries for him; otherwise no section at all, owner Dec 13, 2026), Transactions, Links. Season tiles show AVG, OBP and SLG as separate tiles.
- **Season** = this year once its regular season has started (`/api/v1/seasons/YYYY`), else last year. **Last 7 days** ends today, or on `regularSeasonEndDate` once the season is over. Last 7 / Last 10 are summed from `stats=gameLog` (note `stats=lastXGames` ignores the count unless `limit=` is set).
- **Acquired** = latest transaction to his current org with typeCode TR (Trade), SFA (Free agency, or International signing when never drafted and it's his first transaction), CLW (Waiver claim), R5, PUR, SGN (Drafted when that org drafted him). **Drafted/Signed** from `hydrate=draft` (latest draft; earlier unsigned drafts in the tooltip).
- WAR / wRC+ / wOBA / FIP / xFIP / ERA- come from `stats=sabermetrics` (MLB's own, FanGraphs-style; **not** bWAR, and OPS+ isn't available). Nickname = API `nickName`.
- **Full Season (hitters)** advanced row includes RISP AVG between wOBA and wRC+, from `stats=statSplits&sitCodes=risp&group=hitting&season=YYYY` (a traded season may come back one row per team; then it's summed).
- **Career** = MLB and minor leagues in one table, like Baseball-Reference (owner, Dec 14, 2026): columns Year, Age, Team, Lvl, then the stats. Each year shows its minor-league rows first, then MLB. A season with 2+ teams shows a bold "N teams" total (levels joined low to high, e.g. "A+-AA"), then each team dimmed. Age = age on June 30 of that season (B-Ref's rule).
  - MLB: `yearByYear` + `career`, plus wRC+ and WAR (FIP and WAR for pitchers) per season from one `stats=sabermetrics&seasons=debutYear,…,now` call (season totals and per-team rows). Career WAR is the sum of seasons; career wRC+ is PA-weighted and FIP innings-weighted (approximations).
  - Minors: `stats=yearByYear,career&leagueListId=milb_all` for everyone (it includes the "N teams" total rows; dropping them was why Plaz showed only one 2025 team). Its `career` returns one row per level plus a `sport.abbreviation` "Minors" row: that one is the Minor League Career footer. WAR/wRC+/FIP and EW/EL are "—" on minor-league rows.
  - Levels: `sport.abbreviation`, with rookie leagues as DSL/FCL/ACL/GCL/AZL/Rk by league name, and the pre-2021 names A(Full) → A, A(Adv) → A+, A(Short) → A-, ROA → Rk.
- **Statcast:** from Baseball Savant's player page (`baseballsavant.mlb.com/savant-player/<nameSlug>`, the page the Savant link opens; 2.5–3.3 MB, 170–360 KB gzipped). The page's `serverVals` block is parsed for `statcast` (every season's values and percentiles), `metricSummaryStats` (league average and spread, used to place players short of the minimum) and `pitchHandedBreakdown` (pitch usage vs. L/R). Only the parts used are kept, 12 h, in `localStorage` `pghSav:<id>` (~3 KB). Diverging color like Savant: grey at 50, the app red `#AB1E2E` toward 100, muted blue (`#5f8fbf`) toward 0, number in each dot (white text on dark dots).
  - **Savant is slow the first time** a player's page is built there: 2–5 s before it sends anything (about 0.2 s once it has a copy); every MLB API call on the page is done in under 1 s. So the page is drawn without it: the Statcast section shows "Loading Statcast from Baseball Savant…" and is filled in when it arrives (or "Couldn't load…"). Measured Dec 14, 2026: Mitch Keller's page up at 0.6 s, Statcast at 4.5 s.
  - The metric list, groups and rules are copied from Savant's own chart code: hitters Value (Batting/Baserunning/Fielding Run Value), Batting, Fielding (Range OAA, Arm Value, Arm Strength, 1B Receiving), Catching (Blocks, CS Above Avg, Framing, Pop Time), Running; pitchers Value (Pitching/Fastball/Breaking/Offspeed Run Value), Pitching (… GB %, Extension). No spin rows (owner). A metric shows if he has it in any season; Range/Arm/1B/Sweet-Spot/Bat Speed/Squared-Up only with a value this season; Catching only with a catching value this season.
  - The actual value is on the right of each bar. **Unqualified** (value but no percentile): lighter bar and a small dot with no number, placed where he'd rank from the league average and spread (normal curve, as Savant does).
  - Diverging color like Savant: grey at 50, the app red `#AB1E2E` toward 100, muted blue (`#5f8fbf`) toward 0, number in each dot (white text on dark dots).
  - **Pitch Usage (pitchers):** "YYYY Pitch Usage" beside the percentiles: per pitch, usage vs. LHH (left), run value vs. LHH | pitch name | run value vs. RHH (middle), usage vs. RHH (right); most used first; all bars gold; pitches under 1% of his total left off (as Savant does). Matches Savant for Skenes 2026.
- **Top 10:** `/api/v1/stats/leaders` with `statGroup`, `playerPool=all` for counting stats and `qualified` for rate stats (all-pool rate leaders are tiny samples), `limit=25`, keep rank ≤ 10 ("T-" when tied).
- **Links:** Baseball-Reference from the `lahman` xref id (same as B-Ref's), FanGraphs from the `fangraphs` xref id (omitted if none), MLB.com and Savant from `nameSlug`.
- **Earned W-L (pitchers):** an "Earned W-L" tile (only if he started a game this season) and EW / EL columns after W / L in Full Season and Career (rows with no starts show "—"). `EarnedWL.loadPitcher(id, seasons)` in `earned-wl.js` reads his `gameLog` for each season he started, then one trimmed `feed/live` per start for his team, saved in `localStorage` as `pghEWLp:<id>` (~10 bytes a start; only Final games are saved). Pirates starts already in `pghEWL:YYYY` are reused. Cells show "…" while loading and the header note counts "Checking starts for Earned W-L: N of M". Checked: Skenes 2025 10-3, 2026 10-5; Luke Weaver's 106 career starts load in ~5 s the first time.
- **Inherited runners (relievers only):** when the page calls him RP (this season's GS < half of G), IR and IRS are added to Last 7 Days and Last 10 Appearances (summed from the game log), and IR, IRS, IRS% to Full Season and Career (`inheritedRunners`, `inheritedRunnersScored`). Not on the top tiles. Starters don't get these columns.
- **Transactions** (from `hydrate=transactions`): only team changes, newest first, 15 shown with "Show all N". Kept: TR, SGN, SFA, CLW, R5, PUR, REL, DFA (elected FA), DES, plus OUT/SE/CU/OPT/ASG only when he lands on a different team. Dropped: IL/status changes, number changes, rehab, spring-training invites, February/March assignments to an MLB club (spring camp), All-Star teams, alternate sites, winter and fall league teams (`/api/v1/teams?sportId=17`, cached 30 days in `pghWinterTeams`), and the same-day "assigned to [affiliate]" right after a trade or signing. Two or more options/recalls with the same club in one season collapse into one "Options & recalls" line (date range, counts, the farm teams), placed where the season's last one was.
- **Contract status, service time, MiLB options, FA year, salaries:** from Ethan Hullihen's Pirates payroll spreadsheet (owner's copy in `data/`, git-ignored so it's never published), converted by `update-contracts.py`, which matches names to MLB ids through the live 40-man roster and only reads rows above "Total" (the rows below are players who have left). Mapping on the "Future Start" tab:
  - B Projected Service Time → Service Time ("7.163" = 7 years, 163 days; updated after each season). C Options → MiLB Options ("n/a" → "N/A", else the number left).
  - Players with a contract (E Contract Years filled): Contract Status = "N yr / $total (first-last)" where total = Base Salary + Signing Bonus + Buyout 1 + Other, plus "$X club option for YYYY ($B buyout)". Columns O–Y are 2024–2034; a number is that year's salary (Salaries section), **blue fill (FF00B0F0) = club option**.
  - Players without a contract: Contract Status = their 2027 cell (`STATUS_YEAR` in the script): Min → "Pre-Arbitration", ArbN → "Arb Year N".
  - FA Year = the year after the last filled year column (assumes he stays in MLB every year); a contract ending in a club option shows "2031 (2032 if the club option is picked up)".
  - The page footer credits the spreadsheet and its "Updated" date (cell B1). Missing fields show "Unknown"; the Salaries section only appears when he has salaries.

### Roster (`roster.html`)
- **Tabs:** Active roster | 40-man roster (default) | Depth chart | Transactions (order and default set by the owner, Dec 13, 2026). No coaches tab and no non-roster tab (the owner may add NRI in spring).
- **Position players always come before pitchers.**
- **Depth chart:** position cards pinned to spots on a thin gold outline of a generic field (330 ft lines, 400 ft CF, 90 ft bases, infield arc, mound). Only fair territory is drawn, with straight foul lines, and it's flattened a bit like a lower camera angle. The field keeps its proportions, so the lines and cards stay lined up. A PNC Park outline was tried and dropped.
  - The starter is listed first in bold; each player shows jersey number and B/T (from the 40-man roster).
  - Rotation and Bullpen cards go below the field.
  - The diamond collapses to a grid, then a single column, on smaller screens.
- **40-man roster:** grouped Catchers / Infielders / Outfielders / Pitchers; columns #, Name, Pos, B/T, Ht, Wt, Age, Born (M/D/YY, short so it fits on a phone), MiLB Options (options left, from `player-contracts.js` by MLB id; owner Dec 14, 2026, replaced MLB debut). `R40` rows end with the MLB id.
- **Active roster:** shows the API's current active roster (owner's choice, Dec 2, 2026). In the offseason the API lists the whole 40-man as active, so this tab matches the 40-man tab until Opening Day. The red tag code is kept for any player not on the 40-man.
- **Transactions:**
  - One log only. A plain-English "Lately" summary was tried and removed (the owner found it hard to read).
  - **Filters:** type chips (All | Trades | Signings | Roster moves), a **Timeframe** dropdown (Last 15 days (default), each month of the season newest first, All of the year), and a player dropdown.
  - The player dropdown lists only players with moves in the current timeframe and type. If the picked player isn't in the new list, it resets to All players.
  - Identical repeat entries are deduped, and the team-wide jersey swaps (42 on Jackie Robinson Day, 21 on Roberto Clemente Day) are collapsed to one line each.

### Standings (`standings.html`)
- **Full MLB standings** (owner, Dec 14, 2026). Mode chips at the top: **Divisions** (default, not remembered) | **Wild Card**.
  - Divisions: NL Central, NL East, NL West, AL East, AL Central, AL West (division ids 205, 204, 203, 201, 202, 200). The Pirates summary sits on the NL Central heading.
  - Wild Card: NL Leaders, NL Wild Card, AL Leaders, AL Wild Card. Leaders = the three division leaders ranked by PCT, with GB from the best of them; wild card tables show the 12 non-leaders with a red cut line. The cut line legend only shows in this view.
  - One call covers both leagues: `leagueId=103,104`. Expanded EAST/CENT/WEST are against the divisions of the team's own league (matched by division name), INTER against the other league.
- **View buttons:** All | Standard (default) | Expanded. The choice is remembered in `localStorage`.
- **Standard columns:** Team, W, L, PCT, GB (WCGB in the wild card table), L10, STRK, RS, RA, DIFF, HOME, AWAY, ≥ .500.
- **Expanded columns:** X-W/L, 1-RUN, EXTRA, DAY, NIGHT, GRASS, TURF, vs LHP, vs RHP, EAST, CENT, WEST, INTER. The Expanded view keeps Team, W and L.
- The Pirates row has a gold left edge. Clinch letters: z, y, x, w (from `clinchIndicator`), e (wild card and division elimination numbers both `E`).
- **Live, with a date picker** (Dec 4, 2026): a native date input (calendar icon) with ‹ › day buttons, defaulting to today; the picked date goes in the URL hash (`#2026-07-15`). Standings are "after all games on that date" (`&date=` on the standings endpoint includes that day's games, checked). One `regularSeason` call gives everything, wild card rank/WCGB included.
  - The API returns **nothing** for dates outside the regular season, so the page reads `/api/v1/seasons/YYYY?sportId=1`: after `regularSeasonEndDate` it shows that season's final standings; before `regularSeasonStartDate` it shows the previous season's final.
  - Earliest date 2012-03-01; the cut line is after 3 from 2022, after 2 before. The last good response is cached in `pghStandLast` for offline use.

### Top 30 Prospects (`prospects.html`)
- One sortable table: Rank, Player, Position, Top 100, Pos rank, Level, ETA, Age, Ht / Wt, Bats, Throws. No Team column (all Pirates) and **no player photos** (owner's choice, Dec 3, 2026).
- **Top 100** = the player's spot on MLB Pipeline's overall Top 100 (blank if not on it). **Pos rank** = his spot on Pipeline's top 10 at his position (e.g. "#1 RHP"); Pipeline only publishes a top 10 per position (C, 1B, 2B, 3B, SS, OF, RHP, LHP), so most players have none.
- Level comes from the player's current team (`sport.abbreviation`); rookie-level teams show as FCL or DSL. The full team name is the cell's tooltip. Age is computed from the birth date as of today.
- **Filter dropdowns** at the top: Position (Hitters, Pitchers, or one position; a multi-position player like C/1B matches each of his positions), Level, ETA, Age. Options come from the players on the list; picks are saved in `pghProspF`; a Reset filters button shows when any is set. The heading shows "Showing N of 30" and the Top 100 / position counts for what's shown.
- Same row highlighting as every other table. Sorting: first click is best first (lowest rank, highest level, soonest ETA, youngest, tallest).
- **Data source: MLB Pipeline, not the Stats API.** `data-graph.mlb.com/graphql`, persisted query `GetPlayerRankings` (sha256 `db9e4351…46ac4d`, taken from MLB.com's prospects page bundle), variables `{"slug": "sel-pr-YYYY-<list>", "limit": N}`. Lists: `pirates` (30), `top100`, and `c`, `1b`, `2b`, `3b`, `ss`, `of`, `rhp`, `lhp` (10 each). Match players across lists by `player.id`. The request needs a `Content-Type: application/json` header or it gets a 400; ad-hoc (non-persisted) queries are refused.
- That endpoint **only sends CORS headers for mlb.com origins**, so a `file://` page can't fetch it (checked Dec 3, 2026). Hence `update-prospects.ps1` saves a trimmed copy as `data/prospects.js` (`window.PROSPECTS = {season, updated, players}`), which the page loads with a `<script>` tag (works from `file://`). It picks the newest season whose Pirates list isn't empty (next year's lists appear in late winter), writes via a temp file, and logs to `data/prospects-update.log`. `data/` is git-ignored.
- PowerShell 5 notes: decode the response bytes as UTF-8 yourself (no charset is sent, so accented names get mangled otherwise), and its JSON writer flattens one-item nested arrays, so the position rank is stored as text ("1 RHP", or "4 1B, 9 OF").

## MLB Stats API (`https://statsapi.mlb.com`)

The Pirates' `teamId` is **134**. The NL's `leagueId` is **104**. Opponents used so far: MIL 158, KC 118, STL 138, DET 116.

| Need | Endpoint |
|---|---|
| Season hitting/pitching by player | `/api/v1/stats?stats=season&group=hitting\|pitching&season=YYYY&teamId=134&playerPool=ALL&limit=80` |
| Date-range splits | same, with `stats=byDateRange&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` |
| Last 15 games | find the team's last 15 game dates from the schedule, then use `byDateRange` from the first of them to today |
| Schedule with results | `/api/v1/schedule?sportId=1&teamId=134&season=YYYY&gameType=R&startDate=…&endDate=…&hydrate=decisions,venue,probablePitcher` |
| HRs in a game | the game's boxscore (`stats.batting.homeRuns`); the schedule's `scoringplays` descriptions are unfilled templates |
| Season totals as of a game (W/L/SV/HR counts) | `/api/v1/game/{gamePk}/boxscore`: each player's `seasonStats` |
| Probable pitcher records | `/api/v1/people?personIds=…&hydrate=stats(group=[pitching],type=[season],season=YYYY)` (the schedule hydrate doesn't work) |
| Depth chart / 40-man / active | `/api/v1/teams/134/roster?rosterType=depthChart\|40Man\|active&hydrate=person` (add `&date=YYYY-MM-DD` for a specific day) |
| Transactions | `/api/v1/transactions?teamId=134&startDate=…&endDate=…` |
| Standings and expanded splits | `/api/v1/standings?leagueId=104&season=YYYY&standingsTypes=regularSeason&hydrate=team` (`records.splitRecords`: home, away, lastTen, oneRun, extraInning, day, night, grass, turf, left, right, winners, xWinLoss; plus `divisionRecords` and `leagueRecords`) |
| Wild card order | same, with `standingsTypes=wildCard` |

### Gotchas we hit
- **Team-scoped stats exclude time with other teams.** `teamId=134` stats only cover the player's games as a Pirate. For a pitcher's record next to his name (probables, W/L counts), use all-team season stats; the boxscore's `seasonStats` gives this. Example: Lake Bachar was 0-1 as a Pirate but 1-3 overall including Miami.
- **Records in the schedule are after-game records.** `leagueRecord` on a finished game already includes that game. For "record entering the game", subtract the result.
- **Game times are UTC.** `gameDate` is UTC (a 7:10 PM CT game shows as the next day). Use `officialDate` for the date and convert times to America/New_York.
- **Postponed games** show up as their own entries with the makeup game listed separately; don't number them as games.
- **Rosters change shape by season.**
  - The depth chart lists the bullpen under position `P` and the rotation under `SP`; there is no separate closer slot.
  - In the offseason, `rosterType=active` with no date returns the full 40-man (40 players on Dec 2, 2026). With `&date=` set to a day in late September it returns the final season roster, which can include players who have since left.
- **Transactions need cleanup.** The feed includes many minor-league moves, exact duplicates (same text, different ids), and about 30 identical number-change rows on jersey days. Busy months (February, July) have 80–175 entries.
- **Check totals after any pull.**
  - Pitcher W and L should equal the team's record.
  - GS should equal games played.
  - Home + away (and day + night, L + R, divisions + interleague) should equal W-L.
  - The Pirates' RS and RA should match the sum of their schedule scores.

## Live data plan (next step)

1. Replace the embedded arrays in each page with `fetch()` calls to the endpoints above when the page loads, and compute everything client-side the same way it is now.
2. **Check that `fetch` to statsapi.mlb.com works from a `file://` page** (the API sends `Access-Control-Allow-Origin: *`, checked Dec 3, 2026; `game.html` already relies on it) (origin `null`) in the Edge app window. The API is public, so it should send permissive CORS headers. If it doesn't, either:
   - run a tiny local server (e.g. `python -m http.server`) from the launcher, or
   - add a one-click Python script that downloads JSON into a `data/` folder that the pages read.
3. Add a refresh button and an "updated N min ago" note on each page.
4. Cache the last good response in `localStorage`, so the page shows data when offline or when the API errors, with a note that it's stale.
5. Use the real date for "today" (schedule views, Lately window, Last 30 days).
6. Keep the pages light: fetch only what the current view needs, and don't poll constantly. A manual refresh, plus optionally every few minutes during a live game, is enough.
7. After the switch, re-run the total checks above against the live responses.

## Owner's wish list / later
- About page.
- Baseball Savant data under the hitting (and maybe pitching) tables.
- Non-roster invitee tab on Roster during spring training.
- He may trim the advanced columns later to the stats he cares about most.
