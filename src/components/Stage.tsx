import React, { useState } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

/**
 * Takes whatever height the rest of the screen leaves and tells the artwork how wide it can be,
 * so Bittu shrinks on small phones instead of covering the text around him.
 */
export function Stage({
  max,
  min = 110,
  ratio = 1,
  style,
  children,
}: {
  max: number;
  min?: number;
  /** height ÷ width of the artwork */
  ratio?: number;
  style?: StyleProp<ViewStyle>;
  children: (width: number) => React.ReactNode;
}) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      style={[{ flex: 1, minHeight: min * ratio, alignItems: 'center', justifyContent: 'center' }, style]}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setBox((b) => (b && Math.abs(b.w - w) < 1 && Math.abs(b.h - h) < 1 ? b : { w, h }));
      }}
    >
      {box && children(Math.floor(Math.min(max, box.w, box.h / ratio)))}
    </View>
  );
}
