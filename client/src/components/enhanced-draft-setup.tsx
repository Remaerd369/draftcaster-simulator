import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dice1 } from "lucide-react";
import { useDraft } from "@/hooks/use-draft";
import { DRAFT_STRATEGY_FILTERS, WEEK_17_MATCHUPS } from "@/lib/draft-strategies";
import TeamStackCards from "./team-stack-cards";

interface DraftSetupModalProps {
  onStart: () => void;
}

export default function EnhancedDraftSetup({ onStart }: DraftSetupModalProps) {
  const [draftPosition, setDraftPosition] = useState<number>(1);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const [selectedMatchupStacks, setSelectedMatchupStacks] = useState<string[]>([]);
  const [selectedTeamStacks, setSelectedTeamStacks] = useState<string[]>([]);
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  
  const { createDraftRoom } = useDraft();

  const handleStart = async () => {
    try {
      await createDraftRoom({
        draftPosition,
        strategies: selectedStrategies,
        matchupStacks: selectedMatchupStacks,
        teamStacks: selectedTeamStacks
      });
      onStart();
    } catch (error) {
      console.error('Error creating draft room:', error);
    }
  };

  const randomizePosition = () => {
    setDraftPosition(Math.floor(Math.random() * 12) + 1);
  };

  const toggleStrategy = (strategyId: string) => {
    setSelectedStrategies(prev => 
      prev.includes(strategyId) 
        ? prev.filter(id => id !== strategyId)
        : [...prev, strategyId]
    );
  };

  const toggleMatchupStack = (matchupId: string) => {
    setSelectedMatchupStacks(prev => 
      prev.includes(matchupId) 
        ? prev.filter(id => id !== matchupId)
        : [...prev, matchupId]
    );
  };

  const toggleTeamStack = (stackId: string) => {
    setSelectedTeamStacks(prev => 
      prev.includes(stackId) 
        ? prev.filter(id => id !== stackId)
        : [...prev, stackId]
    );
  };
  
  const handlePlayerToggle = (playerId: string) => {
    setSelectedPlayers(prev => 
      prev.includes(playerId) 
        ? prev.filter(id => id !== playerId)
        : [...prev, playerId]
    );
  };
  
  const handleCreateCustomStack = (teamCode: string, playerIds: string[]) => {
    // Create a custom stack identifier
    const customStackId = `${teamCode}_custom_${Date.now()}`;
    setSelectedTeamStacks(prev => [...prev, customStackId]);
  };

  // Group strategies by category
  const anchorStrategies = DRAFT_STRATEGY_FILTERS.slice(0, 7);
  const stackingStrategies = DRAFT_STRATEGY_FILTERS.slice(14, 20);
  const advancedStrategies = DRAFT_STRATEGY_FILTERS.slice(20, 26);
  const otherStrategies = DRAFT_STRATEGY_FILTERS.slice(26);

  return (
    <div className="space-y-6 max-h-[80vh] overflow-y-auto">
      {/* Draft Position Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Draft Position</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Label htmlFor="position">Position: {draftPosition}</Label>
            <Button variant="outline" size="sm" onClick={randomizePosition}>
              <Dice1 className="w-4 h-4 mr-2" />
              Randomize
            </Button>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map(pos => (
              <Button
                key={pos}
                variant={draftPosition === pos ? "default" : "outline"}
                size="sm"
                onClick={() => setDraftPosition(pos)}
              >
                {pos}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Strategy Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Draft Strategies</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="anchor" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="anchor">Anchor/Fade</TabsTrigger>
              <TabsTrigger value="stacking">Stacking</TabsTrigger>
              <TabsTrigger value="advanced">Advanced</TabsTrigger>
              <TabsTrigger value="other">Other</TabsTrigger>
            </TabsList>

            <TabsContent value="anchor" className="space-y-3">
              <h4 className="font-semibold">Positional Anchor/Fade Strategies</h4>
              {anchorStrategies.map(strategy => (
                <div key={strategy} className="flex items-center space-x-2">
                  <Checkbox
                    id={strategy}
                    checked={selectedStrategies.includes(strategy)}
                    onCheckedChange={() => toggleStrategy(strategy)}
                  />
                  <Label htmlFor={strategy} className="font-medium">
                    {strategy}
                  </Label>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="stacking" className="space-y-3">
              <h4 className="font-semibold">Stacking Strategies</h4>
              {stackingStrategies.map(strategy => (
                <div key={strategy} className="flex items-center space-x-2">
                  <Checkbox
                    id={strategy}
                    checked={selectedStrategies.includes(strategy)}
                    onCheckedChange={() => toggleStrategy(strategy)}
                  />
                  <Label htmlFor={strategy} className="font-medium">
                    {strategy}
                  </Label>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="advanced" className="space-y-3">
              <h4 className="font-semibold">Advanced Tournament Strategies</h4>
              {advancedStrategies.map(strategy => (
                <div key={strategy} className="flex items-center space-x-2">
                  <Checkbox
                    id={strategy}
                    checked={selectedStrategies.includes(strategy)}
                    onCheckedChange={() => toggleStrategy(strategy)}
                  />
                  <Label htmlFor={strategy} className="font-medium">
                    {strategy}
                  </Label>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="other" className="space-y-3">
              <h4 className="font-semibold">Other Strategies</h4>
              {otherStrategies.map(strategy => (
                <div key={strategy} className="flex items-center space-x-2">
                  <Checkbox
                    id={strategy}
                    checked={selectedStrategies.includes(strategy)}
                    onCheckedChange={() => toggleStrategy(strategy)}
                  />
                  <Label htmlFor={strategy} className="font-medium">
                    {strategy}
                  </Label>
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Week 17 Matchup Stacks */}
      <Card>
        <CardHeader>
          <CardTitle>Week 17 Matchup Stacks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {WEEK_17_MATCHUPS.map(matchup => {
            const matchupId = `${matchup.teams[0]}_${matchup.teams[1]}`;
            return (
              <div key={matchupId} className="flex items-start space-x-2">
                <Checkbox
                  id={matchupId}
                  checked={selectedMatchupStacks.includes(matchupId)}
                  onCheckedChange={() => toggleMatchupStack(matchupId)}
                />
                <div className="space-y-1">
                  <Label htmlFor={matchupId} className="font-medium">
                    {matchup.away} @ {matchup.home}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {matchup.projected}
                  </p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Team Stacks */}
      <Card>
        <CardHeader>
          <CardTitle>Team Stacks</CardTitle>
        </CardHeader>
        <CardContent>
          <TeamStackCards
            selectedStacks={selectedTeamStacks}
            onStackToggle={toggleTeamStack}
            selectedPlayers={selectedPlayers}
            onPlayerToggle={handlePlayerToggle}
            onCreateCustomStack={handleCreateCustomStack}
          />
        </CardContent>
      </Card>

      {/* Start Draft Button */}
      <div className="flex justify-end">
        <Button onClick={handleStart} size="lg" className="px-8">
          Start Mock Draft
        </Button>
      </div>
    </div>
  );
}