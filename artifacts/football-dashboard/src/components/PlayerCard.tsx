import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Target, Zap, Activity, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PlayerCardProps {
  player: {
    id: number;
    name: string;
    firstname?: string;
    lastname?: string;
    photo?: string | null;
    position?: string | null;
    nationality?: string | null;
    age?: number | null;
  };
  statistics?: Array<{
    team?: { id: number; name: string; logo?: string | null };
    goals?: { total?: number | null };
    assists?: number | null;
    games?: { appearences?: number | null };
  }>;
  index?: number;
}

export function PlayerCard({ player, statistics = [], index = 0 }: PlayerCardProps) {
  const navigate = useNavigate();
  const stat = statistics[0];
  const goals = stat?.goals?.total ?? 0;
  const assists = stat?.assists ?? 0;
  const appearances = stat?.games?.appearences ?? 0;
  const teamName = stat?.team?.name;
  const teamLogo = stat?.team?.logo;

  const positionColors: Record<string, string> = {
    Attacker: "bg-red-500/15 text-red-500",
    Midfielder: "bg-green-500/15 text-green-500",
    Defender: "bg-blue-500/15 text-blue-500",
    Goalkeeper: "bg-yellow-500/15 text-yellow-500",
  };

  const posClass = player.position
    ? positionColors[player.position] ?? "bg-primary/15 text-primary"
    : "bg-primary/15 text-primary";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      onClick={() => navigate(`/players/${player.id}`)}
      data-testid={`card-player-${player.id}`}
      className="bg-card border border-card-border rounded-xl p-4 flex gap-4 cursor-pointer hover:shadow-lg hover:border-primary/30 transition-all duration-200 group"
    >
      <div className="relative flex-shrink-0">
        {player.photo ? (
          <img
            src={player.photo}
            alt={player.name}
            className="w-16 h-16 rounded-full object-cover border-2 border-border group-hover:border-primary/50 transition-colors"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              target.style.display = "none";
              const fallback = target.nextElementSibling as HTMLElement | null;
              if (fallback) fallback.style.display = "flex";
            }}
          />
        ) : null}
        <div
          className="w-16 h-16 rounded-full bg-muted border-2 border-border flex items-center justify-center"
          style={{ display: player.photo ? "none" : "flex" }}
        >
          <User className="w-7 h-7 text-muted-foreground" />
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-foreground text-base truncate group-hover:text-primary transition-colors">
              {player.name}
            </h3>
            {teamName && (
              <div className="flex items-center gap-1.5 mt-0.5">
                {teamLogo && (
                  <img src={teamLogo} alt={teamName} className="w-4 h-4 object-contain" />
                )}
                <span className="text-xs text-muted-foreground truncate">{teamName}</span>
              </div>
            )}
          </div>
          {player.position && (
            <Badge className={`text-xs px-2 py-0.5 rounded-md font-medium border-0 flex-shrink-0 ${posClass}`}>
              {player.position}
            </Badge>
          )}
        </div>

        <div className="flex gap-4 mt-3">
          <div className="flex items-center gap-1.5" data-testid={`stat-goals-${player.id}`}>
            <Target className="w-3.5 h-3.5 text-chart-1" />
            <span className="text-sm font-bold text-foreground">{goals}</span>
            <span className="text-xs text-muted-foreground">G</span>
          </div>
          <div className="flex items-center gap-1.5" data-testid={`stat-assists-${player.id}`}>
            <Zap className="w-3.5 h-3.5 text-chart-2" />
            <span className="text-sm font-bold text-foreground">{assists}</span>
            <span className="text-xs text-muted-foreground">A</span>
          </div>
          <div className="flex items-center gap-1.5" data-testid={`stat-apps-${player.id}`}>
            <Activity className="w-3.5 h-3.5 text-chart-3" />
            <span className="text-sm font-bold text-foreground">{appearances}</span>
            <span className="text-xs text-muted-foreground">App</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
