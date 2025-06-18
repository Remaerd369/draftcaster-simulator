import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface SavedDraft {
  id: number;
  sessionId: string;
  currentPick: number;
  totalPicks: number;
  createdAt: string;
  updatedAt: string;
}

interface ResumeSectionProps {
  onResume: (sessionId: string) => void;
}

export default function ResumeSection({ onResume }: ResumeSectionProps) {
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSavedDrafts();
  }, []);

  async function fetchSavedDrafts() {
    try {
      const response = await fetch("/api/drafts/saved");
      if (response.ok) {
        const drafts = await response.json();
        setSavedDrafts(drafts);
      }
    } catch (error) {
      console.error("Failed to fetch saved drafts:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleResume(draftId: number) {
    try {
      const response = await fetch("/api/draft/resume", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ draftId }),
      });

      if (response.ok) {
        const result = await response.json();
        onResume(result.sessionId);
      } else {
        alert("Failed to resume draft");
      }
    } catch (error) {
      console.error("Resume draft error:", error);
      alert("Failed to resume draft");
    }
  }

  if (loading) {
    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Resume Draft</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-gray-500">Loading saved drafts...</div>
        </CardContent>
      </Card>
    );
  }

  if (savedDrafts.length === 0) {
    return null; // Don't show section if no saved drafts
  }

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Resume Draft</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {savedDrafts.map((draft) => {
            const completionPercentage = Math.round((draft.totalPicks / 240) * 100);
            
            return (
              <div key={draft.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium">Draft from {new Date(draft.updatedAt).toLocaleDateString()}</div>
                  <div className="text-sm text-gray-600">
                    Pick {draft.currentPick}/240 • {completionPercentage}% complete
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    Round {Math.ceil(draft.currentPick / 12)}
                  </Badge>
                  <Button
                    onClick={() => handleResume(draft.id)}
                    size="sm"
                  >
                    Resume
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}