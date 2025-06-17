import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dice1 } from "lucide-react";
import { useDraft } from "@/hooks/use-draft";

interface DraftSetupModalProps {
  onStart: () => void;
}

const strategies = [
  { id: "zero-rb", label: "Zero RB Strategy" },
  { id: "anchor-rb", label: "Anchor RB Strategy" },
  { id: "4wr-early", label: "4 WR before Round 7" },
  { id: "rb-heavy", label: "RB Heavy (3+ RBs early)" },
];

const matchupStacks = [
  { id: "min-det", label: "MIN vs DET" },
  { id: "gb-bal", label: "GB vs BAL" },
  { id: "buf-ne", label: "BUF vs NE" },
  { id: "kc-den", label: "KC vs DEN" },
  { id: "dal-phi", label: "DAL vs PHI" },
  { id: "mia-nyj", label: "MIA vs NYJ" },
];

const teamStacks = [
  {
    id: "kc-full",
    team: "Kansas City Chiefs",
    players: ["QB: Patrick Mahomes", "RB: Isiah Pacheco", "WR: Xavier Worthy", "TE: Travis Kelce"],
  },
  {
    id: "buf-full",
    team: "Buffalo Bills",
    players: ["QB: Josh Allen", "RB: James Cook", "WR: Stefon Diggs", "TE: Dalton Kincaid"],
  },
  {
    id: "mia-full",
    team: "Miami Dolphins",
    players: ["QB: Tua Tagovailoa", "RB: De'Von Achane", "WR: Tyreek Hill", "TE: Mike Gesicki"],
  },
];

export default function DraftSetupModal({ onStart }: DraftSetupModalProps) {
  const [selectedPosition, setSelectedPosition] = useState<number | null>(null);
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([]);
  const [selectedMatchups, setSelectedMatchups] = useState<string[]>([]);
  const [selectedStacks, setSelectedStacks] = useState<string[]>([]);
  const { createDraftRoom } = useDraft();

  const handlePositionSelect = (position: number) => {
    setSelectedPosition(position);
  };

  const handleRandomPosition = () => {
    const randomPos = Math.floor(Math.random() * 12) + 1;
    setSelectedPosition(randomPos);
  };

  const handleStrategyChange = (strategyId: string, checked: boolean) => {
    if (checked) {
      setSelectedStrategies([...selectedStrategies, strategyId]);
    } else {
      setSelectedStrategies(selectedStrategies.filter(id => id !== strategyId));
    }
  };

  const handleMatchupChange = (matchupId: string, checked: boolean) => {
    if (checked) {
      setSelectedMatchups([...selectedMatchups, matchupId]);
    } else {
      setSelectedMatchups(selectedMatchups.filter(id => id !== matchupId));
    }
  };

  const handleStackChange = (stackId: string, checked: boolean) => {
    if (checked) {
      setSelectedStacks([...selectedStacks, stackId]);
    } else {
      setSelectedStacks(selectedStacks.filter(id => id !== stackId));
    }
  };

  const handleStartDraft = async () => {
    if (!selectedPosition) {
      return;
    }

    await createDraftRoom({
      draftPosition: selectedPosition,
      strategies: selectedStrategies,
      matchupStacks: selectedMatchups,
      teamStacks: selectedStacks,
    });

    onStart();
  };

  const resetFilters = () => {
    setSelectedPosition(null);
    setSelectedStrategies([]);
    setSelectedMatchups([]);
    setSelectedStacks([]);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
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
            <Label className="text-sm font-medium mb-3 block">Team Position Stacks</Label>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamStacks.map(stack => (
                <div key={stack.id} className="border rounded-lg p-4">
                  <div className="flex items-center mb-2">
                    <Checkbox
                      id={stack.id}
                      checked={selectedStacks.includes(stack.id)}
                      onCheckedChange={(checked) => 
                        handleStackChange(stack.id, checked as boolean)
                      }
                    />
                    <Label htmlFor={stack.id} className="ml-2 font-medium text-sm">
                      {stack.team}
                    </Label>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    {stack.players.map((player, index) => (
                      <div key={index}>{player}</div>
                    ))}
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
