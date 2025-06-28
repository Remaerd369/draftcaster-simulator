import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StackAnalysis from "@/components/StackAnalysis";
import { ArrowLeft, Download, TrendingUp, TrendingDown, Award, Users } from "lucide-react";

interface DraftPick {
  playerName: string;
  position: string;
  team: string;
  round: number;
  pick: number;
  adp?: number;
}

interface MissedOpportunity {
  round: number;
  userPick: {
    playerName: string;
    position: string;
    team: string;
    pick: number;
  };
  recommendedPlayer: {
    playerName: string;
    position: string;
    team: string;
    adp?: number;
    round: number;
    stackReason: string;
    strategicValue: string;
    pick: number;
  };
  reasoning: string;
  strategyFocus: string;
}

interface StackAnalysis {
  type: string;
  players: DraftPick[];
  strength: 'Elite' | 'Strong' | 'Decent' | 'Weak';
  description: string;
  nflTeam?: string;
}

interface SummaryData {
  userTeam: DraftPick[];
  overallGrade: string;
  gradeScore: number;
  strategyAdherence: number;
  valueGrabbed: number;
  positionBalance: number;
  missedOpportunities: MissedOpportunity[];
  stackAnalysis: StackAnalysis[];
  topPicks: DraftPick[];
  questionablePicks: DraftPick[];
  selectedStrategies: string[];
  improvementAreas?: string[];
}

