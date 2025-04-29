import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Music, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useFeatureFlag } from '@/hooks/use-feature-flags';

interface RecentSongsProps {
  directorId: number;
}

interface SongData {
  id: string;
  name: string;
  artist: string;
  album: string;
  popularity: number;
  playlistName: string;
}

interface SpotifyProfileData {
  id: string;
  displayName: string;
  followers: number;
  images: { url: string }[];
  externalUrl: string;
}

export default function RecentSongs({ directorId }: RecentSongsProps) {
  const { toast } = useToast();
  const spotifyEnabled = useFeatureFlag('ENABLE_SPOTIFY_INTEGRATION');
  const [isPublic, setIsPublic] = useState(false);
  
  const { data, isLoading, error } = useQuery<{
    songs: SongData[];
    spotifyProfile?: SpotifyProfileData;
  }>({
    queryKey: ['/api/directors', directorId, 'spotify', 'recent-songs'],
    // Only fetch if the feature is enabled
    enabled: !!directorId && spotifyEnabled,
    retry: false,
    onSettled: (data, error) => {
      if (error) {
        // If we get an error with the protected endpoint, try the public one
        setIsPublic(true);
      }
    }
  });
  
  // If the authenticated endpoint fails, try the public one
  const { 
    data: publicData, 
    isLoading: isPublicLoading 
  } = useQuery<{
    success: boolean;
    songs: SongData[];
    spotifyProfile?: SpotifyProfileData;
  }>({
    queryKey: ['/api/public/directors', directorId, 'spotify', 'recent-songs'],
    // Only fetch if the protected endpoint failed and we're in public mode
    enabled: !!directorId && isPublic && spotifyEnabled,
  });
  
  // Use either the authenticated or public data
  const displayData = data || publicData;
  const isDataLoading = isLoading || isPublicLoading;

  if (!spotifyEnabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Music Taste Analysis</CardTitle>
          <CardDescription>
            Spotify integration is currently disabled
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <p className="text-muted-foreground">
              Music analysis features are not available at this time.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isDataLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Music Taste Analysis</CardTitle>
          <CardDescription>
            Loading music preferences...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !displayData || !displayData.songs || displayData.songs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Music Taste Analysis</CardTitle>
          <CardDescription>
            No music data available
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Music className="h-16 w-16 text-muted-foreground" />
            <p className="text-muted-foreground text-center max-w-md">
              {error 
                ? "There was an error loading this director's music preferences." 
                : "This director hasn't shared their Spotify data or has no public playlists."}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const songs = displayData.songs as SongData[];
  const spotifyProfile = displayData.spotifyProfile as SpotifyProfileData;
  
  // Get unique playlist names
  const playlists = [...new Set(songs.map(song => song.playlistName))];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Music Taste Analysis</span>
          {spotifyProfile && (
            <Button 
              variant="outline" 
              size="sm"
              className="flex items-center gap-2"
              asChild
            >
              <a 
                href={spotifyProfile.externalUrl} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <span>View on Spotify</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          )}
        </CardTitle>
        <CardDescription>
          Analyze the director's musical preferences for project matching
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {spotifyProfile && (
          <div className="flex items-center space-x-4 mb-6">
            <Avatar className="h-12 w-12">
              {spotifyProfile.images && spotifyProfile.images.length > 0 ? (
                <AvatarImage src={spotifyProfile.images[0].url} alt={spotifyProfile.displayName} />
              ) : (
                <AvatarFallback>
                  <Music className="h-6 w-6" />
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <h3 className="text-lg font-medium">{spotifyProfile.displayName}</h3>
              <p className="text-sm text-muted-foreground">
                {spotifyProfile.followers} followers
              </p>
            </div>
          </div>
        )}

        <div className="mb-4">
          <h4 className="text-sm font-medium mb-2">Playlists</h4>
          <div className="flex flex-wrap gap-2">
            {playlists.map(playlist => (
              <Badge key={playlist} variant="secondary">
                {playlist}
              </Badge>
            ))}
          </div>
        </div>
        
        <div>
          <h4 className="text-sm font-medium mb-2">Recent Songs</h4>
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Song</TableHead>
                  <TableHead>Artist</TableHead>
                  <TableHead className="hidden md:table-cell">Album</TableHead>
                  <TableHead className="text-right">Popularity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {songs.slice(0, 10).map((song) => (
                  <TableRow key={song.id}>
                    <TableCell className="font-medium">{song.name}</TableCell>
                    <TableCell>{song.artist}</TableCell>
                    <TableCell className="hidden md:table-cell">{song.album}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end">
                        <div 
                          className="w-16 bg-secondary h-2 rounded-full overflow-hidden mr-2"
                        >
                          <div 
                            className="bg-primary h-full" 
                            style={{ width: `${song.popularity}%` }}
                          />
                        </div>
                        <span className="text-xs">{song.popularity}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
      
      <CardFooter className="text-xs text-muted-foreground">
        Data sourced from Spotify public playlists
      </CardFooter>
    </Card>
  );
}