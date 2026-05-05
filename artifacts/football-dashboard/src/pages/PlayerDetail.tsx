import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Target, Zap, Activity, Clock, Shield, TrendingUp, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/StatCard";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
} from "recharts";
import { useGetPlayer, getGetPlayerQueryKey } from "@workspace/api-client-react";

const SEASON = 2023;

export default function PlayerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const playerId = Number(id);

  const { data, isLoading, isError, error, refetch } = useGetPlayer(
    playerId,
    { season: SEASON },
    { query: { enabled: !!playerId, queryKey: getGetPlayerQueryKey(playerId, { season: SEASON }) } }
  );

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="bg-card border border-card-border rounded-xl p-6 flex gap-6">
          <Skeleton className="w-24 h-24 rounded-full flex-shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    );
  }

  if (isError) {
    const isApiKeyMissing = (error as any)?.status === 503;
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <ErrorState
          message={isApiKeyMissing ? "Add your RAPIDAPI_KEY in Secrets to see player data." : "Failed to load player."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) return null;

  const { player, statistics } = data;
  const stat = statistics?.[0];

  const goals = stat?.goals?.total ?? 0;
  const assists = stat?.assists ?? stat?.goals?.assists ?? 0;
  const appearances = stat?.games?.appearences ?? 0;
  const minutes = stat?.games?.minutes ?? 0;
  const yellowCards = stat?.cards?.yellow ?? 0;
  const redCards = stat?.cards?.red ?? 0;
  const shots = stat?.shots?.total ?? 0;
  const keyPasses = stat?.passes?.key ?? 0;
  const dribbles = stat?.dribbles?.success ?? 0;

  const barData = [
    { name: "Goals", value: goals, fill: "hsl(var(--chart-1))" },
    { name: "Assists", value: assists, fill: "hsl(var(--chart-2))" },
    { name: "Appearances", value: appearances, fill: "hsl(var(--chart-3))" },
    { name: "Key Passes", value: keyPasses, fill: "hsl(var(--chart-4))" },
    { name: "Shots", value: shots, fill: "hsl(var(--chart-5))" },
    { name: "Dribbles", value: dribbles, fill: "hsl(var(--chart-1))" },
  ];

  const radarMax = Math.max(goals, assists, shots, keyPasses, dribbles, 1);
  const radarData = [
    { subject: "Goals", A: goals, fullMark: radarMax },
    { subject: "Assists", A: assists, fullMark: radarMax },
    { subject: "Shots", A: shots, fullMark: radarMax },
    { subject: "Key Passes", A: keyPasses, fullMark: radarMax },
    { subject: "Dribbles", A: dribbles, fullMark: radarMax },
    { subject: "Minutes/90", A: Math.round(minutes / 90), fullMark: Math.max(radarMax, appearances) },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2" data-testid="button-back">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back
      </Button>

      {/* Player Header */}
      <div className="bg-card border border-card-border rounded-xl p-6 flex flex-col sm:flex-row gap-6">
        <div className="flex-shrink-0">
          {player.photo ? (
            <img
              src={player.photo}
              alt={player.name}
              className="w-24 h-24 rounded-full border-2 border-primary/30 object-cover"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center border-2 border-border">
              <User className="w-10 h-10 text-muted-foreground" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-start gap-3 flex-wrap">
            <h1 className="text-3xl font-bold text-foreground">{player.name}</h1>
            {stat?.team && (
              <div className="flex items-center gap-2 mt-1">
                {stat.team.logo && (
                  <img src={stat.team.logo} alt={stat.team.name} className="w-6 h-6 object-contain" />
                )}
                <span className="text-muted-foreground font-medium">{stat.team.name}</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {player.position && (
              <Badge variant="secondary">{player.position}</Badge>
            )}
            {player.nationality && (
              <Badge variant="outline">{player.nationality}</Badge>
            )}
            {player.age && (
              <Badge variant="outline">{player.age} years old</Badge>
            )}
            {stat?.league && (
              <Badge variant="secondary">{stat.league.name}</Badge>
            )}
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground mt-3">
            {player.height && <span>Height: {player.height}</span>}
            {player.weight && <span>Weight: {player.weight}</span>}
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/compare?player1=${player.id}`)}
          data-testid="button-compare-player"
          className="self-start"
        >
          Compare
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Target} label="Goals" value={goals} color="text-chart-1" />
        <StatCard icon={Zap} label="Assists" value={assists} color="text-chart-2" />
        <StatCard icon={Activity} label="Appearances" value={appearances} color="text-chart-3" />
        <StatCard icon={Clock} label="Minutes" value={minutes.toLocaleString()} color="text-chart-4" />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={TrendingUp} label="Shots" value={shots} />
        <StatCard icon={Zap} label="Key Passes" value={keyPasses} />
        <StatCard icon={Shield} label="Yellow Cards" value={yellowCards} color="text-yellow-500" />
        <StatCard icon={Shield} label="Red Cards" value={redCards} color="text-red-500" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Performance Stats</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
              <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  color: "hsl(var(--foreground))",
                }}
              />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Skill Radar</h2>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
              <Radar
                name={player.name}
                dataKey="A"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary))"
                fillOpacity={0.3}
              />
              <Legend />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  color: "hsl(var(--foreground))",
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* All Seasons Stats */}
      {statistics.length > 1 && (
        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">All Stats by League</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left py-2 pr-4">League</th>
                  <th className="text-right py-2 px-3">Apps</th>
                  <th className="text-right py-2 px-3">Goals</th>
                  <th className="text-right py-2 px-3">Assists</th>
                  <th className="text-right py-2 px-3">Mins</th>
                </tr>
              </thead>
              <tbody>
                {statistics.map((s: any, i: number) => (
                  <tr key={i} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="py-2 pr-4 font-medium text-foreground">{s.league?.name}</td>
                    <td className="text-right py-2 px-3 text-muted-foreground">{s.games?.appearences ?? "-"}</td>
                    <td className="text-right py-2 px-3 font-semibold text-chart-1">{s.goals?.total ?? "-"}</td>
                    <td className="text-right py-2 px-3 font-semibold text-chart-2">{s.assists ?? s.goals?.assists ?? "-"}</td>
                    <td className="text-right py-2 px-3 text-muted-foreground">{s.games?.minutes ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
