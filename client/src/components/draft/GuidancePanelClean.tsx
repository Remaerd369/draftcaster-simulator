import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Minimize2, Sparkles } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { GuidanceData } from "@/types/guidance";

interface GuidancePanelProps {
  guidanceData: GuidanceData | null;
  currentPicks: any[];
  draftPosition: number;
  analyzeCurrentBuild: (picks: any[]) => {
    strategy: string;
    isRepeating: boolean;
    warning?: string;
  };
  getContrarianTargets: (position: string) => {
    players: string[];
    stacks: string[];
  };
  availablePlayers?: any[];
  allPicks?: any[];
  guidanceError?: string | null;
}

export default function GuidancePanelClean({
  guidanceData,
  currentPicks,
  draftPosition,
  analyzeCurrentBuild,
  getContrarianTargets,
  availablePlayers = [],
  allPicks = [],
  guidanceError = null
}: GuidancePanelProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  
  // Only show if user has explicitly provided a token - this is a paid feature
  const hasToken = localStorage.getItem('draftcaster_auth_token');
  if (!hasToken) {
    return null; // No token = no guidance panel at all
  }
  
  // Safety check: return null if guidanceData exists but is not in expected format
  if (guidanceData && typeof guidanceData !== 'object') {
    return null;
  }

  // Show error state if token exists but no guidance data is available
  if (!guidanceData) {
    return (
      <div className={cn(
        "fixed z-30 transition-all duration-300 pointer-events-none",
        "top-16 right-1 sm:top-20 sm:right-4",
        isMinimized ? "w-10 sm:w-12" : "w-[280px] sm:w-96"
      )}>
        <Card className="bg-gradient-to-br from-slate-900/98 to-slate-800/98 border-slate-600 shadow-2xl backdrop-blur-md pointer-events-auto">
          <CardHeader className="pb-2 sm:pb-4">
            {!isMinimized ? (
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base">
                  <AlertTriangle className="h-4 w-4 text-yellow-400" />
                  <span className="hidden sm:inline">Guidance Unavailable</span>
                  <span className="sm:hidden">Offline</span>
                </CardTitle>
                <button
                  onClick={() => setIsMinimized(true)}
                  className="p-2 hover:bg-slate-700/50 rounded transition-colors"
                  aria-label="Minimize"
                >
                  <Minimize2 className="h-4 w-4 text-slate-400" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsMinimized(false)}
                className="p-2 hover:bg-slate-700/50 rounded transition-colors w-full flex justify-center"
                aria-label="Expand"
              >
                <AlertTriangle className="h-4 w-4 text-yellow-400" />
              </button>
            )}
          </CardHeader>
          {!isMinimized && (
            <CardContent className="space-y-3">
              <Alert>
                <AlertDescription className="text-sm">
                  {guidanceError || "Token expired or invalid. Please get a new token from DraftCaster.com"}
                </AlertDescription>
              </Alert>
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  // Show guidance panel with data
  if (!guidanceData?.userDraftCount || !guidanceData?.fieldDraftCount) {
    return null;
  }

  // Try to get build analysis and contrarian targets safely
  let buildAnalysis;
  let contrarianTargets;
  
  try {
    buildAnalysis = analyzeCurrentBuild(currentPicks);
    contrarianTargets = getContrarianTargets('ALL');
    
    // Safety check for contrarianTargets structure
    if (!contrarianTargets || typeof contrarianTargets !== 'object' || !Array.isArray(contrarianTargets.players)) {
      console.warn('Invalid contrarianTargets structure:', contrarianTargets);
      contrarianTargets = { players: [], stacks: [] };
    }
  } catch (error) {
    console.warn('Error in guidance analysis:', error);
    buildAnalysis = { strategy: 'Standard', isRepeating: false };
    contrarianTargets = { players: [], stacks: [] };
  }

  return (
    <div className={cn(
      "fixed z-30 transition-all duration-300 pointer-events-none",
      "top-16 right-1 sm:top-20 sm:right-4",
      isMinimized ? "w-10 sm:w-12" : "w-[280px] sm:w-96"
    )}>
      <Card className="bg-gradient-to-br from-blue-950/98 to-green-950/98 border-blue-500/30 shadow-2xl backdrop-blur-md pointer-events-auto">
        <CardHeader className="pb-2 sm:pb-4">
          {!isMinimized ? (
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-1 sm:gap-2 text-sm sm:text-base text-blue-100">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="hidden sm:inline">Premium Guidance</span>
                <span className="sm:hidden">Guidance</span>
              </CardTitle>
              <button
                onClick={() => setIsMinimized(true)}
                className="p-2 hover:bg-blue-800/50 rounded transition-colors"
                aria-label="Minimize"
              >
                <Minimize2 className="h-4 w-4 text-blue-300" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsMinimized(false)}
              className="p-2 hover:bg-blue-800/50 rounded transition-colors w-full flex justify-center"
              aria-label="Expand"
            >
              <Sparkles className="h-4 w-4 text-blue-400" />
            </button>
          )}
        </CardHeader>
        {!isMinimized && (
          <CardContent className="space-y-3">
            <div className="text-xs text-blue-200">
              <div className="flex justify-between">
                <span>Your Drafts: {guidanceData.userDraftCount}</span>
                <span>Field: {guidanceData.fieldDraftCount}</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-blue-100">Current Strategy</h4>
              <Badge variant="outline" className="text-xs">
                {buildAnalysis.strategy}
              </Badge>
            </div>

            {contrarianTargets.players.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-blue-100">Contrarian Targets</h4>
                <div className="flex flex-wrap gap-1">
                  {contrarianTargets.players.slice(0, 3).map((player, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {player}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}