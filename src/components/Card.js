import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { styles, COLORS } from '../styles';

// Renders an interactive or large playing card.
export default function Card({ card, onPress, disabled = false, selected = false, large = false }) {
  const red = card.suit === '♥' || card.suit === '♦';
  const content = (
    <View style={[
      styles.playingCard,
      large && styles.largeCard,
      selected && styles.playableCard,
      disabled && !large && styles.dimCard
    ]}>
      <View style={styles.cardCorner}>
        <Text style={[styles.cardRank, red && styles.redCardText, large && styles.largeRank]}>{card.rank}</Text>
        <Text style={[styles.cardSuitSmall, red && styles.redCardText]}>{card.suit}</Text>
      </View>
      <Text style={[styles.cardCenterSuit, red && styles.redCardText, large && styles.largeSuit]}>{card.suit}</Text>
      <View style={[styles.cardCorner, styles.cardCornerBottom]}>
        <Text style={[styles.cardRank, red && styles.redCardText, large && styles.largeRank]}>{card.rank}</Text>
        <Text style={[styles.cardSuitSmall, red && styles.redCardText]}>{card.suit}</Text>
      </View>
    </View>
  );
  if (large) return content;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={styles.cardTouch}>
      {content}
      {selected && <View style={styles.glowLine} />}
    </Pressable>
  );
}
