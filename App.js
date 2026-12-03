
import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, ScrollView, Pressable, Modal, StatusBar, KeyboardAvoidingView, Platform } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import Card from './src/components/Card';
import Leaderboard from './src/components/Leaderboard';
import ScoreSave from './src/components/ScoreSave';
import { styles, COLORS } from './src/styles';
import { createGame, legalCards, playCard, drawForPlayer, runBotTurn, skipTurn } from './src/game/gameLogic';

// Renders the complete app and manages the current screen and game state.
export default function App() {
  const [screen, setScreen] = useState('welcome');
  const [playerName, setPlayerName] = useState('');
  const [game, setGame] = useState(() => createGame('Player'));
  const [pendingJack, setPendingJack] = useState(null);
  const [showRules, setShowRules] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const player = game.players[0];
  const bot = game.players[1];
  const topCard = game.discard[game.discard.length - 1];
  const isPlayerTurn = game.status === 'playing' && game.currentPlayer === 0;
  const isBotTurn = game.status === 'playing' && game.currentPlayer === 1;

  const playable = useMemo(() => isPlayerTurn ? legalCards(game, 0) : [], [game, isPlayerTurn]);
  const canDraw = isPlayerTurn && !game.pendingSkip;

  useEffect(() => {
    if (!isBotTurn) return;
    const timer = setTimeout(() => setGame(current => runBotTurn(current)), 900);
    return () => clearTimeout(timer);
  }, [isBotTurn, game]);

  useEffect(() => {
    if (!isPlayerTurn || !game.pendingSkip || legalCards(game, 0).length > 0) return;
    const timer = setTimeout(() => setGame(current => skipTurn(current, 0)), 650);
    return () => clearTimeout(timer);
  }, [game, isPlayerTurn]);

  // Starts a new game with the player's entered name.
  function startGame() {
    const name = playerName.trim();
    if (!name) return;
    setPlayerName(name);
    setPendingJack(null);
    setGame(createGame(name));
    setScreen('game');
  }

  // Plays a selected card or opens the Jack choice modal.
  function handlePlay(card) {
    if (!isPlayerTurn) return;
    if (card.rank === 'J') {
      setPendingJack(card);
      return;
    }
    setGame(current => playCard(current, 0, card.id));
  }

  // Confirms the Jack demand and plays the selected Jack card.
  function confirmJack(choiceType, choiceValue) {
    if (!pendingJack) return;
    const cardId = pendingJack.id;
    setGame(current => playCard(current, 0, cardId, { choiceType, choiceValue }));
    setPendingJack(null);
  }

  // Draws the required cards for the player when drawing is allowed.
  function handleDraw() {
    if (!canDraw) return;
    setGame(current => drawForPlayer(current, 0));
  }

  // Restarts the current game for the existing player.
  function restartGame() {
    setPendingJack(null);
    setShowRules(false);
    setGame(createGame(player.name));
    setScreen('game');
  }

  // Advances the game to the next round.
  function startNextRound() {
    setGame(current => current.nextRound());
  }

  // SCREEN 1: WELCOME
  if (screen === 'welcome') {
    return (
      <SafeAreaView style={styles.safe}>
        <ExpoStatusBar style="light" />
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <View style={styles.welcomeScreen}>
          <View style={styles.welcomeDecoration}>
            <Text style={styles.decorationHeart}>♥</Text>
            <Text style={styles.decorationSpade}>♠</Text>
            <Text style={styles.decorationDiamond}>♦</Text>
            <Text style={styles.decorationClub}>♣</Text>
          </View>

          <View style={styles.welcomeArt}>
            <View style={[styles.floatingCard, styles.floatingCardLeft]}>
              <Text style={styles.floatingRank}>7</Text>
              <Text style={styles.floatingSuit}>♥</Text>
            </View>
            <View style={[styles.floatingCard, styles.floatingCardRight]}>
              <Text style={styles.floatingRank}>A</Text>
              <Text style={styles.floatingSuit}>♠</Text>
            </View>
            <View style={styles.heroCard}>
              <Text style={styles.heroHeart}>♥</Text>
              <Text style={styles.heroCardNumber}>502</Text>
              <Text style={styles.heroCardCaption}>THE CARD GAME</Text>
            </View>
          </View>

          <Text style={styles.welcomeKicker}>A LITTLE LUCK. A LITTLE STRATEGY.</Text>
          <Text style={styles.welcomeTitle}>Welcome</Text>
          <Text style={styles.welcomeSubtitle}>to 502</Text>
          <Text style={styles.welcomeDescription}>Play your cards wisely, stay below 502 and outlast your opponent.</Text>

          <Pressable style={styles.startButton} onPress={() => setScreen('name')}>
            <Text style={styles.startButtonText}>START GAME</Text>
            <Text style={styles.startButtonArrow}>›</Text>
          </Pressable>

          <Pressable accessibilityRole="button" style={styles.leaderboardButton} onPress={() => setShowLeaderboard(true)}>
            <Text style={styles.rulesButtonText}>LEADERBOARD</Text>
          </Pressable>
          <Text style={styles.welcomeFootnote}>SINGLE PLAYER • YOU VS BOT</Text>
        </View>
        {showLeaderboard && <Leaderboard onClose={() => setShowLeaderboard(false)} />}
      </SafeAreaView>
    );
  }

  // SCREEN 2: PLAYER NAME
  if (screen === 'name') {
    return (
      <SafeAreaView style={styles.safe}>
        <ExpoStatusBar style="light" />
        <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
        <KeyboardAvoidingView style={styles.nameScreen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={styles.backButton} onPress={() => setScreen('welcome')}>
            <Text style={styles.backButtonText}>‹  BACK</Text>
          </Pressable>

          <View style={styles.nameArt}>
            <Text style={styles.nameArtSuit}>♥</Text>
            <Text style={styles.nameArtNumber}>502</Text>
          </View>

          <Text style={styles.nameScreenTitle}>Who's Playing?</Text>
          <Text style={styles.nameScreenSubtitle}>What should we call you at the table?</Text>

          <Text style={styles.nameLabel}>YOUR NAME</Text>
          <TextInput
            value={playerName}
            onChangeText={setPlayerName}
            placeholder="Enter your name"
            placeholderTextColor="#B995A5"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={20}
            returnKeyType="go"
            onSubmitEditing={startGame}
            style={styles.nameInput}
          />

          <Pressable style={[styles.startButton, !playerName.trim() && styles.startButtonDisabled]} onPress={startGame} disabled={!playerName.trim()}>
            <Text style={styles.startButtonText}>LET'S PLAY</Text>
            <Text style={styles.startButtonArrow}>›</Text>
          </Pressable>
          <Text style={styles.nameHint}>Your name and final score appear on the leaderboard when cloud saving is available.</Text>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // SCREEN 3: GAME
  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

      <View style={styles.gameHeader}>
        <View>
          <Text style={styles.eyebrow}>CARD BATTLE</Text>
          <Text style={styles.title}>502</Text>
        </View>
        <Pressable style={styles.rulesButton} onPress={() => setShowRules(true)}>
          <Text style={styles.rulesButtonText}>RULES</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.gameContent} showsVerticalScrollIndicator={false}>
        <View style={styles.scoreStrip}>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>{player.name.toUpperCase()}</Text>
            <Text style={styles.scoreValue}>{player.score}</Text>
            <Text style={styles.scoreSub}>{player.hand.length} cards</Text>
          </View>
          <View style={styles.roundBox}>
            <Text style={styles.scoreLabel}>ROUND</Text>
            <Text style={styles.roundValue}>{game.round}</Text>
            <Text style={styles.scoreSub}>502 = eliminated</Text>
          </View>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>BOT</Text>
            <Text style={styles.scoreValue}>{bot.score}</Text>
            <Text style={styles.scoreSub}>{bot.hand.length} cards</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.opponentArea}>
            <View style={styles.playerTag}>
              <View style={[styles.statusDot, isBotTurn && styles.activeDot]} />
              <Text style={styles.playerName}>BOT</Text>
              <Text style={styles.cardCount}>{bot.hand.length} CARDS</Text>
            </View>
            <View style={styles.botCards}>
              {Array.from({ length: Math.min(bot.hand.length, 7) }).map((_, index) => (
                <View key={index} style={[styles.cardBack, { marginLeft: index === 0 ? 0 : -15, transform: [{ rotate: `${(index - 3) * 3}deg` }] }]}>
                  <Text style={styles.cardBackMark}>♥</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.centerArea}>
            <View style={styles.deckColumn}>
              <Text style={styles.pileLabel}>DRAW PILE</Text>
              <Pressable style={styles.deck} onPress={handleDraw} disabled={!canDraw}>
                <Text style={styles.deckMark}>✦</Text>
                <Text style={styles.deckCount}>{game.deck.length}</Text>
              </Pressable>
            </View>
            <View style={styles.discardColumn}>
              <Text style={styles.pileLabel}>DISCARD</Text>
              {topCard ? <Card card={topCard} large disabled /> : <View style={styles.emptyPile} />}
            </View>
          </View>

          <View style={styles.turnInfo}>
            <Text style={styles.turnText}>
              {game.status === 'playing' ? (isPlayerTurn ? 'YOUR TURN' : 'BOT IS THINKING…') : game.status === 'finished' ? 'GAME OVER' : 'ROUND COMPLETE'}
            </Text>
            <Text style={styles.message}>{game.message}</Text>
            {game.requiredMatch && <Text style={styles.requirement}>BOT MUST MATCH {game.requiredMatch.type === 'suit' ? 'SUIT' : 'VALUE'}: {String(game.requiredMatch.value)}</Text>}
            {game.pendingDraw > 0 && <Text style={styles.requirement}>DRAW PENALTY: {game.pendingDraw}</Text>}
          </View>
        </View>

        {/* ROUND RESULTS */}
        {game.status !== 'playing' && (
          <View style={styles.roundSummary}>
            <Text style={styles.summaryTitle}>{game.status === 'finished' ? '🏆 GAME RESULT' : 'ROUND RESULTS'}</Text>
            {game.status === 'finished' ? (
              <Text style={styles.gameWinnerText}>{game.gameWinner !== null ? `${game.players[game.gameWinner].name} wins the game!` : 'The game ended in a tie.'}</Text>
            ) : (
              <Text style={styles.roundWinnerText}>Round winner: {game.players[game.winner].name}</Text>
            )}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryName}>{player.name}</Text>
              <Text style={styles.summaryPoints}>+{game.roundScores?.[0] ?? 0} points</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryName}>Bot</Text>
              <Text style={styles.summaryPoints}>+{game.roundScores?.[1] ?? 0} points</Text>
            </View>
            <Text style={styles.summaryTotal}>Total scores: {player.score} – {bot.score}</Text>
            <Text style={styles.summaryExplanation}>
              {game.lastRoundReason === 'sevenHearts' ? 'The 7 of Hearts ended the round. Both players scored their remaining cards.' : 'The round winner emptied their hand and received zero points.'}
            </Text>
            {game.status === 'finished' && (
              <ScoreSave
                playerName={player.name}
                score={player.score}
              />
            )}
            {game.status === 'finished' ? (
              <>
                <Pressable style={styles.primaryButton} onPress={restartGame}>
                  <Text style={styles.primaryButtonText}>PLAY AGAIN</Text>
                </Pressable>
                <Pressable accessibilityRole="button" style={styles.leaderboardButton} onPress={() => setShowLeaderboard(true)}>
                  <Text style={styles.rulesButtonText}>LEADERBOARD</Text>
                </Pressable>
              </>
            ) : (
              <Pressable style={styles.primaryButton} onPress={startNextRound}>
                <Text style={styles.primaryButtonText}>NEXT ROUND</Text>
              </Pressable>
            )}
          </View>
        )}

        <View style={styles.handHeader}>
          <View>
            <Text style={styles.handTitle}>{player.name.toUpperCase()}'S HAND</Text>
            <Text style={styles.handSubtitle}>{playable.length ? `${playable.length} playable card(s)` : 'No playable cards'}</Text>
          </View>
          <View style={styles.handActions}>
            <Pressable onPress={restartGame} style={styles.restartButton}>
              <Text style={styles.restartText}>RESTART</Text>
            </Pressable>
            <Pressable onPress={handleDraw} disabled={!canDraw} style={[styles.drawButton, !canDraw && styles.disabledButton]}>
              <Text style={styles.drawButtonText}>DRAW CARD</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.handGrid}>
          {player.hand.map(card => {
            const isPlayable = playable.some(item => item.id === card.id);
            return <Card key={card.id} card={card} disabled={!isPlayable || !isPlayerTurn || game.status !== 'playing'} selected={isPlayable} onPress={() => handlePlay(card)} />;
          })}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>MATCH SUIT OR VALUE • STAY UNDER 502</Text>
        </View>
      </ScrollView>

      {showLeaderboard && <Leaderboard onClose={() => setShowLeaderboard(false)} />}

      {/* JACK SELECTION */}
      <Modal visible={!!pendingJack} transparent animationType="fade" onRequestClose={() => setPendingJack(null)}>
        <View style={styles.modalShade}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>JACK — YOUR CHOICE</Text>
            <Text style={styles.modalDescription}>Choose what the bot must match next.</Text>
            <Text style={styles.modalSection}>DEMAND A SUIT</Text>
            <View style={styles.choiceRow}>
              {['♠', '♥', '♦', '♣'].map(suit => (
                <Pressable key={suit} style={styles.choiceButton} onPress={() => confirmJack('suit', suit)}>
                  <Text style={[styles.choiceText, (suit === '♥' || suit === '♦') && styles.redText]}>{suit}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.modalSection}>OR DEMAND A VALUE</Text>
            <View style={styles.choiceRow}>
              {['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map(rank => (
                <Pressable key={rank} style={styles.valueChoice} onPress={() => confirmJack('rank', rank)}>
                  <Text style={styles.valueChoiceText}>{rank}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => setPendingJack(null)} style={styles.cancelButton}>
              <Text style={styles.cancelText}>CANCEL</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* RULES */}
      <Modal visible={showRules} transparent animationType="slide" onRequestClose={() => setShowRules(false)}>
        <View style={styles.modalShade}>
          <View style={styles.rulesPanel}>
            <Text style={styles.modalTitle}>HOW TO PLAY 502</Text>
            <ScrollView>
              <Text style={styles.ruleText}>• On a normal turn, match the top discard by suit or value, or draw one card and end your turn.</Text>
              <Text style={styles.ruleText}>• Empty your hand to win the round with 0 points.</Text>
              <Text style={styles.ruleText}>• 7♥ ends the round immediately. Everyone scores their remaining cards.</Text>
              <Text style={styles.ruleText}>• Jack: wild. Choose a suit or value for the next player to match.</Text>
              <Text style={styles.ruleText}>• Any 2: draw 2. Another 2 can stack the penalty.</Text>
              <Text style={styles.ruleText}>• A♠: draw 5. Another A♠ can stack the penalty.</Text>
              <Text style={styles.ruleText}>• Any 8: skips the next player. An 8 can counter an 8 skip.</Text>
              <Text style={styles.ruleText}>• Points: 7♥/A♠ = 100; 2/J/8 = 30; other A = 20; 10/Q/K = 10; other number cards = 5.</Text>
              <Text style={styles.ruleText}>• Reach 502 or more and you are eliminated. If both cross 502 in the same round, the lower cumulative score survives.</Text>
              <Text style={styles.ruleNote}>Winning a round and having the lowest total score are different. When 7♥ is played, the round winner can still receive penalty points.</Text>
            </ScrollView>
            <Pressable style={styles.primaryButton} onPress={() => setShowRules(false)}>
              <Text style={styles.primaryButtonText}>GOT IT</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
