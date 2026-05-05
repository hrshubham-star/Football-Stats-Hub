import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, User, X, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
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

const SEASON = 2023;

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
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading } = useSearchPlayers(
    { query: debouncedSearch, season: SEASON },
    {
      query: {
        enabled: debouncedSearch.length >= 2,
        queryKey: getSearchPlayersQueryKey({ query: debouncedSearch, season: SEASON }),
      },
    }
  );

  const { data: selectedData } = useSearchPlayers(
    { query: String(selectedId), season: SEASON },
    { query: { enabled: false } }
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
              onChange={(e) => {
                setSearch(e.target.value);
                setOpen(true);
              }}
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
                  {Array.from({ length: 3 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : data?.results?.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground text-center">No results</div>
              ) : (
                data?.results?.map((r: any) => (
                  <button
                    key={r.player.id}
                    onClick={() => {
                      onSelect(r.player.id);
                      setOpen(false);
                      setSearch("");
                    }}
                    data-testid={`option-player-${r.player.id}`}
                    className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-left"
                  >
                    {r.player.photo ? (
                      <img src={r.player.photo} alt={r.player.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <User className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">{r.player.name}</p>
                      <p className="text-xs text-muted-foreground">{r.statistics?.[0]?.team?.name}</p>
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
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onSelect(null)}
            data-testid={`button-clear-player-${label}`}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

export default function Compare() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const { player1Id, player2Id, season } = useAppSelector((s) => s.compare);

  // Sync URL param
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

  const isApiKeyMissing = isError && (error as any)?.status === 503;

  const p1 = data?.player1;
  const p2 = data?.player2;

  const compareStats = p1 && p2 ? [
    {
      name: "Goals",
      [p1.player.name]: p1.statistics?.[0]?.goals?.total ?? 0,
      [p2.player.name]: p2.statistics?.[0]?.goals?.total ?? 0,
    },
    {
      name: "Assists",
      [p1.player.name]: p1.statistics?.[0]?.assists ?? p1.statistics?.[0]?.goals?.assists ?? 0,
      [p2.player.name]: p2.statistics?.[0]?.assists ?? p2.statistics?.[0]?.goals?.assists ?? 0,
    },
    {
      name: "Appearances",
      [p1.player.name]: p1.statistics?.[0]?.games?.appearences ?? 0,
      [p2.player.name]: p2.statistics?.[0]?.games?.appearences ?? 0,
    },
    {
      name: "Shots",
      [p1.player.name]: p1.statistics?.[0]?.shots?.total ?? 0,
      [p2.player.name]: p2.statistics?.[0]?.shots?.total ?? 0,
    },
    {
      name: "Key Passes",
      [p1.player.name]: p1.statistics?.[0]?.passes?.key ?? 0,
      [p2.player.name]: p2.statistics?.[0]?.passes?.key ?? 0,
    },
    {
      name: "Dribbles",
      [p1.player.name]: p1.statistics?.[0]?.dribbles?.success ?? 0,
      [p2.player.name]: p2.statistics?.[0]?.dribbles?.success ?? 0,
    },
  ] : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Player Comparison</h1>
        <p className="text-muted-foreground">Select two players to compare their stats side by side</p>
      </div>

      {/* Pickers */}
      <div className="flex flex-col md:flex-row gap-4 mb-8 items-stretch">
        <PlayerPicker
          label="Player 1"
          selectedId={player1Id}
          onSelect={(id) => dispatch(setPlayer1Id(id))}
        />
        <div className="flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <ArrowRight className="w-5 h-5 text-primary" />
          </div>
        </div>
        <PlayerPicker
          label="Player 2"
          selectedId={player2Id}
          onSelect={(id) => dispatch(setPlayer2Id(id))}
        />
      </div>

      {/* Results */}
      {!player1Id || !player2Id ? (
        <EmptyState title="Select two players" description="Use the search boxes above to select players you want to compare." />
      ) : isError ? (
        isApiKeyMissing ? (
          <EmptyState isApiKeyMissing />
        ) : (
          <ErrorState message="Failed to load comparison." onRetry={refetch} />
        )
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
            {[p1, p2].map((p, idx) => {
              const s = p.statistics?.[0];
              return (
                <div key={idx} className="bg-card border border-card-border rounded-xl p-5 flex items-center gap-4">
                  {p.player.photo ? (
                    <img src={p.player.photo} alt={p.player.name} className="w-16 h-16 rounded-full object-cover border-2 border-primary/20 flex-shrink-0" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <User className="w-7 h-7 text-muted-foreground" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-foreground text-lg">{p.player.name}</h3>
                    {s?.team && (
                      <div className="flex items-center gap-1.5 mt-1">
                        {s.team.logo && <img src={s.team.logo} className="w-4 h-4 object-contain" alt="" />}
                        <span className="text-sm text-muted-foreground">{s.team.name}</span>
                      </div>
                    )}
                    {p.player.nationality && (
                      <p className="text-xs text-muted-foreground mt-0.5">{p.player.nationality}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Stat Rows */}
          <div className="bg-card border border-card-border rounded-xl divide-y divide-border">
            {[
              { label: "Goals", v1: p1.statistics?.[0]?.goals?.total ?? 0, v2: p2.statistics?.[0]?.goals?.total ?? 0 },
              { label: "Assists", v1: p1.statistics?.[0]?.assists ?? p1.statistics?.[0]?.goals?.assists ?? 0, v2: p2.statistics?.[0]?.assists ?? p2.statistics?.[0]?.goals?.assists ?? 0 },
              { label: "Appearances", v1: p1.statistics?.[0]?.games?.appearences ?? 0, v2: p2.statistics?.[0]?.games?.appearences ?? 0 },
              { label: "Minutes", v1: p1.statistics?.[0]?.games?.minutes ?? 0, v2: p2.statistics?.[0]?.games?.minutes ?? 0 },
              { label: "Shots", v1: p1.statistics?.[0]?.shots?.total ?? 0, v2: p2.statistics?.[0]?.shots?.total ?? 0 },
              { label: "Key Passes", v1: p1.statistics?.[0]?.passes?.key ?? 0, v2: p2.statistics?.[0]?.passes?.key ?? 0 },
              { label: "Dribbles Won", v1: p1.statistics?.[0]?.dribbles?.success ?? 0, v2: p2.statistics?.[0]?.dribbles?.success ?? 0 },
              { label: "Yellow Cards", v1: p1.statistics?.[0]?.cards?.yellow ?? 0, v2: p2.statistics?.[0]?.cards?.yellow ?? 0, lowerBetter: true },
            ].map((row) => {
              const p1Wins = row.lowerBetter ? row.v1 <= row.v2 : row.v1 >= row.v2;
              const p2Wins = row.lowerBetter ? row.v2 <= row.v1 : row.v2 >= row.v1;
              return (
                <div key={row.label} className="flex items-center px-5 py-3">
                  <span className={`text-sm font-bold w-1/4 text-right pr-4 ${p1Wins && row.v1 !== row.v2 ? "text-chart-2" : "text-foreground"}`}>{row.v1}</span>
                  <span className="text-xs text-muted-foreground text-center flex-1 font-medium">{row.label}</span>
                  <span className={`text-sm font-bold w-1/4 text-left pl-4 ${p2Wins && row.v1 !== row.v2 ? "text-chart-2" : "text-foreground"}`}>{row.v2}</span>
                </div>
              );
            })}
          </div>

          {/* Chart */}
          <div className="bg-card border border-card-border rounded-xl p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Stats Comparison</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={compareStats} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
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
                <Legend />
                <Bar dataKey={p1.player.name} fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                <Bar dataKey={p2.player.name} fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}
    </div>
  );
}
