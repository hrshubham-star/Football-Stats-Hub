import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface LoadMoreButtonProps {
  onClick: () => void;
  isLoading?: boolean;
  hasMore?: boolean;
}

export function LoadMoreButton({ onClick, isLoading, hasMore = true }: LoadMoreButtonProps) {
  if (!hasMore) return null;
  return (
    <div className="flex justify-center mt-6">
      <Button
        variant="outline"
        onClick={onClick}
        disabled={isLoading}
        data-testid="button-load-more"
        className="px-8"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Loading...
          </>
        ) : (
          "Load More"
        )}
      </Button>
    </div>
  );
}
