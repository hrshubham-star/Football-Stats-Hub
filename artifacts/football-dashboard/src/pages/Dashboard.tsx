import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Users, MapPin, Trophy, Shield, User } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { StatCard } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LeagueSelector } from "@/components/LeagueSelector";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppDispatch";
import { setSelectedLeague } from "@/store/slices/dashboardSlice";
import {
  useGetTopScorers,
  useGetTopAssists,
  useGetDashboardSummary,
  useGetTeams,
  getGetTopScorersQueryKey,
  getGetTopAssistsQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const LEAGUE_SEASON_YEAR = 2024;

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const { selectedLeague } = useAppSelector((s) => s.dashboard);

  useEffect(() => {
    const p = searchParams.get("league");
    if (p) dispatch(setSelectedLeague(Number(p)));
  }, []);

  const { data: teamsData, isLoading: teamsLoading, isError: teamsError } = useGetTeams(
    { league: selectedLeague, season: LEAGUE_SEASON_YEAR },
    { query: { queryKey: ["teams", selectedLeague, LEAGUE_SEASON_YEAR] as any } }
  );

  const { data: attackersData, isLoading: attackersLoading } = useGetTopScorers(
    { league: selectedLeague, season: LEAGUE_SEASON_YEAR },
    { query: { queryKey: getGetTopScorersQueryKey({ league: selectedLeague, season: LEAGUE_SEASON_YEAR }) } }
  );

  const { data: midfieldersData, isLoading: midfieldersLoading } = useGetTopAssists(
    { league: selectedLeague, season: LEAGUE_SEASON_YEAR },
    { query: { queryKey: getGetTopAssistsQueryKey({ league: selectedLeague, season: LEAGUE_SEASON_YEAR }) } }
  );

  const { data: summaryData, isLoading: summaryLoading } = useGetDashboardSummary(
    { league: selectedLeague, season: LEAGUE_SEASON_YEAR },
    { query: { queryKey: getGetDashboardSummaryQueryKey({ league: selectedLeague, season: LEAGUE_SEASON_YEAR }) } }
  );

  const isInitialLoading = teamsLoading;

  // Teams bar chart — one bar per team (index as placeholder metric or just show count)
  const teamsChartData = useMemo(() => {
    return (teamsData?.teams ?? []).slice(0, 12).map((t: any, i: number) => ({
      name: t.name.length > 12 ? t.name.substring(0, 12) + "…" : t.name,
      fullName: t.name,
      index: i + 1,
    }));
  }, [teamsData]);

  // Position distribution from attackers + midfielders
  const positionPieData = useMemo(() => {
    const all = [
      ...(attackersData?.results ?? []),
      ...(midfieldersData?.results ?? []),
    ];
    const counts: Record<string, number> = {};
    all.forEach((p: any) => {
      const pos = p.player?.position ?? "Unknown";
      counts[pos] = (counts[pos] ?? 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [attackersData, midfieldersData]);

  // Nationalities distribution from players
  const nationalityData = useMemo(() => {
    const all = [
      ...(attackersData?.results ?? []),
      ...(midfieldersData?.results ?? []),
    ];
    const counts: Record<string, number> = {};
    all.forEach((p: any) => {
      const nat = p.player?.nationality ?? "Unknown";
      counts[nat] = (counts[nat] ?? 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [attackersData, midfieldersData]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">{summaryData?.leagueName ?? "League"} — Squad Explorer</p>
        </div>
        <LeagueSelector value={selectedLeague} onChange={(id) => dispatch(setSelectedLeague(id))} className="w-56" />
      </div>

      {isInitialLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : teamsError ? (
        <ErrorState message="Failed to load league data." />
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={Trophy}
              label="League"
              value={summaryData?.leagueName ?? "—"}
              color="text-chart-3"
            />
            <StatCard
              icon={Users}
              label="Teams"
              value={teamsData?.teams?.length ?? summaryData?.totalPlayers ?? 0}
              color="text-chart-1"
            />
            <StatCard
              icon={Shield}
              label="Attackers Tracked"
              value={attackersData?.results?.length ?? 0}
              color="text-chart-2"
            />
            <StatCard
              icon={MapPin}
              label="Midfielders Tracked"
              value={midfieldersData?.results?.length ?? 0}
              color="text-chart-4"
            />
          </div>

          {/* Featured Players */}
          {(summaryData?.topScorer || summaryData?.topAssist) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {summaryData?.topScorer && (
                <div className="bg-card border border-card-border rounded-xl p-5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Featured Forward</p>
                  <div className="flex items-center gap-3">
                    {(summaryData.topScorer as any).player?.photo ? (
                      <img src={(summaryData.topScorer as any).player.photo} alt="" className="w-12 h-12 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                        <User className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-foreground">{(summaryData.topScorer as any).player?.name}</p>
                      <p className="text-sm text-muted-foreground">{(summaryData.topScorer as any).statistics?.[0]?.team?.name}</p>
                    </div>
                    <div className="ml-auto">
                      <p className="text-xs font-medium px-2 py-1 rounded-md bg-red-500/10 text-red-400">
                        {(summaryData.topScorer as any).player?.position ?? "Forward"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              {summaryData?.topAssist && (
                <div className="bg-card border border-card-border rounded-xl p-5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Featured Midfielder</p>
                  <div className="flex items-center gap-3">
                    {(summaryData.topAssist as any).player?.photo ? (
                      <img src={(summaryData.topAssist as any).player.photo} alt="" className="w-12 h-12 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                        <User className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-foreground">{(summaryData.topAssist as any).player?.name}</p>
                      <p className="text-sm text-muted-foreground">{(summaryData.topAssist as any).statistics?.[0]?.team?.name}</p>
                    </div>
                    <div className="ml-auto">
                      <p className="text-xs font-medium px-2 py-1 rounded-md bg-green-500/10 text-green-400">
                        {(summaryData.topAssist as any).player?.position ?? "Midfielder"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Teams in League Bar Chart */}
          {teamsChartData.length > 0 && (
            <div className="bg-card border border-card-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-1">Teams in League</h2>
              <p className="text-xs text-muted-foreground mb-4">{teamsChartData.length} clubs registered in {summaryData?.leagueName}</p>
              <div className="flex flex-wrap gap-3">
                {(teamsData?.teams ?? []).map((t: any, i: number) => (
                  <div key={t.id} className="flex items-center gap-2 bg-muted/40 rounded-lg px-3 py-2">
                    {t.logo && <img src={t.logo} alt={t.name} className="w-5 h-5 object-contain" />}
                    <span className="text-sm font-medium text-foreground">{t.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Position Distribution Pie */}
            {positionPieData.length > 0 ? (
              <div className="bg-card border border-card-border rounded-xl p-6">
                <h2 className="text-lg font-semibold text-foreground mb-1">Players by Position</h2>
                <p className="text-xs text-muted-foreground mb-4">Position distribution from tracked squads</p>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={positionPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={110}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {positionPieData.map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="bg-card border border-card-border rounded-xl p-6 flex items-center justify-center">
                <EmptyState title="No position data" description="Loading squad positions..." />
              </div>
            )}

            {/* Nationality Distribution Bar Chart */}
            {nationalityData.length > 0 ? (
              <div className="bg-card border border-card-border rounded-xl p-6">
                <h2 className="text-lg font-semibold text-foreground mb-1">Players by Nationality</h2>
                <p className="text-xs text-muted-foreground mb-4">Top 10 nationalities in tracked squads</p>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={nationalityData} layout="vertical" margin={{ top: 5, right: 20, left: 70, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} width={70} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    />
                    <Bar dataKey="value" name="Players" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="bg-card border border-card-border rounded-xl p-6 flex items-center justify-center">
                <EmptyState title="No nationality data" description="Loading squad nationalities..." />
              </div>
            )}
          </div>

          {/* Attacker Profiles */}
          {(attackersData?.results ?? []).length > 0 && (
            <div className="bg-card border border-card-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Attackers &amp; Forwards
                <span className="text-sm font-normal text-muted-foreground ml-2">
                  from first 3 squads in {summaryData?.leagueName}
                </span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {(attackersData?.results ?? []).slice(0, 12).map((p: any) => (
                  <div key={p.player.id} className="flex flex-col items-center gap-2 bg-muted/30 rounded-xl p-3">
                    {p.player.photo ? (
                      <img src={p.player.photo} alt={p.player.name} className="w-12 h-12 rounded-full object-cover border border-border" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                        <User className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="text-center">
                      <p className="text-xs font-semibold text-foreground leading-tight truncate w-full">{p.player.name.split(" ").slice(-1)[0]}</p>
                      {p.statistics?.[0]?.team?.name && (
                        <p className="text-xs text-muted-foreground truncate w-full">{p.statistics[0].team.name}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
