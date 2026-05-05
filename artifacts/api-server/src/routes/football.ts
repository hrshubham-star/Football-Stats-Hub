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

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = "api-football-v1.p.rapidapi.com";
const BASE_URL = "https://api-football-v1.p.rapidapi.com/v3";

function getRapidApiHeaders() {
  if (!RAPIDAPI_KEY) {
    throw new Error("RAPIDAPI_KEY is not configured");
  }
  return {
    "x-rapidapi-key": RAPIDAPI_KEY,
    "x-rapidapi-host": RAPIDAPI_HOST,
  };
}

async function fetchFromRapidApi(endpoint: string, params: Record<string, unknown>) {
  const filteredParams: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      filteredParams[key] = String(value);
    }
  }

  const response = await axios.get(`${BASE_URL}${endpoint}`, {
    headers: getRapidApiHeaders(),
    params: filteredParams,
  });

  return response.data;
}

function mapPlayerStats(rawStats: any[]): any[] {
  return rawStats.map((s: any) => ({
    team: {
      id: s.team?.id,
      name: s.team?.name,
      logo: s.team?.logo,
    },
    league: {
      id: s.league?.id,
      name: s.league?.name,
      country: s.league?.country,
      logo: s.league?.logo,
      flag: s.league?.flag,
      season: s.league?.season,
    },
    games: {
      appearences: s.games?.appearences,
      lineups: s.games?.lineups,
      minutes: s.games?.minutes,
      rating: s.games?.rating,
    },
    goals: {
      total: s.goals?.total,
      assists: s.goals?.assists,
      saves: s.goals?.saves,
      conceded: s.goals?.conceded,
    },
    assists: s.goals?.assists,
    passes: {
      total: s.passes?.total,
      key: s.passes?.key,
      accuracy: s.passes?.accuracy,
    },
    shots: {
      total: s.shots?.total,
      on: s.shots?.on,
    },
    cards: {
      yellow: s.cards?.yellow,
      yellowred: s.cards?.yellowred,
      red: s.cards?.red,
    },
    dribbles: {
      attempts: s.dribbles?.attempts,
      success: s.dribbles?.success,
    },
  }));
}

function mapPlayerWithStats(raw: any): any {
  return {
    player: {
      id: raw.player?.id,
      name: raw.player?.name,
      firstname: raw.player?.firstname,
      lastname: raw.player?.lastname,
      age: raw.player?.age,
      nationality: raw.player?.nationality,
      photo: raw.player?.photo,
      position: raw.statistics?.[0]?.games?.position,
      height: raw.player?.height,
      weight: raw.player?.weight,
    },
    statistics: mapPlayerStats(raw.statistics ?? []),
  };
}

// GET /api/players/search
router.get("/players/search", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = SearchPlayersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { query, page, league, team, season } = parsed.data;

  try {
    const data = await fetchFromRapidApi("/players", {
      search: query,
      page,
      league,
      team,
      season,
    });

    const results = (data.response ?? []).map(mapPlayerWithStats);
    const paging = data.paging ?? { current: 1, total: 1 };

    res.json({
      results,
      total: data.results ?? results.length,
      page: paging.current,
      totalPages: paging.total,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to search players");
    res.status(500).json({ error: "Failed to fetch players from API" });
  }
});

// GET /api/players/compare
router.get("/players/compare", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = ComparePlayersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { player1, player2, season } = parsed.data;

  try {
    const [data1, data2] = await Promise.all([
      fetchFromRapidApi("/players", { id: player1, season }),
      fetchFromRapidApi("/players", { id: player2, season }),
    ]);

    const p1 = data1.response?.[0];
    const p2 = data2.response?.[0];

    if (!p1 || !p2) {
      res.status(404).json({ error: "One or both players not found" });
      return;
    }

    res.json({
      player1: mapPlayerWithStats(p1),
      player2: mapPlayerWithStats(p2),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to compare players");
    res.status(500).json({ error: "Failed to fetch comparison data" });
  }
});

// GET /api/players/:id
router.get("/players/:id", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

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
  const { season } = queryParsed.data;

  try {
    const data = await fetchFromRapidApi("/players", { id, season });
    const raw = data.response?.[0];
    if (!raw) {
      res.status(404).json({ error: "Player not found" });
      return;
    }
    res.json(mapPlayerWithStats(raw));
  } catch (err) {
    req.log.error({ err }, "Failed to get player");
    res.status(500).json({ error: "Failed to fetch player from API" });
  }
});

// GET /api/leagues
router.get("/leagues", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = GetLeaguesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { season } = parsed.data;

  try {
    const data = await fetchFromRapidApi("/leagues", { season, type: "League", current: "true" });
    const leagues = (data.response ?? []).slice(0, 50).map((item: any) => ({
      id: item.league?.id,
      name: item.league?.name,
      country: item.country?.name,
      logo: item.league?.logo,
      flag: item.country?.flag,
      season,
    }));
    res.json({ leagues });
  } catch (err) {
    req.log.error({ err }, "Failed to get leagues");
    res.status(500).json({ error: "Failed to fetch leagues from API" });
  }
});

