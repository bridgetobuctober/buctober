# Downloads MLB Pipeline's Pirates Top 30, the Top 100 and the top 10 at each
# position, keeps only what prospects.html shows, and saves it as data/prospects.js.
#
# MLB Pipeline's feed (data-graph.mlb.com) only answers pages served from mlb.com,
# so the app page (a file:// page) can't fetch it itself; this script does it instead.
# The launcher runs it in the background with -MaxAgeHours, so it only downloads
# when the saved copy is older than that. Run it with no arguments to refresh now.
param([double]$MaxAgeHours = 0)

$ErrorActionPreference = 'Stop'
$dir  = Join-Path $PSScriptRoot 'data'
$out  = Join-Path $dir 'prospects.js'
$log  = Join-Path $dir 'prospects-update.log'

if ($MaxAgeHours -gt 0 -and (Test-Path $out)) {
  if (((Get-Date) - (Get-Item $out).LastWriteTime).TotalHours -lt $MaxAgeHours) { exit 0 }
}
if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# The persisted query MLB.com's own prospects page uses (GetPlayerRankings).
$hash = 'db9e4351e71abadd11bc884001908f532e7363b7fd0562d5ee2b02e9b146ac4d'

function Get-List([string]$slug, [int]$limit) {
  $vars = '{"slug":"' + $slug + '","limit":' + $limit + '}'
  $ext  = '{"persistedQuery":{"version":1,"sha256Hash":"' + $hash + '"}}'
  $url  = 'https://data-graph.mlb.com/graphql?operationName=GetPlayerRankings' +
          '&variables=' + [Uri]::EscapeDataString($vars) +
          '&extensions=' + [Uri]::EscapeDataString($ext)
  $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30 -Headers @{ 'Content-Type' = 'application/json' }
  # Decode as UTF-8 ourselves: the feed sends no charset, and PowerShell 5 would
  # otherwise mangle names like Jesús or Briceño.
  $ms = New-Object IO.MemoryStream
  $r.RawContentStream.Position = 0
  $r.RawContentStream.CopyTo($ms)
  $json = [Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json
  if ($json.errors) { throw "MLB Pipeline error for ${slug}: $($json.errors[0].message)" }
  return @($json.data.prospects)
}

function Get-Level($team) {
  if (-not $team) { return '' }
  $lvl = [string]$team.sport.abbreviation
  if ($lvl -eq 'ROK') {
    if ($team.name -like 'DSL *') { return 'DSL' }
    if ($team.name -like 'FCL *') { return 'FCL' }
  }
  return $lvl
}

try {
  # In the offseason the new year's lists may not be out yet: use the newest that has players.
  $year = (Get-Date).Year
  $team = @()
  foreach ($y in @($year + 1), $year, ($year - 1)) {
    $team = Get-List "sel-pr-$y-pirates" 30
    if ($team.Count) { $year = $y; break }
  }
  if (-not $team.Count) { throw 'No Pirates prospect list found.' }

  $top100 = [ordered]@{}
  foreach ($p in (Get-List "sel-pr-$year-top100" 100)) { $top100[[string]$p.playerEntity.player.id] = $p.rank }

  $posRank = [ordered]@{}
  foreach ($pos in 'rhp','lhp','c','1b','2b','3b','ss','of') {
    foreach ($p in (Get-List "sel-pr-$year-$pos" 10)) {
      $id = [string]$p.playerEntity.player.id
      # Plain text such as "1 RHP" (or "4 1B, 9 OF" for a player on two lists):
      # PowerShell 5's JSON writer mangles small nested arrays.
      $txt = "$($p.rank) $($pos.ToUpper())"
      $posRank[$id] = $(if ($posRank.Contains($id)) { $posRank[$id] + ', ' + $txt } else { $txt })
    }
  }

  $players = foreach ($p in $team) {
    $e = $p.playerEntity; $pl = $e.player; $id = [string]$pl.id
    [ordered]@{
      rank    = $p.rank
      id      = $pl.id
      name    = (($pl.useName, $pl.useLastName) -join ' ')
      pos     = $e.position
      top100  = $(if ($top100.Contains($id)) { $top100[$id] } else { $null })
      posRank = $(if ($posRank.Contains($id)) { $posRank[$id] } else { '' })
      level   = Get-Level $pl.currentTeam
      team    = $(if ($pl.currentTeam) { $pl.currentTeam.name } else { '' })
      eta     = $e.eta
      born    = $pl.birthDate
      age     = $pl.currentAge
      ht      = $pl.height
      wt      = $pl.weight
      bats    = $pl.batSideCode
      throws  = $pl.pitchHandCode
    }
  }

  $data = [ordered]@{
    season  = $year
    updated = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ssK')
    players = @($players)
  }
  $js = "// Written by update-prospects.ps1 from MLB Pipeline. Don't edit by hand.`r`n" +
        'window.PROSPECTS = ' + ($data | ConvertTo-Json -Depth 6 -Compress) + ";`r`n"
  # Write to a temp file and swap it in, so a page opening right now never reads half a file.
  $tmp = "$out.tmp"
  [IO.File]::WriteAllText($tmp, $js, (New-Object Text.UTF8Encoding $false))
  Move-Item -Path $tmp -Destination $out -Force
  "$(Get-Date -Format s)  OK  $year, $($players.Count) players" | Set-Content -Path $log -Encoding utf8
}
catch {
  "$(Get-Date -Format s)  FAILED  $($_.Exception.Message)" | Set-Content -Path $log -Encoding utf8
  Write-Error $_
  exit 1
}
