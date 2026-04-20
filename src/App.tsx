import React, { useState, useEffect } from 'react';
import { useSpotifyAuth, SpotifyTrack } from './hooks/useSpotifyAuth';
import { useSpotifyWebPlayer } from './hooks/useSpotifyWebPlayer';
import { Queue } from './components/Queue';
import { ListMusic, LogIn, Play } from 'lucide-react';
import { motion, AnimatePresence, PanInfo } from 'motion/react';

const swipeVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
    scale: 0.8,
    rotate: direction > 0 ? 15 : -15
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
    scale: 1,
    rotate: 0
  },
  exit: (direction: number) => ({
    zIndex: 0,
    x: direction < 0 ? 300 : -300,
    opacity: 0,
    scale: 0.8,
    rotate: direction < 0 ? 15 : -15
  })
};

export default function App() {
  const spotify = useSpotifyAuth();
  const player = useSpotifyWebPlayer(spotify.token);
  
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [direction, setDirection] = useState(0);

  // Sync state from web player back to our local index 
  // so the Queue and UI match what the player is doing if it auto-advances.
  useEffect(() => {
     if (player.currentTrack && spotify.tracks.length > 0) {
        const idx = spotify.tracks.findIndex(t => t.id === player.currentTrack.id);
        if (idx !== -1 && idx !== currentTrackIndex) {
           setCurrentTrackIndex(idx);
        }
     }
  }, [player.currentTrack, spotify.tracks, currentTrackIndex]);

  const currentTrack = currentTrackIndex >= 0 && spotify.tracks.length > 0 ? spotify.tracks[currentTrackIndex] : null;

  const playQueueFromIndex = async (index: number) => {
    setDirection(index > currentTrackIndex ? 1 : -1);
    setCurrentTrackIndex(index);
    if (!player.deviceId) return;
    
    const uris = spotify.tracks.map(t => t.uri);
    await player.playQueue(uris, index);
  };

  const handleTogglePlay = async () => {
     if (player.currentTrack) {
         player.togglePlay();
     } else if (spotify.tracks.length > 0) {
         playQueueFromIndex(currentTrackIndex);
     }
  };

  const nextTrack = async () => {
     if (spotify.tracks.length === 0) return;
     setDirection(1);
     await player.nextTrack();
  };

  const prevTrack = async () => {
     if (spotify.tracks.length === 0) return;
     setDirection(-1);
     await player.prevTrack();
  };

  const handleDragEnd = (e: any, info: PanInfo) => {
     const swipeThreshold = 50;
     if (info.offset.x < -swipeThreshold) {
        nextTrack();
     } else if (info.offset.x > swipeThreshold) {
        prevTrack();
     }
  };

  return (
    <div className="relative w-full h-[100dvh] mx-auto max-w-md overflow-hidden bg-black text-white font-sans sm:rounded-[3rem] sm:h-[850px] sm:my-10 sm:shadow-2xl sm:border-[8px] sm:border-[#222]">
      {/* Dynamic Immersive Background */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-black">
         {currentTrack?.albumArt && (
           <div 
              className="absolute inset-[-20%] w-[140%] h-[140%] bg-cover bg-center blur-[120px] saturate-[1.5] transition-all duration-1000 opacity-80" 
              style={{ backgroundImage: `url(${currentTrack.albumArt})` }}
           ></div>
         )}
         
         {/* Music Reactive Ambient Lights (Simulated via playback state) */}
         <div className={`absolute top-[10%] left-[10%] w-[400px] h-[400px] bg-white/20 rounded-full mix-blend-overlay blur-[100px] transition-all duration-1000 ${player.isPlaying ? 'animate-pulse scale-125 opacity-100' : 'scale-100 opacity-30'}`}></div>
         <div className={`absolute bottom-[10%] right-[10%] w-[400px] h-[400px] bg-white/10 rounded-full mix-blend-overlay blur-[120px] transition-all duration-700 delay-300 ${player.isPlaying ? 'animate-pulse scale-150 opacity-100' : 'scale-100 opacity-30'}`}></div>
         
         <div className="absolute inset-0 bg-black/30 backdrop-blur-[40px]"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full h-full flex flex-col pt-8 pb-8 px-6 sm:pt-12 sm:pb-12">
         
         {/* Header */}
         <div className="flex justify-between items-center mb-6 sm:mb-12">
            <div className="flex flex-col">
               {spotify.token ? (
                   <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 flex items-center gap-2">
                       <div className={`w-1.5 h-1.5 rounded-full bg-white/80 ${player.isPlaying ? 'animate-pulse' : ''}`}></div>
                       {spotify.isLoading ? "Loading..." : (player.deviceId ? "Spotify Premium" : "Connecting...")}
                   </span>
               ) : (
                   <div className="flex flex-col items-start gap-2">
                     <button onClick={spotify.login} className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full backdrop-blur-md transition-all border border-white/10 shadow-lg">
                         <LogIn size={14} /> Connect Spotify
                     </button>
                     {spotify.authError && (
                         <div className="text-red-400 text-[10px] font-bold max-w-[200px] leading-tight">
                            {spotify.authError}
                         </div>
                     )}
                   </div>
               )}
            </div>
            <button onClick={() => setIsQueueOpen(true)} className="w-10 h-10 flex items-center justify-center bg-white/5 hover:bg-white/10 rounded-full backdrop-blur-xl transition-all border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.2)] flex-shrink-0">
               <ListMusic size={18} className="text-white/80" />
            </button>
         </div>

         {/* Album Art Showcase */}
         <div className="flex-1 flex flex-col items-center justify-center w-full min-h-0 my-4 sm:my-8 relative perspective-1000 overflow-visible">
            <AnimatePresence mode="popLayout" custom={direction}>
              <motion.div 
                 key={currentTrack?.id || "empty"}
                 custom={direction}
                 variants={swipeVariants}
                 initial="enter"
                 animate="center"
                 exit="exit"
                 transition={{ type: "spring", stiffness: 300, damping: 25 }}
                 drag="x"
                 dragConstraints={{ left: 0, right: 0 }}
                 dragElastic={0.7}
                 onDragEnd={handleDragEnd}
                 onClick={handleTogglePlay}
                 whileTap={{ scale: 0.95 }}
                 className={`relative w-[85%] max-w-[320px] aspect-square rounded-[2rem] sm:rounded-[3rem] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.5)] sm:shadow-[0_40px_80px_rgba(0,0,0,0.6)] border border-white/10 bg-white/5 backdrop-blur-md shrink-0 cursor-pointer`}
              >
                 {currentTrack ? (
                    <img src={currentTrack.albumArt} alt="Album Art" className="w-full h-full object-cover pointer-events-none" />
                 ) : (
                    <div className="w-full h-full flex items-center justify-center pointer-events-none">
                       <ListMusic size={48} className="text-white/20" />
                    </div>
                 )}
                 {/* Extremely glossy glass overlay */}
                 <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/30 pointer-events-none mix-blend-overlay"></div>
                 
                 {/* Play/Pause indicator overlay */}
                 {!player.isPlaying && currentTrack && (
                   <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none transition-all duration-300">
                      <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-full shadow-2xl flex items-center justify-center border border-white/30">
                        <Play size={40} fill="white" className="text-white ml-2" />
                      </div>
                   </div>
                 )}
              </motion.div>
            </AnimatePresence>
         </div>

         {/* Track Info & Controls Spacer */}
         <div className="mt-8 mb-8 w-full flex flex-col items-center flex-shrink-0">
            <div className="text-center px-4 w-full">
               <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2 truncate drop-shadow-md">
                  {currentTrack ? currentTrack.name : "Select a Track"}
               </h1>
               <p className="text-sm sm:text-base text-white/60 truncate font-semibold drop-shadow-sm">
                  {currentTrack ? currentTrack.artist : "from your queue"}
               </p>
               {player.isPremium === false && (
                  <span className="inline-block mt-4 px-4 py-1.5 bg-red-500/20 backdrop-blur-md text-red-200 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-500/30">
                     Spotify Premium Required
                  </span>
               )}
            </div>
         </div>
      </div>

      {/* Slide-over panels */}
      <Queue 
         tracks={spotify.tracks}
         currentTrackId={currentTrack?.id || null}
         onPlay={(_, idx) => {
            playQueueFromIndex(idx);
         }}
         isOpen={isQueueOpen}
         onClose={() => setIsQueueOpen(false)}
      />
    </div>
  );
}
