import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface DraftGrade {
  overall: string;
  score: number;
  breakdown: {
    strategyAdherence: number;
    valueGrabbed: number;
    positionBalance: number;
    adpAccuracy: number;
  };
  strengths: string[];
  improvements: string[];
  bestPicks: Array<{
    player: string;
    position: string;
    round: number;
    value: string;
  }>;
  questionablePicks: Array<{
    player: string;
    position: string;
    round: number;
    reason: string;
  }>;
}

interface UserTeam {
  picks: Array<{
    playerName: string;
    position: string;
    round: number;
    pick: number;
    adp?: number;
    team: string;
  }>;
  rosterconstruction: {
    QB: number;
    RB: number;
    WR: number;
    TE: number;
  };
}

export default function DraftReviewPage() {
  const [, params] = useRoute("/draft-review/:sessionId");
  const [grade, setGrade] = useState<DraftGrade | null>(null);
  const [userTeam, setUserTeam] = useState<UserTeam | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params?.sessionId) {
      fetchDraftReview(params.sessionId);
    }
  }, [params?.sessionId]);

  async function fetchDraftReview(sessionId: string) {
    try {
      const [gradeRes, teamRes] = await Promise.all([
        fetch(`/api/draft/grade/${sessionId}`),
        fetch(`/api/draft/team/${sessionId}`)
      ]);
      
      const gradeData = await gradeRes.json();
      const teamData = await teamRes.json();
      
      setGrade(gradeData);
      setUserTeam(teamData);
    } catch (error) {
      console.error('Failed to fetch draft review:', error);
    } finally {
      setLoading(false);
    }
  }

  function getGradeColor(grade: string) {
    switch (grade) {
      case 'A+':
      case 'A':
        return 'bg-green-600 text-white';
      case 'A-':
      case 'B+':
        return 'bg-green-500 text-white';
      case 'B':
      case 'B-':
        return 'bg-yellow-500 text-white';
      case 'C+':
      case 'C':
        return 'bg-orange-500 text-white';
      default:
        return 'bg-red-500 text-white';
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-center">Loading draft analysis...</div>
      </div>
    );
  }

  if (!grade || !userTeam) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-center">Draft review not found.</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Draft Review & Analysis</h1>
        <p className="text-muted-foreground">How did your draft strategy perform?</p>
      </div>

      {/* Overall Grade */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Overall Draft Grade
            <Badge className={`text-2xl px-4 py-2 ${getGradeColor(grade.overall)}`}>
              {grade.overall}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center mb-4">
            <div className="text-4xl font-bold text-primary">{grade.score}/100</div>
            <div className="text-muted-foreground">Overall Score</div>
          </div>
          
          {/* Score Breakdown */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded">
              <div className="text-2xl font-bold">{grade.breakdown.strategyAdherence}</div>
              <div className="text-sm text-muted-foreground">Strategy Follow</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded">
              <div className="text-2xl font-bold">{grade.breakdown.valueGrabbed}</div>
              <div className="text-sm text-muted-foreground">Value Grabbed</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded">
              <div className="text-2xl font-bold">{grade.breakdown.positionBalance}</div>
              <div className="text-sm text-muted-foreground">Roster Balance</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded">
              <div className="text-2xl font-bold">{grade.breakdown.adpAccuracy}</div>
              <div className="text-sm text-muted-foreground">ADP Efficiency</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Roster Construction */}
      <Card>
        <CardHeader>
          <CardTitle>Your Final Roster</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-4 mb-4">
            <div className="text-center p-3 bg-green-50 rounded">
              <div className="text-2xl font-bold">{userTeam.rosterconstruction.QB}</div>
              <div className="text-sm">Quarterbacks</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded">
              <div className="text-2xl font-bold">{userTeam.rosterconstruction.RB}</div>
              <div className="text-sm">Running Backs</div>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded">
              <div className="text-2xl font-bold">{userTeam.rosterconstruction.WR}</div>
              <div className="text-sm">Wide Receivers</div>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded">
              <div className="text-2xl font-bold">{userTeam.rosterconstruction.TE}</div>
              <div className="text-sm">Tight Ends</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Strengths & Areas for Improvement */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-green-600">🎯 Draft Strengths</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {grade.strengths.map((strength, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">✓</span>
                  {strength}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-orange-600">📈 Areas for Improvement</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {grade.improvements.map((improvement, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-orange-500 mt-1">⚠</span>
                  {improvement}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Best Picks */}
      <Card>
        <CardHeader>
          <CardTitle className="text-green-600">🌟 Best Value Picks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {grade.bestPicks.map((pick, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-green-50 rounded">
                <div>
                  <div className="font-medium">{pick.player}</div>
                  <div className="text-sm text-muted-foreground">
                    {pick.position} • Round {pick.round}
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-100 text-green-700">
                  {pick.value}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Questionable Picks */}
      {grade.questionablePicks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-orange-600">🤔 Questionable Picks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {grade.questionablePicks.map((pick, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-orange-50 rounded">
                  <div>
                    <div className="font-medium">{pick.player}</div>
                    <div className="text-sm text-muted-foreground">
                      {pick.position} • Round {pick.round}
                    </div>
                    <div className="text-sm text-orange-600 mt-1">{pick.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex justify-center gap-4">
        <Button variant="outline" onClick={() => window.location.href = '/'}>
          Draft Again
        </Button>
        <Button onClick={() => window.print()}>
          Print Report
        </Button>
      </div>
    </div>
  );
}