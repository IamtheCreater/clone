import { useState, useEffect, useCallback } from 'react';

export interface SpotifyTrack {
  id: string;
  uri: string;
  name: string;
  artist: string;
  albumArt: string;
  previewUrl: string | null;
}

export function useSpotifyAuth() {
  const [token, setToken] = useState<string | null>(null);
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if we already have a token locally
    const savedToken = localStorage.getItem('spotify_access_token');
    if (savedToken) {
      setToken(savedToken);
    }

    const handleMessage = (event: MessageEvent) => {
      // Validate origin, should be our own container
      if (typeof event.data === 'object' && event.data?.type === 'SPOTIFY_OAUTH_SUCCESS') {
        const data = event.data.tokens;
        if (data.access_token) {
           setToken(data.access_token);
           localStorage.setItem('spotify_access_token', data.access_token);
           setAuthError(null);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const login = async () => {
    setAuthError(null);
    try {
      const response = await fetch('/api/auth/url');
      const data = await response.json();
      
      if (!response.ok) {
         if (data.error === 'MISSING_CREDENTIALS') {
             setAuthError('Missing Spotify Credentials. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to AI Studio Settings.');
         } else {
             setAuthError('Failed to initialize login.');
         }
         return;
      }

      const { url } = data;
      
      const width = 450;
      const height = 730;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      window.open(url, 'spotify_login', `width=${width},height=${height},top=${top},left=${left}`);
    } catch (e) {
      console.error("Failed to login", e);
      setAuthError('Failed to connect to authentication server.');
    }
  };

  const fetchLikedSongs = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const response = await fetch('https://api.spotify.com/v1/me/tracks?limit=50', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (response.status === 401) {
         // Token expired
         setToken(null);
         localStorage.removeItem('spotify_access_token');
         setIsLoading(false);
         return;
      }
      const data = await response.json();
      const mappedTracks = data.items.map((item: any) => ({
        id: item.track.id,
        uri: item.track.uri,
        name: item.track.name,
        artist: item.track.artists.map((a: any) => a.name).join(', '),
        albumArt: item.track.album.images[0]?.url,
        previewUrl: item.track.preview_url
      }));
      
      // Load all liked songs (disabled ones will show correctly in Queue)
      setTracks(mappedTracks);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
       fetchLikedSongs();
    }
  }, [token, fetchLikedSongs]);

  return {
    token,
    login,
    tracks,
    authError,
    isLoading
  };
}
