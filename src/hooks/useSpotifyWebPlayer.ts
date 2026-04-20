import { useState, useEffect, useCallback, useRef } from 'react';

declare global {
  interface Window {
    onSpotifyWebPlaybackSDKReady: () => void;
    Spotify: any;
  }
}

export function useSpotifyWebPlayer(token: string | null) {
  const [player, setPlayer] = useState<any>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<any>(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPremium, setIsPremium] = useState<boolean | null>(null);
  const [volume, setVolumeState] = useState(0.5);
  
  const updateInterval = useRef<any>(null);

  useEffect(() => {
    if (!token) return;

    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;
    document.body.appendChild(script);

    window.onSpotifyWebPlaybackSDKReady = () => {
      const spotifyPlayer = new window.Spotify.Player({
        name: 'Liquid Audio Web Player',
        getOAuthToken: (cb: any) => { cb(token); },
        volume: 0.5
      });

      spotifyPlayer.addListener('ready', ({ device_id }: { device_id: string }) => {
        console.log('Ready with Device ID', device_id);
        setDeviceId(device_id);
        setIsPremium(true); 
      });

      spotifyPlayer.addListener('not_ready', ({ device_id }: { device_id: string }) => {
        console.log('Device ID has gone offline', device_id);
      });

      spotifyPlayer.addListener('initialization_error', ({ message }: any) => {
        console.error('Initialization Error:', message);
      });
      
      spotifyPlayer.addListener('authentication_error', ({ message }: any) => {
        console.error('Authentication Error:', message);
      });
      
      spotifyPlayer.addListener('account_error', ({ message }: any) => {
        console.error('Account Error (Likely not premium):', message);
        setIsPremium(false);
      });

      spotifyPlayer.addListener('player_state_changed', (state: any) => {
        if (!state) return;
        setCurrentTrack(state.track_window.current_track);
        setIsPlaying(!state.paused);
        setPosition(state.position / 1000); 
        setDuration(state.duration / 1000);
      });

      spotifyPlayer.connect();
      setPlayer(spotifyPlayer);
    };

    return () => {
      if (player) {
        player.disconnect();
      }
    };
  }, [token]);

  // Handle local time update since state_changed only fires on events
  useEffect(() => {
     if (isPlaying) {
         updateInterval.current = setInterval(() => {
             player?.getCurrentState().then((state: any) => {
                 if (state) setPosition(state.position / 1000);
             });
         }, 1000);
     } else {
         if (updateInterval.current) clearInterval(updateInterval.current);
     }
     return () => clearInterval(updateInterval.current);
  }, [isPlaying, player]);

  const activateBrowserAudio = useCallback(async () => {
    if (player && typeof player.activateElement === 'function') {
      try {
        await player.activateElement();
      } catch(e) {
        console.log("Audio activation failed", e);
      }
    }
  }, [player]);

  const playQueue = useCallback(async (uris: string[], offset: number) => {
    if (!deviceId || !token) return;
    await activateBrowserAudio();
    await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
      method: 'PUT',
      body: JSON.stringify({ 
          uris: uris,
          offset: { position: offset }
      }),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
    });
  }, [deviceId, token, activateBrowserAudio]);
  
  const togglePlay = useCallback(async () => {
     if (player) {
        await activateBrowserAudio();
        await player.togglePlay();
     }
  }, [player, activateBrowserAudio]);
  
  const nextTrack = useCallback(async () => {
     if (player) {
         await activateBrowserAudio();
         await player.nextTrack();
     }
  }, [player, activateBrowserAudio]);

  const prevTrack = useCallback(async () => {
     if (player) {
         await activateBrowserAudio();
         await player.previousTrack();
     }
  }, [player, activateBrowserAudio]);
  
  const seek = useCallback(async (pos: number) => {
     if (player) {
         await player.seek(pos * 1000);
     }
  }, [player]);
  
  const setVolume = useCallback(async (vol: number) => {
     if (player) {
         await player.setVolume(vol);
         setVolumeState(vol);
     }
  }, [player]);

  return {
    player,
    deviceId,
    isPremium,
    isPlaying,
    currentTrack,
    position,
    duration,
    playQueue,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    volume,
    setVolume
  };
}
