import { Button } from "@/components/ui/button";
import { FileText, LogOut } from "lucide-react";

interface DraftHeaderProps {
  sessionId: string;
  onShowSummary: () => void;
  onShowExit: () => void;
  summaryLoading: boolean;
}

export default function DraftHeader({
  sessionId,
  onShowSummary,
  onShowExit,
  summaryLoading
}: DraftHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-secondary/50 rounded-lg p-4">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold gradient-text">
          DraftCaster Simulator
        </h1>
        {sessionId && (
          <code className="text-xs bg-secondary px-2 py-1 rounded">
            {sessionId}
          </code>
        )}
      </div>
      
      <div className="flex flex-wrap gap-2">
        <Button 
          onClick={onShowSummary} 
          size="sm" 
          variant="outline"
          disabled={summaryLoading}
        >
          <FileText className="h-4 w-4 mr-2" />
          {summaryLoading ? "Loading..." : "Draft Summary"}
        </Button>
        <Button onClick={onShowExit} size="sm" variant="outline">
          <LogOut className="h-4 w-4 mr-2" />
          Exit Draft
        </Button>
      </div>
    </div>
  );
}