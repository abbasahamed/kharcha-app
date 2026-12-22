import React from 'react';
import { View, type ViewProps } from 'react-native';
import type { EnterKind, SmoothProps } from './Smooth';

const LOOK = 'transform, opacity, background-color';

/** Browser versions of Smooth.tsx. The browser animates these itself, without running any JavaScript per frame. */
export function Smooth({ ms = 220, size, style, ...rest }: SmoothProps) {
  return <View {...rest} style={[style, { transitionProperty: size ? LOOK + ', width, height' : LOOK, transitionDuration: `${ms}ms`, transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)' } as object]} />;
}

/** The movements themselves are in public/index.html. */
export function Enter({ kind = 'rise', ...rest }: ViewProps & { kind?: EnterKind }) {
  return <View {...rest} {...{ dataSet: { enter: kind } }} />;
}
