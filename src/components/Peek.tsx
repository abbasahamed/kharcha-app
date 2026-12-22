import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { C } from '../theme';
import { Bob } from './Motion';

export type Eyes = 'open' | 'shut' | 'peek';
const line = { fill: 'none', stroke: C.ink, strokeWidth: 9, strokeLinecap: 'round' } as const;

/** Bittu's face on the account screens: covers his eyes while a hidden password is typed, peeks when it's shown. */
export function Peek({ eyes = 'open', size = 112 }: { eyes?: Eyes; size?: number }) {
  return (
    <Bob amp={5} duration={3000} style={{ flexShrink: 0 }}>
      <Svg width={size} height={size} viewBox="0 0 200 200" aria-hidden>
        <Rect x={31} y={43} width={150} height={136} rx={40} fill={C.ink} stroke={C.ink} strokeWidth={11} />
        <Rect x={19} y={29} width={150} height={136} rx={40} fill={C.sunflower} stroke={C.ink} strokeWidth={11} />
        <Path d="M19 77V69a40 40 0 0 1 40-40h70a40 40 0 0 1 40 40v8Z" fill={C.tomato} stroke={C.ink} strokeWidth={11} strokeLinejoin="round" />
        <Circle cx={138} cy={77} r={13} fill={C.white} stroke={C.ink} strokeWidth={10} />
        {eyes === 'shut' ? <Path d="M56 111q10 9 20 0" {...line} /> : <Ellipse cx={66} cy={111} rx={8.5} ry={11} fill={C.ink} />}
        {eyes === 'open' ? <Ellipse cx={113} cy={111} rx={8.5} ry={11} fill={C.ink} /> : <Path d="M103 111q10 9 20 0" {...line} />}
        <Path d="M76 134q18 18 36 0" {...line} />
      </Svg>
    </Bob>
  );
}
