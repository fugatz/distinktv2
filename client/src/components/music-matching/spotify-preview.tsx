import { useState, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Music, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface SpotifyPreviewProps {
  directorId: number;
}

interface SpotifyProfileData {
  displayName: string;
  followers: number;
  externalUrl: string;
  images?: { url: string; height: number; width: number }[];
}

interface SongData {
  id: string;
  name: string;
  artist: string;
  album: string;
  popularity: number;
  playlistName: string;
}

export function SpotifyPreview({ directorId }: SpotifyPreviewProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [songs, setSongs] = useState<SongData[]>([]);
  const [spotifyProfile, setSpotifyProfile] = useState<SpotifyProfileData | null>(null);

  useEffect(() => {
    const fetchSongs = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`/api/public/directors/${directorId}/spotify/recent-songs`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch music data');
        }
        
        const data = await response.json();
        
        if (data.success && data.songs) {
          setSongs(data.songs);
          if (data.spotifyProfile) {
            setSpotifyProfile(data.spotifyProfile);
          }
        } else {
          setError('No music data available');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        console.error('Error fetching Spotify data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    if (directorId) {
      fetchSongs();
    }
  }, [directorId]);

  if (isLoading) {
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

  if (error || !songs || songs.length === 0) {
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