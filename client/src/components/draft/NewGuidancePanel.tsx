import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Minimize2, Sparkles } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface NewGuidancePanelProps {
  currentPicks: any[];
  draftPosition: number;
  token?: string;
}

export default function NewGuidancePanel({
  currentPicks = [],
  draftPosition,
  token
}: NewGuidancePanelProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [guidanceData, setGuidanceData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only show if user has a token
  if (!token) {
    return null;
  }

  useEffect(() => {
    if (token && currentPicks.length > 0) {
      fetchGuidanceData();
    }
  }, [token, currentPicks.length]);

  async function fetchGuidanceData() {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch(`/api/draft-guidance/data/${token}`);
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      setGuidanceData(data);
    } catch (err) {
      console.error('Guidance fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load guidance');
      setGuidanceData(null);
    } finally {
      setIsLoading(false);
    }
  }

  if (isMinimized) {
    return (
      <div className="fixed top-16 right-1 z-30">
        <button
          onClick={() => setIsMinimized(false)}
          className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 flex items-center justify-center"
          aria-label="Expand guidance panel"
        >
          <Sparkles className="h-5 w-5 text-white" />
        </button>
      </div>
    );
  }

  return (
    <div className={cn(
      "fixed z-30 transition-all duration-300",
      "top-16 right-1 sm:top-20 sm:right-4",
      "w-[280px] sm:w-96"
    )}>
      <Card className="bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md">
        <CardHeader className="pb-2 sm:pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base">
              <Sparkles className="h-4 w-4 text-purple-400" />
              <span className="hidden sm:inline">Premium Guidance</span>
              <span className="sm:hidden">Guidance</span>
            </CardTitle>
            <button
              onClick={() => setIsMinimized(true)}
              className="p-2 hover:bg-slate-700/50 rounded transition-colors"
              aria-label="Minimize"
            >
              <Minimize2 className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          {isLoading && (
            <div className="text-center py-4">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-400"></div>
              <p className="text-slate-400 mt-2">Loading guidance...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-500/20 border border-red-500/50 rounded p-3">
              <p className="text-red-300 text-xs">{error}</p>
              <button 
                onClick={fetchGuidanceData}
                className="mt-2 text-xs text-purple-400 hover:text-purple-300"
              >
                Retry
              </button>
            </div>
          )}

          {guidanceData && (
            <div className="space-y-3">
              <div className="bg-slate-800/50 rounded p-3">
                <h4 className="text-purple-300 font-medium mb-2">Your Draft Status</h4>
                <div className="space-y-1 text-xs">
                  <p className="text-slate-300">Position: {draftPosition}</p>
                  <p className="text-slate-300">Picks Made: {currentPicks.length}</p>
                </div>
              </div>

              {guidanceData.exposureData && (
                <div className="bg-slate-800/50 rounded p-3">
                  <h4 className="text-purple-300 font-medium mb-2">Field Analysis</h4>
                  <div className="space-y-2">
                    {guidanceData.exposureData.topExposures?.slice(0, 3).map((player: any, index: number) => (
                      <div key={index} className="flex justify-between items-center">
                        <span className="text-slate-300 text-xs truncate">{player.playerName}</span>
                        <Badge variant="outline" className="text-xs">
                          {(player.exposureRate * 100).toFixed(0)}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!isLoading && !error && !guidanceData && (
            <div className="text-center py-4">
              <p className="text-slate-400 text-xs">No guidance data available</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}