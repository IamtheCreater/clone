import { Play, Music } from 'lucide-react';
import { SpotifyTrack } from '../hooks/useSpotifyAuth';

interface Props {
  tracks: SpotifyTrack[];
  currentTrackId: string | null;
  onPlay: (track: SpotifyTrack, index: number) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function Queue({ tracks, currentTrackId, onPlay, isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-[40px] rounded-[3rem] p-6 flex flex-col text-white transition-all transform duration-300 border border-white/10 shadow-2xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold tracking-tight drop-shadow-md">Up Next</h2>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 active:scale-95 transition-all text-xs font-bold uppercase tracking-widest opacity-60 text-white">
          Close
        </button>
      </div>

      {tracks.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-white/50">
           <Music size={48} className="mb-4 opacity-20" />
           <p className="font-medium">Your queue is empty.</p>
           <p className="text-sm mt-2 opacity-50">Log in to Spotify to see liked songs.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar pb-24">
          {tracks.map((track, idx) => (
            <button
              key={track.id + idx}
              onClick={() => onPlay(track, idx)}
              className={`w-full flex items-center p-3 rounded-2xl transition-all group text-left ${currentTrackId === track.id ? 'bg-white/10 shadow-sm border border-white/10' : 'hover:bg-white/5 border border-transparent'} `}
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-white/10 relative shadow-sm">
                {track.albumArt ? (
                   <img src={track.albumArt} alt={track.name} className="w-full h-full object-cover" />
                ) : (
                   <Music className="w-6 h-6 absolute inset-0 m-auto text-white opacity-30" />
                )}
                {currentTrackId === track.id && (
                   <div className="absolute inset-0 bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <div className="w-1 h-3 bg-white rounded-full mx-[1px] animate-pulse"></div>
                      <div className="w-1 h-2 bg-white rounded-full mx-[1px] animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-1 h-4 bg-white rounded-full mx-[1px] animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                   </div>
                )}
                {currentTrackId !== track.id && (
                   <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play fill="white" className="w-5 h-5 text-white" />
                   </div>
                )}
              </div>
              <div className="ml-4 flex-1 overflow-hidden">
                <p className={`text-sm font-bold truncate ${currentTrackId === track.id ? 'text-white' : 'text-white/80 group-hover:text-white'}`}>
                   {track.name}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/50 truncate mt-1">
                   {track.artist}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
