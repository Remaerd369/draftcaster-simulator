import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dice1 } from "lucide-react";
import { useDraft } from "@/hooks/use-draft";
import { DRAFT_STRATEGIES, WEEK_17_MATCHUPS } from "@/lib/draft-strategies";
import TeamStackCards from "./team-stack-cards";

interface DraftSetupModalProps {
  onStart: () => void;
}

// Group strategies by category
const strategiesByCategory = DRAFT_STRATEGIES.reduce((acc, strategy) => {
  if (!acc[strategy.category]) {
    acc[strategy.category] = [];
  }
  acc[strategy.category].push(strategy);
  return acc;
}, {} as Record<string, typeof DRAFT_STRATEGIES>);

export default function DraftSetupModal({ onStart }: DraftSetupModalProps) {
  const [draftPosition, setDraftPosition] = useState<number>(1);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const [selectedMatchupStacks, setSelectedMatchupStacks] = useState<string[]>([]);
  const [selectedTeamStacks, setSelectedTeamStacks] = useState<string[]>([]);
  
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
          <Tabs defaultValue="positional" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="positional">Positional</TabsTrigger>
              <TabsTrigger value="balanced">Balanced</TabsTrigger>
              <TabsTrigger value="stacking">Stacking</TabsTrigger>
              <TabsTrigger value="advanced">Advanced</TabsTrigger>
            </TabsList>

            <TabsContent value="positional" className="space-y-3">
              <h4 className="font-semibold">Positional Anchor/Zero Strategies</h4>
              {strategiesByCategory["Positional Anchor/Zero"]?.map(strategy => (
                <div key={strategy.id} className="flex items-start space-x-2">
                  <Checkbox
                    id={strategy.id}
                    checked={selectedStrategies.includes(strategy.id)}
                    onCheckedChange={() => toggleStrategy(strategy.id)}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={strategy.id} className="font-medium">
                      {strategy.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {strategy.description}
                    </p>
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="balanced" className="space-y-3">
              <h4 className="font-semibold">Balanced/Classic Strategies</h4>
              {strategiesByCategory["Balanced/Classic"]?.map(strategy => (
                <div key={strategy.id} className="flex items-start space-x-2">
                  <Checkbox
                    id={strategy.id}
                    checked={selectedStrategies.includes(strategy.id)}
                    onCheckedChange={() => toggleStrategy(strategy.id)}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={strategy.id} className="font-medium">
                      {strategy.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {strategy.description}
                    </p>
                  </div>
                </div>
              ))}
              
              <h4 className="font-semibold mt-4">Modified/Bimodal Strategies</h4>
              {strategiesByCategory["Modified/Bimodal"]?.map(strategy => (
                <div key={strategy.id} className="flex items-start space-x-2">
                  <Checkbox
                    id={strategy.id}
                    checked={selectedStrategies.includes(strategy.id)}
                    onCheckedChange={() => toggleStrategy(strategy.id)}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={strategy.id} className="font-medium">
                      {strategy.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {strategy.description}
                    </p>
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="stacking" className="space-y-3">
              <h4 className="font-semibold">Elite Stacking Structures</h4>
              {strategiesByCategory["Elite Stacking"]?.map(strategy => (
                <div key={strategy.id} className="flex items-start space-x-2">
                  <Checkbox
                    id={strategy.id}
                    checked={selectedStrategies.includes(strategy.id)}
                    onCheckedChange={() => toggleStrategy(strategy.id)}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={strategy.id} className="font-medium">
                      {strategy.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {strategy.description}
                    </p>
                  </div>
                </div>
              ))}
            </TabsContent>

            <TabsContent value="advanced" className="space-y-3">
              <h4 className="font-semibold">Advanced/Tournament Approaches</h4>
              {strategiesByCategory["Advanced/Tournament"]?.map(strategy => (
                <div key={strategy.id} className="flex items-start space-x-2">
                  <Checkbox
                    id={strategy.id}
                    checked={selectedStrategies.includes(strategy.id)}
                    onCheckedChange={() => toggleStrategy(strategy.id)}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={strategy.id} className="font-medium">
                      {strategy.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {strategy.description}
                    </p>
                  </div>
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
          {WEEK_17_MATCHUPS.map(matchup => (
            <div key={matchup.game} className="flex items-start space-x-2">
              <Checkbox
                id={matchup.game}
                checked={selectedMatchupStacks.includes(matchup.game)}
                onCheckedChange={() => toggleMatchupStack(matchup.game)}
              />
              <div className="space-y-1">
                <Label htmlFor={matchup.game} className="font-medium">
                  {matchup.game}
                </Label>
                <p className="text-sm text-muted-foreground">
                  {matchup.projected}
                </p>
              </div>
            </div>
          ))}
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
        <CardHeader>
          <CardTitle className="text-2xl">Draft Setup & Strategy</CardTitle>
          <p className="text-muted-foreground">Configure your draft settings and strategy filters</p>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Draft Position Selection */}
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-medium mb-3 block">Draft Position</Label>
              <div className="grid grid-cols-6 gap-2">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(position => (
                  <Button
                    key={position}
                    variant={selectedPosition === position ? "default" : "outline"}
                    size="sm"
                    onClick={() => handlePositionSelect(position)}
                    className="py-3"
                  >
                    {position}
                  </Button>
                ))}
              </div>
              <Button 
                variant="secondary" 
                className="mt-3 w-full"
                onClick={handleRandomPosition}
              >
                <Dice1 className="w-4 h-4 mr-2" />
                Random Position
              </Button>
            </div>
            
            {/* Draft Strategy Filters */}
            <div>
              <Label className="text-sm font-medium mb-3 block">Draft Strategy</Label>
              <div className="space-y-2">
                {strategies.map(strategy => (
                  <div key={strategy.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={strategy.id}
                      checked={selectedStrategies.includes(strategy.id)}
                      onCheckedChange={(checked) => 
                        handleStrategyChange(strategy.id, checked as boolean)
                      }
                    />
                    <Label htmlFor={strategy.id} className="text-sm">
                      {strategy.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Week 17 Matchup Stacks */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Week 17 Matchup Stacks</Label>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {matchupStacks.map(matchup => (
                <div key={matchup.id} className="flex items-center p-3 border rounded-lg hover:bg-muted/50">
                  <Checkbox
                    id={matchup.id}
                    checked={selectedMatchups.includes(matchup.id)}
                    onCheckedChange={(checked) => 
                      handleMatchupChange(matchup.id, checked as boolean)
                    }
                  />
                  <Label htmlFor={matchup.id} className="ml-2 text-sm font-medium">
                    {matchup.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Team Position Stacks */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Team Position Stacks (Select teams to target for multi-position stacking)</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 max-h-96 overflow-y-auto">
              {teamStacks.map(stack => (
                <div key={stack.id} className="border rounded-lg p-3 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center mb-2">
                    <Checkbox
                      id={stack.id}
                      checked={selectedStacks.includes(stack.id)}
                      onCheckedChange={(checked) => 
                        handleStackChange(stack.id, checked as boolean)
                      }
                    />
                    <Label htmlFor={stack.id} className="ml-2 font-bold text-xs text-center">
                      {stack.abbr}
                    </Label>
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="text-purple-600 font-medium">QB: {stack.players.QB}</div>
                    <div className="text-green-600 font-medium">RB: {stack.players.RB}</div>
                    <div className="text-blue-600 font-medium">WR: {stack.players.WR}</div>
                    <div className="text-orange-600 font-medium">TE: {stack.players.TE}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>

        <div className="px-6 py-4 bg-muted/50 border-t flex justify-between items-center">
          <Button variant="ghost" onClick={resetFilters}>
            Reset Filters
          </Button>
          <Button 
            onClick={handleStartDraft}
            disabled={!selectedPosition}
          >
            Start Draft
          </Button>
        </div>
      </Card>
    </div>
  );
}
