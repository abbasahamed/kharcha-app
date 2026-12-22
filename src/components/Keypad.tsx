import React, { memo } from 'react';
import { View } from 'react-native';
import { C, F } from '../theme';
import { Squish } from './Motion';
import { Text } from './Text';
import { Icon } from './ui';

const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', 'back']];

/** The number keys. Drawn once: typing changes the amount above, not the keys. */
export const Keypad = memo(function Keypad({ onKey, gap }: { onKey: (k: string) => void; gap: number }) {
  return (
    <View style={{ flexGrow: 1, gap }}>
      {ROWS.map((row) => (
        <View key={row[0]} style={{ flexGrow: 1, minHeight: 44, maxHeight: 60, flexDirection: 'row', gap: 8 }}>
          {row.map((k) => (
            <Squish
              key={k}
              onPress={() => onKey(k)}
              accessibilityRole="button"
              accessibilityLabel={k === 'back' ? 'Delete last digit' : k === '.' ? 'Decimal point' : k}
              style={{ flex: 1, borderRadius: 18, backgroundColor: C.sunflowerPale, alignItems: 'center', justifyContent: 'center' }}
            >
              {k === 'back' ? <Icon name="backspace" size={26} /> : <Text maxFontSizeMultiplier={1.1} style={{ fontFamily: F.displayBold, fontSize: 26, color: C.ink }}>{k}</Text>}
            </Squish>
          ))}
        </View>
      ))}
    </View>
  );
});
