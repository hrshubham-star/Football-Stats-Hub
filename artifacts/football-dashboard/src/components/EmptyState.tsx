import { Search } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  description?: string;
  isApiKeyMissing?: boolean;
}

export function EmptyState({
  title = "No results found",
  description = "Try adjusting your search or filters.",
}: EmptyStateProps) {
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
