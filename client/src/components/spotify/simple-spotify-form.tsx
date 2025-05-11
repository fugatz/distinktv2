import { SiSpotify } from "react-icons/si";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SimpleSpotifyForm = ({ directorId, spotifyUsername = '', allowPlaylistAnalysis = false }: {
  directorId: number;
  spotifyUsername?: string;
  allowPlaylistAnalysis?: boolean;
}) => {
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
        {/* SUPER SIMPLE HTML FORM - No JavaScript, just plain HTML */}
        <form 
          action={`/api/directors/${directorId}/music-preferences`} 
          method="POST"
          encType="application/x-www-form-urlencoded"
        >
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 mb-6">
            <p className="text-sm mb-2">
              <strong>Why connect Spotify?</strong>
            </p>
            <p className="text-sm text-slate-700 mb-4">
              By sharing your Spotify username and allowing playlist analysis, our AI can better understand your music taste 
              and match you with projects that align with your aesthetic sensibilities.
            </p>
            <p className="text-xs text-slate-500">
              We never access your private Spotify data without permission, and you can revoke access at any time.
            </p>
          </div>
          
          <div className="space-y-6">
            {/* Spotify Username Input */}
            <div className="space-y-2">
              <label htmlFor="spotifyUsername" className="text-sm font-medium">
                Spotify Username
              </label>
              <input
                type="text"
                id="spotifyUsername"
                name="spotifyUsername"
                defaultValue={spotifyUsername}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                placeholder="your_spotify_username"
              />
              <p className="text-xs text-muted-foreground">
                Enter your Spotify username to enable music-based project matching
              </p>
            </div>
            
            {/* Allow Playlist Analysis Checkbox */}
            <div className="flex items-start space-x-3 space-y-0 rounded-md border p-4">
              {/* Add a hidden field to ensure the field is always sent in the form */}
              <input 
                type="hidden" 
                name="allowPlaylistAnalysis" 
                value="false" 
              />
              <input
                type="checkbox"
                id="allowPlaylistAnalysis"
                name="allowPlaylistAnalysis"
                defaultChecked={allowPlaylistAnalysis}
                value="true"
                className="h-4 w-4 mt-1 rounded"
              />
              <div className="space-y-1 leading-none">
                <label htmlFor="allowPlaylistAnalysis" className="text-sm font-medium">
                  Allow Playlist Analysis
                </label>
                <p className="text-xs text-muted-foreground">
                  Permit our AI to analyze your public playlists for better creative matching.
                </p>
              </div>
            </div>
            
            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              {/* Debug Button */}
              <button
                type="button"
                onClick={() => {
                  // Get form values
                  const usernameEl = document.getElementById('spotifyUsername') as HTMLInputElement | null;
                  const checkboxEl = document.getElementById('allowPlaylistAnalysis') as HTMLInputElement | null;
                  
                  console.log("Form state:", {
                    directorId,
                    spotifyUsername: usernameEl?.value || "",
                    allowPlaylistAnalysis: checkboxEl?.checked || false
                  });
                  
                  alert("Debug info logged to console. Submitting form now...");
                  
                  // Manually submit the form
                  const form = document.querySelector('form[action*="music-preferences"]');
                  if (form) {
                    (form as HTMLFormElement).submit();
                  }
                }}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-slate-500 text-white h-9 px-4 py-2"
              >
                Debug & Submit
              </button>
              
              {/* Regular Submit Button */}
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground h-9 px-4 py-2"
              >
                Save Spotify Preferences
              </button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default SimpleSpotifyForm;