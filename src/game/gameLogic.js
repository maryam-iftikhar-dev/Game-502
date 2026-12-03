
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

// Randomizes the cards in an array.
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Creates a shuffled deck containing all standard card ranks and suits.
function makeDeck() {
  return shuffle(SUITS.flatMap(suit => RANKS.map(rank => ({ id: `${rank}${suit}`, rank, suit }))));
}

// Calculates the penalty points contributed by a card.
export function cardPoints(card) {
  if ((card.rank === '7' && card.suit === '♥') || (card.rank === 'A' && card.suit === '♠')) return 100;
  if (['2', 'J', '8'].includes(card.rank)) return 30;
  if (card.rank === 'A') return 20;
  if (['10', 'Q', 'K'].includes(card.rank)) return 10;
  return 5;
}

// Creates a deep copy of the game players, deck, discard pile, and match state.
function cloneGame(game) {
  return {
    ...game,
    players: game.players.map(p => ({ ...p, hand: [...p.hand] })),
    deck: [...game.deck],
    discard: [...game.discard],
    requiredMatch: game.requiredMatch ? { ...game.requiredMatch } : null,
    roundScores: game.roundScores ? [...game.roundScores] : [0, 0]
  };
}

// Checks whether a card matches the suit or rank required by a Jack.
function matchesDemand(card, demand) {
  if (!demand) return true;
  return demand.type === 'suit' ? card.suit === demand.value : card.rank === demand.value;
}

// Returns all cards a player can legally play on the current turn.
export function legalCards(game, playerIndex) {
  if (game.status !== 'playing' || game.currentPlayer !== playerIndex) return [];
  const top = game.discard[game.discard.length - 1];

  return game.players[playerIndex].hand.filter(card => {
    if (game.pendingDraw > 0) {
      return game.pendingDrawType === 'two' ? card.rank === '2' : card.rank === 'A' && card.suit === '♠';
    }
    if (game.pendingSkip) return card.rank === '8';
    if (card.rank === 'J' || (card.rank === '7' && card.suit === '♥')) return true;
    if (game.requiredMatch) return matchesDemand(card, game.requiredMatch);
    return card.suit === top.suit || card.rank === top.rank;
  });
}

// Gives cards to a player, recycling the discard pile when needed.
function drawCards(game, playerIndex, amount) {
  const next = cloneGame(game);
  for (let i = 0; i < amount; i++) {
    if (next.deck.length === 0) {
      if (next.discard.length <= 1) break;
      const top = next.discard.pop();
      next.deck = shuffle(next.discard);
      next.discard = [top];
    }
    const card = next.deck.pop();
    if (card) next.players[playerIndex].hand.push(card);
  }
  return next;
}

// Finishes a round and updates scores, elimination, and winner state.
function finishRound(game, winnerIndex, reason) {
  const next = cloneGame(game);
  next.status = 'roundOver';
  next.winner = winnerIndex;
  next.lastRoundReason = reason;

  next.roundScores = next.players.map((player, index) => {
    if (reason === 'sevenHearts' || index !== winnerIndex) {
      return player.hand.reduce((sum, card) => sum + cardPoints(card), 0);
    }
    return 0;
  });

  next.players.forEach((player, index) => {
    player.score += next.roundScores[index];
  });

  const crossedLimit = next.players
    .map((player, index) => ({ index, score: player.score }))
    .filter(player => player.score >= 502);

  if (crossedLimit.length === 1) {
    const eliminatedIndex = crossedLimit[0].index;
    const survivingIndex = 1 - eliminatedIndex;
    next.players[eliminatedIndex].eliminated = true;
    next.status = 'finished';
    next.gameWinner = survivingIndex;
    next.message = `${next.players[survivingIndex].name} wins the game! ${next.players[eliminatedIndex].name} reached ${next.players[eliminatedIndex].score} points and is eliminated.`;
  } else if (crossedLimit.length === 2) {
    if (next.players[0].score === next.players[1].score) {
      next.players.forEach(player => { player.eliminated = true; });
      next.status = 'finished';
      next.gameWinner = null;
      next.message = 'Both players crossed 502 with equal scores. The game is tied.';
    } else {
      const survivingIndex = next.players[0].score < next.players[1].score ? 0 : 1;
      const eliminatedIndex = 1 - survivingIndex;
      next.players[eliminatedIndex].eliminated = true;
      next.status = 'finished';
      next.gameWinner = survivingIndex;
      next.message = `Both players crossed 502. ${next.players[survivingIndex].name} survives with the lower score and wins!`;
    }
  } else {
    const reasonText = reason === 'sevenHearts'
      ? `${next.players[winnerIndex].name} ended the round with 7 of Hearts.`
      : `${next.players[winnerIndex].name} emptied their hand and won the round.`;

    next.message = `${reasonText} ${next.players[0].name}: +${next.roundScores[0]}, Bot: +${next.roundScores[1]}.`;
  }

  return next;
}

