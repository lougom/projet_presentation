import { useState, useEffect, useRef, useCallback } from 'react';
import { getBGMManager, setSfxVolume } from '../utils/soundManager';

export const useAudio = () => {

    
  const [bgmVol, setBgmVol] = useState(0.3);
  const [sfxVol, setSfxVolState] = useState(0.5);
  const bgmManager = useRef(getBGMManager());

  // Update BGM volume
  useEffect(() => {
    bgmManager.current.setVolume(bgmVol);
  }, [bgmVol]);

  // Update SFX volume in sound manager
  useEffect(() => {
    setSfxVolume(sfxVol);
  }, [sfxVol]);

  // Start BGM on first user interaction
  const startBGM = useCallback(() => {
    if (!bgmManager.current.isPlaying) {
      bgmManager.current.play();
    }
  }, []);

  return {  bgmVol, setBgmVol, sfxVol, setSfxVolState, startBGM };
};