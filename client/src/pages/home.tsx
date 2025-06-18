import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Volleyball, Download, History, Upload } from "lucide-react";
import EnhancedDraftSetup from "@/components/enhanced-draft-setup";
import DraftRoom from "@/components/draft-room";
import DraftHistoryModal from "@/components/draft-history-modal";
import ADPUpdateModal from "@/components/adp-update-modal";
import { useDraft } from "@/hooks/use-draft";

export default function Home() {
  const [showSetup, setShowSetup] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [showADPModal, setShowADPModal] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { draftState, exportToCSV } = useDraft();

  const handleStartDraft = () => {
    console.log('🚀 Home: Navigating to /mock-draft');
    setLocation("/mock-draft");
  };

  const handleExportCSV = () => {
    try {
      exportToCSV();
      toast({
        title: "Export Successful",
        description: "Draft results exported to CSV",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Unable to export draft results",
        variant: "destructive",
      });
    }
  };

  console.log('🏠 Home component render - showSetup:', showSetup);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-primary text-primary-foreground shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Volleyball className="text-2xl mr-3" />
              <h1 className="text-xl font-bold">Mock Draft Simulator Pro</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm">Welcome, DraftMaster</span>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={handleExportCSV}
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowHistory(true)}
              >
                <History className="w-4 h-4 mr-2" />
                Draft History
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowADPModal(true)}
              >
                <Upload className="w-4 h-4 mr-2" />
                Update ADP
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {showSetup ? (
        <EnhancedDraftSetup onStart={() => {
          console.log('🎯 onStart callback triggered - setting showSetup to false');
          setShowSetup(false);
        }} />
      ) : (
        <DraftRoom />
      )}

      {/* Modals */}
      <DraftHistoryModal 
        open={showHistory} 
        onOpenChange={setShowHistory} 
      />
      
      <ADPUpdateModal 
        open={showADPModal} 
        onOpenChange={setShowADPModal} 
      />
    </div>
  );
}
