import type { HardwareModel, TapeSkin } from '../../../shared/types';

export interface HardwareDeckProps {
  model: HardwareModel;
  skin: TapeSkin;
  title: string;
  artist: string;
  album: string;
  specText: string;
  coverUrl: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  seekDirection: -1 | 0 | 1;
  swapAnimation?: boolean;
  isRadio?: boolean;
  mini?: boolean;
  onTogglePlay?: () => void;
  onAdjustVolume?: (delta: number) => void;
  onNext?: () => void;
  onToggleEq?: () => void;
}
