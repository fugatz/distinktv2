import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { marked } from "marked";

interface ClientAgreementPreviewProps {
  onAgree?: () => void;
  onClose?: () => void;
  showActions?: boolean;
}

export default function ClientAgreementPreview({ 
  onAgree, 
  onClose, 
  showActions = true 
}: ClientAgreementPreviewProps) {
  const [loading, setLoading] = useState(true);
  const [agreementContent, setAgreementContent] = useState<string>("");
  
  useEffect(() => {
    const fetchAgreement = async () => {
      try {
        setLoading(true);
        
        // Fetch the agreement content from the static file
        const response = await fetch("/agreements/client/agreement-v1.0.md");
        const text = await response.text();
        
        setAgreementContent(text);
      } catch (error) {
        console.error("Error fetching agreement:", error);
        setAgreementContent("Error loading agreement content. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    
    fetchAgreement();
  }, []);
  
  // Convert markdown to HTML
  const htmlContent = marked.parse(agreementContent);
  
  return (
    <div className="flex flex-col space-y-4 w-full">
      <h2 className="text-xl font-semibold">Client Agreement</h2>
      
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading agreement...</span>
        </div>
      ) : (
        <>
          <ScrollArea className="h-[500px] w-full border rounded-md p-4 bg-white">
            <div 
              className="prose prose-sm max-w-none" 
              dangerouslySetInnerHTML={{ __html: htmlContent }} 
            />
          </ScrollArea>
          
          {showActions && (
            <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2 justify-end mt-4">
              {onClose && (
                <Button variant="outline" onClick={onClose}>
                  Decline
                </Button>
              )}
              
              {onAgree && (
                <Button onClick={onAgree}>
                  I Accept the Terms
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}