import React from 'react';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget, type WidgetInfo } from 'react-native-android-widget';
import { CAT, ICON, type IconName } from '../lib/categories';
import { C, F } from '../theme';
import { billsModel, budgetModel, QUICK_AMOUNTS, quickModel, SMALL_VIEWS, todayModel, tripModel, weekModel, type WidgetInput } from './model';

/*
 * Widgets are drawn as a picture by Android, so these are plain functions: no hooks, no animation.
 * Every size is the design's, times `k`, so the artwork fits whatever cell size the launcher gives.
 */
type Hex = `#${string}`;
type Tap = { clickAction?: string; clickActionData?: Record<string, unknown>; accessibilityLabel?: string };
const FILL = { width: 'match_parent', height: 'match_parent' } as const;
const hex = (c: string) => c as Hex;

function T({ k, text, size = 12, font = F.bold, color = C.ink, spacing, align, width }: { k: number; text: string; size?: number; font?: string; color?: string; spacing?: number; align?: 'left' | 'right' | 'center'; width?: number }) {
  return (
    <TextWidget
      text={text}
      maxLines={1}
      truncate="END"
      // The layout is a fixed picture: bigger system text would be cut off instead of reflowing.
      allowFontScaling={false}
      style={{ fontSize: size * k, fontFamily: font, color: hex(color), ...(spacing ? { letterSpacing: spacing * k } : {}), ...(align ? { textAlign: align } : {}), ...(width ? { width: width * k } : {}) }}
    />
  );
}
const D = (p: Parameters<typeof T>[0]) => <T font={F.display} {...p} />;