// Applies the special effect of the card just played.
function afterCardEffect(game, playerIndex, card, jackChoice) {
  const next = cloneGame(game);
  const other = 1 - playerIndex;

  if (card.rank === '7' && card.suit === '♥') {
    return finishRound(next, playerIndex, 'sevenHearts');
  }

  if (card.rank === 'J') {
    next.requiredMatch = { type: jackChoice.choiceType, value: jackChoice.choiceValue };
    next.currentPlayer = other;
    next.message = `${next.players[playerIndex].name} played a Jack. ${next.players[other].name} must match ${jackChoice.choiceType}: ${jackChoice.choiceValue}.`;
    return next;
  }

  next.requiredMatch = null;

  if (card.rank === '2') {
    next.pendingDraw += 2;
    next.pendingDrawType = 'two';
    next.currentPlayer = other;
    next.message = `${next.players[other].name} must draw ${next.pendingDraw} or stack another 2.`;
    return next;
  }

  if (card.rank === 'A' && card.suit === '♠') {
    next.pendingDraw += 5;
    next.pendingDrawType = 'five';
    next.currentPlayer = other;
    next.message = `${next.players[other].name} must draw ${next.pendingDraw} or stack A♠.`;
    return next;
  }

  if (card.rank === '8') {
    if (next.pendingSkip) {
      next.pendingSkip = false;
      next.currentPlayer = playerIndex;
      next.message = `${next.players[playerIndex].name} countered the skip with an 8 and plays again.`;
    } else {
      next.pendingSkip = true;
      next.currentPlayer = other;
      next.message = `${next.players[other].name} is skipped unless they counter with an 8.`;
    }
    return next;
  }

  next.pendingSkip = false;
  next.currentPlayer = other;
  next.message = `${next.players[other].name}'s turn.`;
  return next;
}

// Validates and plays a card for the selected player.
export function playCard(game, playerIndex, cardId, jackChoice = null) {
  if (game.status !== 'playing' || game.currentPlayer !== playerIndex) return game;

  const card = game.players[playerIndex].hand.find(item => item.id === cardId);
  if (!card) return game;

  if (card.rank === 'J' && (!jackChoice || !['suit', 'rank'].includes(jackChoice.choiceType) || !jackChoice.choiceValue)) return game;
  if (!legalCards(game, playerIndex).some(item => item.id === cardId)) return game;

  const next = cloneGame(game);
  next.players[playerIndex].hand = next.players[playerIndex].hand.filter(item => item.id !== cardId);
  next.discard.push(card);

  if (next.players[playerIndex].hand.length === 0 && !(card.rank === '7' && card.suit === '♥')) {
    return finishRound(next, playerIndex, 'emptyHand');
  }

  return afterCardEffect(next, playerIndex, card, jackChoice);
}

