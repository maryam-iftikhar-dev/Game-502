import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { createScoreRef, saveScore, scoreSavingConfigured } from '../firebase/scores';
import { styles } from '../styles';

const statusMessages = {
  unconfigured: 'Cloud score saving is unavailable.',
  saving: 'Saving your score…',
  saved: 'Score saved.',
  failed: 'Could not save your score.',
};

// Saves a player's score and provides save status with retry support.
export default function ScoreSave({ playerName, score }) {
  const scoreRef = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState(scoreSavingConfigured ? 'saving' : 'unconfigured');
  const [errorCode, setErrorCode] = useState(null);

  useEffect(() => {
    if (!scoreSavingConfigured) return;
    let active = true;

    // Attempts to save the player's score to Firebase.
    async function save() {
      try {
        scoreRef.current ??= createScoreRef();
        await saveScore(scoreRef.current, playerName, score);
        if (active) setStatus('saved');
      } catch (error) {
        if (active) {
          const code = error.code ?? 'unknown';
          if (__DEV__) console.warn('Firebase score save failed:', code, error.message);
          setErrorCode(code);
          setStatus('failed');
        }
      }
    }

    save();
    return () => { active = false; };
  }, [attempt, playerName, score]);

  return (
    <>
      <Text style={styles.summaryExplanation} accessibilityLiveRegion="polite">
        {statusMessages[status]}
        {status === 'failed' && errorCode && ` (${errorCode})`}
      </Text>
      {status === 'failed' && (
        <Pressable style={styles.primaryButton} onPress={() => {
          setStatus('saving');
          setAttempt(current => current + 1);
        }}>
          <Text style={styles.primaryButtonText}>RETRY SAVE</Text>
        </Pressable>
      )}
    </>
  );
}
