import { ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Angle } from '../seats';

export type Size = { width: number; height: number };

type Props = { angle: Angle; children: (size: Size) => ReactNode };

/**
 * Fills its parent with content turned to face a seat at the table. For quarter
 * turns the content is laid out with width and height swapped. `children`
 * receives the size as that player sees it.
 */
export function Rotated({ angle, children }: Props) {
  const [outer, setOuter] = useState<Size | null>(null);
  const sideways = angle === 90 || angle === -90;
  const inner = outer && {
    width: sideways ? outer.height : outer.width,
    height: sideways ? outer.width : outer.height,
  };

  return (
    <View
      style={styles.outer}
      onLayout={({ nativeEvent: { layout } }) =>
        setOuter({ width: layout.width, height: layout.height })
      }
    >
      {outer && inner && (
        <View
          style={{
            position: 'absolute',
            ...inner,
            left: (outer.width - inner.width) / 2,
            top: (outer.height - inner.height) / 2,
            transform: [{ rotate: `${angle}deg` }],
          }}
        >
          {children(inner)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ outer: { flex: 1, overflow: 'hidden' } });
