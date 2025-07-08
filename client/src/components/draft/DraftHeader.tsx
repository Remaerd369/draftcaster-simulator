import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import draftCasterLogo from "@assets/F3E062AF-D8C1-4336-9082-410E501DC03B_1752010003161.png";

interface DraftHeaderProps {
  currentRound: number;
  currentPick: number;
  totalPicks: number;
  isUserTurn: boolean;
  onSummaryClick: () => void;
  onExitClick: () => void;
}

export default function DraftHeader({
  currentRound,
  currentPick,
  totalPicks,
  isUserTurn,
  onSummaryClick,
  onExitClick
}: DraftHeaderProps) {
  return (
    <TooltipProvider>
      <div className="glass-card border-b border-border/30 p-3 sm:p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <img 
                  src={draftCasterLogo} 
                  alt="DraftCaster Simulator" 
                  className="h-8 sm:h-10 w-auto object-contain"
                />
                <p className="text-sm text-muted-foreground">
                  Round {currentRound} • Pick {currentPick}/{totalPicks}
                </p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              {isUserTurn && (
                <div className="modern-button primary animate-pulse text-sm px-4 py-2 text-center">
                  YOUR TURN TO PICK!
                </div>
              )}

              <div className="flex gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      className="modern-button secondary flex-1 sm:flex-none" 
                      size="sm" 
                      onClick={onSummaryClick}
                    >
                      Draft Summary
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    View your current draft performance including overall grade, best picks, team stacks, and strategic recommendations based on your selections so far.
                  </TooltipContent>
                </Tooltip>

                <Button
                  className="modern-button secondary flex-1 sm:flex-none" 
                  size="sm" 
                  onClick={onExitClick}
                >
                  Exit Draft
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}