import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Clock, ArrowRight } from 'lucide-react';

interface AvailabilityThankYouProps {
  status?: 'available' | 'unavailable';
  checkId?: string;
}

export default function AvailabilityThankYou() {
  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<string | null>(null);
  const [checkId, setCheckId] = useState<string | null>(null);

  useEffect(() => {
    // Parse URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const statusParam = urlParams.get('status');
    const checkIdParam = urlParams.get('checkId');
    
    setStatus(statusParam);
    setCheckId(checkIdParam);
  }, []);

  const getStatusConfig = () => {
    switch (status) {
      case 'available':
        return {
          icon: <CheckCircle className="w-16 h-16 text-green-500" />,
          title: "Thanks! You're Available ✅",
          message: "Great news! We've recorded that you're available for this project. The client will be notified and we'll keep you updated on next steps.",
          bgColor: "bg-green-50",
          borderColor: "border-green-200"
        };
      case 'unavailable':
        return {
          icon: <XCircle className="w-16 h-16 text-red-500" />,
          title: "Thanks for Letting Us Know ❌",
          message: "No problem! We've recorded that you're not available for this project. We'll continue to send you other opportunities that match your schedule.",
          bgColor: "bg-red-50",
          borderColor: "border-red-200"
        };
      default:
        return {
          icon: <Clock className="w-16 h-16 text-blue-500" />,
          title: "Response Recorded",
          message: "Thank you for your response. We've updated your availability status for this project.",
          bgColor: "bg-blue-50",
          borderColor: "border-blue-200"
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <Card className={`${config.bgColor} ${config.borderColor} border-2`}>
          <CardHeader className="text-center pb-6">
            <div className="flex justify-center mb-4">
              {config.icon}
            </div>
            <CardTitle className="text-2xl font-bold text-gray-800">
              {config.title}
            </CardTitle>
          </CardHeader>
          
          <CardContent className="text-center space-y-6">
            <p className="text-gray-600 leading-relaxed">
              {config.message}
            </p>
            
            {checkId && (
              <div className="bg-white/50 rounded-lg p-3 border border-gray-200">
                <p className="text-sm text-gray-500">
                  Reference ID: {checkId}
                </p>
              </div>
            )}
            
            <div className="space-y-3">
              <Button 
                onClick={() => setLocation('/dashboard')}
                className="w-full bg-primary hover:bg-primary/90"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              
              <Button 
                variant="outline" 
                onClick={() => setLocation('/projects')}
                className="w-full"
              >
                View Other Projects
              </Button>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-500">
                Questions? Contact our support team at{' '}
                <a href="mailto:support@distinkt.co" className="text-primary hover:underline">
                  support@distinkt.co
                </a>
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Additional Info */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            Stay responsive to maintain your priority status for future opportunities
          </p>
        </div>
      </div>
    </div>
  );
}