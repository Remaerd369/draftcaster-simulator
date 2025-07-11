import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Minimize2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface SimpleGuidancePanelProps {
  guidanceData?: any;
  guidanceError?: string | null;
}

export default function GuidancePanelSimple({
  guidanceData,
  guidanceError = null
}: SimpleGuidancePanelProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  
  // Only show if user has explicitly provided a token - this is a paid feature
  const hasToken = localStorage.getItem('draftcaster_auth_token');
  if (!hasToken) {
    return null; // No token = no guidance panel at all
  }

  // Show error state if token exists but no guidance data is available
  if (!guidanceData && guidanceError) {
    return (
      <div className={cn(
        "fixed z-30 transition-all duration-300",
        "top-16 right-1 w-[280px] sm:w-[320px]",
        "pointer-events-auto"
      )}>
        <Card className="bg-slate-900/95 border-red-500/50 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-red-400">Guidance Error</CardTitle>
              <button onClick={() => setIsMinimized(!isMinimized)} className="p-1 hover:bg-slate-800 rounded">
                <Minimize2 className="h-4 w-4 text-gray-400" />
              </button>
            </div>
          </CardHeader>
          {!isMinimized && (
            <CardContent className="text-xs text-red-300">
              {guidanceError}
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  // Show loading state
  if (!guidanceData) {
    return (
      <div className={cn(
        "fixed z-30 transition-all duration-300",
        "top-16 right-1 w-[280px] sm:w-[320px]",
        "pointer-events-auto"
      )}>
        <Card className="bg-slate-900/95 border-blue-500/50 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-blue-400">Premium Guidance</CardTitle>
              <button onClick={() => setIsMinimized(!isMinimized)} className="p-1 hover:bg-slate-800 rounded">
                <Minimize2 className="h-4 w-4 text-gray-400" />
              </button>
            </div>
          </CardHeader>
          {!isMinimized && (
            <CardContent className="text-xs text-blue-300">
              Loading field analytics...
            </CardContent>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className={cn(
      "fixed z-30 transition-all duration-300",
      "top-16 right-1 w-[280px] sm:w-[320px]",
      isMinimized ? "h-auto" : "max-h-[500px]",
      "pointer-events-auto"
    )}>
      <Card className="bg-gradient-to-br from-slate-900/95 to-blue-900/20 border-blue-500/50 backdrop-blur-sm shadow-xl">
        <CardHeader className="pb-2 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 border-b border-blue-500/30">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm text-blue-100 font-semibold">
              Premium Guidance
            </CardTitle>
            <button 
              onClick={() => setIsMinimized(!isMinimized)} 
              className="p-1 hover:bg-slate-800/50 rounded transition-colors"
            >
              <Minimize2 className="h-4 w-4 text-blue-300" />
            </button>
          </div>
        </CardHeader>

        {!isMinimized && (
          <CardContent className="space-y-3 max-h-[400px] overflow-y-auto text-xs">
            {/* Quick Stats Overview */}
            <div className="grid grid-cols-2 gap-2 p-2 bg-slate-800/50 rounded border border-blue-500/20">
              <div className="text-center">
                <div className="text-blue-300 font-semibold text-base">
                  {guidanceData?.userDraftCount || 0}
                </div>
                <div className="text-blue-200 text-xs">Your Drafts</div>
              </div>
              <div className="text-center">
                <div className="text-blue-300 font-semibold text-base">
                  {guidanceData?.fieldDraftCount || 0}
                </div>
                <div className="text-blue-200 text-xs">Field</div>
              </div>
            </div>

            {/* Basic Field Analytics */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-blue-100 border-b border-blue-500/30 pb-1">
                Field Analytics Active
              </h4>
              <div className="p-2 bg-slate-800/30 rounded">
                <div className="text-blue-200 text-xs">
                  Premium guidance features enabled. Field exposure analysis, build uniqueness tracking, 
                  and Week 17 correlation data are now active for this draft session.
                </div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}