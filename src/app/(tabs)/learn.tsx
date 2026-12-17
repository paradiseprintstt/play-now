import { PracticeCard } from '@/components/PracticeCard';
// Learn: a lesson roadmap. Finished lessons turn gold, the next one is highlighted,
// and Moro cheers people along. Any lesson can be opened at any time.
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Screen, T, tap } from '@/components/ui';
import { Moro, MoroSays } from '@/components/Moro';
import { LESSONS, gameLessons, type Lesson } from '@/components/Lessons';
import { gameOf } from '@/games/config';
import { useStore } from '@/lib/store';
import { fonts, useColors } from '@/lib/theme';

const OFFSETS = [0, -70, -105, -70, 0, 70, 105, 70]; // the path's zigzag

/** The lesson path. Play Whe uses its own lessons; every other game gets lessons built from its rules. */
export function LearnRoadmap({ lessons: LESSONS, unit, title = 'Learn to play' }: { lessons: Lesson[]; unit: string; title?: string }) {
  const c = useColors();
  const done = useStore((s) => s.lessonsDone);
  const nextIdx = LESSONS.findIndex((l) => !done.includes(l.id));
  const finished = LESSONS.filter((l) => done.includes(l.id)).length;
  const open = (id: string, route?: string) => { tap(); router.push((route ?? `/lesson/${id}`) as never); };

  return (
    <Screen>
      <View style={{ gap: 2, marginTop: 6 }}>
        <T mute bold size={13}>New to NLCB games?</T>
        <Text style={{ color: c.ink, fontFamily: fonts.display, fontSize: 30, letterSpacing: -0.8 }}>{title}</Text>
      </View>

      <View style={{ backgroundColor: c.blue, borderRadius: 20, padding: 16, gap: 10, borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.2)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.6 }}>UNIT 1</Text>
            <Text style={{ color: '#fff', fontFamily: fonts.display, fontSize: 21 }}>{unit}</Text>
          </View>
          <View style={{ borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10 }}>
            <Text style={{ color: '#fff', fontFamily: fonts.bodyBold, fontSize: 13 }}>{finished} of {LESSONS.length}</Text>
          </View>
        </View>
        <View style={{ height: 10, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' }}>
          <View style={{ width: `${(finished / LESSONS.length) * 100}%`, height: '100%', borderRadius: 99, backgroundColor: c.yellow }} />
        </View>
      </View>

      <MoroSays pose={nextIdx < 0 ? 'cheer' : nextIdx === 0 ? 'wave' : 'point'} motion={nextIdx < 0 ? 'cheer' : 'idle'} size={96}>
        {nextIdx < 0 ? 'You finished every lesson! Open any of them again whenever you like.'
          : nextIdx === 0 ? 'Start here! The first lesson takes about a minute.'
          : `Nice work! Next up: ${LESSONS[nextIdx].title}.`}
      </MoroSays>

      {unit === 'Play Whe basics' && <PracticeCard />}

      <View style={{ alignItems: 'center', gap: 18, paddingVertical: 10 }}>
        {LESSONS.map((l, i) => {
          const isDone = done.includes(l.id), isNext = i === nextIdx;
          const size = isNext ? 78 : 70;
          return (
            <View key={l.id} style={{ alignItems: 'center', gap: 6, transform: [{ translateX: OFFSETS[i % OFFSETS.length] }] }}>
              {isNext && (
                <View style={{ backgroundColor: c.card, borderRadius: 12, borderWidth: 2, borderColor: c.line, paddingVertical: 4, paddingHorizontal: 12, marginBottom: 2 }}>
                  <Text style={{ color: c.blue2, fontFamily: fonts.display, fontSize: 13 }}>{i === 0 ? 'START' : 'NEXT'}</Text>
                </View>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={`${l.title}${isDone ? ', finished' : isNext ? ', next lesson' : ''}`} onPress={() => open(l.id, l.route)}
                style={({ pressed }) => ({
                  width: size, height: size - 6, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: isDone ? c.yellow : isNext ? c.blue : c.card,
                  borderWidth: isDone || isNext ? 0 : 2, borderColor: c.line,
                  borderBottomWidth: pressed ? 2 : 6, borderBottomColor: isDone ? '#C99A0E' : isNext ? '#0A2E6E' : c.line,
                  transform: [{ translateY: pressed ? 4 : 0 }],
                })}>
                <Ionicons name={isDone ? 'checkmark' : l.icon} size={isDone ? 34 : 28} color={isDone ? c.onYellow : isNext ? '#fff' : c.blue2} />
              </Pressable>
              <Text style={{ color: c.ink, fontFamily: fonts.bodyBold, fontSize: 13, textAlign: 'center', maxWidth: 150 }}>{l.title}</Text>
            </View>
          );
        })}
        <View style={{ alignItems: 'center', gap: 4, marginTop: 6 }}>
          <Moro pose={nextIdx < 0 ? 'cheer' : 'shell'} size={nextIdx < 0 ? 110 : 60} motion={nextIdx < 0 ? 'cheer' : 'wiggle'} />
          <T mute size={12.5}>{nextIdx < 0 ? 'Unit complete!' : 'More lessons coming soon'}</T>
        </View>
      </View>
    </Screen>
  );
}

// Play Whe has the full screen; the other NLCB games get their own version of it.
export default function LearnSwitch() {
  const game = useStore((s) => s.game);
  if (game === 'playwhe') return <LearnRoadmap lessons={LESSONS} unit="Play Whe basics" />;
  const g = gameOf(game);
  return <LearnRoadmap lessons={gameLessons(g)} unit={`${g.name} basics`} title={`Learn ${g.name}`} />;
}
