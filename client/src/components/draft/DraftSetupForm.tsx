import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { MobileTooltip } from "@/components/ui/mobile-tooltip";
import { PlayCircle, Info } from "lucide-react";
import CompletedDrafts from "@/components/draft/CompletedDrafts";
import type { DraftSetupOptions } from "@/types/draft";

interface DraftSetupFormProps {
  username: string;
  setUsername: (value: string) => void;
  setupOptions: DraftSetupOptions;
  setSetupOptions: (value: DraftSetupOptions) => void;
  draftcasterToken: string;
  setDraftcasterToken: (value: string) => void;
  onStartDraft: () => Promise<void>;
  isLoading: boolean;
}

const AVAILABLE_STRATEGIES = [
  { id: 'zero-rb', name: 'Zero RB', description: 'Wait on RBs, load up on elite WRs early' },
  { id: 'hero-rb', name: 'Hero RB', description: 'One elite RB, then focus WRs' },
  { id: 'robust-rb', name: 'Robust RB', description: 'Prioritize 2-3 RBs early for foundation' },
  { id: 'wr-avalanche', name: 'WR Avalanche', description: 'Draft 4+ WRs in first 6 rounds' },
  { id: '4wr-early', name: '4WR Early', description: 'Target exactly 4 WRs early, balanced approach' },
  { id: 'late-qb', name: 'Late QB', description: 'Wait until round 8+ for QB' }
];

const POPULAR_TEAMS = ['KC', 'BUF', 'SF', 'DAL', 'PHI', 'MIA', 'CIN', 'DET', 'BAL', 'LAR'];

const W17_MATCHUPS = [
  { teams: ['WAS', 'DAL'], label: 'WAS vs DAL' },
  { teams: ['MIN', 'DET'], label: 'MIN vs DET' },
  { teams: ['KC', 'DEN'], label: 'KC vs DEN' },
  { teams: ['LAC', 'HOU'], label: 'LAC vs HOU' },
  { teams: ['TEN', 'IND'], label: 'TEN vs IND' },
  { teams: ['MIA', 'TB'], label: 'MIA vs TB' }
];

export default function DraftSetupForm({
  username,
  setUsername,
  setupOptions,
  setSetupOptions,
  draftcasterToken,
  setDraftcasterToken,
  onStartDraft,
  isLoading
}: DraftSetupFormProps) {
  const [showStrategies, setShowStrategies] = useState(false);

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center py-8">
          <h1 className="text-5xl font-bold gradient-text mb-2">
            DraftCaster Simulator
          </h1>
          <p className="text-xl text-muted-foreground">
            AI-Powered Fantasy Football Mock Drafts
          </p>
        </div>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="gradient-text">Start Your Mock Draft</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="username">Your Team Name</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter team name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="position">Draft Position</Label>
                <Select 
                  value={setupOptions.draftPosition.toString()} 
                  onValueChange={(v) => setSetupOptions({ ...setupOptions, draftPosition: parseInt(v) })}
                >
                  <SelectTrigger id="position">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => (
                      <SelectItem key={i + 1} value={(i + 1).toString()}>
                        Position {i + 1}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* DraftCaster Token Input */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="draftcaster-token">
                  DraftCaster Premium Guidance (Optional)
                </Label>
                <MobileTooltip
                  trigger={
                    <Button size="icon" variant="ghost" className="h-5 w-5 p-0">
                      <Info className="h-4 w-4" />
                    </Button>
                  }
                  content="Get AI-powered draft guidance based on your DraftCaster lineup history. Visit DraftCaster.com to get your auth token."
                />
              </div>
              <Input
                id="draftcaster-token"
                type="password"
                value={draftcasterToken}
                onChange={(e) => setDraftcasterToken(e.target.value)}
                placeholder="Enter your DraftCaster auth token (optional)"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Get your auth token from DraftCaster.com dashboard → Generate Auth Token
              </p>
            </div>

            {/* Advanced Options */}
            <div className="space-y-4">
              <Button
                variant="outline"
                onClick={() => setShowStrategies(!showStrategies)}
                className="w-full"
              >
                {showStrategies ? 'Hide' : 'Show'} Advanced Options
              </Button>

              {showStrategies && (
                <div className="space-y-6 pt-4 border-t">
                  {/* Strategies */}
                  <div className="space-y-3">
                    <Label>Draft Strategies</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {AVAILABLE_STRATEGIES.map(strategy => (
                        <div key={strategy.id} className="flex items-start space-x-2">
                          <Checkbox
                            id={strategy.id}
                            checked={setupOptions.enabledStrategies.includes(strategy.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSetupOptions({
                                  ...setupOptions,
                                  enabledStrategies: [...setupOptions.enabledStrategies, strategy.id]
                                });
                              } else {
                                setSetupOptions({
                                  ...setupOptions,
                                  enabledStrategies: setupOptions.enabledStrategies.filter(s => s !== strategy.id)
                                });
                              }
                            }}
                          />
                          <div className="space-y-0.5">
                            <Label htmlFor={strategy.id} className="text-sm font-medium cursor-pointer">
                              {strategy.name}
                            </Label>
                            <p className="text-xs text-muted-foreground">{strategy.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Team Stacks */}
                  <div className="space-y-3">
                    <Label>Preferred Team Stacks</Label>
                    <div className="flex flex-wrap gap-2">
                      {POPULAR_TEAMS.map(team => (
                        <Button
                          key={team}
                          variant={setupOptions.enabledTeamStacks.includes(team) ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            if (setupOptions.enabledTeamStacks.includes(team)) {
                              setSetupOptions({
                                ...setupOptions,
                                enabledTeamStacks: setupOptions.enabledTeamStacks.filter(t => t !== team)
                              });
                            } else {
                              setSetupOptions({
                                ...setupOptions,
                                enabledTeamStacks: [...setupOptions.enabledTeamStacks, team]
                              });
                            }
                          }}
                        >
                          {team}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Week 17 Matchups */}
                  <div className="space-y-3">
                    <Label>Week 17 Championship Targets</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {W17_MATCHUPS.map(matchup => (
                        <div key={matchup.label} className="flex items-center space-x-2">
                          <Checkbox
                            id={matchup.label}
                            checked={setupOptions.enabledW17Matchups.some(m => 
                              matchup.teams.includes(m)
                            )}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSetupOptions({
                                  ...setupOptions,
                                  enabledW17Matchups: [...setupOptions.enabledW17Matchups, ...matchup.teams]
                                });
                              } else {
                                setSetupOptions({
                                  ...setupOptions,
                                  enabledW17Matchups: setupOptions.enabledW17Matchups.filter(t => 
                                    !matchup.teams.includes(t)
                                  )
                                });
                              }
                            }}
                          />
                          <Label htmlFor={matchup.label} className="text-sm cursor-pointer">
                            {matchup.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Button
              onClick={onStartDraft}
              disabled={isLoading}
              size="lg"
              className="w-full"
            >
              <PlayCircle className="mr-2 h-5 w-5" />
              {isLoading ? "Starting Draft..." : "Start Mock Draft"}
            </Button>
          </CardContent>
        </Card>

        <CompletedDrafts />
      </div>
    </div>
  );
}