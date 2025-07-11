import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CompletedDrafts from "@/components/draft/CompletedDrafts";
import DraftSetupForm from "@/components/draft/DraftSetupForm";
import DraftHeader from "@/components/draft/DraftHeader";
import PlayerPool from "@/components/draft/PlayerPool";
import ExitConfirmModal from "@/components/draft/ExitConfirmModal";
import { useDraft } from "@/hooks/useDraft";
import { getSnakeTeamIndex } from "@/lib/draft-utils";
import { NUM_TEAMS } from "@/lib/draft-constants";
import type { DraftSetupOptions } from "@/types/draft";
import type { Player } from "@shared/schema";

export default function MockDraftPage() {
  const [, setLocation] = useLocation();
  const [showSetup, setShowSetup] = useState(true);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  
  const {
    draftState,
    isLoading,
    summaryData,
    summaryLoading,
    startDraft,
    resumeDraft,
    makePick,
    fetchSummary,
    exitDraft
  } = useDraft();

  // Check for resume parameter on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const resumeSessionId = urlParams.get('resume');
    
    if (resumeSessionId) {
      resumeDraft(resumeSessionId).then(success => {
        if (success) setShowSetup(false);
      });
    } else {
      const storedSessionId = localStorage.getItem('draftcaster_current_session');
      if (storedSessionId) {
        resumeDraft(storedSessionId).then(success => {
          if (success) setShowSetup(false);
        });
      }
    }
  }, []);

  const handleStartDraft = async (username: string, setupOptions: DraftSetupOptions, token: string) => {
    // Save token if provided
    if (token.trim()) {
      const userId = username || 'user-' + Math.random().toString(36).substr(2, 9);
      try {
        await fetch("/api/draftcaster/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: userId,
            token: token.trim()
          }),
        });
      } catch (error) {
        console.warn('Failed to save DraftCaster token', error);
      }
    }

    await startDraft(username, setupOptions);
    setShowSetup(false);
  };

  const handleDraftPick = async (player: Player) => {
    if (!isUserTurn) return;
    
    try {
      await makePick(player);
    } catch (error) {
      alert(`Failed to make pick: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleExitDraft = () => {
    setShowExitConfirm(true);
  };

  const confirmExitDraft = async () => {
    await exitDraft();
    window.location.href = '/';
  };

  const handleSummaryClick = async () => {
    setShowSummary(true);
    await fetchSummary();
  };

  // Calculate draft state
  const totalPicks = draftState?.allPicks?.length || 0;
  const nextPickNumber = totalPicks + 1;
  const teamPickingNow = getSnakeTeamIndex(nextPickNumber, NUM_TEAMS);
  const userTeamNumber = draftState ? draftState.userTeamIndex + 1 : 0;
  const isUserTurn = !!draftState && 
    draftState.status === 'active' && 
    teamPickingNow === userTeamNumber &&
    totalPicks < 240;

  // Create set of drafted player IDs
  const draftedPlayerIds = useMemo(() => {
    const ids = new Set<number>();
    if (draftState?.allPicks) {
      draftState.allPicks.forEach((pick: any) => {
        ids.add(pick.playerId);
      });
    }
    return ids;
  }, [draftState?.allPicks]);

  // Player highlights would be calculated here based on strategies
  const playerHighlights = new Map<number, string[]>();

  // Show setup form if not in a draft
  if (showSetup || !draftState) {
    return (
      <>
        <CompletedDrafts />
        <DraftSetupForm 
          onStartDraft={handleStartDraft}
          isLoading={isLoading}
        />
      </>
    );
  }

  // Draft room view
  return (
    <div className="min-h-screen" id="top">
      <DraftHeader
        currentRound={Math.ceil((totalPicks + 1) / 12)}
        currentPick={totalPicks + 1}
        totalPicks={240}
        isUserTurn={isUserTurn}
        onSummaryClick={handleSummaryClick}
        onExitClick={handleExitDraft}
      />

      <div className="max-w-7xl mx-auto p-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Draft Board */}
          <div className="lg:col-span-2">
            {/* Draft board implementation would go here */}
            <div className="glass-card p-4">
              <h2 className="text-xl font-bold text-white mb-4">Draft Board</h2>
              <p className="text-gray-400">Draft board grid would be displayed here</p>
            </div>
          </div>

          {/* Player Pool */}
          <div className="lg:col-span-1">
            <PlayerPool
              players={draftState.playerPool}
              draftedPlayerIds={draftedPlayerIds}
              highlights={playerHighlights}
              onPlayerSelect={handleDraftPick}
              isUserTurn={isUserTurn}
            />
          </div>
        </div>
      </div>

      {/* Exit Confirmation Modal */}
      <ExitConfirmModal
        isOpen={showExitConfirm}
        onCancel={() => setShowExitConfirm(false)}
        onConfirm={confirmExitDraft}
      />

      {/* Draft Summary Modal */}
      <Dialog open={showSummary} onOpenChange={setShowSummary}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Draft Summary</DialogTitle>
          </DialogHeader>
          {summaryLoading ? (
            <div className="text-center py-8">Loading summary...</div>
          ) : summaryData ? (
            <div className="space-y-4">
              {/* Summary content would go here */}
              <div className="text-center">
                <div className="text-4xl font-bold">
                  {summaryData.gradeData.overall}
                </div>
                <p>Overall Draft Grade</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">Failed to load summary</div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}