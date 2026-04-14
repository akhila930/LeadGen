import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ScrollTestDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ScrollTestDialog({ isOpen, onClose }: ScrollTestDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Scroll Test Dialog</DialogTitle>
          <p className="text-sm text-muted-foreground">
            This dialog tests if scrolling is working properly
          </p>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-4 pb-4">
            <div className="p-4 bg-blue-50 rounded">
              <h3 className="font-semibold">Scroll Test</h3>
              <p>If you can scroll through this content, scrolling is working!</p>
            </div>
            
            {/* Generate many form fields to test scrolling */}
            {Array.from({ length: 20 }, (_, i) => (
              <div key={i} className="space-y-2">
                <Label htmlFor={`field-${i}`}>Test Field {i + 1}</Label>
                <Input 
                  id={`field-${i}`}
                  placeholder={`This is test field ${i + 1}`}
                />
                {i % 5 === 0 && (
                  <div className="p-3 bg-yellow-50 rounded text-sm">
                    <strong>Scroll Checkpoint {Math.floor(i / 5) + 1}</strong>
                    <br />
                    If you can see this, you've scrolled to field {i + 1}
                  </div>
                )}
              </div>
            ))}
            
            <div className="p-4 bg-green-50 rounded">
              <h3 className="font-semibold text-green-800">🎉 Success!</h3>
              <p className="text-green-700">
                If you can see this message, scrolling is working perfectly!
                You've reached the bottom of the scrollable content.
              </p>
            </div>
            
            <div className="flex gap-2">
              <Button onClick={onClose} className="flex-1">
                Close Test
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex-1"
              >
                Scroll to Top
              </Button>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