// GET /api/teams
router.get("/teams", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = GetTeamsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league, season } = parsed.data;

  try {
    const data = await fetchFromRapidApi("/teams", { league, season });
    const teams = (data.response ?? []).map((item: any) => ({
      id: item.team?.id,
      name: item.team?.name,
      logo: item.team?.logo,
    }));
    res.json({ teams });
  } catch (err) {
    req.log.error({ err }, "Failed to get teams");
    res.status(500).json({ error: "Failed to fetch teams from API" });
  }
});

// GET /api/dashboard/top-scorers
router.get("/dashboard/top-scorers", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = GetTopScorersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league, season } = parsed.data;

  try {
    const data = await fetchFromRapidApi("/players/topscorers", { league, season });
    const results = (data.response ?? []).map(mapPlayerWithStats);
    res.json({ results, total: results.length, page: 1, totalPages: 1 });
  } catch (err) {
    req.log.error({ err }, "Failed to get top scorers");
    res.status(500).json({ error: "Failed to fetch top scorers from API" });
  }
});

// GET /api/dashboard/top-assists
router.get("/dashboard/top-assists", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = GetTopAssistsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league, season } = parsed.data;

  try {
    const data = await fetchFromRapidApi("/players/topassists", { league, season });
    const results = (data.response ?? []).map(mapPlayerWithStats);
    res.json({ results, total: results.length, page: 1, totalPages: 1 });
  } catch (err) {
    req.log.error({ err }, "Failed to get top assists");
    res.status(500).json({ error: "Failed to fetch top assists from API" });
  }
});

// GET /api/dashboard/summary
router.get("/dashboard/summary", async (req, res): Promise<void> => {
  if (!RAPIDAPI_KEY) {
    res.status(503).json({ error: "RAPIDAPI_KEY is not configured. Please add it to your secrets." });
    return;
  }

  const parsed = GetDashboardSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { league, season } = parsed.data;

  try {
    const [scorersData, assistsData, leagueData] = await Promise.all([
      fetchFromRapidApi("/players/topscorers", { league, season }),
      fetchFromRapidApi("/players/topassists", { league, season }),
      fetchFromRapidApi("/leagues", { id: league, season }),
    ]);

    const scorers = (scorersData.response ?? []).map(mapPlayerWithStats);
    const assists = (assistsData.response ?? []).map(mapPlayerWithStats);
    const leagueInfo = leagueData.response?.[0];

    const totalGoals = scorers.reduce((sum: number, p: any) => {
      const goals = p.statistics?.[0]?.goals?.total ?? 0;
      return sum + goals;
    }, 0);

    const totalAssists = assists.reduce((sum: number, p: any) => {
      const a = p.statistics?.[0]?.goals?.assists ?? 0;
      return sum + a;
    }, 0);

    const totalMinutes = scorers.reduce((sum: number, p: any) => {
      const mins = p.statistics?.[0]?.games?.minutes ?? 0;
      return sum + mins;
    }, 0);

    const avgGoalsPerGame = totalMinutes > 0
      ? parseFloat((totalGoals / (totalMinutes / 90)).toFixed(2))
      : 0;

    res.json({
      topScorer: scorers[0] ?? null,
      topAssist: assists[0] ?? null,
      totalGoals,
      totalAssists,
      totalPlayers: scorers.length,
      avgGoalsPerGame,
      leagueName: leagueInfo?.league?.name ?? "Unknown League",
      season,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

export default router;
