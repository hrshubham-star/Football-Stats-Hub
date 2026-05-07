import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PlayerCardProps {
  player: {
    id: number;
    name: string;
    photo?: string | null;
    position?: string | null;
    nationality?: string | null;
  };
  statistics?: Array<{
    team?: { id: number; name: string; logo?: string | null };
  }>;
  index?: number;
}

export function PlayerCard({ player, statistics = [], index = 0 }: PlayerCardProps) {
  const navigate = useNavigate();
  const stat = statistics[0];
  const teamName = stat?.team?.name;
  const teamLogo = stat?.team?.logo;

  const positionColors: Record<string, string> = {
    Attacker: "bg-red-500/15 text-red-400",
    Forward: "bg-red-500/15 text-red-400",
    Striker: "bg-red-500/15 text-red-400",
    "Centre-Forward": "bg-red-500/15 text-red-400",
    "Left Winger": "bg-orange-500/15 text-orange-400",
    "Right Winger": "bg-orange-500/15 text-orange-400",
    Midfielder: "bg-green-500/15 text-green-400",
    "Central Midfielder": "bg-green-500/15 text-green-400",
    "Attacking Midfielder": "bg-emerald-500/15 text-emerald-400",
    "Defensive Midfielder": "bg-teal-500/15 text-teal-400",
    Defender: "bg-blue-500/15 text-blue-400",
    Goalkeeper: "bg-yellow-500/15 text-yellow-400",
  };

  const posClass = player.position
    ? positionColors[player.position] ?? "bg-primary/15 text-primary"
    : "bg-primary/15 text-primary";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.4) }}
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
              (e.currentTarget as HTMLImageElement).style.display = "none";
              const next = (e.currentTarget as HTMLImageElement).nextElementSibling as HTMLElement | null;
              if (next) next.style.display = "flex";
            }}
          />
        ) : null}
        <div
          className="w-16 h-16 rounded-full bg-muted border-2 border-border items-center justify-center"
          style={{ display: player.photo ? "none" : "flex" }}
        >
          <User className="w-7 h-7 text-muted-foreground" />
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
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

        {player.nationality && (
          <div className="flex items-center gap-1.5 mt-2">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{player.nationality}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
