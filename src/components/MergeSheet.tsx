import React from 'react';
import { Text } from './Text';
import { useAccount } from '../account/store';
import { C, F } from '../theme';
import { Sheet } from './Sheet';
import { PillButton } from './ui';

const n = (count: number, word: string) => `${count || 'no'} ${word}${count === 1 ? '' : 's'}`;

/** Asked on log in when this phone already has data. Closing it cancels the log in. */
export function MergeSheet() {
  const ask = useAccount((s) => s.ask);
  const answer = ask?.answer ?? (() => {});
  return (
    <Sheet open={!!ask} onClose={() => answer('cancel')} title="Add what’s on this phone to your account?">
      <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.muted }}>
        This phone has {n(ask?.count ?? 0, 'expense')}
        {ask?.trips ? ` and ${n(ask.trips, 'trip')}` : ''}. Either way, a copy stays here for 30 days.
      </Text>
      <PillButton title="Add them" height={56} onPress={() => answer('add')} />
      <PillButton title="Use account only" variant="white" height={56} textStyle={{ fontSize: 16 }} onPress={() => answer('account')} />
    </Sheet>
  );
}