// Makes the selected player draw cards or accept a pending draw.
export function drawForPlayer(game, playerIndex) {
  if (game.status !== 'playing' || game.currentPlayer !== playerIndex) return game;

  const amount = game.pendingDraw > 0 ? game.pendingDraw : 1;
  const next = drawCards(game, playerIndex, amount);

  next.pendingDraw = 0;
  next.pendingDrawType = null;
  next.pendingSkip = false;
  next.requiredMatch = null;
  next.currentPlayer = 1 - playerIndex;
  next.message = `${next.players[playerIndex].name} drew ${amount} card(s).`;

  return next;
}

// Skips the selected player's turn when they cannot counter an 8.
export function skipTurn(game, playerIndex) {
  if (game.status !== 'playing' || game.currentPlayer !== playerIndex || !game.pendingSkip) return game;

  const next = cloneGame(game);
  next.pendingSkip = false;
  next.currentPlayer = 1 - playerIndex;
  next.message = `${next.players[playerIndex].name}'s turn was skipped.`;

  return next;
}

// Chooses and executes the bot's next game move.
export function runBotTurn(game) {
  if (game.status !== 'playing' || game.currentPlayer !== 1) return game;

  const moves = legalCards(game, 1);

  if (moves.length === 0) {
    return game.pendingSkip ? skipTurn(game, 1) : drawForPlayer(game, 1);
  }

  const chosen = moves[Math.floor(Math.random() * moves.length)];
  let choice = null;

  if (chosen.rank === 'J') {
    const hand = game.players[1].hand.filter(card => card.id !== chosen.id);
    const suitCounts = SUITS.map(suit => ({ suit, count: hand.filter(card => card.suit === suit).length }));
    suitCounts.sort((a, b) => b.count - a.count);
    choice = Math.random() < 0.75
      ? { choiceType: 'suit', choiceValue: suitCounts[0].suit }
      : { choiceType: 'rank', choiceValue: hand[0]?.rank || 'A' };
  }

  return playCard(game, 1, chosen.id, choice);
}

// Creates an initialized two-player game.
export function createGame(playerName = 'Player') {
  const deck = makeDeck();
  const playerHand = deck.splice(0, 7);
  const botHand = deck.splice(0, 7);
  let firstDiscard = deck.pop();

  while (
    firstDiscard.rank === 'J' ||
    (firstDiscard.rank === '7' && firstDiscard.suit === '♥') ||
    firstDiscard.rank === '2' ||
    firstDiscard.rank === '8' ||
    (firstDiscard.rank === 'A' && firstDiscard.suit === '♠')
  ) {
    deck.unshift(firstDiscard);
    firstDiscard = deck.pop();
  }

  return {
    players: [
      { id: 0, name: playerName, hand: playerHand, score: 0, eliminated: false },
      { id: 1, name: 'Bot', hand: botHand, score: 0, eliminated: false }
    ],
    deck,
    discard: [firstDiscard],
    currentPlayer: 0,
    round: 1,
    status: 'playing',
    winner: null,
    gameWinner: null,
    roundScores: [0, 0],
    message: 'Your turn. Match the discard by suit or value.',
    requiredMatch: null,
    pendingDraw: 0,
    pendingDrawType: null,
    pendingSkip: false,
    lastRoundReason: null,
    nextRound: function () { return startNextRound(this); }
  };
}

// Initializes and carries score state into the next round.
function startNextRound(game) {
  if (game.status === 'finished') return game;

  const fresh = createGame(game.players[0].name);

  fresh.players = fresh.players.map((player, index) => ({
    ...player,
    id: index,
    name: game.players[index].name,
    score: game.players[index].score,
    eliminated: game.players[index].eliminated
  }));

  fresh.currentPlayer = game.players[0].score <= game.players[1].score ? 0 : 1;
  fresh.round = game.round + 1;
  fresh.message = `${fresh.players[fresh.currentPlayer].name} starts because they have the lower score.`;

  return fresh;
}

// Returns the game's current status or winner message.
export function getWinnerText(game) {
  return game.message;
}
