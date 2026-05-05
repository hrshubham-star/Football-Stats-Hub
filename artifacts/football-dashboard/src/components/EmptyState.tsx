import { Search, KeyRound } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  isApiKeyMissing?: boolean;
}

export function EmptyState({
  title = "No results found",
  description = "Try adjusting your search or filters.",
  isApiKeyMissing = false,
}: EmptyStateProps) {
  if (isApiKeyMissing) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
        <div className="p-4 rounded-full bg-amber-500/10">
          <KeyRound className="w-8 h-8 text-amber-500" />
        </div>
        <div>
          <p className="text-foreground font-semibold text-lg">API Key Required</p>
          <p className="text-muted-foreground text-sm mt-1 max-w-md">
            Add your <strong>RAPIDAPI_KEY</strong> in Secrets to enable live football data from API-Football.
          </p>
          <p className="text-muted-foreground text-xs mt-2">
            Get your free key at{" "}
            <a
              href="https://rapidapi.com/api-sports/api/api-football"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              rapidapi.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
      <div className="p-4 rounded-full bg-muted">
        <Search className="w-8 h-8 text-muted-foreground" />
      </div>
      <div>
        <p className="text-foreground font-semibold text-lg">{title}</p>
        <p className="text-muted-foreground text-sm mt-1 max-w-md">{description}</p>
      </div>
    </div>
  );
}
