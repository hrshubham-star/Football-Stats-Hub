import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Search as SearchIcon, SlidersHorizontal, ArrowUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlayerCard } from "@/components/PlayerCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/EmptyState";
import { LoadMoreButton } from "@/components/LoadMoreButton";
import { useAppDispatch, useAppSelector } from "@/hooks/useAppDispatch";
import {
  setQuery,
  setSelectedLeague,
  setSelectedTeam,
  setSortBy,
  setCurrentPage,
} from "@/store/slices/searchSlice";
import {
  useSearchPlayers,
  useGetLeagues,
  useGetTeams,
  getSearchPlayersQueryKey,
} from "@workspace/api-client-react";

const SEASON = 2023;

export default function Search() {
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();
  const { query, selectedLeague, selectedTeam, sortBy, currentPage } = useAppSelector(
    (s) => s.search
  );
  const [inputValue, setInputValue] = useState(query || searchParams.get("query") || "");
  const [allResults, setAllResults] = useState<any[]>([]);

  // Sync URL param to redux on mount
  useEffect(() => {
    const urlQuery = searchParams.get("query");
    if (urlQuery && urlQuery !== query) {
      dispatch(setQuery(urlQuery));
      setInputValue(urlQuery);
    }
  }, []);

  // Debounce input → redux
  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(setQuery(inputValue));
    }, 300);
    return () => clearTimeout(timer);
  }, [inputValue, dispatch]);

  const searchQueryKey = useMemo(
    () =>
      getSearchPlayersQueryKey({
        query,
        page: currentPage,
        league: selectedLeague ?? undefined,
        team: selectedTeam ?? undefined,
        season: SEASON,
      }),
    [query, currentPage, selectedLeague, selectedTeam]
  );

  const { data, isLoading, isError, error, refetch } = useSearchPlayers(
    {
      query,
      page: currentPage,
      league: selectedLeague ?? undefined,
      team: selectedTeam ?? undefined,
      season: SEASON,
    },
    {
      query: {
        enabled: query.trim().length >= 2,
        queryKey: searchQueryKey,
      },
    }
  );

  const { data: leaguesData } = useGetLeagues({ season: SEASON });
  const { data: teamsData } = useGetTeams(
    { league: selectedLeague!, season: SEASON },
    { query: { enabled: !!selectedLeague } }
  );

  // Accumulate pages
  useEffect(() => {
    if (data?.results) {
      if (currentPage === 1) {
        setAllResults(data.results);
      } else {
        setAllResults((prev) => [...prev, ...data.results]);
      }
    }
  }, [data, currentPage]);

  const handleLoadMore = useCallback(() => {
    dispatch(setCurrentPage(currentPage + 1));
  }, [currentPage, dispatch]);

  const handleLeagueChange = useCallback(
    (val: string) => {
      dispatch(setSelectedLeague(val === "all" ? null : Number(val)));
    },
    [dispatch]
  );

  const handleTeamChange = useCallback(
    (val: string) => {
      dispatch(setSelectedTeam(val === "all" ? null : Number(val)));
    },
    [dispatch]
  );

  const sortedResults = useMemo(() => {
    return [...allResults].sort((a, b) => {
      const aStat = a.statistics?.[0];
      const bStat = b.statistics?.[0];
      if (sortBy === "goals") {
        return (bStat?.goals?.total ?? 0) - (aStat?.goals?.total ?? 0);
      }
      return (bStat?.assists ?? 0) - (aStat?.assists ?? 0);
    });
  }, [allResults, sortBy]);

  const isApiKeyMissing =
    isError && (error as any)?.status === 503;

  const hasMore = data ? currentPage < data.totalPages : false;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Player Search</h1>
        <p className="text-muted-foreground">Search for any football player and explore their stats</p>
      </div>

      {/* Search + Filters */}
      <div className="bg-card border border-card-border rounded-xl p-5 mb-6 space-y-4">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search player name (min. 2 characters)..."
            className="pl-10"
            data-testid="input-search"
          />
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-medium">Filters:</span>
          </div>

          <Select value={selectedLeague ? String(selectedLeague) : "all"} onValueChange={handleLeagueChange}>
            <SelectTrigger className="w-44" data-testid="select-filter-league">
              <SelectValue placeholder="All leagues" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All leagues</SelectItem>
              {leaguesData?.leagues?.map((l: any) => (
                <SelectItem key={l.id} value={String(l.id)}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedLeague && teamsData?.teams && (
            <Select value={selectedTeam ? String(selectedTeam) : "all"} onValueChange={handleTeamChange}>
              <SelectTrigger className="w-44" data-testid="select-filter-team">
                <SelectValue placeholder="All teams" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All teams</SelectItem>
                {teamsData.teams.map((t: any) => (
                  <SelectItem key={t.id} value={String(t.id)}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <div className="ml-auto flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Sort:</span>
            <Button
              variant={sortBy === "goals" ? "default" : "outline"}
              size="sm"
              onClick={() => dispatch(setSortBy("goals"))}
              data-testid="button-sort-goals"
            >
              Goals
            </Button>
            <Button
              variant={sortBy === "assists" ? "default" : "outline"}
              size="sm"
              onClick={() => dispatch(setSortBy("assists"))}
              data-testid="button-sort-assists"
            >
              Assists
            </Button>
          </div>
        </div>
      </div>

      {/* Results */}
      {query.trim().length < 2 ? (
        <EmptyState
          title="Start searching"
          description="Enter at least 2 characters to search for players."
        />
      ) : isError ? (
        isApiKeyMissing ? (
          <EmptyState isApiKeyMissing />
        ) : (
          <ErrorState
            message={(error as any)?.data?.error ?? "Failed to search players."}
            onRetry={() => refetch()}
          />
        )
      ) : isLoading && currentPage === 1 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : sortedResults.length === 0 ? (
        <EmptyState title="No players found" description={`No results for "${query}". Try a different name.`} />
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {data?.total ? `${data.total} players found` : `${sortedResults.length} results`}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedResults.map((result: any, i: number) => (
              <PlayerCard
                key={`${result.player.id}-${i}`}
                player={result.player}
                statistics={result.statistics}
                index={i}
              />
            ))}
          </div>
          <LoadMoreButton onClick={handleLoadMore} isLoading={isLoading} hasMore={hasMore} />
        </>
      )}
    </div>
  );
}
