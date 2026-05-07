import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Calendar, Ruler, Weight, User, Shield, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { useGetPlayer, getGetPlayerQueryKey } from "@workspace/api-client-react";

function parseHeightCm(height: string | null | undefined): number | null {
  if (!height) return null;
  const m = height.match(/([\d.]+)\s*m/i);
  if (m) return Math.round(parseFloat(m[1]) * 100);
  const cm = height.match(/(\d+)\s*cm/i);
  if (cm) return parseInt(cm[1]);
  return null;
}

function parseWeightKg(weight: string | null | undefined): number | null {
  if (!weight) return null;
  const kg = weight.match(/([\d.]+)\s*kg/i);
  if (kg) return Math.round(parseFloat(kg[1]));
  const lbs = weight.match(/([\d.]+)\s*lbs/i);
  if (lbs) return Math.round(parseFloat(lbs[1]) * 0.453592);
  return null;
}

export default function PlayerDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const playerId = Number(id);

  const { data, isLoading, isError, error, refetch } = useGetPlayer(
    playerId,
    {},
    { query: { enabled: !!playerId, queryKey: getGetPlayerQueryKey(playerId, {}) } }
  );

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="bg-card border border-card-border rounded-xl p-6 flex gap-6">
          <Skeleton className="w-28 h-28 rounded-full flex-shrink-0" />
          <div className="space-y-3 flex-1">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-48" />
            <div className="flex gap-2 mt-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-20" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <ErrorState
          message={(error as any)?.data?.error ?? "Failed to load player."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) return null;

  const { player, statistics } = data as any;
  const stat = statistics?.[0];
  const teamName = stat?.team?.name;
  const teamLogo = stat?.team?.logo;
  const description = (player as any).description as string | null | undefined;

  const heightCm = parseHeightCm(player.height);
  const weightKg = parseWeightKg(player.weight);

  // Build physical radar chart data
  const hasPhysical = heightCm !== null || weightKg !== null;
  const radarData = hasPhysical
    ? [
        { subject: "Height", A: heightCm ?? 0, fullMark: 210 },
        { subject: "Weight (kg)", A: weightKg ?? 0, fullMark: 110 },
        { subject: "Age", A: player.age ?? 0, fullMark: 40 },
      ]
    : [];

  const positionColors: Record<string, string> = {
    Forward: "bg-red-500/15 text-red-400",
    Striker: "bg-red-500/15 text-red-400",
    Attacker: "bg-red-500/15 text-red-400",
    "Centre-Forward": "bg-red-500/15 text-red-400",
    Midfielder: "bg-green-500/15 text-green-400",
    Defender: "bg-blue-500/15 text-blue-400",
    Goalkeeper: "bg-yellow-500/15 text-yellow-400",
  };
  const posClass = player.position ? positionColors[player.position] ?? "bg-primary/15 text-primary" : "";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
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
              className="w-28 h-28 rounded-full border-2 border-primary/30 object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="w-28 h-28 rounded-full bg-muted flex items-center justify-center border-2 border-border">
              <User className="w-12 h-12 text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="flex-1">
          <div className="flex items-start gap-3 flex-wrap">
            <h1 className="text-3xl font-bold text-foreground">{player.name}</h1>
          </div>

          {teamName && (
            <div className="flex items-center gap-2 mt-2">
              {teamLogo && (
                <img src={teamLogo} alt={teamName} className="w-6 h-6 object-contain" />
              )}
              <span className="text-muted-foreground font-medium">{teamName}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 mt-3">
            {player.position && (
              <Badge className={`border-0 ${posClass}`}>{player.position}</Badge>
            )}
            {player.nationality && (
              <Badge variant="outline">{player.nationality}</Badge>
            )}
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

      {/* Bio Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {player.age && (
          <div className="bg-card border border-card-border rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Age</span>
            </div>
            <span className="text-2xl font-bold text-foreground">{player.age}</span>
          </div>
        )}
        {player.nationality && (
          <div className="bg-card border border-card-border rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-chart-2" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Nationality</span>
            </div>
            <span className="text-lg font-bold text-foreground">{player.nationality}</span>
          </div>
        )}
        {player.height && (
          <div className="bg-card border border-card-border rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-chart-3" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Height</span>
            </div>
            <span className="text-lg font-bold text-foreground">{player.height}</span>
          </div>
        )}
        {player.weight && (
          <div className="bg-card border border-card-border rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Weight className="w-4 h-4 text-chart-4" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Weight</span>
            </div>
            <span className="text-lg font-bold text-foreground">{player.weight}</span>
          </div>
        )}
        {player.position && (
          <div className="bg-card border border-card-border rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-chart-1" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Position</span>
            </div>
            <span className="text-lg font-bold text-foreground">{player.position}</span>
          </div>
        )}
        {teamName && (
          <div className="bg-card border border-card-border rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-chart-5" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Club</span>
            </div>
            <div className="flex items-center gap-2">
              {teamLogo && <img src={teamLogo} alt={teamName} className="w-5 h-5 object-contain" />}
              <span className="text-base font-bold text-foreground truncate">{teamName}</span>
            </div>
          </div>
        )}
      </div>

      {/* Physical Radar */}
      {radarData.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Physical Profile</h2>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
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
      )}

      {/* Biography */}
      {description && (
        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-3">Biography</h2>
          <p className="text-muted-foreground text-sm leading-relaxed line-clamp-6">{description}</p>
        </div>
      )}
    </div>
  );
}
