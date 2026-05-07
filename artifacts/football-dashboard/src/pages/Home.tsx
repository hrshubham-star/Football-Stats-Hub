import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, TrendingUp, Users, BarChart2, GitCompare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const FEATURED_LEAGUES = [
  { id: 39, name: "Premier League", country: "England", color: "from-purple-600 to-indigo-600" },
  { id: 140, name: "La Liga", country: "Spain", color: "from-red-600 to-yellow-500" },
  { id: 78, name: "Bundesliga", country: "Germany", color: "from-red-700 to-black" },
  { id: 135, name: "Serie A", country: "Italy", color: "from-blue-700 to-black" },
  { id: 61, name: "Ligue 1", country: "France", color: "from-blue-600 to-red-600" },
];

const FEATURES = [
  { icon: Search, title: "Player Search", desc: "Search any player with live data from API-Football" },
  { icon: BarChart2, title: "Stats Visualization", desc: "Bar charts, radar charts, and performance metrics" },
  { icon: GitCompare, title: "Player Comparison", desc: "Compare two players side by side across all stats" },
  { icon: TrendingUp, title: "League Dashboard", desc: "Top scorers, assists leaders, and league-wide insights" },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?query=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-24 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-chart-2/5 pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center relative">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-4 py-2 rounded-full mb-6 border border-primary/20">
              <TrendingUp className="w-4 h-4" />
              Live football analytics
            </div>
            <h1 className="text-5xl md:text-6xl font-extrabold text-foreground tracking-tight mb-6">
              Football data,{" "}
              <span className="text-primary">beautifully</span>{" "}
              analyzed
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Search players, explore profiles, compare legends. Powered by TheSportsDB — no API key required.
            </p>

            <form onSubmit={handleSearch} className="flex gap-2 max-w-xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for a player... (e.g. Mbappe)"
                  className="pl-10 h-12 bg-card border-card-border text-base"
                  data-testid="input-hero-search"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 px-6" data-testid="button-hero-search">
                Search
              </Button>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Featured Leagues */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Top Leagues</h2>
              <p className="text-muted-foreground text-sm mt-1">Explore player stats by competition</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {FEATURED_LEAGUES.map((league, i) => (
              <motion.button
                key={league.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => navigate(`/dashboard?league=${league.id}`)}
                data-testid={`card-league-${league.id}`}
                className={`bg-gradient-to-br ${league.color} p-5 rounded-xl text-white text-left hover:scale-105 transition-transform cursor-pointer shadow-md`}
              >
                <p className="text-sm font-semibold opacity-90">{league.country}</p>
                <p className="text-lg font-bold mt-1">{league.name}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="py-16 px-4 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground text-center mb-12">Everything you need</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-card border border-card-border rounded-xl p-6"
              >
                <div className="p-3 rounded-lg bg-primary/10 w-fit mb-4">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">Ready to explore?</h2>
          <p className="text-muted-foreground mb-8">Start by searching your favorite player or exploring a league dashboard.</p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Button onClick={() => navigate("/search")} size="lg" data-testid="button-cta-search">
              <Search className="w-4 h-4 mr-2" />
              Search Players
            </Button>
            <Button variant="outline" onClick={() => navigate("/dashboard")} size="lg" data-testid="button-cta-dashboard">
              <BarChart2 className="w-4 h-4 mr-2" />
              View Dashboard
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
