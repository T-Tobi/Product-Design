import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { people, shifts as seed } from './data';

const c = { plum: '#381932', violet: '#59447f', bg: '#eeedf1', white: '#ffffff', line: '#cfc9d8', soft: '#f1ecf8' };

const gap = (s) => s.places - s.who.length;
const noMed = (s, ids) => s.med && ids.length > 0 && !ids.some((i) => people[i].med);
const blocked = (s, id) => {
  if (!s.driver && people[id].driver) return 'Volunteer drivers only take vet trips.';
  if (s.driver && !people[id].driver) return 'Only volunteer drivers can take vet trips.';
  if (noMed(s, [...s.who, id])) return 'This shift includes medication. A trained volunteer must sign up first.';
  return null;
};
const status = (s) => (gap(s) > 0 ? `Needs ${gap(s)}` : 'Full') + (noMed(s, s.who) ? ' · needs medication-trained' : '');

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
  const list = shifts.filter((x) => filter === 'All' || (filter === 'Open' ? gap(x) > 0 : x.who.includes(me)));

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
            <Btn label="Yes, cancel" onPress={() => { update(s.id, (w) => w.filter((i) => i !== me)); setAsking(false); }} />
            <Btn kind="plain" label="Keep my shift" onPress={() => setAsking(false)} />
          </>
        )}
        {!mine && gap(s) > 0 && (why ? <Text style={st.warn}>{why}</Text>
          : <Btn label="Take shift" onPress={() => update(s.id, (w) => [...w, me])} />)}
      </>
    );
  } else if (gaps && people[me].coord) {
    const empty = shifts.filter((x) => gap(x) > 0 || noMed(x, x.who));
    body = (
      <>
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
  btnText: { ...bold, color: c.white, fontSize: 16 },
  ink: { color: c.plum },
  card: { backgroundColor: c.white, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, gap: 4 },
  open: { borderColor: c.violet, borderWidth: 2, backgroundColor: c.soft },
  h1: { ...display, fontSize: 28 },
  h2: { ...display, fontSize: 19 },
  meta: { ...body400, fontSize: 16, color: c.violet },
  text: { ...body400, fontSize: 17 },
  warn: { ...bold, fontSize: 16, backgroundColor: '#e3d9f2', padding: 12, borderRadius: 14 },
});
