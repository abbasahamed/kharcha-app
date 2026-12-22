import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { AmountInput, FormScreen } from '../components/Form';
import { Text } from '../components/Text';
import { Icon, PillButton } from '../components/ui';
import { limitsFor } from '../lib/budget';
import { CATEGORIES } from '../lib/categories';
import { cleanAmount, money, toAmount } from '../lib/format';
import { goBack } from '../lib/goBack';
import { useBudget } from '../lib/hooks';
import type { CategoryId } from '../lib/types';
import { useApp } from '../store';
import { C, F } from '../theme';

/** Change what each category may use in a month. Left alone, a limit follows the monthly budget. */
export default function Limits() {
  const { profile, state } = useBudget();
  const small = useWindowDimensions().width < 360;
  const custom = useApp((s) => s.limits);
  const put = useApp((s) => s.put);
  const remove = useApp((s) => s.remove);
  const auto = limitsFor(profile, []);
  const [text, setText] = useState<Partial<Record<CategoryId, string>>>(() => Object.fromEntries(custom.map((l) => [l.category, String(l.limit)])));
  const value = (id: CategoryId) => (text[id] ? toAmount(text[id]) : auto[id]);
  const total = CATEGORIES.reduce((a, c) => a + value(c.id), 0);
  const over = total - profile.monthlyBudget;

  const save = () => {
    for (const c of CATEGORIES) {
      const had = custom.find((l) => l.category === c.id);
      const t = text[c.id];
      if (!t) {
        if (had) remove('category_limits', [c.id]);
      } else if (had?.limit !== toAmount(t)) put('category_limits', { category: c.id, limit: toAmount(t) });
    }
    goBack();
  };

  return (
    <FormScreen
      bg={C.sky}
      title="Category limits"
      sub={`Bittu warns you when you cross one. Clear a box to let it follow your ${money(profile.monthlyBudget)} budget.`}
      footer={<PillButton title="Save limits" onPress={save} />}
    >
      <View style={{ borderRadius: 26, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, boxShadow: `6px 6px 0px ${C.ink}`, padding: 14, gap: 10 }}>
        {CATEGORIES.map((c) => {
          const spent = state.byCat[c.id] ?? 0;
          return (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: small ? 8 : 10 }}>
              <View style={{ width: small ? 40 : 44, height: small ? 40 : 44, borderRadius: 14, backgroundColor: c.tile, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={c.icon} size={20} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }} numberOfLines={1}>{c.name}</Text>
                <Text style={{ fontFamily: F.body, fontSize: 13, color: value(c.id) > 0 && spent > value(c.id) ? C.redText : C.muted }} numberOfLines={1} adjustsFontSizeToFit>{money(spent)} spent</Text>
              </View>
              <View style={{ width: small ? 112 : 132 }}>
                <AmountInput
                  value={text[c.id] ?? ''}
                  placeholder={String(auto[c.id])}
                  onChange={(t) => setText((x) => ({ ...x, [c.id]: cleanAmount(t) }))}
                  label={`${c.name} limit, normally ${auto[c.id]} rupees`}
                />
              </View>
            </View>
          );
        })}
      </View>
      <Text style={{ fontFamily: F.semibold, fontSize: 14, lineHeight: 20, color: C.ink }} accessibilityLiveRegion="polite">
        {over > 0 ? `Together that’s ${money(total)}, which is ${money(over)} more than your budget.` : `Together that’s ${money(total)} of your ${money(profile.monthlyBudget)} budget.`} 0 means no limit.
      </Text>
    </FormScreen>
  );
}
