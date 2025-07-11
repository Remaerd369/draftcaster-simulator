import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, X, Award, TrendingDown, Users, BarChart3 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import StackAnalysis from "@/components/draft/StackAnalysis";
import { getPositionColor, getGradeColor } from "@/lib/draft-utils";

interface DraftSummaryProps {
  summaryData: any;
  onClose: () => void;
  onExport: () => void;
}

export default function DraftSummary({ summaryData, onClose, onExport }: DraftSummaryProps) {
  const [activeTab, setActiveTab] = useState("overview");

  if (!summaryData) return null;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="sticky top-0 bg-background z-10 pb-4 border-b">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl gradient-text">
              Draft Summary
            </DialogTitle>
            <div className="flex gap-2">
              <Button onClick={onExport} size="sm" variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button onClick={onClose} size="sm" variant="ghost">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full">
            <TabsTrigger value="overview" className="text-xs sm:text-sm">
              <Award className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="stacks" className="text-xs sm:text-sm">
              <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
              Stack Analysis
            </TabsTrigger>
            <TabsTrigger value="grade" className="text-xs sm:text-sm">
              <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
              Grade Breakdown
            </TabsTrigger>
            <TabsTrigger value="improvements" className="text-xs sm:text-sm">
              <TrendingDown className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
              Improvements
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Grade Display */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Overall Grade</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center space-y-4">
                  <div className={`text-6xl font-bold ${getGradeColor(summaryData.gradeData.letterGrade)}`}>
                    {summaryData.gradeData.letterGrade}
                  </div>
                  <div className="text-2xl font-semibold">
                    {summaryData.gradeData.overallScore.toFixed(1)}/100
                  </div>
                  {summaryData.teamStacks && summaryData.teamStacks.length > 0 && (
                    <div className="flex flex-wrap gap-2 justify-center mt-4">
                      {summaryData.teamStacks.slice(0, 3).map((stack: any, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-sm">
                          {stack.team} Stack ({stack.stackStrength})
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Best Stacks */}
            {summaryData.bestPicks && summaryData.bestPicks.length > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-yellow-500" />
                    Best Stacks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {summaryData.bestPicks.map((pick: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-secondary/20">
                        <div className="flex items-center gap-3">
                          <Badge className={getPositionColor(pick.position)}>
                            {pick.position}
                          </Badge>
                          <div>
                            <div className="font-semibold">{pick.playerName}</div>
                            <div className="text-sm text-muted-foreground">
                              Round {pick.round} • Pick {pick.pick}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-green-500">
                            +{pick.valueDelta?.toFixed(1) || 0} Value
                          </div>
                          <div className="text-xs text-muted-foreground">
                            ADP: {pick.adp?.toFixed(1) || 'N/A'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Areas for Improvement */}
            {summaryData.areasForImprovement && summaryData.areasForImprovement.length > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-orange-500" />
                    Areas for Improvement
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {summaryData.areasForImprovement.map((area: string, idx: number) => (
                      <Alert key={idx}>
                        <AlertDescription>{area}</AlertDescription>
                      </Alert>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="stacks" className="mt-6">
            {summaryData.userPicks && (
              <StackAnalysis
                userPicks={summaryData.userPicks}
                allPicks={summaryData.allPicks || []}
              />
            )}
          </TabsContent>

          <TabsContent value="grade" className="space-y-6 mt-6">
            <Card className="glass-card">
              <CardHeader>
                <CardTitle>Grade Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <TooltipProvider>
                    {Object.entries({
                      'Value Efficiency': summaryData.gradeData.valueEfficiency,
                      'Stack Building': summaryData.gradeData.stackBuilding,
                      'Strategy Adherence': summaryData.gradeData.strategyAdherence,
                      'Position Balance': summaryData.gradeData.positionBalance
                    }).map(([category, score]) => (
                      <Tooltip key={category}>
                        <TooltipTrigger asChild>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>{category}</span>
                              <span className="font-semibold">{(score as number).toFixed(1)}/25</span>
                            </div>
                            <div className="w-full bg-secondary rounded-full h-2">
                              <div
                                className="bg-primary rounded-full h-2 transition-all"
                                style={{ width: `${((score as number) / 25) * 100}%` }}
                              />
                            </div>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="max-w-xs">
                            {category === 'Value Efficiency' && 'How well you maximized player value relative to ADP'}
                            {category === 'Stack Building' && 'Quality and quantity of team stacks and correlations'}
                            {category === 'Strategy Adherence' && 'Consistency with selected draft strategies'}
                            {category === 'Position Balance' && 'Roster construction and positional allocation'}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    ))}
                  </TooltipProvider>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="improvements" className="space-y-6 mt-6">
            {summaryData.missedOpportunities && summaryData.missedOpportunities.length > 0 && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>Missed Opportunities</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {summaryData.missedOpportunities.map((opp: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-lg bg-secondary/20 space-y-3">
                        <div className="flex items-center justify-between">
                          <Badge variant="outline">Round {opp.round}</Badge>
                          <Badge variant="outline" className={opp.strategyFocus === 'Stack Enhancement' ? 'bg-purple-500/20' : 'bg-blue-500/20'}>
                            {opp.strategyFocus}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <div className="text-sm text-muted-foreground mb-1">Your Pick</div>
                            <div className="font-semibold">{opp.actualPick}</div>
                          </div>
                          <div>
                            <div className="text-sm text-muted-foreground mb-1">Recommended Stack Build</div>
                            <div className="font-semibold text-green-500">{opp.recommendedPlayer}</div>
                          </div>
                        </div>
                        {opp.strategicReason && (
                          <div className="text-sm text-muted-foreground">
                            <strong>Reason:</strong> {opp.strategicReason}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}