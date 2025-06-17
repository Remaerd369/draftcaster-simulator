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
  // AFC East
  { id: "buf", team: "Buffalo Bills", abbr: "BUF", players: { QB: "Josh Allen", RB: "James Cook", WR: "Stefon Diggs", TE: "Dalton Kincaid" } },
  { id: "mia", team: "Miami Dolphins", abbr: "MIA", players: { QB: "Tua Tagovailoa", RB: "De'Von Achane", WR: "Tyreek Hill", TE: "Mike Gesicki" } },
  { id: "ne", team: "New England Patriots", abbr: "NE", players: { QB: "Mac Jones", RB: "Rhamondre Stevenson", WR: "DeVante Parker", TE: "Hunter Henry" } },
  { id: "nyj", team: "New York Jets", abbr: "NYJ", players: { QB: "Aaron Rodgers", RB: "Breece Hall", WR: "Garrett Wilson", TE: "Tyler Conklin" } },
  
  // AFC North
  { id: "bal", team: "Baltimore Ravens", abbr: "BAL", players: { QB: "Lamar Jackson", RB: "Derrick Henry", WR: "Zay Flowers", TE: "Mark Andrews" } },
  { id: "cin", team: "Cincinnati Bengals", abbr: "CIN", players: { QB: "Joe Burrow", RB: "Joe Mixon", WR: "Ja'Marr Chase", TE: "Tee Higgins" } },
  { id: "cle", team: "Cleveland Browns", abbr: "CLE", players: { QB: "Deshaun Watson", RB: "Nick Chubb", WR: "Amari Cooper", TE: "David Njoku" } },
  { id: "pit", team: "Pittsburgh Steelers", abbr: "PIT", players: { QB: "Russell Wilson", RB: "Najee Harris", WR: "George Pickens", TE: "Pat Freiermuth" } },
  
  // AFC South
  { id: "hou", team: "Houston Texans", abbr: "HOU", players: { QB: "C.J. Stroud", RB: "Joe Mixon", WR: "Nico Collins", TE: "Dalton Schultz" } },
  { id: "ind", team: "Indianapolis Colts", abbr: "IND", players: { QB: "Anthony Richardson", RB: "Jonathan Taylor", WR: "Michael Pittman Jr.", TE: "Kylen Granson" } },
  { id: "jax", team: "Jacksonville Jaguars", abbr: "JAX", players: { QB: "Trevor Lawrence", RB: "Travis Etienne", WR: "Calvin Ridley", TE: "Evan Engram" } },
  { id: "ten", team: "Tennessee Titans", abbr: "TEN", players: { QB: "Will Levis", RB: "Tony Pollard", WR: "DeAndre Hopkins", TE: "Chig Okonkwo" } },
  
  // AFC West
  { id: "den", team: "Denver Broncos", abbr: "DEN", players: { QB: "Bo Nix", RB: "Javonte Williams", WR: "Courtland Sutton", TE: "Greg Dulcich" } },
  { id: "kc", team: "Kansas City Chiefs", abbr: "KC", players: { QB: "Patrick Mahomes", RB: "Isiah Pacheco", WR: "Xavier Worthy", TE: "Travis Kelce" } },
  { id: "lv", team: "Las Vegas Raiders", abbr: "LV", players: { QB: "Gardner Minshew", RB: "Alexander Mattison", WR: "Davante Adams", TE: "Brock Bowers" } },
  { id: "lac", team: "Los Angeles Chargers", abbr: "LAC", players: { QB: "Justin Herbert", RB: "J.K. Dobbins", WR: "Keenan Allen", TE: "Daiyan Henley" } },
  
  // NFC East
  { id: "dal", team: "Dallas Cowboys", abbr: "DAL", players: { QB: "Dak Prescott", RB: "Ezekiel Elliott", WR: "CeeDee Lamb", TE: "Jake Ferguson" } },
  { id: "nyg", team: "New York Giants", abbr: "NYG", players: { QB: "Daniel Jones", RB: "Saquon Barkley", WR: "Malik Nabers", TE: "Darren Waller" } },
  { id: "phi", team: "Philadelphia Eagles", abbr: "PHI", players: { QB: "Jalen Hurts", RB: "Kenneth Gainwell", WR: "A.J. Brown", TE: "Dallas Goedert" } },
  { id: "was", team: "Washington Commanders", abbr: "WAS", players: { QB: "Jayden Daniels", RB: "Brian Robinson Jr.", WR: "Terry McLaurin", TE: "Zach Ertz" } },
  
  // NFC North
  { id: "chi", team: "Chicago Bears", abbr: "CHI", players: { QB: "Caleb Williams", RB: "D'Andre Swift", WR: "DJ Moore", TE: "Cole Kmet" } },
  { id: "det", team: "Detroit Lions", abbr: "DET", players: { QB: "Jared Goff", RB: "Jahmyr Gibbs", WR: "Amon-Ra St. Brown", TE: "Sam LaPorta" } },
  { id: "gb", team: "Green Bay Packers", abbr: "GB", players: { QB: "Jordan Love", RB: "Josh Jacobs", WR: "Jayden Reed", TE: "Tucker Kraft" } },
  { id: "min", team: "Minnesota Vikings", abbr: "MIN", players: { QB: "Sam Darnold", RB: "Aaron Jones", WR: "Justin Jefferson", TE: "T.J. Hockenson" } },
  
  // NFC South
  { id: "atl", team: "Atlanta Falcons", abbr: "ATL", players: { QB: "Kirk Cousins", RB: "Bijan Robinson", WR: "Drake London", TE: "Kyle Pitts" } },
  { id: "car", team: "Carolina Panthers", abbr: "CAR", players: { QB: "Bryce Young", RB: "Chuba Hubbard", WR: "Diontae Johnson", TE: "Ja'Tavion Sanders" } },
  { id: "no", team: "New Orleans Saints", abbr: "NO", players: { QB: "Derek Carr", RB: "Alvin Kamara", WR: "Chris Olave", TE: "Juwan Johnson" } },
  { id: "tb", team: "Tampa Bay Buccaneers", abbr: "TB", players: { QB: "Baker Mayfield", RB: "Rachaad White", WR: "Mike Evans", TE: "Cade Otton" } },
  
  // NFC West
  { id: "ari", team: "Arizona Cardinals", abbr: "ARI", players: { QB: "Kyler Murray", RB: "James Conner", WR: "Marvin Harrison Jr.", TE: "Trey McBride" } },
  { id: "lar", team: "Los Angeles Rams", abbr: "LAR", players: { QB: "Matthew Stafford", RB: "Kyren Williams", WR: "Cooper Kupp", TE: "Colby Parkinson" } },
  { id: "sf", team: "San Francisco 49ers", abbr: "SF", players: { QB: "Brock Purdy", RB: "Christian McCaffrey", WR: "Deebo Samuel", TE: "George Kittle" } },
  { id: "sea", team: "Seattle Seahawks", abbr: "SEA", players: { QB: "Geno Smith", RB: "Kenneth Walker III", WR: "DK Metcalf", TE: "Noah Fant" } },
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
