const SimpleSpotifyForm = ({ directorId, spotifyUsername = '', allowPlaylistAnalysis = false }: {
  directorId: number;
  spotifyUsername?: string;
  allowPlaylistAnalysis?: boolean;
}) => {
  return (
    <div className="border rounded-lg p-6">
      <h3 className="text-lg font-semibold mb-4">Connect Spotify</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Connect your Spotify account for music-based project matching.
      </p>
      
      <form 
        action={`/api/directors/${directorId}/music-preferences`} 
        method="POST"
        className="space-y-4"
      >
        <div className="grid w-full items-center gap-1.5">
          <label htmlFor="spotifyUsername" className="text-sm font-medium">
            Spotify Username
          </label>
          <input
            type="text"
            id="spotifyUsername"
            name="spotifyUsername"
            defaultValue={spotifyUsername}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            placeholder="your_spotify_username"
          />
          <p className="text-xs text-muted-foreground">
            Enter your Spotify username to enable music-based project matching
          </p>
        </div>
        
        <div className="flex items-start space-x-2 p-4 border rounded-md">
          <input
            type="checkbox"
            id="allowPlaylistAnalysis"
            name="allowPlaylistAnalysis"
            defaultChecked={allowPlaylistAnalysis}
            value="true"
            className="h-4 w-4 mt-1 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <div>
            <label htmlFor="allowPlaylistAnalysis" className="text-sm font-medium">
              Allow Playlist Analysis
            </label>
            <p className="text-xs text-muted-foreground">
              Permit our AI to analyze your public playlists for better creative matching.
            </p>
          </div>
        </div>
        
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"
          >
            Save Spotify Preferences
          </button>
        </div>
      </form>
    </div>
  );
};

export default SimpleSpotifyForm;