export default function DraftSummaryPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [, setLocation] = useLocation();
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionId) {
      fetchDraftSummary(sessionId);
    }
  }, [sessionId]);

  async function fetchDraftSummary(sessionId: string) {
    try {
      setLoading(true);
      const response = await fetch(`/api/draft-summary/${sessionId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch draft summary');
      }
      const data = await response.json();
      setSummaryData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load summary');
    } finally {
      setLoading(false);
    }
  }

  async function exportUserTeam() {
    if (!summaryData?.userTeam) return;

    const headers = ['Round', 'Pick', 'Player', 'Position', 'Team', 'ADP'];
    const csvData = summaryData.userTeam.map(pick => [
      pick.round,
      pick.pick,
      pick.playerName,
      pick.position,
      pick.team,
      pick.adp || 'N/A'
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-draft-team-${sessionId}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  function getGradeColor(grade: string) {
    switch (grade) {
      case 'A+': case 'A': return 'text-green-500';
      case 'A-': case 'B+': return 'text-lime-500';
      case 'B': case 'B-': return 'text-yellow-500';
      case 'C+': case 'C': return 'text-orange-500';
      default: return 'text-red-500';
    }
  }

  function getStackStrengthColor(strength: string) {
    switch (strength) {
      case 'Elite': return 'bg-green-600';
      case 'Strong': return 'bg-blue-600';
      case 'Decent': return 'bg-yellow-600';
      default: return 'bg-gray-600';
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Analyzing your draft...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="pt-6 text-center">
            <p className="text-destructive mb-4">{error}</p>
            <Button onClick={() => setLocation('/')}>Return Home</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!summaryData) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="glass-card border-b border-border/30 p-3 sm:p-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation('/')}
              className="flex items-center gap-2 text-xs sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Draft</span>
              <span className="sm:hidden">Back</span>
            </Button>
            <div>
              <h1 className="text-lg sm:text-xl font-bold gradient-text">Draft Summary</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Performance analysis for session {sessionId}
              </p>
            </div>
          </div>
          <Button 
            onClick={exportUserTeam}
            className="modern-button flex items-center gap-2 text-xs sm:text-sm"
            size="sm"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export My Team</span>
            <span className="sm:hidden">Export</span>
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-3 sm:p-6">
        {/* Overall Grade Card */}
        <Card className="glass-card mb-4 sm:mb-6">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">Overall Draft Grade</h2>
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className={`text-3xl sm:text-4xl font-bold ${getGradeColor(summaryData.overallGrade)}`}>
                    {summaryData.overallGrade}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-300">
                    Score: {summaryData.gradeScore}/100
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1 sm:gap-4 text-center">
                <div className="min-w-0">
                  <div className="text-sm sm:text-lg font-semibold text-primary truncate">{Math.round(summaryData.strategyAdherence)}%</div>
                  <div className="text-xs text-gray-400">Strategy</div>
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-lg font-semibold text-primary truncate">{Math.round(summaryData.valueGrabbed)}%</div>
                  <div className="text-xs text-gray-400">Value</div>
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-lg font-semibold text-primary truncate">{Math.round(summaryData.positionBalance)}%</div>
                  <div className="text-xs text-gray-400">Balance</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
            <TabsTrigger value="overview" className="text-xs sm:text-sm p-2 sm:p-3">Overview</TabsTrigger>
            <TabsTrigger value="missed" className="text-xs sm:text-sm p-2 sm:p-3">Missed Ops</TabsTrigger>
            <TabsTrigger value="stacks" className="text-xs sm:text-sm p-2 sm:p-3">Stack Analysis</TabsTrigger>
            <TabsTrigger value="team" className="text-xs sm:text-sm p-2 sm:p-3">My Team</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Best Stacks */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Users className="h-5 w-5 text-green-500" />
                    Best Stacks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {summaryData.stackAnalysis && summaryData.stackAnalysis.length > 0 ? (
                      summaryData.stackAnalysis.slice(0, 3).map((stack, index) => (
                        <div key={index} className="p-3 bg-green-500/10 rounded-lg border border-green-500/20">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <div className="font-medium text-white">{stack.type}</div>
                              <div className="text-sm text-gray-300">{stack.nflTeam} • {stack.players.length} players</div>
                            </div>
                            <Badge className={`${getStackStrengthColor(stack.strength)} text-white`}>
                              {stack.strength}
                            </Badge>
                          </div>
                          <div className="text-xs text-gray-300 mt-2">
                            {stack.description}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {stack.players.map((player, pidx) => (
                              <span key={pidx} className="text-xs bg-black/30 px-2 py-1 rounded text-gray-300">
                                {player.playerName} ({player.position})
                              </span>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-4">
                        <p className="text-gray-300 text-sm">No team stacks detected</p>
                        <p className="text-xs text-gray-400 mt-1">Consider building QB/WR combos for ceiling potential</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Areas for Improvement */}
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <TrendingUp className="h-5 w-5 text-orange-500" />
                    Areas for Improvement
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {summaryData.improvementAreas && summaryData.improvementAreas.length > 0 ? (
                      summaryData.improvementAreas.map((area, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-muted/20 rounded-lg">
                          <div className="w-2 h-2 bg-primary rounded-full mt-2"></div>
                          <p className="text-sm text-gray-300">{area}</p>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-4">
                        <Award className="h-8 w-8 text-green-500 mx-auto mb-2" />
                        <p className="text-green-400 text-sm">Excellent draft! No major areas for improvement.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Selected Strategies */}
            {summaryData.selectedStrategies && summaryData.selectedStrategies.length > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-white">Selected Draft Strategies</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {summaryData.selectedStrategies.map((strategy, index) => (
                      <Badge key={index} variant="secondary" className="bg-primary/20 text-white">
                        {strategy}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="missed" className="space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <TrendingDown className="h-5 w-5 text-orange-500" />
                  Missed Opportunities
                </CardTitle>
                <p className="text-sm text-gray-300">
                  Stack building and strategic opportunities you could have capitalized on
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {summaryData.missedOpportunities && summaryData.missedOpportunities.length > 0 ? (
                    summaryData.missedOpportunities.map((opportunity, index) => (
                      <div key={index} className="border border-orange-500/20 rounded-lg p-4 bg-orange-500/5">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="text-xs px-2 py-1">
                              Round {opportunity.round}
                            </Badge>
                            <Badge className="bg-orange-600 text-white text-xs">
                              {opportunity.strategyFocus}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded">
                            <div className="text-xs text-red-400 mb-1">Your Pick</div>
                            <div className="font-medium text-white">{opportunity.userPick.playerName}</div>
                            <div className="text-sm text-gray-300">{opportunity.userPick.position} • {opportunity.userPick.team}</div>
                            <div className="text-xs text-gray-400 mt-1">Pick {opportunity.userPick.pick}</div>
                          </div>
                          
                          <div className="p-3 bg-green-500/10 border border-green-500/20 rounded">
                            <div className="text-xs text-green-400 mb-1">Recommended Stack Build</div>
                            <div className="font-medium text-white">{opportunity.recommendedPlayer.playerName}</div>
                            <div className="text-sm text-gray-300">{opportunity.recommendedPlayer.position} • {opportunity.recommendedPlayer.team}</div>
                            <div className="text-xs text-gray-400 mt-1">ADP: {opportunity.recommendedPlayer.adp?.toFixed(1) || 'N/A'}</div>
                            {opportunity.recommendedPlayer.stackReason && (
                              <div className="text-xs text-blue-400 mt-2 italic">
                                {opportunity.recommendedPlayer.stackReason}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="mt-4 p-3 bg-black/20 rounded border-l-4 border-blue-500">
                          <div className="text-sm font-medium text-blue-400 mb-1">Strategic Reasoning</div>
                          <p className="text-sm text-gray-300">{opportunity.reasoning}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Award className="h-12 w-12 text-green-500 mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2 text-white">Excellent Draft Strategy!</h3>
                      <p className="text-gray-300">You maximized most of your stack building opportunities.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stacks" className="space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white">
                  <Users className="h-5 w-5" />
                  Stack Analysis
                </CardTitle>
                <p className="text-sm text-gray-300">
                  How well your players work together
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {summaryData.stackAnalysis && summaryData.stackAnalysis.length > 0 ? (
                    summaryData.stackAnalysis.map((stack, index) => {
                      // Team colors for NFL teams
                      const teamColors: { [key: string]: string } = {
                        'BUF': 'bg-blue-600', 'MIA': 'bg-teal-500', 'NE': 'bg-blue-800', 'NYJ': 'bg-green-600',
                        'BAL': 'bg-purple-600', 'CIN': 'bg-orange-600', 'CLE': 'bg-orange-700', 'PIT': 'bg-yellow-500',
                        'HOU': 'bg-blue-700', 'IND': 'bg-blue-500', 'JAX': 'bg-teal-600', 'TEN': 'bg-blue-400',
                        'DEN': 'bg-orange-500', 'KC': 'bg-red-600', 'LV': 'bg-black', 'LAC': 'bg-blue-400',
                        'DAL': 'bg-blue-700', 'NYG': 'bg-blue-600', 'PHI': 'bg-green-700', 'WAS': 'bg-red-700',
                        'CHI': 'bg-blue-800', 'DET': 'bg-blue-500', 'GB': 'bg-green-600', 'MIN': 'bg-purple-700',
                        'ATL': 'bg-red-600', 'CAR': 'bg-blue-600', 'NO': 'bg-yellow-600', 'TB': 'bg-red-700',
                        'ARI': 'bg-red-700', 'LAR': 'bg-blue-600', 'SF': 'bg-red-600', 'SEA': 'bg-blue-700'
                      };
                      
                      const nflTeam = stack.nflTeam || 'NFL';
                      const teamColor = teamColors[nflTeam] || 'bg-gray-600';
                      
                      return (
                        <div key={index} className="border border-border/30 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-4 h-4 rounded-full ${teamColor}`}></div>
                              <h4 className="font-medium text-white">{nflTeam} {stack.type}</h4>
                            </div>
                            <Badge className={`${getStackStrengthColor(stack.strength)} text-white`}>
                              {stack.strength}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-2 mb-3">
                            {stack.players.map((player, idx) => (
                              <div key={idx} className="flex items-center gap-2 p-2 bg-background/20 rounded">
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs ${
                                    player.position === 'QB' ? 'border-red-500 text-red-400' :
                                    player.position === 'RB' ? 'border-green-500 text-green-400' :
                                    player.position === 'WR' ? 'border-yellow-500 text-yellow-400' :
                                    'border-blue-500 text-blue-400'
                                  }`}
                                >
                                  {player.position}
                                </Badge>
                                <span className="text-sm text-white">{player.playerName}</span>
                              </div>
                            ))}
                          </div>
                          
                          <p className="text-sm text-gray-300">{stack.description}</p>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-medium mb-2 text-white">No Team Stacks Detected</h3>
                      <p className="text-gray-300">Consider building QB + pass-catcher stacks for ceiling potential.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="team" className="space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="text-white">My Draft Selections</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {summaryData.userTeam.map((pick, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="text-sm font-medium text-gray-400 w-16">
                          R{pick.round}.{pick.pick % 12 || 12}
                        </div>
                        <div>
                          <div className="font-medium text-white">{pick.playerName}</div>
                          <div className="text-sm text-gray-300">{pick.position} • {pick.team}</div>
                        </div>
                      </div>
                      {pick.adp && (
                        <div className="text-sm text-primary">
                          ADP {pick.adp}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}