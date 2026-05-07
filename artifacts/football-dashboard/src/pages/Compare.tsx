import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, User, X, ArrowRight, MapPin, Calendar, Ruler, Weight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { SkeletonCard } from "@/components/SkeletonCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppDispatch";
import { setPlayer1Id, setPlayer2Id } from "@/store/slices/compareSlice";
import {
  useComparePlayers,
  useSearchPlayers,
  getComparePlayersQueryKey,
  getSearchPlayersQueryKey,
} from "@workspace/api-client-react";

function parseHeightCm(h: string | null | undefined): number | null {
  if (!h) return null;
  const m = h.match(/([\d.]+)\s*m/i);
  if (m) return Math.round(parseFloat(m[1]) * 100);
  const cm = h.match(/(\d+)\s*cm/i);
  if (cm) return parseInt(cm[1]);
  return null;
}
function parseWeightKg(w: string | null | undefined): number | null {
  if (!w) return null;
  const kg = w.match(/([\d.]+)\s*kg/i);
  if (kg) return Math.round(parseFloat(kg[1]));
  const lbs = w.match(/([\d.]+)\s*lbs/i);
  if (lbs) return Math.round(parseFloat(lbs[1]) * 0.453592);
  return null;
}

function PlayerPicker({
  label,
  selectedId,
  onSelect,
}: {
  label: string;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useSearchPlayers(
    { query: debouncedSearch },
    {
      query: {
        enabled: debouncedSearch.length >= 2,
        queryKey: getSearchPlayersQueryKey({ query: debouncedSearch }),
      },
    }
  );

  return (
    <div className="bg-card border border-card-border rounded-xl p-5 flex-1 min-w-0">
      <h3 className="font-semibold text-foreground mb-4">{label}</h3>

      {!selectedId ? (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder="Search player..."
              className="pl-10"
              data-testid={`input-player-search-${label.replace(/\s/g, "-").toLowerCase()}`}
            />
          </div>

          {open && debouncedSearch.length >= 2 && (
            <div className="border border-border rounded-lg overflow-hidden max-h-64 overflow-y-auto bg-popover shadow-md">
              {isLoading ? (
                <div className="p-3 space-y-2">
                  {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
                </div>
              ) : !data?.results?.length ? (
                <div className="p-4 text-sm text-muted-foreground text-center">No results</div>
              ) : (
                data.results.map((r: any) => (
                  <button
                    key={r.player.id}
                    onClick={() => { onSelect(r.player.id); setOpen(false); setSearch(""); }}
                    data-testid={`option-player-${r.player.id}`}
                    className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-left"
                  >
                    {r.player.photo ? (
                      <img src={r.player.photo} alt={r.player.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{r.player.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {r.player.position ?? ""}{r.statistics?.[0]?.team?.name ? ` · ${r.statistics[0].team.name}` : ""}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          <div className="text-center py-8 text-muted-foreground text-sm">
            <User className="w-10 h-10 mx-auto mb-2 opacity-30" />
            Search and select a player
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="flex-1 flex items-center gap-3 bg-muted/30 rounded-lg px-4 py-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
            <span className="font-medium text-foreground">Player #{selectedId}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => onSelect(null)} data-testid={`button-clear-${label}`}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function BioRow({ label, v1, v2 }: { label: string; v1: any; v2: any }) {
  const n1 = typeof v1 === "number" ? v1 : null;
  const n2 = typeof v2 === "number" ? v2 : null;
  const p1Wins = n1 !== null && n2 !== null && n1 > n2;
  const p2Wins = n1 !== null && n2 !== null && n2 > n1;

  return (
    <div className="flex items-center px-5 py-3 border-b border-border/50 last:border-0">
      <span className={`text-sm font-semibold w-1/3 text-right pr-4 ${p1Wins ? "text-chart-2" : "text-foreground"}`}>
        {v1 ?? "—"}
      </span>
      <span className="text-xs text-muted-foreground text-center flex-1 font-medium">{label}</span>
      <span className={`text-sm font-semibold w-1/3 text-left pl-4 ${p2Wins ? "text-chart-2" : "text-foreground"}`}>
        {v2 ?? "—"}
      </span>
    </div>
  );
}

export default function Compare() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const { player1Id, player2Id, season } = useAppSelector((s) => s.compare);

  useEffect(() => {
    const p1 = searchParams.get("player1");
    if (p1 && !player1Id) dispatch(setPlayer1Id(Number(p1)));
  }, []);

  const { data, isLoading, isError, error, refetch } = useComparePlayers(
    { player1: player1Id!, player2: player2Id!, season },
    {
      query: {
        enabled: !!player1Id && !!player2Id,
        queryKey: getComparePlayersQueryKey({ player1: player1Id!, player2: player2Id!, season }),
      },
    }
  );

  const p1 = (data as any)?.player1;
  const p2 = (data as any)?.player2;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Player Comparison</h1>
        <p className="text-muted-foreground">Select two players to compare their profiles side by side</p>
      </div>

      {/* Pickers */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 items-stretch">
        <PlayerPicker label="Player 1" selectedId={player1Id} onSelect={(id) => dispatch(setPlayer1Id(id))} />
        <div className="flex items-center justify-center flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <ArrowRight className="w-5 h-5 text-primary" />
          </div>
        </div>
        <PlayerPicker label="Player 2" selectedId={player2Id} onSelect={(id) => dispatch(setPlayer2Id(id))} />
      </div>

      {/* Results */}
      {!player1Id || !player2Id ? (
        <EmptyState title="Select two players" description="Use the search boxes above to select players you want to compare." />
      ) : isError ? (
        <ErrorState message={(error as any)?.data?.error ?? "Failed to load comparison."} onRetry={refetch} />
      ) : isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : p1 && p2 ? (
        <div className="space-y-6">
          {/* Player Headers */}
          <div className="grid grid-cols-2 gap-4">
            {[p1, p2].map((p: any, idx: number) => {
              const stat = p.statistics?.[0];
              return (
                <div key={idx} className="bg-card border border-card-border rounded-xl p-5 flex items-center gap-4">
                  {p.player.photo ? (
                    <img src={p.player.photo} alt={p.player.name} className="w-14 h-14 rounded-full object-cover border-2 border-primary/20 flex-shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <User className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground text-base truncate">{p.player.name}</h3>
                    {stat?.team?.name && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {stat.team.logo && <img src={stat.team.logo} className="w-3.5 h-3.5 object-contain" alt="" />}
                        <span className="text-xs text-muted-foreground truncate">{stat.team.name}</span>
                      </div>
                    )}
                    {p.player.position && (
                      <Badge variant="secondary" className="text-xs mt-1">{p.player.position}</Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparison Table */}
          <div className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="flex items-center px-5 py-3 bg-muted/30 border-b border-border">
              <span className="text-sm font-semibold w-1/3 text-right pr-4 text-primary">{p1.player.name.split(" ").slice(-1)[0]}</span>
              <span className="text-xs text-muted-foreground text-center flex-1 font-medium uppercase tracking-wide">Stat</span>
              <span className="text-sm font-semibold w-1/3 text-left pl-4 text-chart-2">{p2.player.name.split(" ").slice(-1)[0]}</span>
            </div>
            <BioRow label="Age" v1={p1.player.age} v2={p2.player.age} />
            <BioRow label="Height (cm)" v1={parseHeightCm(p1.player.height)} v2={parseHeightCm(p2.player.height)} />
            <BioRow label="Weight (kg)" v1={parseWeightKg(p1.player.weight)} v2={parseWeightKg(p2.player.weight)} />
            <BioRow label="Nationality" v1={p1.player.nationality} v2={p2.player.nationality} />
            <BioRow label="Position" v1={p1.player.position} v2={p2.player.position} />
            <BioRow label="Club" v1={p1.statistics?.[0]?.team?.name} v2={p2.statistics?.[0]?.team?.name} />
          </div>

          {/* Physical Attributes Visual */}
          <div className="grid grid-cols-2 gap-4">
            {[p1, p2].map((p: any, idx: number) => {
              const hcm = parseHeightCm(p.player.height);
              const wkg = parseWeightKg(p.player.weight);
              const color = idx === 0 ? "bg-primary" : "bg-chart-2";
              return (
                <div key={idx} className="bg-card border border-card-border rounded-xl p-5 space-y-4">
                  <h3 className="font-semibold text-foreground">{p.player.name}</h3>
                  {hcm && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <div className="flex items-center gap-1"><Ruler className="w-3 h-3" /> Height</div>
                        <span className="font-medium text-foreground">{hcm} cm</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${Math.min((hcm / 210) * 100, 100)}%` }} />
                      </div>
                    </div>
                  )}
                  {wkg && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <div className="flex items-center gap-1"><Weight className="w-3 h-3" /> Weight</div>
                        <span className="font-medium text-foreground">{wkg} kg</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${Math.min((wkg / 110) * 100, 100)}%` }} />
                      </div>
                    </div>
                  )}
                  {p.player.nationality && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{p.player.nationality}</span>
                    </div>
                  )}
                  {p.player.age && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{p.player.age} years old</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
