import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { SiSpotify } from "react-icons/si";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface DirectSpotifyFormProps {
  directorId: number;
  initialSpotifyUsername?: string;
  initialAllowPlaylistAnalysis?: boolean;
  onSaved?: () => void;
}

export default function DirectSpotifyForm({ 
  directorId, 
  initialSpotifyUsername = "", 
  initialAllowPlaylistAnalysis = false,
  onSaved
}: DirectSpotifyFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [spotifyUsername, setSpotifyUsername] = useState(initialSpotifyUsername);
  const [allowPlaylistAnalysis, setAllowPlaylistAnalysis] = useState(initialAllowPlaylistAnalysis);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setIsSubmitting(true);
      
      // Show pending toast
      toast({
        title: "Saving Spotify preferences...",
        description: "Please wait while we update your profile",
        variant: "default",
      });
      
      console.log("Submitting Spotify preferences:", {
        directorId,
        spotifyUsername,
        allowPlaylistAnalysis
      });
      
      // Direct fetch request to avoid any complex React Query or middleware issues
      const response = await fetch(`/api/directors/${directorId}/music-preferences`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          spotifyUsername,
          allowPlaylistAnalysis
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to save Spotify preferences");
      }
      
      console.log("Successfully saved Spotify preferences:", data);
      
      toast({
        title: "Spotify Connection Successful",
        description: "Your Spotify preferences have been saved successfully.",
        variant: "default",
      });
      
      if (onSaved) {
        onSaved();
      }
    } catch (error) {
      console.error("Error saving Spotify preferences:", error);
      
      toast({
        title: "Save Failed",
        description: error instanceof Error ? error.message : "Failed to save your Spotify preferences",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <SiSpotify className="h-8 w-8 text-green-500" />
          <div>
            <CardTitle>Spotify Music Preferences</CardTitle>
            <CardDescription>
              Connect your Spotify account for music-based project matching
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
            <p className="text-sm mb-2">
              <strong>Why connect Spotify?</strong>
            </p>
            <p className="text-sm text-slate-700 mb-4">
              By sharing your Spotify username and allowing playlist analysis, our AI can better understand your music taste 
              and match you with projects that align with your aesthetic sensibilities. Music is a powerful way to communicate 
              creative vision.
            </p>
            <p className="text-xs text-slate-500">
              We never access your private Spotify data without permission, and you can revoke access at any time.
            </p>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="spotifyUsername">Spotify Username</Label>
              <Input
                id="spotifyUsername"
                placeholder="your_spotify_username"
                value={spotifyUsername}
                onChange={(e) => setSpotifyUsername(e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Enter your Spotify username to enable music-based project matching
              </p>
            </div>
            
            <div className="flex items-start space-x-3 space-y-0 rounded-md border p-4">
              <Checkbox
                id="allowPlaylistAnalysis"
                checked={allowPlaylistAnalysis}
                onCheckedChange={(checked) => setAllowPlaylistAnalysis(checked === true)}
              />
              <div className="space-y-1 leading-none">
                <Label htmlFor="allowPlaylistAnalysis">Allow Playlist Analysis</Label>
                <p className="text-sm text-muted-foreground">
                  Permit our AI to analyze your public playlists for better creative matching. This helps us understand
                  your musical preferences and aesthetic sensibilities.
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Spotify Preferences
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}