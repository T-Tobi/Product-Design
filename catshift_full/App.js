import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { people, shifts as seed } from './data';

// Demo value: 30 seconds stands in for the real waiting time.
const WAIT_MS = 30000;

const c = { plum: '#381932', violet: '#59447f', bg: '#ffffff', white: '#ffffff', line: '#8d83a0', soft: '#f7f2ff' };

const gap = (s) => s.places - s.who.length;
const noMed = (s, ids) => s.med && ids.length > 0 && !ids.some((i) => people[i].med);
const blocked = (s, id) => {
  if (!s.driver && people[id].driver) return 'Volunteer drivers only take vet trips.';
  if (s.driver && !people[id].driver) return 'Only volunteer drivers can take vet trips.';
  if (noMed(s, [...s.who, id])) return 'This shift includes medication. A trained volunteer must sign up first.';
  return null;
};
const canCover = (s, id) => !s.who.includes(id) && !people[id].coord && !blocked({ ...s, who: s.who.filter((i) => i !== s.swap.from) }, id);
const swapped = (s) => ({ ...s, who: s.who.map((i) => (i === s.swap.from ? s.swap.to : i)), swap: null });
const status = (s) => (s.swap ? (s.swap.to ? 'Waiting for approval · ' : 'Cover wanted · ') : '') + (gap(s) > 0 ? `Needs ${gap(s)}` : 'Full') + (noMed(s, s.who) ? ' · needs medication-trained' : '');

function Btn({ label, onPress, kind = 'main', on }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[st.btn, kind === 'plain' && st.plain, on && st.on]}>
      {kind === 'main' && <LinearGradient colors={[c.plum, c.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
      <Text style={[st.btnText, kind === 'plain' && !on && st.ink]}>{label}</Text>
    </Pressable>
  );
}
function Card({ s, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[st.card, (gap(s) > 0 || noMed(s, s.who)) && st.open]}>
      <Text style={st.meta}>{s.day} · {s.time}</Text>
      <Text style={st.h2}>{s.title}</Text>
      <Text style={st.text}>{status(s)}</Text>
    </Pressable>
  );
}

