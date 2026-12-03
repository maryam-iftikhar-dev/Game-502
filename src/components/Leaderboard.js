import React, { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, SafeAreaView, Text, View } from 'react-native';
import { getLeaderboardPage, scoreSavingConfigured } from '../firebase/scores';
import { styles } from '../styles';

// Displays paginated saved scores in a leaderboard modal.
export default function Leaderboard({ onClose }) {
  const [request, setRequest] = useState({ after: null });
  const [scores, setScores] = useState([]);
  const [next, setNext] = useState(null);
  const [status, setStatus] = useState(scoreSavingConfigured ? 'loading' : 'unconfigured');
  const [errorCode, setErrorCode] = useState(null);

  useEffect(() => {
    if (!scoreSavingConfigured) return;
    let active = true;

    // Loads the requested leaderboard page.
    async function load() {
      try {
        const page = await getLeaderboardPage(request.after);
        if (!active) return;
        setScores(previous => request.after ? [...previous, ...page.scores] : page.scores);
        setNext(page.next);
        setStatus('ready');
      } catch (error) {
        if (!active) return;
        setErrorCode(error.code);
        setStatus('error');
      }
    }

    load();
    return () => { active = false; };
  }, [request]);

  // Requests a leaderboard page and updates loading state.
  function loadPage(after) {
    setStatus('loading');
    setRequest({ after });
  }

  let message;
  if (status === 'unconfigured') message = 'Cloud scores are unavailable.';
  if (status === 'loading') message = 'Loading scores…';
  if (status === 'error') message = errorCode ? `Could not load scores (${errorCode}).` : 'Could not load scores.';
  if (status === 'ready' && !scores.length) message = 'No matches have been saved yet.';

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.gameHeader}>
          <Text style={styles.title} accessibilityRole="header">Leaderboard</Text>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.rulesButton}>
            <Text style={styles.rulesButtonText}>BACK</Text>
          </Pressable>
        </View>
        <Text style={styles.leaderboardDescription}>Final scores from completed matches. Lowest scores first.</Text>
        <FlatList
          data={scores}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.leaderboardList}
          renderItem={({ item, index }) => (
            <View style={styles.leaderboardRow}>
              <Text style={styles.leaderboardRank}>{index + 1}</Text>
              <Text style={styles.leaderboardName}>{item.playerName}</Text>
              <Text style={styles.summaryPoints}>{item.score}</Text>
            </View>
          )}
          ListFooterComponent={
            <>
              {message && <Text style={styles.summaryExplanation} accessibilityLiveRegion="polite">{message}</Text>}
              {status === 'error' && (
                <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => loadPage(request.after)}>
                  <Text style={styles.primaryButtonText}>RETRY</Text>
                </Pressable>
              )}
              {status === 'ready' && next && (
                <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => loadPage(next)}>
                  <Text style={styles.primaryButtonText}>LOAD MORE</Text>
                </Pressable>
              )}
            </>
          }
        />
      </SafeAreaView>
    </Modal>
  );
}
