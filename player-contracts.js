// Contract details for player.html, filled in by hand: there's no free data feed for these
// (Baseball-Reference and FanGraphs have them but don't allow automated use).
// Any field left out shows "Unknown" on the player page.
//
// Key each player by his MLB id: the number at the end of his MLB.com link
// (mlb.com/player/bryan-reynolds-668804 -> 668804), or in player.html?id=… after clicking his name.
//
// Fields (all text, written the way you want them shown):
//   contract     e.g. "8 yr / $106.75M (2023-30), club option 2031"
//   serviceTime  e.g. "6.123" (years.days)
//   options      e.g. "1 option left" or "Out of options"
//   faYear       e.g. "2031"
//   salaries     a list of { year, team, salary, note }, oldest first
//
// Example (copy, fill in, and remove the // marks):
//   668804: {
//     contract: "",
//     serviceTime: "",
//     options: "",
//     faYear: "",
//     salaries: [
//       { year: "2026", team: "Pirates", salary: "$", note: "" }
//     ]
//   },
window.CONTRACTS = {
  updated: "",          // date you last went through the list, as YYYY-MM-DD
  players: {
  }
};
