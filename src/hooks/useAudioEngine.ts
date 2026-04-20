import { useEffect, useRef, useState, useCallback } from 'react';
import * as Tone from 'tone';

export interface EQSettings {
  low: number;
  mid: number;
  high: number;
}

export interface Preset {
  name: string;
  speed: number;
  pitch: number;
  eq: EQSettings;
}

export const PRESETS: Preset[] = [
  { name: 'Normal', speed: 1.0, pitch: 0, eq: { low: 0, mid: 0, high: 0 } },
  { name: 'Nightcore', speed: 1.25, pitch: 3, eq: { low: 2, mid: 5, high: 8 } },
  { name: 'Slowed + Reverb', speed: 0.8, pitch: -3, eq: { low: 5, mid: 0, high: -2 } },
  { name: 'Bass Boosted', speed: 1.0, pitch: 0, eq: { low: 10, mid: 0, high: 0 } },
  { name: 'Vaporwave', speed: 0.85, pitch: -4, eq: { low: 2, mid: 0, high: -5 } },
];

export function useAudioEngine() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1); // 0 to 1
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(0); // semitones
  const [eq, setEq] = useState<EQSettings>(PRESETS[0].eq);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentPreset, setCurrentPreset] = useState<string>('Normal');
  const [isLoaded, setIsLoaded] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const eqNodeRef = useRef<Tone.EQ3 | null>(null);
  const pitchNodeRef = useRef<Tone.PitchShift | null>(null);
  const volumeNodeRef = useRef<Tone.Volume | null>(null);
  const mediaSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);

  const initAudioContext = useCallback(async () => {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
  }, []);

  const loadAudio = useCallback(async (url: string) => {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }

    if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.crossOrigin = 'anonymous';

        // Set up Tone nodes only once
        eqNodeRef.current = new Tone.EQ3(0, 0, 0);
        pitchNodeRef.current = new Tone.PitchShift(0);
        volumeNodeRef.current = new Tone.Volume(0).toDestination();

        eqNodeRef.current.connect(pitchNodeRef.current);
        pitchNodeRef.current.connect(volumeNodeRef.current);

        const ctx = Tone.getContext().rawContext as AudioContext;
        mediaSourceNodeRef.current = ctx.createMediaElementSource(audioRef.current);
        
        // Connect native node to Tone.js
        Tone.connect(mediaSourceNodeRef.current, eqNodeRef.current);

        audioRef.current.addEventListener('timeupdate', () => {
            setCurrentTime(audioRef.current?.currentTime || 0);
        });
        
        audioRef.current.addEventListener('loadedmetadata', () => {
            setDuration(audioRef.current?.duration || 0);
        });

        audioRef.current.addEventListener('ended', () => {
             setIsPlaying(false);
             // TODO: Next track logic triggered here potentially via callback
        });
    }

    // Stop current
    audioRef.current.pause();
    
    // Most CDNs including p.scdn.co and pixabay handle CORS fine natively.
    // We avoid the proxy because iOS Safari Web Audio strictly dislikes code 200 vs 206 for ranges.
    audioRef.current.src = url;
    audioRef.current.load();
    setIsLoaded(true);

    audioRef.current.play().then(() => {
        setIsPlaying(true);
    }).catch(e => {
        console.log('Autoplay blocked / Play Error', e);
        setIsPlaying(false);
    });

  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      initAudioContext();
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
    setIsPlaying(!isPlaying);
  };

  const seek = (time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  // Sync state to audio nodes
  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.playbackRate = speed;
        // Turn off standard preservPitch so we can let PitchShift manage it if needed,
        // Actually, if we use Tone.PitchShift, we SHOULD let standard media player preserve pitch,
        // and then we shift pitch separately via Tone!
        // wait, HTMLMediaElement preservesPitch is standard so 
        // playbackRate changing ONLY affects speed.
        audioRef.current.preservesPitch = true;
    }
  }, [speed]);

  useEffect(() => {
    if (pitchNodeRef.current) {
        pitchNodeRef.current.pitch = pitch;
    }
  }, [pitch]);

  useEffect(() => {
    if (eqNodeRef.current) {
        eqNodeRef.current.low.value = eq.low;
        eqNodeRef.current.mid.value = eq.mid;
        eqNodeRef.current.high.value = eq.high;
    }
  }, [eq]);

  useEffect(() => {
     if (volumeNodeRef.current) {
         // Volume comes in 0-1, convert to decibels. 0 => -Infty, 1 => 0dB
         if (volume <= 0.01) volumeNodeRef.current.volume.value = -Infinity;
         else volumeNodeRef.current.volume.value = Tone.gainToDb(volume);
     }
  }, [volume]);

  // Apply Preset
  const applyPreset = (presetName: string) => {
     const preset = PRESETS.find(p => p.name === presetName);
     if (preset) {
        setSpeed(preset.speed);
        setPitch(preset.pitch);
        setEq(preset.eq);
        setCurrentPreset(presetName);
     }
  };

  return {
    isPlaying,
    isLoaded,
    togglePlay,
    volume,
    setVolume,
    speed,
    setSpeed,
    pitch,
    setPitch,
    eq,
    setEq,
    duration,
    currentTime,
    seek,
    applyPreset,
    currentPreset,
    loadAudio,
    PRESETS
  };
}
