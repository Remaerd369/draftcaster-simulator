import { useEffect } from "react";
import { Card } from "@/components/ui/card";
import DraftSetupForm from "@/components/draft/DraftSetupForm";
import DraftHeader from "@/components/draft/DraftHeader";
import ExitConfirmModal from "@/components/draft/ExitConfirmModal";
import DraftBoard from "@/components/draft/DraftBoard";
import PlayerList from "@/components/draft/PlayerList";
import DraftSummary from "@/components/draft/DraftSummary";
import GuidancePanelClean from "@/components/draft/GuidancePanelClean";
import { useDraftLogic } from "@/hooks/useDraftLogic";
import { useToast } from "@/hooks/use-toast";
import type { Player } from "@shared/schema";

export default function MockDraftPage() {
  const { toast } = useToast();
  const {
    // State
    draftState,
    setDraftState,
    username,
    setUsername,
    setupOptions,
    setSetupOptions,
    showSetup,
    setShowSetup,
    showSummary,
    setShowSummary,
    summaryData,
    setSummaryData,
    summaryLoading,
    setSummaryLoading,
    showExitConfirm,
    setShowExitConfirm,
    draftcasterToken,
    setDraftcasterToken,
    isLoading,
    setIsLoading,
    pollInterval,
    setPollInterval,
    
    // Computed values
    totalPicks,
    nextPickNumber,
    teamPickingNow,
    userTeamNumber,
    isUserTurn,
    isGuidedDraft,
    
    // Functions
    getSnakeTeamIndex,
    resumeDraftBySessionId,
    startPolling,
    updateActivityTimestamp,
    setLocation
  } = useDraftLogic();

  // Check for resume parameter or localStorage session on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const resumeSessionId = urlParams.get('resume');
    
    if (resumeSessionId) {
      resumeDraftBySessionId(resumeSessionId);
    } else {
      const storedSessionId = localStorage.getItem('draftcaster_current_session');
      const lastActivity = localStorage.getItem('draftcaster_last_activity');
      
      if (storedSessionId && lastActivity) {
        const now = Date.now();
        const lastActivityTime = parseInt(lastActivity);
        const thirtyMinutes = 30 * 60 * 1000;
        
        if (now - lastActivityTime > thirtyMinutes) {
          localStorage.removeItem('draftcaster_current_session');
          localStorage.removeItem('draftcaster_last_activity');
          if (pollInterval) {
            clearInterval(pollInterval);
            setPollInterval(null);
          }
          window.scrollTo({ top: 0, behavior: 'instant' });
        } else {
          resumeDraftBySessionId(storedSessionId);
        }
      } else if (storedSessionId) {
        localStorage.setItem('draftcaster_last_activity', Date.now().toString());
        resumeDraftBySessionId(storedSessionId);
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }
  }, []);

  // Draft controls
  async function handleStartDraft() {
    setIsLoading(true);
    
    const hasToken = !!draftcasterToken.trim();
    
    localStorage.removeItem('draftcaster_current_session');
    localStorage.removeItem('draftcaster_last_activity');
    
    if (!hasToken) {
      localStorage.removeItem('draftcaster_token');
      localStorage.removeItem('draftcaster_guided');
      localStorage.removeItem('draftcaster_auth_token');
      localStorage.removeItem('draftcaster_guided_draft');
    }
    
    if (hasToken) {
      localStorage.setItem('draftcaster_auth_token', draftcasterToken.trim());
      localStorage.setItem('draftcaster_guided_draft', 'true');
    }
    
    try {
      if (draftcasterToken.trim()) {
        const userId = username || 'user-' + Math.random().toString(36).substr(2, 9);
        try {
          await fetch("/api/draftcaster/token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: userId,
              token: draftcasterToken.trim()
            }),
          });
        } catch (error) {
          console.warn('Failed to save DraftCaster token', error);
        }
      }

      const [draftRes, playersRes] = await Promise.all([
        fetch("/api/draft/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username,
            draftPosition: setupOptions.draftPosition,
            setupOptions
          }),
        }),
        fetch('/api/players')
      ]);
      
      if (!draftRes.ok) throw new Error("Failed to start draft");
      if (!playersRes.ok) throw new Error("Failed to load players");
      
      const state = await draftRes.json();
      const players = await playersRes.json();
      
      setDraftState({ 
        ...state, 
        setupOptions,
        playerPool: players
      });
      setShowSetup(false);
      
      localStorage.setItem('draftcaster_current_session', state.sessionId);
      localStorage.setItem('draftcaster_last_activity', Date.now().toString());
      
      if (state.sessionId) {
        setTimeout(() => startPolling(state.sessionId), 100);
      }
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to start draft. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDraftPick(player: Player) {
    if (!draftState || !isUserTurn) return;
    
    try {
      const res = await fetch("/api/draft/pick", {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: draftState.sessionId,
          playerId: player.id,
          userId: "user"
        }),
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Failed to make pick: ${errorText}`);
      }
      
      updateActivityTimestamp();
    } catch (error) {
      console.error('Pick failed:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to make pick",
        variant: "destructive"
      });
    }
  }

  async function fetchSummaryData() {
    if (!draftState?.sessionId) return;
    
    setSummaryLoading(true);
    try {
      const response = await fetch(`/api/draft/summary/${draftState.sessionId}`);
      if (response.ok) {
        const data = await response.json();
        setSummaryData(data);
        setShowSummary(true);
      }
    } catch (error) {
      console.error('Failed to fetch summary:', error);
      toast({
        title: "Error",
        description: "Failed to load draft summary",
        variant: "destructive"
      });
    } finally {
      setSummaryLoading(false);
    }
  }

  async function handleExitDraft() {
    if (!draftState?.sessionId) {
      setLocation('/');
      return;
    }
    
    try {
      await fetch('/api/draft/exit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomCode: draftState.sessionId })
      });
      
      localStorage.removeItem('draftcaster_current_session');
      localStorage.removeItem('draftcaster_last_activity');
      
      if (pollInterval) {
        clearInterval(pollInterval);
        setPollInterval(null);
      }
      
      setDraftState(null);
      setShowSetup(true);
      setShowExitConfirm(false);
      setLocation('/');
      
      setTimeout(() => window.location.reload(), 100);
    } catch (error) {
      console.error('Failed to exit draft:', error);
    }
  }

  function exportDraftCSV() {
    if (!summaryData) return;
    
    const csvRows = [
      ['Draft Summary'],
      [''],
      ['Overall Grade', summaryData.gradeData.letterGrade, summaryData.gradeData.overallScore],
      [''],
      ['Your Picks'],
      ['Round', 'Pick', 'Player', 'Position', 'Team', 'ADP']
    ];
    
    summaryData.userPicks.forEach((pick: any) => {
      csvRows.push([
        pick.round,
        pick.pick,
        pick.playerName,
        pick.position,
        pick.playerTeam || 'FA',
        pick.adp || 'N/A'
      ]);
    });
    
    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `draft-summary-${draftState?.sessionId || 'export'}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  // Render setup form if not in draft
  if (showSetup) {
    return (
      <DraftSetupForm
        username={username}
        setUsername={setUsername}
        setupOptions={setupOptions}
        setSetupOptions={setSetupOptions}
        draftcasterToken={draftcasterToken}
        setDraftcasterToken={setDraftcasterToken}
        onStartDraft={handleStartDraft}
        isLoading={isLoading}
      />
    );
  }

  // Main draft interface
  return (
    <div className="min-h-screen p-2 sm:p-4 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="max-w-7xl mx-auto space-y-4">
        <DraftHeader
          sessionId={draftState?.sessionId || ''}
          onShowSummary={fetchSummaryData}
          onShowExit={() => setShowExitConfirm(true)}
          summaryLoading={summaryLoading}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <DraftBoard
              draftState={draftState!}
              totalPicks={totalPicks}
              currentPickTeam={teamPickingNow}
              getSnakeTeamIndex={getSnakeTeamIndex}
            />
          </div>
          
          <div className="space-y-4">
            <Card className="glass-card p-4">
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold gradient-text">
                  Round {Math.ceil((totalPicks + 1) / 12)}
                </div>
                <div className="text-lg">
                  Pick {totalPicks + 1} of 240
                </div>
                {isUserTurn && draftState?.timeRemaining && (
                  <div className="text-3xl font-bold text-primary animate-pulse">
                    {draftState.timeRemaining}s
                  </div>
                )}
                {!isUserTurn && totalPicks < 240 && (
                  <div className="text-muted-foreground">
                    Waiting for Team {teamPickingNow}...
                  </div>
                )}
              </div>
            </Card>
            
            <PlayerList
              draftState={draftState!}
              onDraftPick={handleDraftPick}
              isUserTurn={isUserTurn}
              isGuidedDraft={isGuidedDraft}
            />
          </div>
        </div>
      </div>

      {/* Modals */}
      {showSummary && summaryData && (
        <DraftSummary
          summaryData={summaryData}
          onClose={() => setShowSummary(false)}
          onExport={exportDraftCSV}
        />
      )}

      {showExitConfirm && (
        <ExitConfirmModal
          onConfirm={handleExitDraft}
          onCancel={() => setShowExitConfirm(false)}
        />
      )}

      {/* Guidance Panel - only show when token is provided */}
      {isGuidedDraft && draftState && (
        <GuidancePanelClean
          currentPicks={draftState.teams[draftState.userTeamIndex]?.picks || []}
          draftPosition={draftState.userTeamIndex + 1}
          token={draftcasterToken}
        />
      )}
    </div>
  );
}