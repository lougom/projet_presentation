import { useState, useRef } from "react";
import {
  MIN_SPOKEN_TEXT_LENGTH,
  MIC_OFF_TEXT,
} from "../constants/appConstants";
import { HOMOPHONES } from "../constants/gameData";

export const useVoiceRecognition = (
  battlingSkillId,
  handleSuccessHit,
  challengeDataRef,
) => {
  const recognitionRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [spokenText, setSpokenText] = useState("");

  const startVoiceListener = (targetId) => {
    if (!window.webkitSpeechRecognition) {
      console.warn("[Speech Recognition] Web Speech API not available");
      return;
    }

    // If recognition already exists and is active, don't reinitialize
    if (recognitionRef.current) {
      console.log("[Speech Recognition] Already initialized, skipping");
      return;
    }

    console.log("[Speech Recognition] Initializing for skill:", targetId);
    recognitionRef.current = new window.webkitSpeechRecognition();
    recognitionRef.current.lang = "en-US";
    recognitionRef.current.continuous = true;

    recognitionRef.current.onstart = () => {
      console.log("[Speech Recognition] Started listening");
      setIsListening(true);
      setSpokenText("Listening...");
    };

    recognitionRef.current.onend = () => {
      console.log("[Speech Recognition] Ended");
      setIsListening(false);
      // Auto-restart if still in Reading challenge
      // Note: battlingSkillId is intentionally checked from closure - if battle has ended
      // by the time this timeout fires, we don't want to restart (which is the desired behavior)
      if (battlingSkillId === "reading" || targetId === "reading") {
        // Small delay before restarting to avoid rapid restarts
        setTimeout(() => {
          // Double-check that we're still in reading challenge
          if (battlingSkillId === "reading") {
            console.log("[Speech Recognition] Auto-restarting");
            recognitionRef.current = null; // Clear ref to allow restart
            startVoiceListener(targetId);
          }
        }, 100);
      } else {
        setSpokenText(MIC_OFF_TEXT);
      }
    };

    recognitionRef.current.onerror = (event) => {
      console.error("[Speech Recognition] Error:", event.error);
      if (event.error === "no-speech") {
        console.log("[Speech Recognition] No speech detected, continuing...");
      } else if (event.error === "not-allowed") {
        console.error("[Speech Recognition] Microphone permission denied");
        setSpokenText("Mic permission denied");
        setIsListening(false);
      } else {
        console.error("[Speech Recognition] Error type:", event.error);
      }
    };

    recognitionRef.current.onresult = (e) => {
      const t = e.results[e.results.length - 1][0].transcript
        .toUpperCase()
        .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
      console.log("[Speech Recognition] Recognized text:", t);
      setSpokenText(t);
      // Use the ref to get the CURRENT challenge data
      const currentChallenge = challengeDataRef.current;
      if (currentChallenge && currentChallenge.type === "reading") {
        if (
          t === currentChallenge.answer ||
          HOMOPHONES[currentChallenge.answer]?.includes(t)
        ) {
          console.log("[Speech Recognition] Correct answer!");
          handleSuccessHit(targetId || battlingSkillId);
        } else if (t && t.length >= MIN_SPOKEN_TEXT_LENGTH) {
          // Wrong answer - trigger error feedback
          console.log("[Speech Recognition] Wrong answer");
          handleSuccessHit(targetId || battlingSkillId, "WRONG");
        }
      }
    };

    try {
      recognitionRef.current.start();
      console.log("[Speech Recognition] Start command issued");
    } catch (error) {
      console.error("[Speech Recognition] Failed to start:", error);
    }
  };

  // Helper function to stop and cleanup speech recognition
  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        console.log("[Speech Recognition] Stopped");
      } catch (error) {
        console.warn("[Speech Recognition] Error stopping:", error);
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setSpokenText(MIC_OFF_TEXT);
  };

  // Toggle mic on/off when mic button is clicked
  const toggleMicListener = (targetId) => {
    console.log("[Mic Toggle] isListening:", isListening);

    if (!window.webkitSpeechRecognition) {
      console.warn("[Mic Toggle] Web Speech API not available");
      setSpokenText("Mic not available");
      return;
    }

    // If currently listening, stop it
    if (recognitionRef.current && isListening) {
      console.log("[Mic Toggle] Stopping recognition");
      stopVoiceRecognition();
    } else {
      // If not listening, start it
      console.log("[Mic Toggle] Starting recognition");
      startVoiceListener(targetId);
    }
  };

  return {
    isListening,
    spokenText,
    setSpokenText,
    startVoiceListener,
    stopVoiceRecognition,
    toggleMicListener,
  };
};
