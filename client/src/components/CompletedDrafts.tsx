import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, BarChart3, Info, Trash2, Sparkles } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Link } from "wouter";

interface CompletedDraft {
  id: number;
  sessionId: string;
  grade: string;
  completedAt: string;
  draftPosition: number;
  totalPicks: number;
  isGuided?: boolean;
  userPicks: Array<{
    playerName: string;
    position: string;
    team: string;
    round: number;
    pick: number;
    adp?: number;
  }>;
}

interface CompletedDraftsProps {}

export default function CompletedDrafts({}: CompletedDraftsProps) {
  const [completedDrafts, setCompletedDrafts] = useState<CompletedDraft[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCompletedDrafts();
  }, []);

  async function fetchCompletedDrafts() {
    try {
      // Try to get userId from URL parameters if available
      const urlParams = new URLSearchParams(window.location.search);
      const userId = urlParams.get('userId');
      
      const url = userId ? `/api/drafts/completed?userId=${userId}` : "/api/drafts/completed";
      const response = await fetch(url);
      
      if (response.ok) {
        const drafts = await response.json();
        setCompletedDrafts(drafts.slice(0, 5)); // Show only last 5
      }
    } catch (error) {
      console.error("Failed to fetch completed drafts:", error);
    } finally {
      setLoading(false);
    }
  }

  async function deleteDraft(draftId: number) {
    try {
      const response = await fetch(`/api/drafts/${draftId}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        setCompletedDrafts(prev => prev.filter(d => d.id !== draftId));
      }
    } catch (error) {
      console.error("Failed to delete draft:", error);
    }
  }

  async function exportDraftCSV(draft: CompletedDraft) {
    try {
      // Create CSV content with draft summary
      const headers = [
        "Round",
        "Pick",
        "Player Name", 
        "Position",
        "Team",
        "ADP",
        "Value"
      ];
      
      const csvRows = [
        headers.join(","),
        ...draft.userPicks.map(pick => [
          pick.round,
          pick.pick,
          `"${pick.playerName}"`,
          pick.position,
          pick.team,
          pick.adp || "N/A",
          pick.adp ? (pick.adp > pick.pick ? "Reach" : "Value") : "N/A"
        ].join(","))
      ];

      // Add summary info
      csvRows.push("");
      csvRows.push("DRAFT SUMMARY");
      csvRows.push(`Draft Grade,${draft.grade}`);
      csvRows.push(`Draft Position,${draft.draftPosition}`);
      csvRows.push(`Completed Date,"${new Date(draft.completedAt).toLocaleDateString()}"`);
      
      const csvContent = csvRows.join("\n");
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      
      const a = document.createElement("a");
      a.href = url;
      a.download = `draft-${draft.sessionId}-${new Date(draft.completedAt).toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export draft:", error);
    }
  }

  function getGradeColor(grade: string) {
    switch (grade) {
      case "A+":
      case "A":
        return "text-green-400";
      case "A-":
      case "B+":
      case "B":
        return "text-blue-400";
      case "B-":
      case "C+":
      case "C":
        return "text-yellow-400";
      case "C-":
      case "D":
        return "text-orange-400";
      case "F":
        return "text-red-400";
      default:
        return "text-gray-400";
    }
  }

  if (loading) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            Completed Drafts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-400">
            Loading completed drafts...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            Completed Drafts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-400">
            Loading completed drafts...
          </div>
        </CardContent>
      </Card>
    );
  }

  // Separate guided and regular drafts
  const guidedDrafts = completedDrafts.filter(draft => draft.isGuided);
  const regularDrafts = completedDrafts.filter(draft => !draft.isGuided);

  if (completedDrafts.length === 0) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            Completed Drafts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-400">
            <div>No completed drafts yet</div>
            <div className="text-sm mt-1">Complete a draft to see your history here</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Guided Drafts Section */}
      {guidedDrafts.length > 0 && (
        <Card className="glass-card border-purple-500/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Sparkles className="h-5 w-5 text-purple-400" />
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 cursor-help">
                      Guided Drafts
                      <Info className="h-4 w-4 text-gray-400" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <div className="space-y-2">
                      <p className="font-semibold">AI-Powered Draft History</p>
                      <p className="text-xs">Drafts completed with DraftCaster guidance:</p>
                      <ul className="text-xs space-y-1">
                        <li>• <strong>Advanced Analysis:</strong> AI-driven insights</li>
                        <li>• <strong>Exposure Tracking:</strong> Based on your history</li>
                        <li>• <strong>Contrarian Picks:</strong> Against field trends</li>
                        <li>• <strong>Stack Optimization:</strong> Personalized recommendations</li>
                      </ul>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-3 sm:px-6">
            {guidedDrafts.map((draft) => (
              <div
                key={draft.id}
                className="p-3 sm:p-4 border border-purple-500/30 rounded-lg hover:border-purple-500/50 transition-colors bg-purple-500/5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <div className="text-white font-medium">
                        Draft from {new Date(draft.completedAt).toLocaleDateString()}
                      </div>
                      <div className={`font-bold text-lg ${getGradeColor(draft.grade)} self-start`}>
                        {draft.grade}
                      </div>
                      <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-xs">
                        <Sparkles className="h-3 w-3 mr-1" />
                        Guided
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-400">
                      Position {draft.draftPosition} • {draft.userPicks.length} picks • 100% complete
                    </div>
                    <Badge variant="secondary" className="text-xs w-fit">
                      Final Grade: {draft.grade}
                    </Badge>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <Link href={`/draft-summary/${draft.sessionId}`} className="w-full sm:w-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex items-center justify-center gap-2 border-purple-500/30 hover:border-purple-500 text-purple-400 hover:bg-purple-500/10 w-full sm:w-auto"
                      >
                        <BarChart3 className="h-4 w-4" />
                        View Summary
                      </Button>
                    </Link>
                    <Button
                      onClick={() => exportDraftCSV(draft)}
                      size="sm"
                      className="modern-button flex items-center justify-center gap-2 w-full sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                    <Button
                      onClick={() => deleteDraft(draft.id)}
                      size="sm"
                      variant="ghost"
                      className="flex items-center justify-center gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 w-full sm:w-auto"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Regular Drafts Section */}
      {regularDrafts.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 cursor-help">
                      Standard Drafts
                      <Info className="h-4 w-4 text-gray-400" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <div className="space-y-2">
                      <p className="font-semibold">Standard Draft History</p>
                      <p className="text-xs">View past draft performances:</p>
                      <ul className="text-xs space-y-1">
                        <li>• <strong>Grades:</strong> Overall draft performance (A+ to F)</li>
                        <li>• <strong>View Summary:</strong> Complete analysis with stacks & insights</li>
                        <li>• <strong>Export CSV:</strong> Download picks for external analysis</li>
                        <li>• <strong>Learn & Improve:</strong> See missed opportunities</li>
                      </ul>
                      <p className="text-xs text-purple-700 font-medium mt-2">
                        💡 Want AI-powered guidance? Paste your DraftCaster token to enable Guided Drafts!
                      </p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-3 sm:px-6">
            {regularDrafts.map((draft) => (
              <div
                key={draft.id}
                className="p-3 sm:p-4 border border-border/30 rounded-lg hover:border-primary/50 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                      <div className="text-white font-medium">
                        Draft from {new Date(draft.completedAt).toLocaleDateString()}
                      </div>
                      <div className={`font-bold text-lg ${getGradeColor(draft.grade)} self-start`}>
                        {draft.grade}
                      </div>
                    </div>
                    <div className="text-sm text-gray-400">
                      Position {draft.draftPosition} • {draft.userPicks.length} picks • 100% complete
                    </div>
                    <Badge variant="secondary" className="text-xs w-fit">
                      Final Grade: {draft.grade}
                    </Badge>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <Link href={`/draft-summary/${draft.sessionId}`} className="w-full sm:w-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex items-center justify-center gap-2 border-primary/30 hover:border-primary text-primary hover:bg-primary/10 w-full sm:w-auto"
                      >
                        <BarChart3 className="h-4 w-4" />
                        View Summary
                      </Button>
                    </Link>
                    <Button
                      onClick={() => exportDraftCSV(draft)}
                      size="sm"
                      className="modern-button flex items-center justify-center gap-2 w-full sm:w-auto"
                    >
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                    <Button
                      onClick={() => deleteDraft(draft.id)}
                      size="sm"
                      variant="ghost"
                      className="flex items-center justify-center gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 w-full sm:w-auto"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}