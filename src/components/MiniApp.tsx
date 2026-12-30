import React, { useEffect, useState } from 'react';
import { Maximize2, Pause, Pin, Play, SkipBack, SkipForward } from 'lucide-react';
import type { MiniSnapshot } from '../../shared/types';
import { HardwareDeck } from './decks/HardwareDeck';

const FALLBACK_SNAPSHOT: MiniSnapshot = {
  title: 'm-tape · 待机',
  artist: '放入本地音乐开始播放',
  album: '',
  specText: 'READY · HI-FI',
  coverUrl: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  playbackRate: 1,
  seekDirection: 0,
  activeLyricText: '',
  activeLyricTranslation: '',
  hardwareModel: 'cassette',
  tapeSkin: 'obsidian',
  theme: 'dark',
  miniShowLyrics: true,
  miniAlwaysOnTop: true,
  isRadio: false,
};

export const MiniApp: React.FC = () => {
  const [snap, setSnap] = useState<MiniSnapshot>(FALLBACK_SNAPSHOT);

  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    const root = document.getElementById('root');
    if (root) root.style.background = 'transparent';

    return window.mtape.onMiniState((next) => {
      setSnap(next);
    });
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col items-center justify-center p-2 bg-transparent overflow-hidden select-none group">
      {/* Draggable photorealistic hardware surface */}
      <div className="relative w-full flex-1 min-h-0 flex items-center justify-center drag-region">
        <div className="w-full h-full flex items-center justify-center">
          <HardwareDeck
            model={snap.hardwareModel || 'cassette'}
            skin={snap.tapeSkin}
            title={snap.title}
            artist={snap.artist}
            album={snap.album}
            specText={snap.specText}
            coverUrl={snap.coverUrl}
            isPlaying={snap.isPlaying}
            currentTime={snap.currentTime}
            duration={snap.duration}
            playbackRate={snap.playbackRate}
            seekDirection={snap.seekDirection}
            isRadio={snap.isRadio}
            mini
          />
        </div>

        {/* Hover-only minimalist floating control pill */}
        <div className="no-drag absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md text-white shadow-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            onClick={() => window.mtape.sendMiniAction('prev')}
            className="p-1 hover:text-[#ff5e1a] cursor-pointer"
            title="上一曲"
          >
            <SkipBack className="w-3.5 h-3.5 fill-current" />
          </button>
          <button
            onClick={() => window.mtape.sendMiniAction('togglePlay')}
            className="p-1.5 rounded-full bg-white text-black hover:scale-105 transition-transform cursor-pointer"
            title={snap.isPlaying ? '暂停' : '播放'}
          >
            {snap.isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current ml-0.5" />}
          </button>
          <button
            onClick={() => window.mtape.sendMiniAction('next')}
            className="p-1 hover:text-[#ff5e1a] cursor-pointer"
            title="下一曲"
          >
            <SkipForward className="w-3.5 h-3.5 fill-current" />
          </button>
          <span className="w-[1px] h-3.5 bg-white/15 mx-1" />
          <button
            onClick={() => window.mtape.sendMiniAction('togglePin')}
            className="p-1 cursor-pointer transition-colors"
            style={{ color: snap.miniAlwaysOnTop ? '#ff5e1a' : 'rgba(255,255,255,0.75)' }}
            title={snap.miniAlwaysOnTop ? '取消置顶' : '置顶窗口'}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => window.mtape.sendMiniAction('exitMini')}
            className="p-1 text-white/80 hover:text-white cursor-pointer"
            title="返回主界面"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Optional frameless floating lyric line below deck */}
      {snap.miniShowLyrics && snap.activeLyricText && (
        <div
          className="shrink-0 w-full px-3 pt-1 pb-0.5 text-center drag-region"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,0.95)' }}
        >
          <div className="text-[12.5px] font-semibold text-white truncate">{snap.activeLyricText}</div>
          {snap.activeLyricTranslation && (
            <div className="text-[10.5px] text-white/75 truncate">{snap.activeLyricTranslation}</div>
          )}
        </div>
      )}
    </div>
  );
};
