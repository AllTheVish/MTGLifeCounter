import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Angle } from '../seats';
import { Player } from '../game';
import { colors, playerColors } from '../theme';
import { Button } from './Button';
import { Rotated } from './Rotated';

type Props = {
  /** Null for a draw. */
  winner: Player | null;
  angle: Angle;
  onPlayAgain: () => void;
  onUndo?: () => void;
  onClose: () => void;
};

/** Announces the result over the table, facing the winner. */
export function EndCard({ winner, angle, onPlayAgain, onUndo, onClose }: Props) {
  const [scale] = useState(() => new Animated.Value(0.6));
  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [scale]);

  return (
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.backdrop]}>
      <Rotated angle={angle}>
        {() => (
          <View style={styles.center}>
            <Animated.View
              style={[
                styles.card,
                winner && { backgroundColor: playerColors[winner.color] },
                { transform: [{ scale }] },
              ]}
            >
              <Text allowFontScaling={false} style={styles.icon}>
                {winner ? '🏆' : '🤝'}
              </Text>
              <Text
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={1.2}
                numberOfLines={2}
                style={styles.title}
              >
                {winner ? `${winner.name} wins!` : 'It’s a draw!'}
              </Text>
              <Button label="Play again" primary onPress={onPlayAgain} style={styles.again} />
              <View style={styles.row}>
                {onUndo && <Button label="Undo" onPress={onUndo} style={styles.half} />}
                <Button label="Close" onPress={onClose} style={styles.half} />
              </View>
            </Animated.View>
          </View>
        )}
      </Rotated>
    </View>
  );
}

const styles = StyleSheet.create({
  // Above the bar of buttons, which is itself above the tiles.
  backdrop: { zIndex: 2, backgroundColor: 'rgba(0,0,0,0.65)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 },
  card: {
    width: '100%',
    maxWidth: 300,
    padding: 20,
    gap: 10,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.accent,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  icon: { fontSize: 52, lineHeight: 62 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  again: { alignSelf: 'stretch', marginTop: 6 },
  row: { flexDirection: 'row', alignSelf: 'stretch', gap: 10 },
  half: { flex: 1 },
});
