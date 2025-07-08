import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { STRATEGY_OPTIONS } from "@/lib/draft-constants";
import type { DraftSetupOptions } from "@/types/draft";
import draftCasterLogo from "@assets/draftcaster-simulator-logo.png";

interface DraftSetupFormProps {
  onStartDraft: (username: string, setupOptions: DraftSetupOptions, token: string) => void;
  isLoading: boolean;
}

export default function DraftSetupForm({ onStartDraft, isLoading }: DraftSetupFormProps) {
  const [username, setUsername] = useState("DraftMaster");
  const [draftcasterToken, setDraftcasterToken] = useState("");
  const [setupOptions, setSetupOptions] = useState<DraftSetupOptions>({
    draftPosition: 1,
    enabledStrategies: [],
    enabledTeamStacks: [],
    enabledW17Matchups: []
  });

  const handleStartDraft = () => {
    onStartDraft(username, setupOptions, draftcasterToken);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img 
              src={draftCasterLogo} 
              alt="DraftCaster Simulator" 
              className="h-20 sm:h-24 w-auto object-contain"
            />
          </div>
          <p className="text-xl text-muted-foreground">
            Professional Fantasy Football Draft Experience
          </p>
        </div>

        <Card className="glass-card mb-8">
          <CardContent className="p-6 space-y-8">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold gradient-text mb-2">Advanced Draft Setup</h2>
              <p className="text-muted-foreground">Customize your draft experience with strategic preferences</p>
            </div>

            <div className="space-y-8">
              {/* Basic Settings */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Your Team Name
                  </label>
                  <Input
                    type="text"
                    placeholder="Enter team name"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="glass-input"
                  />
                </div>
                <div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2 cursor-help">
                          Draft Position (1-12)
                          <Info className="h-4 w-4 text-gray-400" />
                        </label>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        <div className="space-y-2">
                          <p className="font-semibold">Snake Draft Position</p>
                          <ul className="text-xs space-y-1">
                            <li>• <strong>Position 1:</strong> Picks 1, 24, 25, 48...</li>
                            <li>• <strong>Position 6:</strong> Picks 6, 19, 30, 43...</li>
                            <li>• <strong>Position 12:</strong> Picks 12, 13, 36, 37...</li>
                          </ul>
                          <p className="text-xs text-gray-300">Earlier positions get elite players, later positions get back-to-back picks.</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <select
                    value={setupOptions.draftPosition}
                    onChange={(e) => setSetupOptions(prev => ({
                      ...prev,
                      draftPosition: parseInt(e.target.value)
                    }))}
                    className="glass-input w-full"
                  >
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Position {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Draft Strategies */}
              <div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <label className="flex items-center gap-2 text-lg font-semibold text-foreground mb-4 cursor-help">
                        Draft Strategies
                        <Info className="h-4 w-4 text-gray-400" />
                      </label>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm">
                      <div className="space-y-2">
                        <p className="font-semibold">Strategic Draft Approaches</p>
                        <p className="text-xs">Select strategies to receive guidance during your draft:</p>
                        <ul className="text-xs space-y-1">
                          <li>• <strong>Position Strategies:</strong> Zero RB, Robust RB focus</li>
                          <li>• <strong>Timing Strategies:</strong> Late QB, 4WR Early</li>
                          <li>• <strong>Stack Strategies:</strong> Team correlations for upside</li>
                          <li>• <strong>Risk Strategies:</strong> Floor vs Ceiling approaches</li>
                        </ul>
                        <p className="text-xs text-gray-300">Selected strategies will highlight recommended players during your draft.</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <p className="text-sm text-white mb-4">
                  Select strategies to get guidance and player recommendations during your draft
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {STRATEGY_OPTIONS.map((strategy) => (
                    <div
                      key={strategy.id}
                      className={`glass-card p-3 cursor-pointer transition-all duration-300 ${
                        setupOptions.enabledStrategies.includes(strategy.id)
                          ? 'border-primary bg-primary/20 text-white'
                          : 'hover:border-primary/50'
                      }`}
                      onClick={() => {
                        if (setupOptions.enabledStrategies.includes(strategy.id)) {
                          setSetupOptions(prev => ({
                            ...prev,
                            enabledStrategies: prev.enabledStrategies.filter(s => s !== strategy.id)
                          }));
                        } else {
                          setSetupOptions(prev => ({
                            ...prev,
                            enabledStrategies: [...prev.enabledStrategies, strategy.id]
                          }));
                        }
                      }}
                    >
                      <div className="font-medium mb-1 text-white text-sm">{strategy.name}</div>
                      <div className="text-xs text-gray-300">{strategy.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advanced Draft Guide Token */}
              <div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <label className="flex items-center gap-2 text-lg font-semibold text-foreground mb-4 cursor-help">
                        Activate Advanced Draft Guide (Optional)
                        <Info className="h-4 w-4 text-gray-400" />
                      </label>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm">
                      <div className="space-y-2">
                        <p className="font-semibold">DraftCaster Advanced Draft Guide</p>
                        <p className="text-xs">Enhance your draft with AI-powered insights:</p>
                        <ul className="text-xs space-y-1">
                          <li>• Player exposure analysis from your past drafts</li>
                          <li>• Contrarian opportunities vs field trends</li>
                          <li>• Stack recommendations based on your history</li>
                          <li>• Real-time strategy adjustments</li>
                        </ul>
                        <p className="text-xs text-gray-300">Get your token from DraftCaster.com</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <Input
                  type="text"
                  placeholder="Paste your DraftCaster token here"
                  value={draftcasterToken}
                  onChange={(e) => setDraftcasterToken(e.target.value)}
                  className="glass-input font-mono text-sm"
                />
                {draftcasterToken && (
                  <p className="text-xs text-green-400 mt-2 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Advanced Draft Guide activated
                  </p>
                )}
              </div>

              <div className="pt-6 border-t border-gray-200">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={handleStartDraft}
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-lg text-lg"
                      >
                        {isLoading ? "Starting Draft..." : "Start Advanced Mock Draft"}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm">
                      <div className="space-y-2">
                        <p className="font-semibold">Begin Your Draft Experience</p>
                        <p className="text-xs">Starting your draft will:</p>
                        <ul className="text-xs space-y-1">
                          <li>• Create a 12-team, 20-round snake draft</li>
                          <li>• Place you in your selected draft position</li>
                          <li>• Load 350+ NFL players with current ADP data</li>
                          <li>• Begin AI auto-drafting until your turn</li>
                          <li>• Provide real-time strategy guidance</li>
                          <li>• Track all your selected preferences</li>
                        </ul>
                        <p className="text-xs text-gray-300">Your draft will be saved and you can resume anytime.</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}