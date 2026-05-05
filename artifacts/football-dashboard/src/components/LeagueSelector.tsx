import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const POPULAR_LEAGUES = [
  { id: 39, name: "Premier League", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿" },
  { id: 140, name: "La Liga", flag: "🇪🇸" },
  { id: 78, name: "Bundesliga", flag: "🇩🇪" },
  { id: 135, name: "Serie A", flag: "🇮🇹" },
  { id: 61, name: "Ligue 1", flag: "🇫🇷" },
  { id: 2, name: "UEFA Champions League", flag: "🏆" },
  { id: 3, name: "UEFA Europa League", flag: "🏆" },
];

interface LeagueSelectorProps {
  value: number;
  onChange: (id: number) => void;
  className?: string;
}

export function LeagueSelector({ value, onChange, className }: LeagueSelectorProps) {
  return (
    <Select
      value={String(value)}
      onValueChange={(v) => onChange(Number(v))}
    >
      <SelectTrigger className={className} data-testid="select-league">
        <SelectValue placeholder="Select league" />
      </SelectTrigger>
      <SelectContent>
        {POPULAR_LEAGUES.map((league) => (
          <SelectItem key={league.id} value={String(league.id)} data-testid={`option-league-${league.id}`}>
            {league.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
