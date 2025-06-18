import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dice1 } from "lucide-react";
import { useDraft } from "@/hooks/use-draft";
import { useQuery } from "@tanstack/react-query";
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
  const [customStacks, setCustomStacks] = useState<Array<{id: string, teamCode: string, playerIds: string[], players: any[]}>>([]);
  
  const { createDraftRoom } = useDraft();
  
  // Get player details for custom stacks
  const { data: allPlayers = [] } = useQuery({
    queryKey: ['/api/players'],
    select: (data: any) => data || []
  });

  const handleStart = async () => {
    console.log('🚀 handleStart called with:', {
      draftPosition,
      strategies: selectedStrategies,
      matchupStacks: selectedMatchupStacks,
      teamStacks: selectedTeamStacks
    });
    
    try {
      console.log('📞 Calling createDraftRoom...');
      const result = await createDraftRoom({
        draftPosition,
        strategies: selectedStrategies,
        matchupStacks: selectedMatchupStacks,
        teamStacks: selectedTeamStacks
      });
      console.log('✅ createDraftRoom result:', result);
      
      // Immediately proceed to draft room
      console.log('🎯 Calling onStart() to transition to draft room');
      onStart();
      console.log('✅ onStart() called successfully');
    } catch (error) {
      console.error('❌ Error in handleStart:', error);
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
    
    // Get player details from the current players data
    const selectedPlayerObjects = allPlayers.filter((player: any) => 
      playerIds.includes(player.id.toString())
    );
    
    const newCustomStack = {
      id: customStackId,
      teamCode,
      playerIds,
      players: selectedPlayerObjects
    };
    
    setCustomStacks(prev => [...prev, newCustomStack]);
    setSelectedTeamStacks(prev => [...prev, customStackId]);
    
    console.log('Custom stack created:', newCustomStack);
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
          
          {/* Display Created Custom Stacks */}
          {customStacks.length > 0 && (
            <div className="mt-6 pt-4 border-t">
              <h4 className="font-semibold mb-3">Your Custom Stacks</h4>
              <div className="space-y-3">
                {customStacks.map((stack) => (
                  <div key={stack.id} className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium text-green-800">
                        {stack.teamCode} Custom Stack ({stack.players.length} players)
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setCustomStacks(prev => prev.filter(s => s.id !== stack.id));
                          setSelectedTeamStacks(prev => prev.filter(id => id !== stack.id));
                        }}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </Button>
                    </div>
                    <div className="text-sm text-green-700">
                      {stack.players.map(player => player.name).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Draft Summary */}
      {(selectedStrategies.length > 0 || selectedMatchupStacks.length > 0 || selectedTeamStacks.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Draft Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Selected Strategies */}
              {selectedStrategies.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Selected Strategies ({selectedStrategies.length})</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedStrategies.map((strategy) => {
                      const strategyData = DRAFT_STRATEGY_FILTERS.find(s => s.value === strategy);
                      return (
                        <div key={strategy} className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                          <span className="text-sm font-medium text-blue-800">{strategyData?.label}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleStrategy(strategy)}
                            className="h-4 w-4 p-0 text-blue-600 hover:text-blue-800"
                          >
                            ×
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Week 17 Matchups */}
              {selectedMatchupStacks.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Week 17 Matchups ({selectedMatchupStacks.length})</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedMatchupStacks.map((matchup) => {
                      const matchupData = WEEK_17_MATCHUPS.find(m => m.id === matchup);
                      return (
                        <div key={matchup} className="flex items-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-lg">
                          <span className="text-sm font-medium text-purple-800">{matchupData?.name}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleMatchupStack(matchup)}
                            className="h-4 w-4 p-0 text-purple-600 hover:text-purple-800"
                          >
                            ×
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Team Stacks */}
              {selectedTeamStacks.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Team Stacks ({selectedTeamStacks.length})</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedTeamStacks.map((stack) => {
                      const isCustomStack = customStacks.find(cs => cs.id === stack);
                      if (isCustomStack) {
                        return (
                          <div key={stack} className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
                            <span className="text-sm font-medium text-green-800">
                              {isCustomStack.teamCode} Custom ({isCustomStack.players.length})
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleTeamStack(stack)}
                              className="h-4 w-4 p-0 text-green-600 hover:text-green-800"
                            >
                              ×
                            </Button>
                          </div>
                        );
                      }
                      return (
                        <div key={stack} className="flex items-center gap-2 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                          <span className="text-sm font-medium text-orange-800">{stack}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleTeamStack(stack)}
                            className="h-4 w-4 p-0 text-orange-600 hover:text-orange-800"
                          >
                            ×
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Start Draft Button */}
      <div className="flex justify-end">
        <Button onClick={handleStart} size="lg" className="px-8">
          Start Mock Draft
        </Button>
      </div>
    </div>
  );
}