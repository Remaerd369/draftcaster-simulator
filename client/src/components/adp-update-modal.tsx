import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CloudUpload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Player, InsertPlayer } from "@shared/schema";

interface ADPUpdateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ADPUpdateModal({ open, onOpenChange }: ADPUpdateModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: players = [], isLoading } = useQuery<Player[]>({
    queryKey: ["/api/players"],
    enabled: open,
  });

  const updateMutation = useMutation({
    mutationFn: (playersData: InsertPlayer[]) => 
      apiRequest("POST", "/api/players/bulk-update", playersData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/players"] });
      toast({
        title: "ADP Data Updated",
        description: "Player ADP data has been successfully updated.",
      });
      setSelectedFile(null);
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Unable to update ADP data. Please check your file format.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const parseCSV = (csvText: string): InsertPlayer[] => {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    const nameIndex = headers.findIndex(h => h.includes('name') || h.includes('player'));
    const positionIndex = headers.findIndex(h => h.includes('position') || h.includes('pos'));
    const teamIndex = headers.findIndex(h => h.includes('team'));
    const adpIndex = headers.findIndex(h => h.includes('adp') || h.includes('average'));
    const tierIndex = headers.findIndex(h => h.includes('tier'));
    
    if (nameIndex === -1 || positionIndex === -1 || teamIndex === -1 || adpIndex === -1) {
      throw new Error('Required columns not found. Please ensure your CSV has Name, Position, Team, and ADP columns.');
    }
    
    return lines.slice(1).map(line => {
      const cols = line.split(',').map(c => c.trim());
      return {
        name: cols[nameIndex],
        position: cols[positionIndex],
        team: cols[teamIndex],
        adp: parseFloat(cols[adpIndex]),
        tier: tierIndex !== -1 ? parseInt(cols[tierIndex]) || 1 : 1,
      };
    }).filter(p => p.name && p.position && p.team && !isNaN(p.adp));
  };

  const handleUpdateADP = async () => {
    if (!selectedFile) return;
    
    try {
      const text = await selectedFile.text();
      const playersData = parseCSV(text);
      
      if (playersData.length === 0) {
        throw new Error('No valid player data found in file.');
      }
      
      updateMutation.mutate(playersData);
    } catch (error) {
      toast({
        title: "File Parse Error",
        description: error instanceof Error ? error.message : "Unable to parse the uploaded file.",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = () => {
    const template = [
      "Name,Position,Team,ADP,Tier",
      "Christian McCaffrey,RB,SF,1.2,1",
      "Tyreek Hill,WR,MIA,1.8,1",
      "Josh Allen,QB,BUF,2.1,1",
    ].join('\n');
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'adp-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTimeAgo = (date: Date | string) => {
    const now = new Date();
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const diffInMinutes = Math.floor((now.getTime() - dateObj.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days} day${days !== 1 ? 's' : ''} ago`;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">Update ADP Data</DialogTitle>
          <p className="text-muted-foreground">Import or update Average Draft Position data</p>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* File Upload */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Upload ADP CSV</Label>
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center hover:border-muted-foreground/50 transition-colors">
              <CloudUpload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-2">
                {selectedFile ? selectedFile.name : "Drag and drop your ADP file here, or click to browse"}
              </p>
              <input
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload">
                <Button variant="outline" className="cursor-pointer">
                  Choose File
                </Button>
              </label>
            </div>
          </div>

          {/* Current ADP Data Table */}
          <div>
            <h4 className="font-medium mb-3">Current ADP Data (Top 20)</h4>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Rank</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Player</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Position</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Team</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">ADP</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {isLoading ? (
                    Array.from({ length: 10 }).map((_, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                        <td className="px-4 py-2"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                        <td className="px-4 py-2"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                        <td className="px-4 py-2"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                        <td className="px-4 py-2"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                        <td className="px-4 py-2"><div className="h-4 bg-muted animate-pulse rounded" /></td>
                      </tr>
                    ))
                  ) : (
                    players.slice(0, 20).map((player, index) => (
                      <tr key={player.id} className="hover:bg-muted/50">
                        <td className="px-4 py-2 text-sm">{index + 1}</td>
                        <td className="px-4 py-2 text-sm font-medium">{player.name}</td>
                        <td className="px-4 py-2 text-sm">{player.position}</td>
                        <td className="px-4 py-2 text-sm">{player.team}</td>
                        <td className="px-4 py-2 text-sm">{player.adp}</td>
                        <td className="px-4 py-2 text-sm text-muted-foreground">
                          {formatTimeAgo(player.lastUpdated)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <Button variant="ghost" onClick={handleDownloadTemplate}>
            Download Template
          </Button>
          <div className="space-x-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateADP}
              disabled={!selectedFile || updateMutation.isPending}
            >
              {updateMutation.isPending ? "Updating..." : "Update ADP Data"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
