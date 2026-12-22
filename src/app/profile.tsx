import { router } from 'expo-router';
import React from 'react';
import { Platform, View } from 'react-native';
import { AccountPanel } from '../components/AccountPanel';
import { InstallSteps, needsInstall } from '../components/InstallSteps';
import { Squish } from '../components/Motion';
import { Screen } from '../components/Screen';
import { Text } from '../components/Text';
import { Avatar, CircleButton, Icon, PillButton, Toggle } from '../components/ui';
import { CAT, type IconName } from '../lib/categories';
import { exportSpending } from '../lib/exportData';
import { ageFrom, fromISO, money, moneyA11y, MONTH } from '../lib/format';
import { goBack } from '../lib/goBack';
import { useApp } from '../store';
import { C, display, F } from '../theme';

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 26, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, boxShadow: `6px 6px 0px ${C.ink}`, padding: 18, gap: 12 }}>
      {title && (
        <Text style={display(22, { lineHeight: 26 })} accessibilityRole="header">
          {title}
        </Text>
      )}
      {children}
    </View>
  );
}

function Tile({ label, value, bg, a11y }: { label: string; value: string; bg: string; a11y?: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${a11y ?? value}`} style={{ flex: 1, borderRadius: 18, borderWidth: 2, borderColor: C.ink, backgroundColor: bg, paddingVertical: 10, paddingHorizontal: 12, gap: 2 }}>
      <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
      <Text style={display(22, { lineHeight: 28 })} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

function Go({ icon, bg, title, sub, onPress }: { icon: IconName; bg: string; title: string; sub: string; onPress: () => void }) {
  return (
    <Squish onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} style={{ minHeight: 60, borderRadius: 18, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, paddingVertical: 8, paddingLeft: 8, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 42, height: 42, borderRadius: 12, borderWidth: 2, borderColor: C.ink, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} stroke={2.2} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 15, color: C.ink }}>{title}</Text>
        <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>{sub}</Text>
      </View>
      <Icon name="chevron" size={16} stroke={2.6} />
    </Squish>
  );
}

const PAYDAY = { '1': '1st', '5': '5th', '10': '10th', varies: 'Varies' } as const;

export default function Profile() {
  const profile = useApp((s) => s.profile);
  const hide = useApp((s) => s.hideAmounts);
  const setHide = useApp((s) => s.setHideAmounts);
  const name = profile?.name || 'Friend';
  const born = profile?.dob ? fromISO(profile.dob) : null;
  const web = Platform.OS === 'web';

  return (
    <Screen bg={C.lilac} scroll padBottom={32} gap={18}>
      <CircleButton icon="back" label="Back" onPress={() => goBack()} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1 }} accessible accessibilityRole="header" accessibilityLabel={`Hey, ${name}`}>
          <Text style={display(48)}>Hey,</Text>
          <Text style={[display(48), { marginTop: -8 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {name}.
          </Text>
        </View>
        <Avatar name={name} color={profile?.avatarColor ?? C.pink} photoUri={profile?.photoUri} size={104} border={3} fontSize={48} style={{ boxShadow: `5px 5px 0px ${C.ink}` }} />
      </View>

      <Card title="Your details">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tile label="Monthly budget" value={money(profile?.monthlyBudget ?? 0)} a11y={moneyA11y(profile?.monthlyBudget ?? 0)} bg={C.sunflower} />
          <Tile label="Resets on" value={PAYDAY[profile?.payday ?? '1']} bg={C.mint} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tile label="Birthday" value={born ? `${born.getDate()} ${MONTH[born.getMonth()]} ${born.getFullYear()}` : 'Not added'} bg={C.pink} />
          {profile?.dob && <Tile label="Age" value={String(ageFrom(profile.dob))} bg={C.sky} />}
        </View>
        {!!profile?.watchedCategories.length && (
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }}>Watching</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {profile.watchedCategories.map((id) => (
                <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingLeft: 10, paddingRight: 12, borderRadius: 18, borderWidth: 2, borderColor: C.ink, backgroundColor: CAT[id].tile }}>
                  <Icon name={CAT[id].icon} size={16} stroke={2.2} />
                  <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.ink }}>{CAT[id].name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        <PillButton title="Edit my details" iconRight="arrow" height={56} onPress={() => router.push('/setup')} />
      </Card>

      <Card title="Your money">
        <Go icon="search" bg={C.sunflower} title="All spending" sub="Search and past months" onPress={() => router.push('/spending')} />
        <Go icon="gauge" bg={C.sky} title="Category limits" sub="What each one may use" onPress={() => router.push('/limits')} />
        <Go icon="piggy" bg={C.mint} title="Income & savings" sub="Money in, and your goals" onPress={() => router.push('/savings')} />
        <Go icon="refresh" bg={C.apricot} title="Repeating" sub="What logs itself" onPress={() => router.push('/repeats')} />
        <Go icon="download" bg={C.pink} title="Export" sub="A file for Excel or Sheets" onPress={exportSpending} />
      </Card>

      <Card title="Backup">
        <AccountPanel />
      </Card>

      {web ? (
        needsInstall() && (
          <Card title="Get the app">
            <InstallSteps />
          </Card>
        )
      ) : (
        <Card title="Widgets">
          <Toggle value={hide} onChange={setHide} label="Hide amounts in widgets">
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 16, color: C.ink }}>Hide amounts</Text>
              <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted }}>Home-screen widgets show ₹••• instead of figures.</Text>
            </View>
          </Toggle>
        </Card>
      )}
    </Screen>
  );
}
