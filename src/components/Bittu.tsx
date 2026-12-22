import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { C, F } from '../theme';
import { useBlink } from './Motion';

export type BittuMood = 'happy' | 'neutral' | 'worried' | 'cheering' | 'cool' | 'trip';

interface Props {
  mood?: BittuMood;
  size?: number;
  /** Coin on his head (Welcome). */
  coin?: boolean;
  shadow?: boolean;
  label?: string;
}

/** Only the eyes are redrawn for a blink. */
function Eyes({ xs, y }: { xs: [number, number]; y: number }) {
  const ry = useBlink() ? 1 : 9;
  return (
    <>
      {xs.map((x) => (
        <Ellipse key={x} cx={x} cy={y} rx={7} ry={ry} fill={C.ink} />
      ))}
    </>
  );
}

/** Bittu, a rounded-square yellow wallet. One component, `mood` picks the face. */
export const Bittu = memo(function Bittu({ mood = 'happy', size = 200, coin, shadow = true, label }: Props) {
  const line = mood === 'trip' ? C.white : C.ink;
  const sw = mood === 'trip' ? 7 : 6;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessible={!!label}
    >
      {shadow && mood !== 'trip' && <Ellipse cx={100} cy={190} rx={58} ry={7} fill={C.ink} opacity={0.2} />}
      {coin && (
        <G>
          <Circle cx={100} cy={38} r={22} fill={C.sunflower} stroke={C.ink} strokeWidth={5} />
          <SvgText x={100} y={47} textAnchor="middle" fontSize={24} fontFamily={F.display} fill={C.ink}>
            ₹
          </SvgText>
        </G>
      )}
      {/* legs */}
      <Rect x={68} y={160} width={16} height={26} rx={8} fill={line} />
      <Rect x={116} y={160} width={16} height={26} rx={8} fill={line} />
      {/* arms */}
      {mood === 'cheering' ? (
        <>
          <Path d="M34 108 C 16 98, 12 72, 24 52" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
          <Path d="M166 108 C 184 98, 188 72, 176 52" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
        </>
      ) : mood === 'cool' ? (
        <>
          <Path d="M34 108 C 16 98, 12 72, 24 52" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
          <Path d="M166 112 C 182 118, 188 130, 184 144" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
        </>
      ) : mood === 'happy' || mood === 'neutral' ? (
        <>
          <Path d="M34 112 C 16 104, 10 84, 20 68" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
          <Path d="M166 112 C 182 118, 188 130, 184 144" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
        </>
      ) : null}
      {/* body + flap + clasp */}
      <Rect x={30} y={58} width={140} height={110} rx={34} fill={C.sunflower} stroke={line} strokeWidth={sw} />
      <Path d="M30 94 Q30 58 64 58 H136 Q170 58 170 94 Z" fill={C.sunflowerDark} stroke={line} strokeWidth={sw} strokeLinejoin="round" />
      {mood !== 'trip' && <Circle cx={150} cy={94} r={10} fill={C.tomato} stroke={C.ink} strokeWidth={5} />}

      {/* faces */}
      {(mood === 'happy' || mood === 'neutral') && (
        <>
          <Eyes xs={[80, 120]} y={120} />
          <Circle cx={63} cy={138} r={8} fill={C.blush} />
          <Circle cx={137} cy={138} r={8} fill={C.blush} />
          <Path d={mood === 'neutral' ? 'M88 142 H112' : 'M87 137 Q100 152 113 137'} fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      {mood === 'worried' && (
        <>
          <Path d="M66 110 L88 118 M134 110 L112 118" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
          <Eyes xs={[80, 120]} y={130} />
          <Path d="M86 156 Q93 149 100 156 Q107 163 114 156" fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      {mood === 'cheering' && (
        <>
          <Path d="M72 122 Q80 112 88 122 M112 122 Q120 112 128 122" fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
          <Circle cx={63} cy={138} r={8} fill={C.blush} />
          <Circle cx={137} cy={138} r={8} fill={C.blush} />
          <Path d="M84 134 Q100 158 116 134 Z" fill={C.ink} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        </>
      )}
      {(mood === 'cool' || mood === 'trip') && (
        <>
          <Rect x={58} y={108} width={38} height={22} rx={9} fill={C.ink} />
          <Rect x={104} y={108} width={38} height={22} rx={9} fill={C.ink} />
          <Path d="M96 116 H104" stroke={C.ink} strokeWidth={5} />
          {mood === 'cool' && <Path d="M66 114 L74 114" stroke={C.white} strokeWidth={3} strokeLinecap="round" />}
          <Path d="M86 142 Q100 156 114 142" fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      {mood === 'trip' && <Path d="M44 58 Q100 10 156 58 Z" fill={C.tomato} stroke={C.white} strokeWidth={6} strokeLinejoin="round" />}
    </Svg>
  );
});

/** Bittu carrying a suitcase (Trips: start or join). */
export function BittuSuitcase({ width = 230 }: { width?: number }) {
  return (
    <Svg width={width} height={(width * 200) / 240} viewBox="0 0 240 200" accessibilityLabel="Bittu the wallet with a suitcase" accessible accessibilityRole="image">
      <Ellipse cx={120} cy={190} rx={90} ry={7} fill={C.ink} opacity={0.18} />
      <Rect x={150} y={104} width={74} height={80} rx={14} fill={C.tomato} stroke={C.ink} strokeWidth={6} />
      <Path d="M170 104 V90 Q170 82 178 82 H196 Q204 82 204 90 V104" fill="none" stroke={C.ink} strokeWidth={6} />
      <Path d="M150 134 H224" stroke={C.ink} strokeWidth={5} />
      <Rect x={56} y={160} width={16} height={26} rx={8} fill={C.ink} />
      <Rect x={104} y={160} width={16} height={26} rx={8} fill={C.ink} />
      <Path d="M150 118 C 140 118, 130 116, 152 112" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
      <Path d="M24 110 C 8 100, 6 80, 14 64" fill="none" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
      <Rect x={18} y={58} width={140} height={110} rx={34} fill={C.sunflower} stroke={C.ink} strokeWidth={6} />
      <Path d="M18 94 Q18 58 52 58 H124 Q158 58 158 94 Z" fill={C.sunflowerDark} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <Circle cx={138} cy={94} r={10} fill={C.tomato} stroke={C.ink} strokeWidth={5} />
      <Eyes xs={[68, 108]} y={120} />
      <Circle cx={51} cy={138} r={8} fill={C.blush} />
      <Circle cx={125} cy={138} r={8} fill={C.blush} />
      <Path d="M75 137 Q88 152 101 137" fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
