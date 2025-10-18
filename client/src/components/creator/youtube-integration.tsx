import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ExternalLink, AlertCircle, Youtube, CheckCircle } from 'lucide-react';
import { SiYoutube } from 'react-icons/si';

interface YouTubeIntegrationProps {
  creatorId: number;
}

export function YouTubeIntegration({ creatorId }: YouTubeIntegrationProps) {
  const handleViewPortfolio = () => {
    window.location.href = '/creator/portfolio';
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-600 rounded-lg">
            <SiYoutube className="h-5 w-5 text-white" />
          </div>
          <div>
            <CardTitle>YouTube Integration</CardTitle>
            <CardDescription>Connect YouTube to sync your channel videos</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Connect your YouTube account to automatically import your videos with views, likes, and engagement metrics. You can then curate which videos appear in your portfolio.
          </p>

          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>How to connect YouTube:</strong>
              <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
                <li>Open the <strong>Integrations panel</strong> in the left Replit sidebar</li>
                <li>Find the <strong>YouTube</strong> integration</li>
                <li>Click <strong>"Setup"</strong> to authorize with Google</li>
                <li>Grant YouTube access permissions</li>
                <li>Return to your <strong>Portfolio page</strong> → "Add Content" tab</li>
                <li>Click <strong>"Sync YouTube"</strong> to import your videos</li>
              </ol>
            </AlertDescription>
          </Alert>

          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              YouTube Uses Replit Integrations
            </h4>
            <p className="text-sm text-blue-800 dark:text-blue-200">
              Unlike other platforms, YouTube integration is managed through Replit's native integration system. This provides better security, automatic token refresh, and seamless OAuth handling.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">What you can do with YouTube:</h4>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Auto-sync all your YouTube videos</li>
              <li>Import views, likes, and comments</li>
              <li>Select which videos to showcase in your portfolio</li>
              <li>Display video thumbnails and titles</li>
              <li>Drag-and-drop to reorder your portfolio items</li>
            </ul>
          </div>
        </div>

        <div className="pt-4 flex gap-3">
          <Button 
            onClick={handleViewPortfolio}
            className="flex-1"
            data-testid="button-view-portfolio"
          >
            <Youtube className="h-4 w-4 mr-2" />
            Go to Portfolio
          </Button>
          <Button 
            variant="outline"
            onClick={() => window.open('https://docs.replit.com/hosting/deployments/integrations', '_blank')}
            data-testid="button-integration-docs"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Integration Docs
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
