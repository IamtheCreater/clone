import { Settings2, Volume2, Save } from 'lucide-react';
import React, { useState } from 'react';
import { EQSettings, Preset } from '../hooks/useAudioEngine';

interface Props {
  speed: number;
  setSpeed: (s: number) => void;
  pitch: number;
  setPitch: (p: number) => void;
  eq: EQSettings;
  setEq: (eq: EQSettings) => void;
  applyPreset: (name: string) => void;
  currentPreset: string;
  presets: Preset[];
  isOpen: boolean;
  onClose: () => void;
}

export function AudioSettings({ speed, setSpeed, pitch, setPitch, eq, setEq, applyPreset, currentPreset, presets, isOpen, onClose }: Props) {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-50 glass bg-white/20 rounded-[3rem] p-6 flex flex-col text-primary transition-all transform duration-300 backdrop-blur-[40px]">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold tracking-tight flex items-center space-x-2">
           <Settings2 size={24} className="text-accent" />
           <span>Sound Tuning</span>
        </h2>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 active:scale-95 transition-all text-secondary">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-8 pr-2 custom-scrollbar pb-12">
        {/* Presets */}
        <section>
           <h3 className="text-[10px] text-secondary uppercase font-bold tracking-widest mb-3">Presets</h3>
           <div className="flex flex-wrap gap-2">
             {presets.map(p => (
                <button
                   key={p.name}
                   onClick={() => applyPreset(p.name)}
                   className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${currentPreset === p.name ? 'bg-accent text-white border-2 border-white' : 'bg-white/40 hover:bg-white/60 text-secondary'}`}
                >
                  {p.name.toUpperCase()}
                </button>
             ))}
           </div>
        </section>

        {/* Speed & Pitch */}
        <section className="space-y-6">
           <h3 className="text-[10px] text-secondary uppercase font-bold tracking-widest mb-3">Playback Engine</h3>
           <div>
              <div className="flex justify-between text-xs font-bold mb-2">
                 <span className="text-secondary">TEMPO (SPEED)</span>
                 <span className="text-accent">{speed.toFixed(2)}x</span>
              </div>
              <input type="range" min="0.5" max="2" step="0.05" value={speed} onChange={e => setSpeed(parseFloat(e.target.value))} className="slider-track" />
           </div>
           <div>
              <div className="flex justify-between text-xs font-bold mb-2">
                 <span className="text-secondary">PITCH (SEMITONES)</span>
                 <span className="text-accent">{pitch > 0 ? '+' : ''}{pitch} st</span>
              </div>
              <input type="range" min="-12" max="12" step="1" value={pitch} onChange={e => setPitch(parseInt(e.target.value))} className="slider-track" />
           </div>
        </section>

        {/* Equalizer */}
        <section className="space-y-4 pt-4 border-t border-black/5">
           <h3 className="text-[10px] text-secondary uppercase font-bold tracking-widest mb-4">Equalizer</h3>
           <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col items-center flex-1">
                 <input type="range" min="-24" max="24" value={eq.low} onChange={e => setEq({ ...eq, low: parseInt(e.target.value) })} className="h-32 w-2 appearance-none rounded-full mb-3" style={{ writingMode: 'vertical-lr', direction: 'rtl', background: 'rgba(0,0,0,0.05)', accentColor: 'var(--accent)' }} />
                 <span className="text-xs font-bold text-secondary opacity-60">LOW</span>
              </div>
              <div className="flex flex-col items-center flex-1">
                 <input type="range" min="-24" max="24" value={eq.mid} onChange={e => setEq({ ...eq, mid: parseInt(e.target.value) })} className="h-32 w-2 appearance-none rounded-full mb-3" style={{ writingMode: 'vertical-lr', direction: 'rtl', background: 'rgba(0,0,0,0.05)', accentColor: 'var(--accent)' }} />
                 <span className="text-xs font-bold text-secondary opacity-60">MID</span>
              </div>
              <div className="flex flex-col items-center flex-1">
                 <input type="range" min="-24" max="24" value={eq.high} onChange={e => setEq({ ...eq, high: parseInt(e.target.value) })} className="h-32 w-2 appearance-none rounded-full mb-3" style={{ writingMode: 'vertical-lr', direction: 'rtl', background: 'rgba(0,0,0,0.05)', accentColor: 'var(--accent)' }} />
                 <span className="text-xs font-bold text-secondary opacity-60">HIGH</span>
              </div>
           </div>
        </section>
      </div>
    </div>
  );
}
