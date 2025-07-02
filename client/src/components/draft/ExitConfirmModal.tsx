import { Button } from "@/components/ui/button";

interface ExitConfirmModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ExitConfirmModal({ isOpen, onCancel, onConfirm }: ExitConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-card border border-gray-700 rounded-lg p-8 max-w-md w-full text-center">
        <div className="mb-6">
          <h3 className="text-xl font-bold gradient-text mb-4">Exit Draft</h3>
          <p className="text-lg text-white leading-relaxed">
            If You Exit, You Will Lose All Draft Data From This Draft.
          </p>
        </div>
        <div className="flex gap-4 justify-center">
          <Button 
            className="modern-button secondary px-6" 
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button 
            className="modern-button primary px-6" 
            onClick={onConfirm}
          >
            Exit Draft
          </Button>
        </div>
      </div>
    </div>
  );
}