export default function App() {
  const [fontsReady, fontError] = useFonts({ Fraunces_600SemiBold, Geist_400Regular, Geist_600SemiBold });
  const [shifts, setShifts] = useState(seed);
  const [me, setMe] = useState('aino');
  const [filter, setFilter] = useState('All');
  const [openId, setOpenId] = useState(null);
  const [gaps, setGaps] = useState(false);
  const [asking, setAsking] = useState(false);
  const s = shifts.find((x) => x.id === openId);
  const update = (id, fn) => setShifts((all) => all.map((x) => (x.id === id ? { ...x, who: fn(x.who) } : x)));
  const patch = (id, change) => setShifts((all) => all.map((x) => (x.id === id ? { ...x, ...change } : x)));

  useEffect(() => {
    const timer = setInterval(() => setShifts((all) => all.map((x) =>
      (x.swap?.to && people[x.swap.to].med && Date.now() - x.swap.at >= WAIT_MS ? swapped(x) : x))), 1000);
    return () => clearInterval(timer);
  }, []);
  const list = shifts.filter((x) => filter === 'All' || (filter === 'Open' ? gap(x) > 0 || (x.swap && !x.swap.to) : x.who.includes(me)));

  let body;
  if (s) {
    const mine = s.who.includes(me);
    const why = blocked(s, me);
    body = (
      <>
        <Btn kind="plain" label="‹ Back" onPress={() => { setOpenId(null); setAsking(false); }} />
        <Text style={st.h1}>{s.title}</Text>
        <Text style={st.text}>{s.day} · {s.time} · {status(s)}</Text>
        {s.notes.map((n) => <Text key={n} style={st.warn}>⚠ {n}</Text>)}
        {s.vet && Object.entries(s.vet).map(([k, v]) => <Text key={k} style={st.text}>{k}: {v}</Text>)}
        <Text style={st.h2}>Signed up</Text>
        <Text style={st.text}>{s.who.map((i) => people[i].name).join(', ') || 'Nobody yet'}</Text>
        {mine && !asking && <Btn label="Cancel my shift" onPress={() => setAsking(true)} />}
        {mine && asking && (
          <>
            <Text style={st.warn}>Cancel {s.day}, {s.time}? Your place becomes open.</Text>
            <Btn label="Yes, cancel" onPress={() => { update(s.id, (w) => w.filter((i) => i !== me)); if (s.swap?.from === me) patch(s.id, { swap: null }); setAsking(false); }} />
            <Btn kind="plain" label="Keep my shift" onPress={() => setAsking(false)} />
          </>
        )}
        {mine && !s.swap && <Btn kind="plain" label="Running late: offer my shift" onPress={() => patch(s.id, { swap: { from: me } })} />}
        {s.swap && <Text style={st.warn}>{people[s.swap.from].name} is running late. {s.swap.to ? `${people[s.swap.to].name} accepted; waiting for the coordinator.` : 'Looking for cover.'} {people[s.swap.from].name} stays responsible until approved.</Text>}
        {s.swap && !s.swap.to && canCover(s, me) && <Btn label="Accept this shift" onPress={() => patch(s.id, { swap: { ...s.swap, to: me, at: Date.now() } })} />}
        {!mine && gap(s) > 0 && (why ? <Text style={st.warn}>{why}</Text>
          : <Btn label="Take shift" onPress={() => update(s.id, (w) => [...w, me])} />)}
      </>
    );
  } else if (gaps && people[me].coord) {
    const empty = shifts.filter((x) => gap(x) > 0 || noMed(x, x.who));
    body = (
      <>
        {shifts.filter((x) => x.swap?.to).map((x) => (
          <View key={x.id} style={[st.card, st.open]}>
            <Text style={st.h2}>Transfer: {x.day} · {x.title}</Text>
            <Text style={st.text}>{people[x.swap.from].name} → {people[x.swap.to].name}</Text>
            <Btn label="Approve" onPress={() => patch(x.id, swapped(x))} />
            <Btn kind="plain" label="Decline" onPress={() => patch(x.id, { swap: null })} />
          </View>
        ))}
        <Text style={st.h1}>Gaps this week: {empty.length}</Text>
        {empty.map((x) => (
          <View key={x.id} style={[st.card, st.open]}>
            <Text style={st.h2}>{x.day} · {x.title}</Text>
            <Text style={st.text}>{status(x)}</Text>
            <View style={st.row}>
              {gap(x) > 0 && Object.keys(people).filter((i) => !people[i].coord && !x.who.includes(i) && !blocked(x, i)).map((i) => (
                <Btn key={i} kind="plain" label={`Add ${people[i].name}`} onPress={() => update(x.id, (w) => [...w, i])} />
              ))}
            </View>
          </View>
        ))}
      </>
    );
  } else {
    body = (
      <>
        {shifts.filter((x) => x.swap && (people[me].coord || (!x.swap.to && canCover(x, me)))).map((x) => {
          const name = people[x.swap.from].name;
          const approve = people[me].coord && x.swap.to;
          return (
            <Pressable key={x.id} accessibilityRole="button" style={st.banner} onPress={() => (approve ? setGaps(true) : setOpenId(x.id))}>
              <Text style={st.bannerText}>
                {approve ? `${name}’s shift transfer is waiting. Tap here to approve.` : `${name}’s shift is now available. Tap here for details.`}
              </Text>
              <Text style={st.text}>{x.day} · {x.time} · {x.title}</Text>
            </Pressable>
          );
        })}
        <Text style={st.h1}>Shifts</Text>
        <View style={st.row}>
          {['All', 'Open', 'Mine'].map((f) => <Btn key={f} kind="plain" label={f} on={filter === f} onPress={() => setFilter(f)} />)}
        </View>
        {list.map((x) => <Card key={x.id} s={x} onPress={() => setOpenId(x.id)} />)}
        {!list.length && <Text style={st.text}>No shifts here yet. Choose “Open” to find one.</Text>}
      </>
    );
  }

  if (!fontsReady && !fontError) return null;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={st.screen}>
        <View style={[st.row, st.pad]}>
          {Object.entries(people).map(([id, p]) => (
            <Btn key={id} kind="plain" label={p.role} on={me === id} onPress={() => { setMe(id); setOpenId(null); setGaps(false); setAsking(false); }} />
          ))}
        </View>
        <ScrollView contentContainerStyle={st.pad}>{body}</ScrollView>
        {people[me].coord && (
          <View style={[st.row, st.pad]}>
            <Btn kind="plain" label="Shift list" on={!gaps} onPress={() => { setGaps(false); setOpenId(null); setAsking(false); }} />
            <Btn kind="plain" label="Gaps" on={gaps} onPress={() => { setGaps(true); setOpenId(null); setAsking(false); }} />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const body400 = { fontFamily: 'Geist_400Regular', color: c.plum };
const bold = { fontFamily: 'Geist_600SemiBold', color: c.plum };
const display = { fontFamily: 'Fraunces_600SemiBold', color: c.plum };
const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { padding: 12, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { minHeight: 48, paddingHorizontal: 18, justifyContent: 'center', alignItems: 'center', borderRadius: 24, overflow: 'hidden', backgroundColor: c.plum },
  plain: { backgroundColor: c.white, borderWidth: 1, borderColor: c.line },
  on: { backgroundColor: c.plum, borderColor: c.plum },
  btnText: { ...bold, color: c.white, fontSize: 18 },
  ink: { color: c.plum },
  card: { backgroundColor: c.white, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 4 },
  open: { borderColor: c.violet, borderWidth: 2, backgroundColor: c.soft },
  h1: { ...display, fontSize: 28 },
  h2: { ...display, fontSize: 21 },
  meta: { ...body400, fontSize: 18, color: c.violet },
  text: { ...body400, fontSize: 19 },
  banner: { backgroundColor: '#ffe169', borderColor: c.plum, borderWidth: 2, borderRadius: 18, padding: 14, gap: 4 },
  bannerText: { ...bold, fontSize: 20 },
  warn: { ...bold, fontSize: 18, backgroundColor: '#fff3bf', padding: 12, borderRadius: 14 },
});