function Glyph({ k, name, size, color = C.ink, stroke = 2.2 }: { k: number; name: IconName; size: number; color?: string; stroke?: number }) {
  return (
    <SvgWidget
      svg={`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="${ICON[name]}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
      style={{ width: size * k, height: size * k }}
    />
  );
}

const FACE = {
  worried: '<path d="M66 92 L88 100 M134 92 L112 100" stroke="#141414" stroke-width="7" stroke-linecap="round"/><path d="M86 140 Q93 133 100 140 Q107 147 114 140" fill="none" stroke="#141414" stroke-width="7" stroke-linecap="round"/>',
  neutral: '<path d="M86 138 H114" stroke="#141414" stroke-width="7" stroke-linecap="round"/>',
  happy: '<path d="M80 132 Q100 152 120 132" fill="none" stroke="#141414" stroke-width="7" stroke-linecap="round"/>',
};
function BittuStill({ k, mood, width }: { k: number; mood: keyof typeof FACE; width: number }) {
  return (
    <SvgWidget
      svg={`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="180" viewBox="0 0 200 180"><rect x="68" y="150" width="16" height="24" rx="8" fill="#141414"/><rect x="116" y="150" width="16" height="24" rx="8" fill="#141414"/><rect x="30" y="40" width="140" height="118" rx="34" fill="#FFD43B" stroke="#141414" stroke-width="8"/><path d="M30 78 Q30 40 64 40 H136 Q170 40 170 78 Z" fill="#F2B200" stroke="#141414" stroke-width="8" stroke-linejoin="round"/><circle cx="150" cy="78" r="10" fill="#FF5A36" stroke="#141414" stroke-width="6"/><ellipse cx="80" cy="112" rx="7" ry="9" fill="#141414"/><ellipse cx="120" cy="112" rx="7" ry="9" fill="#141414"/>${FACE[mood]}</svg>`}
      style={{ width: width * k, height: width * 0.9 * k }}
    />
  );
}

/** Rounded card with the 2px ink outline. */
function Card({ k, bg, pad, children, ...tap }: Tap & { k: number; bg: string; pad?: [number, number]; children: React.ReactNode }) {
  return (
    <FlexWidget
      {...tap}
      style={{ ...FILL, flexDirection: 'column', backgroundColor: hex(bg), borderRadius: 26 * k, borderWidth: 2, borderColor: C.ink, paddingVertical: (pad?.[0] ?? 0) * k, paddingHorizontal: (pad?.[1] ?? 0) * k }}
    >
      {children}
    </FlexWidget>
  );
}

function Pill({ k, text, h = 28, px = 12, size = 12, bg = C.white, fg = C.ink, border = true, wide, icon, ...tap }: Tap & { k: number; text: string; h?: number; px?: number; size?: number; bg?: string; fg?: string; border?: boolean; wide?: boolean; icon?: IconName }) {
  return (
    <FlexWidget
      {...tap}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: h * k, borderRadius: (h / 2) * k, backgroundColor: hex(bg), ...(wide ? { width: 'match_parent' } : { paddingHorizontal: px * k }), ...(border ? { borderWidth: 2, borderColor: C.ink } : {}) }}
    >
      <T k={k} text={text} size={size} color={fg} />
      {icon && <Glyph k={k} name={icon} size={12} color={fg} stroke={3} />}
    </FlexWidget>
  );
}

const Gap = ({ k, h = 0, w = 0 }: { k: number; h?: number; w?: number }) => <FlexWidget style={{ height: h * k, width: w * k }} />;
const Push = () => <FlexWidget style={{ flex: 1 }} />;

function Message({ k, title, mood, button, ...tap }: Tap & { k: number; title: string; mood: 'happy' | 'neutral'; button?: string }) {
  return (
    <FlexWidget style={{ flex: 1, width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
      <BittuStill k={k} mood={mood} width={74} />
      <Gap k={k} w={10} />
      <FlexWidget style={{ flexDirection: 'column' }}>
        <D k={k} text={title} size={20} />
        {button && <Gap k={k} h={4} />}
        {button && <Pill k={k} text={button} {...tap} />}
      </FlexWidget>
    </FlexWidget>
  );
}

// ---------- W1a Today ----------
function Today({ i, k }: { i: WidgetInput; k: number }) {
  const v = todayModel(i);
  const [line1, line2] = wrap(v.sub, 17);
  return (
    <OverlapWidget style={FILL}>
      <Card k={k} bg={v.bg} pad={[14, 14]} clickAction="SMALL_NEXT" accessibilityLabel={`${v.label} ${v.amount}, ${v.sub}. Tap for next view`}>
        <T k={k} text={v.label} />
        <D k={k} text={v.amount} size={30} spacing={-1} />
        <T k={k} text={line1} size={11} font={F.semibold} />
        {line2 && <T k={k} text={line2} size={11} font={F.semibold} />}
        <Push />
        <FlexWidget style={{ flexDirection: 'row', flexGap: 4 * k }}>
          {SMALL_VIEWS.map((x, n) => (
            <FlexWidget key={x} style={{ width: (n === v.index ? 14 : 6) * k, height: 6 * k, borderRadius: 3 * k, backgroundColor: n === v.index ? C.ink : 'rgba(20, 20, 20, 0.3)' }} />
          ))}
        </FlexWidget>
      </Card>
      <FlexWidget style={{ ...FILL, justifyContent: 'flex-end', alignItems: 'flex-end', paddingRight: 4 * k, paddingBottom: 2 * k }}>
        <BittuStill k={k} mood={v.mood} width={64} />
      </FlexWidget>
      <FlexWidget style={{ ...FILL, alignItems: 'flex-end' }}>
        {/* 48dp touch area around the 34dp button */}
        <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: 'kharcha://add' }} accessibilityLabel="Add expense in Kharcha" style={{ paddingTop: 10 * k, paddingRight: 10 * k, paddingLeft: 6 * k, paddingBottom: 6 * k }}>
          <FlexWidget style={{ width: 34 * k, height: 34 * k, borderRadius: 17 * k, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph k={k} name="plus" size={18} color={C.white} stroke={3} />
          </FlexWidget>
        </FlexWidget>
      </FlexWidget>
    </OverlapWidget>
  );
}

/** Two short lines, breaking at a space. */
function wrap(s: string, max: number): [string, string?] {
  if (s.length <= max) return [s];
  const cut = s.lastIndexOf(' ', max);
  return [s.slice(0, cut), s.slice(cut + 1)];
}

// ---------- W1b Budgets ----------
function Budgets({ i, k }: { i: WidgetInput; k: number }) {
  const v = budgetModel(i);
  const r = 45.5;
  const round = 2 * Math.PI * r; // the ring is a path from 12 o'clock: SVG renderers disagree on where a circle's dashes start
  return (
    <Card k={k} bg={C.white} clickAction="BUDGET_NEXT" accessibilityLabel={`${v.title}: ${v.amount} ${v.word}. Tap for next budget`}>
      <FlexWidget style={{ ...FILL, alignItems: 'center', justifyContent: 'center' }}>
        <T k={k} text={v.title} />
        <Gap k={k} h={6} />
        <OverlapWidget style={{ width: 104 * k, height: 104 * k }}>
          <SvgWidget
            svg={`<svg xmlns="http://www.w3.org/2000/svg" width="104" height="104" viewBox="0 0 104 104"><circle cx="52" cy="52" r="${r}" fill="none" stroke="#EFE8DC" stroke-width="13"/>${v.pct > 0 ? `<path d="M52 ${52 - r} A${r} ${r} 0 0 1 52 ${52 + r} A${r} ${r} 0 0 1 52 ${52 - r}" fill="none" stroke="${v.ring}" stroke-width="13" stroke-dasharray="${(round * v.pct) / 100} ${round}"/>` : ''}</svg>`}
            style={{ width: 104 * k, height: 104 * k }}
          />
          <FlexWidget style={{ width: 104 * k, height: 104 * k, alignItems: 'center', justifyContent: 'center' }}>
            <D k={k} text={v.amount} size={20} spacing={-0.6} color={v.over ? '#D8391A' : C.ink} />
            <T k={k} text={v.word} size={11} color={C.muted} />
          </FlexWidget>
        </OverlapWidget>
      </FlexWidget>
    </Card>
  );
}

// ---------- W2 Quick add ----------
function QuickAdd({ i, k }: { i: WidgetInput; k: number }) {
  const v = quickModel(i);
  if (v.logged)
    return (
      <Card k={k} bg={C.mint} pad={[14, 16]}>
        <FlexWidget style={{ ...FILL, flexDirection: 'row', alignItems: 'center' }}>
          <BittuStill k={k} mood="happy" width={84} />
          <Gap k={k} w={12} />
          <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
            <D k={k} text={`Logged ${v.logged.text}`} size={20} spacing={-0.6} />
            <T k={k} text={`Today is now ${v.today}`} size={13} font={F.semibold} />
            <Gap k={k} h={8} />
            <FlexWidget style={{ flexDirection: 'row', flexGap: 6 * k }}>
              <Pill k={k} text="Undo" h={32} px={14} size={13} clickAction="QUICK_UNDO" clickActionData={{ id: v.logged.id }} accessibilityLabel="Undo, delete this expense" />
              <Pill k={k} text="Add another" h={32} px={14} size={13} bg={C.ink} fg={C.white} border={false} clickAction="QUICK_AGAIN" />
            </FlexWidget>
          </FlexWidget>
        </FlexWidget>
      </Card>
    );
  const cat = (id: (typeof v.cats)[number]) => {
    const on = id === v.category;
    return (
      <FlexWidget
        key={id}
        clickAction="QUICK_CATEGORY"
        clickActionData={{ id }}
        accessibilityLabel={`${CAT[id].name}${on ? ', selected' : ''}`}
        style={{ width: 46 * k, height: 46 * k, borderRadius: 23 * k, backgroundColor: hex(CAT[id].tile), borderWidth: on ? 3 : 2, borderColor: on ? C.ink : 'rgba(20, 20, 20, 0.35)', alignItems: 'center', justifyContent: 'center' }}
      >
        <Glyph k={k} name={CAT[id].icon} size={20} />
      </FlexWidget>
    );
  };
  return (
    <Card k={k} bg={C.tomato} pad={[12, 14]}>
      <FlexWidget style={{ ...FILL, flexDirection: 'row', alignItems: 'center' }}>
        <FlexWidget style={{ flexDirection: 'column', flexGap: 8 * k }}>
          <FlexWidget style={{ flexDirection: 'row', flexGap: 6 * k }}>{v.cats.slice(0, 3).map(cat)}</FlexWidget>
          <FlexWidget style={{ flexDirection: 'row', flexGap: 6 * k }}>{v.cats.slice(3).map(cat)}</FlexWidget>
        </FlexWidget>
        <Gap k={k} w={12} />
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <T k={k} text={`${v.categoryName} · today ${v.today}`} />
          <D k={k} text={v.amountText} size={26} spacing={-0.8} />
          <Gap k={k} h={4} />
          <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', flexGap: 5 * k }}>
            {QUICK_AMOUNTS.map((a) => {
              const on = v.amount === a;
              return (
                <FlexWidget key={a} style={{ flex: 1 }}>
                  <Pill k={k} wide h={32} size={13} text={`₹${a}`} bg={on ? C.ink : C.white} fg={on ? C.white : C.ink} clickAction="QUICK_AMOUNT" clickActionData={{ value: a }} accessibilityLabel={`${a} rupees${on ? ', selected' : ''}`} />
                </FlexWidget>
              );
            })}
          </FlexWidget>
          <Gap k={k} h={8} />
          {v.amount ? (
            <Pill k={k} wide h={34} size={14} text="Log it" bg={C.ink} fg={C.white} border={false} clickAction="QUICK_LOG" accessibilityLabel={`Log ${v.amount} rupees for ${v.categoryName}`} />
          ) : (
            // Tomato showing through ink at 45%: the disabled look, and no tap.
            <Pill k={k} wide h={34} size={14} text="Log it" bg="#963B27" fg="#FFB5A3" border={false} accessibilityLabel="Log it, choose an amount first" />
          )}
        </FlexWidget>
      </FlexWidget>
    </Card>
  );
}

// ---------- W4 Week ----------
function Week({ i, k, tall }: { i: WidgetInput; k: number; tall: number }) {
  // Taller cells give the extra room to the chart.
  const chart = 86 + Math.max(0, tall - 358);
  const v = weekModel(i);
  const listRow = { width: 'match_parent', flexDirection: 'row', alignItems: 'center', height: 34 * k, paddingHorizontal: 10 * k, borderRadius: 12 * k, backgroundColor: C.white } as const;
  return (
    <Card k={k} bg={C.paper} pad={[14, 16]}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <T k={k} text="Last 7 days" color={C.muted} />
          <D k={k} text={v.total} size={30} spacing={-1} />
        </FlexWidget>
        <Pill k={k} text={v.average} px={10} bg={C.mint} />
      </FlexWidget>
      <Gap k={k} h={6} />
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', height: (chart + 22) * k, flexGap: 6 * k }}>
        {v.bars.map((b) => (
          <FlexWidget key={b.iso} clickAction="PICK_DAY" clickActionData={{ id: b.iso }} accessibilityLabel={`${b.label}${b.on ? ', selected' : ''}`} style={{ flex: 1, height: 'match_parent', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
            <FlexWidget style={{ width: 'match_parent', height: Math.max(6, b.share * chart) * k, borderRadius: Math.min(8, Math.max(3, (b.share * chart) / 2)) * k, backgroundColor: b.on ? C.tomato : b.empty ? '#EFE8DC' : '#E3D9C9' }} />
            <Gap k={k} h={3} />
            <T k={k} text={b.letter} size={11} color={b.on ? C.ink : '#6E665C'} />
          </FlexWidget>
        ))}
      </FlexWidget>
      <Gap k={k} h={10} />
      <FlexWidget style={{ width: 'match_parent', height: 2, backgroundColor: 'rgba(20, 20, 20, 0.08)' }} />
      <Gap k={k} h={8} />
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <T k={k} text={v.dayName} size={13} />
        {v.more > 0 && <T k={k} text={`  +${v.more} more`} color={C.muted} />}
        <Push />
        <D k={k} text={v.dayAmount} size={15} />
      </FlexWidget>
      <Gap k={k} h={8} />
      {v.rows.map((r) => (
        <FlexWidget key={r.id} style={{ width: 'match_parent', paddingBottom: 6 * k }}>
          <FlexWidget style={listRow}>
            <FlexWidget style={{ width: 10 * k, height: 10 * k, borderRadius: 5 * k, borderWidth: 2, borderColor: C.ink, backgroundColor: hex(r.color) }} />
            <Gap k={k} w={10} />
            <FlexWidget style={{ flex: 1 }}>
              <T k={k} text={r.name} size={13} font={F.semibold} />
            </FlexWidget>
            <D k={k} text={r.amount} size={14} />
          </FlexWidget>
        </FlexWidget>
      ))}
      {v.rows.length === 0 && (
        <FlexWidget style={listRow}>
          <T k={k} text="No spends. Bittu is proud." size={13} font={F.semibold} />
        </FlexWidget>
      )}
      {v.rows.length < 2 && <Gap k={k} h={v.rows.length ? 40 : 46} />}
    </Card>
  );
}

// ---------- W5 Trip ----------
function Trip({ i, k }: { i: WidgetInput; k: number }) {
  const v = tripModel(i);
  if (!v)
    return (
      <Card k={k} bg={C.sky} pad={[12, 14]}>
        <Message k={k} title="No trip on" mood="neutral" button="Start a trip" clickAction="OPEN_URI" clickActionData={{ uri: 'kharcha://trip/start' }} />
      </Card>
    );
  return (
    <Card k={k} bg={C.sky} pad={[12, 14]}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <FlexWidget style={{ flexDirection: 'column', flex: 1 }}>
          <T k={k} text={v.square ? v.name : `${v.name} · ${v.owing ? 'you owe' : "you're owed"}`} />
          <D k={k} text={v.total} size={22} spacing={-0.6} />
        </FlexWidget>
        <Pill k={k} text="Open" h={30} bg={C.ink} fg={C.white} border={false} icon="chevron" clickAction="OPEN_URI" clickActionData={{ uri: 'kharcha://trip' }} accessibilityLabel={`Open ${v.name}`} />
      </FlexWidget>
      {v.square ? (
        <Message k={k} title="All square!" mood="happy" button={v.canUndo ? 'Undo all' : undefined} clickAction="TRIP_UNDO_ALL" />
      ) : (
        <FlexWidget style={{ width: 'match_parent', flex: 1, flexDirection: 'row', alignItems: 'flex-end', flexGap: 6 * k }}>
          {v.rows.map((r) => {
            const fg = r.paid ? '#4A6A8A' : C.ink;
            const who = r.name.length > 9 ? r.name.slice(0, 8) + '…' : r.name;
            return (
              <FlexWidget key={r.key} style={{ flex: 1, flexDirection: 'column', alignItems: 'center' }}>
                <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <FlexWidget style={{ width: 24 * k, height: 24 * k, borderRadius: 12 * k, borderWidth: 2, borderColor: C.ink, backgroundColor: hex(r.color), alignItems: 'center', justifyContent: 'center' }}>
                    <T k={k} text={r.name.slice(0, 1).toUpperCase()} size={11} font={F.extrabold} />
                  </FlexWidget>
                  <Gap k={k} w={5} />
                  <T k={k} text={who} color={fg} />
                </FlexWidget>
                <D k={k} text={r.amount} size={16} color={fg} />
                <Gap k={k} h={2} />
                {r.paid ? (
                  <Pill k={k} text="Paid ✓" bg={C.mint} clickAction="TRIP_UNSETTLE" clickActionData={{ id: r.settlementId }} accessibilityLabel={`${r.name}, ${r.amount} paid. Tap to undo`} />
                ) : (
                  <Pill k={k} text={v.owing ? 'Paid' : 'Got it'} clickAction="TRIP_SETTLE" clickActionData={{ from: r.from, to: r.to, amount: r.value }} accessibilityLabel={v.owing ? `Mark ${r.amount} to ${r.name} as paid` : `Mark ${r.amount} from ${r.name} as received`} />
                )}
              </FlexWidget>
            );
          })}
        </FlexWidget>
      )}
    </Card>
  );
}

// ---------- W6 Bills ----------
function Bills({ i, k }: { i: WidgetInput; k: number }) {
  const v = billsModel(i);
  return (
    <Card k={k} bg={C.lilac} pad={[12, 14]}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <T k={k} text={v.head} />
        <Push />
        <D k={k} text={v.total} size={18} />
      </FlexWidget>
      <Gap k={k} h={4} />
      {v.allPaid ? (
        <Message k={k} title={v.allPaidText} mood="happy" button={v.undoIds.length ? 'Undo' : undefined} clickAction="BILLS_UNDO" clickActionData={{ ids: v.undoIds.join(',') }} />
      ) : (
        <FlexWidget style={{ width: 'match_parent', flex: 1, flexDirection: 'column', justifyContent: 'space-between' }}>
          {v.rows.map((r) => {
            const fg = r.paid ? '#6A5F94' : C.ink;
            return (
              <FlexWidget key={r.id} style={{ width: 'match_parent', height: 32 * k, flexDirection: 'row', alignItems: 'center' }}>
                <FlexWidget clickAction="BILL_PAID" clickActionData={{ id: r.id, paid: !r.paid }} accessibilityLabel={r.paid ? `${r.name} marked paid. Tap to undo` : `Mark ${r.name}, ${r.amount}, as paid`} style={{ width: 30 * k, height: 30 * k, borderRadius: 15 * k, borderWidth: 2, borderColor: C.ink, backgroundColor: r.paid ? C.mint : C.white, alignItems: 'center', justifyContent: 'center' }}>
                  {r.paid && <Glyph k={k} name="check" size={14} stroke={3.4} />}
                </FlexWidget>
                <Gap k={k} w={8} />
                <FlexWidget style={{ width: 6 * k, height: 22 * k, borderRadius: 3 * k, backgroundColor: hex(r.color) }} />
                <Gap k={k} w={8} />
                <FlexWidget style={{ flex: 1 }}>
                  <T k={k} text={r.name} size={13} font={F.semibold} color={fg} />
                </FlexWidget>
                <FlexWidget style={{ paddingHorizontal: 7 * k, paddingVertical: 2 * k, borderRadius: 9 * k, backgroundColor: 'rgba(255, 255, 255, 0.6)' }}>
                  <T k={k} text={r.when} size={11} />
                </FlexWidget>
                <D k={k} text={r.amount} size={14} color={fg} align="right" width={58} />
              </FlexWidget>
            );
          })}
        </FlexWidget>
      )}
    </Card>
  );
}

/** Before setup there is nothing to show, so any widget just opens the app. */
function NotReady({ k, small }: { k: number; small: boolean }) {
  return (
    <Card k={k} bg={C.sunflower} pad={[12, 14]} clickAction="OPEN_APP" accessibilityLabel="Open Kharcha to set it up">
      {small ? (
        <FlexWidget style={{ ...FILL, alignItems: 'center', justifyContent: 'center' }}>
          <BittuStill k={k} mood="happy" width={74} />
          <T k={k} text="Set up Kharcha" size={13} />
        </FlexWidget>
      ) : (
        <Message k={k} title="Set up Kharcha" mood="happy" />
      )}
    </Card>
  );
}

/** Widget name (app.json) → view and the design size it was drawn at. */
export const WIDGETS = {
  KharchaToday: { View: Today, w: 158, h: 158 },
  KharchaBudgets: { View: Budgets, w: 158, h: 158 },
  KharchaQuickAdd: { View: QuickAdd, w: 336, h: 158 },
  KharchaWeek: { View: Week, w: 336, h: 354 },
  KharchaTrip: { View: Trip, w: 336, h: 158 },
  KharchaBills: { View: Bills, w: 336, h: 158 },
} as const;
export type WidgetName = keyof typeof WIDGETS;

export function drawWidget(info: Pick<WidgetInfo, 'widgetName' | 'width' | 'height'>, input: WidgetInput & { onboarded: boolean }) {
  const { View, w, h } = WIDGETS[info.widgetName as WidgetName];
  const k = Math.max(0.6, Math.min(1.5, info.width / w, info.height / h));
  return input.onboarded ? <View i={input} k={k} tall={info.height / k} /> : <NotReady k={k} small={w === 158} />;
}
