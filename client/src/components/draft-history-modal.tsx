import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Download, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Draft } from "@shared/schema";

interface DraftHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DraftHistoryModal({ open, onOpenChange }: DraftHistoryModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const userId = "user123"; // In a real app, this would come from auth context

  const { data: drafts = [], isLoading } = useQuery<Draft[]>({
    queryKey: ["/api/drafts/user", userId],
    enabled: open,
  });

  const deleteMutation = useMutation({
    mutationFn: (draftId: number) => 
      apiRequest("DELETE", `/api/drafts/${draftId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drafts/user", userId] });
      toast({
        title: "Draft Deleted",
        description: "The draft has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Unable to delete the draft. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleExportDraft = (draft: Draft) => {
    // Create CSV content
    const headers = ["Round", "Pick", "Team", "Player", "Position", "Team"];
    const rows = draft.picks.map(pick => [
      pick.round,
      pick.pick,
      pick.team,
      pick.playerName,
      pick.position,
      pick.playerTeam,
    ]);
    
    const csvContent = [headers, ...rows]
      .map(row => row.join(","))
      .join("\n");
    
    // Download CSV
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `draft-${draft.id}-results.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Export Successful",
      description: "Draft results exported to CSV file.",
    });
  };

  const getGradeBadgeVariant = (grade?: string) => {
    if (!grade) return "outline";
    if (grade.startsWith('A')) return "default";
    if (grade.startsWith('B')) return "secondary";
    return "destructive";
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Draft History</DialogTitle>
          <p className="text-muted-foreground">Manage your saved mock drafts (5 max)</p>
        </DialogHeader>
        
        <div className="space-y-4">
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="border rounded-lg p-4 animate-pulse">
                  <div className="h-6 bg-muted rounded mb-2" />
                  <div className="h-4 bg-muted rounded w-2/3 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : drafts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No saved drafts found.</p>
              <p className="text-sm mt-1">Complete a mock draft to see it here.</p>
            </div>
          ) : (
            drafts.map(draft => (
              <div key={draft.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium">Mock Draft #{draft.id}</h4>
                    <p className="text-sm text-muted-foreground">
                      Position {draft.draftPosition} • 
                      {draft.grade && (
                        <>
                          {" "}Strategy Grade: <Badge variant={getGradeBadgeVariant(draft.grade)} className="mx-1">{draft.grade}</Badge> •{" "}
                        </>
                      )}
                      {draft.status === "completed" ? "Completed" : "In Progress"} {formatTimeAgo(draft.updatedAt)}
                    </p>
                    {(draft.strategies.length > 0 || draft.matchupStacks.length > 0 || draft.teamStacks.length > 0) && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {draft.strategies.map(strategy => (
                          <Badge key={strategy} variant="outline" className="text-xs">
                            {strategy.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </Badge>
                        ))}
                        {draft.teamStacks.map(stack => (
                          <Badge key={stack} variant="outline" className="text-xs">
                            {stack.replace('-full', '').toUpperCase()} Stack
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <Button variant="ghost" size="sm">
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleExportDraft(draft)}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => deleteMutation.mutate(draft.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
