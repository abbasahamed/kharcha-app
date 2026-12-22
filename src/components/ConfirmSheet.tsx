import React, { useState } from 'react';
import { C, F } from '../theme';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { PillButton } from './ui';

/** "Are you sure?" for anything that removes something. Shows a problem instead of closing if it fails. */
export function ConfirmSheet({ open, onClose, title, text, yes, no = 'Keep it', onYes }: { open: boolean; onClose: () => void; title: string; text: string; yes: string; no?: string; onYes: () => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const close = () => {
    setProblem('');
    onClose();
  };
  const go = async () => {
    setBusy(true);
    setProblem('');
    try {
      await onYes();
    } catch (e) {
      setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open={open} onClose={close} title={title}>
      <Text style={{ fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.muted }}>{text}</Text>
      {!!problem && (
        <Text accessibilityRole="alert" style={{ fontFamily: F.semibold, fontSize: 14, lineHeight: 20, color: C.redText }}>
          {problem}
        </Text>
      )}
      <PillButton title={yes} variant="tomato" height={56} busy={busy} onPress={go} />
      <PillButton title={no} variant="white" height={56} textStyle={{ fontSize: 16 }} onPress={close} />
    </Sheet>
  );
}
