import { Router, type IRouter } from "express";
import axios from "axios";
import {
  SearchPlayersQueryParams,
  GetPlayerParams,
  GetPlayerQueryParams,
  ComparePlayersQueryParams,
  GetLeaguesQueryParams,
  GetTeamsQueryParams,
  GetTopScorersQueryParams,
  GetTopAssistsQueryParams,
  GetDashboardSummaryQueryParams,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const SPORTSDB_BASE = "https://www.thesportsdb.com/api/v1/json/3";

// League ID → TheSportsDB league name mapping
const LEAGUE_ID_TO_NAME: Record<number, string> = {
  39: "English Premier League",
  140: "Spanish La Liga",
  78: "German Bundesliga",
  135: "Italian Serie A",
  61: "French Ligue 1",
  2: "UEFA Champions League",
  3: "UEFA Europa League",
};

const LEAGUES = [
  { id: 39, name: "English Premier League", country: "England" },
  { id: 140, name: "Spanish La Liga", country: "Spain" },
  { id: 78, name: "German Bundesliga", country: "Germany" },
  { id: 135, name: "Italian Serie A", country: "Italy" },
  { id: 61, name: "French Ligue 1", country: "France" },
  { id: 2, name: "UEFA Champions League", country: "Europe" },
  { id: 3, name: "UEFA Europa League", country: "Europe" },
];

async function fetchFromSportsDb(path: string, params: Record<string, string> = {}): Promise<any> {
  const url = new URL(`${SPORTSDB_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  const response = await axios.get(url.toString(), { timeout: 10000 });
  return response.data;
}

function calculateAge(dateBorn: string): number | null {
  if (!dateBorn) return null;
  try {
    const birth = new Date(dateBorn);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  } catch {
    return null;
  }
}

function mapSportsDbPlayer(p: any, teamLogoOverride?: string | null): any {
  return {
    player: {
      id: parseInt(p.idPlayer) || 0,
      name: p.strPlayer ?? "",
      firstname: p.strPlayer?.split(" ")[0] ?? null,
      lastname: p.strPlayer?.split(" ").slice(1).join(" ") ?? null,
      age: p.dateBorn ? calculateAge(p.dateBorn) : null,
      nationality: p.strNationality ?? p.strBirthCountry ?? null,
      photo: p.strThumb ?? p.strCutout ?? null,
      position: p.strPosition ?? null,
      height: p.strHeight ?? null,
      weight: p.strWeight ?? null,
      description: p.strDescriptionEN ?? null,
    },
    statistics: [
      {
        team: {
          id: parseInt(p.idTeam) || 0,
          name: p.strTeam ?? "",
          logo: teamLogoOverride ?? null,
        },
        league: {
          id: 0,
          name: p.strLeague ?? "",
          country: p.strNationality ?? "",
          logo: null,
          flag: null,
          season: 2024,
        },
        games: { appearences: null, lineups: null, minutes: null, rating: null },
        goals: { total: null, assists: null, saves: null, conceded: null },
        assists: null,
        passes: { total: null, key: null, accuracy: null },
        shots: { total: null, on: null },
        cards: { yellow: null, yellowred: null, red: null },
        dribbles: { attempts: null, success: null },
      },
    ],
  };
}

// Fetch players for a team from TheSportsDB
async function fetchPlayersForTeam(teamId: string): Promise<any[]> {
  try {
    const data = await fetchFromSportsDb("/lookup_all_players.php", { id: teamId });
    return Array.isArray(data?.player) ? data.player : [];
  } catch {
    return [];
  }
}

// GET /api/players/search
router.get("/players/search", async (req, res): Promise<void> => {
  const parsed = SearchPlayersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { query, page, league, team } = parsed.data;
  const pageNum = page ?? 1;
  const pageSize = 10;

  try {
    // Search players by name
    const data = await fetchFromSportsDb("/searchplayers.php", { p: query });
    let players: any[] = Array.isArray(data?.player) ? data.player : [];

    // Filter by team ID if provided
    if (team) {
      players = players.filter((p) => parseInt(p.idTeam) === team);
    }

    // Filter by league if provided
    if (league) {
      const leagueName = LEAGUE_ID_TO_NAME[league];
      if (leagueName) {
        // Fetch teams in this league to filter player results
        try {
          const teamsData = await fetchFromSportsDb("/search_all_teams.php", { l: leagueName });
          const teamIds = new Set(
            (teamsData?.teams ?? []).map((t: any) => t.idTeam)
          );
          players = players.filter((p) => teamIds.has(p.idTeam));
        } catch {
          // If league filter fails, return all results
        }
      }
    }

    // Pagination
    const total = players.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (pageNum - 1) * pageSize;
    const paginated = players.slice(start, start + pageSize);

    const results = paginated.map((p) => mapSportsDbPlayer(p));

    res.json({ results, total, page: pageNum, totalPages });
  } catch (err) {
    req.log.error({ err }, "Failed to search players");
    res.status(500).json({ error: "Failed to search players" });
  }
});

// GET /api/players/compare
router.get("/players/compare", async (req, res): Promise<void> => {
  const parsed = ComparePlayersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { player1, player2 } = parsed.data;

  try {
    const [data1, data2] = await Promise.all([
      fetchFromSportsDb("/lookupplayer.php", { id: String(player1) }),
      fetchFromSportsDb("/lookupplayer.php", { id: String(player2) }),
    ]);

    const p1 = Array.isArray(data1?.players) ? data1.players[0] : null;
    const p2 = Array.isArray(data2?.players) ? data2.players[0] : null;

    if (!p1 || !p2) {
      res.status(404).json({ error: "One or both players not found" });
      return;
    }

    res.json({
      player1: mapSportsDbPlayer(p1),
      player2: mapSportsDbPlayer(p2),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to compare players");
    res.status(500).json({ error: "Failed to fetch comparison data" });
  }
});

// GET /api/players/:id
router.get("/players/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const paramsParsed = GetPlayerParams.safeParse({ id: parseInt(rawId, 10) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }

  const queryParsed = GetPlayerQueryParams.safeParse(req.query);
  if (!queryParsed.success) {
    res.status(400).json({ error: queryParsed.error.message });
    return;
  }

  const { id } = paramsParsed.data;

  try {
    const data = await fetchFromSportsDb("/lookupplayer.php", { id: String(id) });
    const raw = Array.isArray(data?.players) ? data.players[0] : null;

    if (!raw) {
      res.status(404).json({ error: "Player not found" });
      return;
    }

    // Also fetch team badge if possible
    let teamLogo: string | null = null;
    if (raw.idTeam) {
      try {
        const teamData = await fetchFromSportsDb("/lookupteam.php", { id: raw.idTeam });
        teamLogo = teamData?.teams?.[0]?.strTeamBadge ?? null;
      } catch {
        // ignore
      }
    }

    const mapped = mapSportsDbPlayer(raw, teamLogo);
    res.json(mapped);
  } catch (err) {
    req.log.error({ err }, "Failed to get player");
    res.status(500).json({ error: "Failed to fetch player" });
  }
});

// GET /api/leagues
router.get("/leagues", async (req, res): Promise<void> => {
  const parsed = GetLeaguesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { season } = parsed.data;

  res.json({
    leagues: LEAGUES.map((l) => ({
      ...l,
      logo: null,
      flag: null,
      season: season ?? 2024,
    })),
  });
});

// GET /api/teams?league={id}
router.get("/teams", async (req, res): Promise<void> => {
  const parsed = GetTeamsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league } = parsed.data;
  const leagueName = LEAGUE_ID_TO_NAME[league];

  if (!leagueName) {
    res.json({ teams: [] });
    return;
  }

  try {
    const data = await fetchFromSportsDb("/search_all_teams.php", { l: leagueName });
    const teams = (data?.teams ?? []).map((t: any) => ({
      id: parseInt(t.idTeam) || 0,
      name: t.strTeam ?? "",
      logo: t.strBadge ?? t.strTeamBadge ?? null,
    }));
    res.json({ teams });
  } catch (err) {
    req.log.error({ err }, "Failed to get teams");
    res.status(500).json({ error: "Failed to fetch teams" });
  }
});

// GET /api/dashboard/top-scorers
// Returns Attackers/Forwards/Strikers from first 3 teams in the league
router.get("/dashboard/top-scorers", async (req, res): Promise<void> => {
  const parsed = GetTopScorersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league } = parsed.data;
  const leagueName = LEAGUE_ID_TO_NAME[league] ?? "English Premier League";

  try {
    const teamsData = await fetchFromSportsDb("/search_all_teams.php", { l: leagueName });
    const teams: any[] = teamsData?.teams ?? [];

    // Fetch players from first 2 teams in parallel
    const teamSlice = teams.slice(0, 2);
    const playerArrays = await Promise.all(
      teamSlice.map((t) => fetchPlayersForTeam(t.idTeam))
    );

    // Map team badge by team ID
    const teamBadgeMap: Record<string, string | null> = {};
    teamSlice.forEach((t) => {
      teamBadgeMap[t.idTeam] = t.strBadge ?? t.strTeamBadge ?? null;
    });

    // Flatten and filter to attack positions
    const attackPositions = new Set(["forward", "striker", "attacker", "centre-forward", "left winger", "right winger"]);
    const allPlayers: any[] = playerArrays.flat();
    const attackers = allPlayers.filter(
      (p) => attackPositions.has((p.strPosition ?? "").toLowerCase())
    );

    const results = attackers.map((p) => mapSportsDbPlayer(p, teamBadgeMap[p.idTeam] ?? null));

    res.json({ results, total: results.length, page: 1, totalPages: 1 });
  } catch (err) {
    req.log.error({ err }, "Failed to get top scorers");
    res.status(500).json({ error: "Failed to fetch top scorers" });
  }
});

// GET /api/dashboard/top-assists
// Returns Midfielders from first 3 teams in the league
router.get("/dashboard/top-assists", async (req, res): Promise<void> => {
  const parsed = GetTopAssistsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league } = parsed.data;
  const leagueName = LEAGUE_ID_TO_NAME[league] ?? "English Premier League";

  try {
    const teamsData = await fetchFromSportsDb("/search_all_teams.php", { l: leagueName });
    const teams: any[] = teamsData?.teams ?? [];

    // Fetch players from first 2 teams in parallel
    const teamSlice = teams.slice(0, 2);
    const playerArrays = await Promise.all(
      teamSlice.map((t) => fetchPlayersForTeam(t.idTeam))
    );

    const teamBadgeMap: Record<string, string | null> = {};
    teamSlice.forEach((t) => {
      teamBadgeMap[t.idTeam] = t.strBadge ?? t.strTeamBadge ?? null;
    });

    const midPositions = new Set(["midfielder", "defensive midfielder", "attacking midfielder", "central midfielder", "left midfielder", "right midfielder"]);
    const allPlayers: any[] = playerArrays.flat();
    const midfielders = allPlayers.filter(
      (p) => midPositions.has((p.strPosition ?? "").toLowerCase())
    );

    const results = midfielders.map((p) => mapSportsDbPlayer(p, teamBadgeMap[p.idTeam] ?? null));

    res.json({ results, total: results.length, page: 1, totalPages: 1 });
  } catch (err) {
    req.log.error({ err }, "Failed to get top assists");
    res.status(500).json({ error: "Failed to fetch top assists" });
  }
});

// GET /api/dashboard/summary
router.get("/dashboard/summary", async (req, res): Promise<void> => {
  const parsed = GetDashboardSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league, season } = parsed.data;
  const leagueName = LEAGUE_ID_TO_NAME[league] ?? "English Premier League";

  try {
    const teamsData = await fetchFromSportsDb("/search_all_teams.php", { l: leagueName });
    const teams: any[] = teamsData?.teams ?? [];

    // Fetch players for first 2 teams to get sample data
    const teamSlice = teams.slice(0, 2);
    const playerArrays = await Promise.all(
      teamSlice.map((t) => fetchPlayersForTeam(t.idTeam))
    );
    const allPlayers: any[] = playerArrays.flat();

    const teamBadgeMap: Record<string, string | null> = {};
    teamSlice.forEach((t) => {
      teamBadgeMap[t.idTeam] = t.strBadge ?? t.strTeamBadge ?? null;
    });

    // Pick a featured player as "top scorer" (first forward found)
    const topForward = allPlayers.find((p) =>
      ["forward", "striker", "attacker"].includes((p.strPosition ?? "").toLowerCase())
    );
    const topMid = allPlayers.find((p) =>
      ["midfielder", "central midfielder", "attacking midfielder"].includes((p.strPosition ?? "").toLowerCase())
    );

    res.json({
      topScorer: topForward ? mapSportsDbPlayer(topForward, teamBadgeMap[topForward.idTeam] ?? null) : null,
      topAssist: topMid ? mapSportsDbPlayer(topMid, teamBadgeMap[topMid.idTeam] ?? null) : null,
      totalGoals: 0,
      totalAssists: 0,
      totalPlayers: teams.length,
      avgGoalsPerGame: 0,
      leagueName,
      season: season ?? 2024,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

export default router;
