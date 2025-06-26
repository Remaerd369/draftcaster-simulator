import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface StackPlayer {
  name: string;
  position: string;
  round?: number;
}

interface StackAnalysis {
  type: string;
  players: StackPlayer[];
  strength: 'Elite' | 'Strong' | 'Decent' | 'Weak';
  description: string;
  nflTeam: string;
}

interface StackAnalysisProps {
  stacks: StackAnalysis[];
}

export default function StackAnalysis({ stacks }: StackAnalysisProps) {
  function getStackStrengthColor(strength: string) {
    switch (strength) {
      case 'Elite':
        return 'bg-green-600 text-white';
      case 'Strong':
        return 'bg-blue-600 text-white';
      case 'Decent':
        return 'bg-yellow-600 text-white';
      case 'Weak':
        return 'bg-red-600 text-white';
      default:
        return 'bg-gray-600 text-white';
    }
  }

  function getPositionColor(position: string) {
    switch (position) {
      case 'QB':
        return 'bg-blue-500 text-white';
      case 'RB':
        return 'bg-orange-500 text-white';
      case 'WR':
        return 'bg-purple-500 text-white';
      case 'TE':
        return 'bg-teal-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  }

  if (!stacks || stacks.length === 0) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-white">Stack Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-400">
            <div>No team stacks detected</div>
            <div className="text-sm mt-1">Draft players from the same NFL team to build stacks</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-white">Stack Analysis</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {stacks.map((stack, index) => (
          <div key={`${stack.nflTeam}-${index}`} className="stack-card bg-white/5 rounded-lg p-4 border border-white/10">
            {/* Stack Header with Badges */}
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge className="bg-gray-700 text-white font-mono text-sm">
                {stack.nflTeam}
              </Badge>
              <Badge className={`${getStackStrengthColor(stack.strength)} text-sm`}>
                {stack.strength}
              </Badge>
              <Badge variant="outline" className="text-white border-white/30 text-sm flex items-center gap-1">
                <span>{getStackTypeIcon(stack.type)}</span>
                {stack.type}
              </Badge>
            </div>

            {/* Player Chips */}
            <div className="flex flex-wrap gap-2 mb-3">
              {stack.players.map((player, playerIndex) => (
                <span 
                  key={`${player.name}-${playerIndex}`}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${getPositionColor(player.position)}`}
                >
                  {player.name}
                  <span className="text-xs opacity-80">({player.position})</span>
                  {player.round && (
                    <span className="text-xs opacity-60">R{player.round}</span>
                  )}
                </span>
              ))}
            </div>

            {/* Stack Description */}
            <div className="text-sm text-gray-300 italic">
              {stack.description}
            </div>
          </div>
        ))}
        
        {/* Stack Summary */}
        <div className="mt-6 p-4 bg-white/5 rounded-lg border border-white/10">
          <div className="text-sm text-gray-300">
            <strong className="text-white">Stack Summary:</strong> {stacks.length} correlation{stacks.length !== 1 ? 's' : ''} detected
            {stacks.some(s => s.type.includes('Week 17')) && (
              <span className="text-orange-400 ml-2">• Championship Week matchup included</span>
            )}
            {stacks.some(s => s.strength === 'Elite') && (
              <span className="text-green-400 ml-2">• Elite correlation potential</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}