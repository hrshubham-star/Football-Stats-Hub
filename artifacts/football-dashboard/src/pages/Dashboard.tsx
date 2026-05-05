import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Target, Zap, Users, TrendingUp, User } from "lucide-react";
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

export default function Dashboard() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const { selectedLeague, season } = useAppSelector((s) => s.dashboard);

  // Sync URL param
  useEffect(() => {
    const leagueParam = searchParams.get("league");
    if (leagueParam) dispatch(setSelectedLeague(Number(leagueParam)));
  }, []);

  const { data: scorersData, isLoading: scorersLoading, isError: scorersError, error: scorersErr } = useGetTopScorers(
    { league: selectedLeague, season },
    { query: { queryKey: getGetTopScorersQueryKey({ league: selectedLeague, season }) } }
  );

  const { data: assistsData, isLoading: assistsLoading, isError: assistsError } = useGetTopAssists(
    { league: selectedLeague, season },
    { query: { queryKey: getGetTopAssistsQueryKey({ league: selectedLeague, season }) } }
  );

  const { data: summaryData, isLoading: summaryLoading, isError: summaryError } = useGetDashboardSummary(
    { league: selectedLeague, season },
    { query: { queryKey: getGetDashboardSummaryQueryKey({ league: selectedLeague, season }) } }
  );

  const isApiKeyMissing = scorersError && (scorersErr as any)?.status === 503;
  const isLoading = scorersLoading || assistsLoading || summaryLoading;

  const top10Scorers = (scorersData?.results ?? []).slice(0, 10).map((p: any) => ({
    name: p.player?.name?.split(" ").slice(-1)[0] ?? p.player?.name,
    goals: p.statistics?.[0]?.goals?.total ?? 0,
    fullName: p.player?.name,
    photo: p.player?.photo,
  }));

  const top10Assists = (assistsData?.results ?? []).slice(0, 10).map((p: any) => ({
    name: p.player?.name?.split(" ").slice(-1)[0] ?? p.player?.name,
    assists: p.statistics?.[0]?.assists ?? p.statistics?.[0]?.goals?.assists ?? 0,
    fullName: p.player?.name,
  }));

  // Goals distribution by position (from scorers data)
  const positionGoals: Record<string, number> = {};
  (scorersData?.results ?? []).forEach((p: any) => {
    const pos = p.player?.position ?? p.statistics?.[0]?.games?.position ?? "Unknown";
    const goals = p.statistics?.[0]?.goals?.total ?? 0;
    positionGoals[pos] = (positionGoals[pos] ?? 0) + goals;
  });
  const pieData = Object.entries(positionGoals).map(([name, value]) => ({ name, value }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            {summaryData?.leagueName ?? "League"} — Season {season}
          </p>
        </div>
        <LeagueSelector
          value={selectedLeague}
          onChange={(id) => dispatch(setSelectedLeague(id))}
          className="w-52"
        />
      </div>

      {isApiKeyMissing ? (
        <EmptyState isApiKeyMissing />
      ) : isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      ) : scorersError ? (
        <ErrorState message="Failed to load dashboard data." />
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={Target}
              label="Total Goals"
              value={summaryData?.totalGoals ?? top10Scorers.reduce((s: number, p: any) => s + p.goals, 0)}
              color="text-chart-1"
            />
            <StatCard
              icon={Zap}
              label="Total Assists"
              value={summaryData?.totalAssists ?? top10Assists.reduce((s: number, p: any) => s + p.assists, 0)}
              color="text-chart-2"
            />
            <StatCard
              icon={Users}
              label="Top Players"
              value={summaryData?.totalPlayers ?? scorersData?.total ?? 0}
              color="text-chart-3"
            />
            <StatCard
              icon={TrendingUp}
              label="Avg Goals/Game"
              value={summaryData?.avgGoalsPerGame?.toFixed(2) ?? "—"}
              color="text-chart-4"
            />
          </div>

          {/* Top Scorer / Assister Cards */}
          {(summaryData?.topScorer || summaryData?.topAssist) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {summaryData?.topScorer && (
                <div className="bg-card border border-card-border rounded-xl p-5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Top Scorer</p>
                  <div className="flex items-center gap-3">
                    {summaryData.topScorer.player?.photo ? (
                      <img src={summaryData.topScorer.player.photo} alt="" className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                        <User className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-foreground">{summaryData.topScorer.player?.name}</p>
                      <p className="text-sm text-muted-foreground">{summaryData.topScorer.statistics?.[0]?.team?.name}</p>
                    </div>
                    <div className="ml-auto text-center">
                      <p className="text-3xl font-extrabold text-chart-1">{summaryData.topScorer.statistics?.[0]?.goals?.total ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Goals</p>
                    </div>
                  </div>
                </div>
              )}
              {summaryData?.topAssist && (
                <div className="bg-card border border-card-border rounded-xl p-5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Top Assist Provider</p>
                  <div className="flex items-center gap-3">
                    {summaryData.topAssist.player?.photo ? (
                      <img src={summaryData.topAssist.player.photo} alt="" className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                        <User className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-foreground">{summaryData.topAssist.player?.name}</p>
                      <p className="text-sm text-muted-foreground">{summaryData.topAssist.statistics?.[0]?.team?.name}</p>
                    </div>
                    <div className="ml-auto text-center">
                      <p className="text-3xl font-extrabold text-chart-2">{summaryData.topAssist.statistics?.[0]?.assists ?? summaryData.topAssist.statistics?.[0]?.goals?.assists ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Assists</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Scorers Bar Chart */}
            <div className="bg-card border border-card-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Top 10 Scorers</h2>
              {top10Scorers.length === 0 ? (
                <EmptyState title="No data" description="No scorer data available." />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={top10Scorers} layout="vertical" margin={{ top: 5, right: 20, left: 60, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} width={60} />
                    <Tooltip
                      formatter={(v: any, _: any, props: any) => [v, props.payload.fullName]}
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    />
                    <Bar dataKey="goals" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Top Assists Bar Chart */}
            <div className="bg-card border border-card-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Top 10 Assist Providers</h2>
              {top10Assists.length === 0 ? (
                <EmptyState title="No data" description="No assist data available." />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={top10Assists} layout="vertical" margin={{ top: 5, right: 20, left: 60, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} width={60} />
                    <Tooltip
                      formatter={(v: any, _: any, props: any) => [v, props.payload.fullName]}
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    />
                    <Bar dataKey="assists" fill="hsl(var(--chart-2))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Goals by Position Pie */}
          {pieData.length > 0 && (
            <div className="bg-card border border-card-border rounded-xl p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">Goals by Position</h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={120}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((_: any, index: number) => (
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
          )}
        </>
      )}
    </div>
  );
}
