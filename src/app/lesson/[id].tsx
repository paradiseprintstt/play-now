// One Learn lesson: Moro introduces it, then the lesson content, then "Finish lesson".
import { useLocalSearchParams, router } from 'expo-router';
import { View } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { Button, Card, T } from '@/components/ui';
import { MoroSays } from '@/components/Moro';
import { allLessons } from '@/components/Lessons';
import { actions, useStore } from '@/lib/store';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = allLessons().find((l) => l.id === id);
  const done = useStore((s) => s.lessonsDone);
  if (!lesson || !lesson.Body) return <Sheet title="Lesson"><T>Lesson not found.</T></Sheet>;
  const Body = lesson.Body;
  const finish = () => { actions.finishLesson(lesson.id); if (router.canGoBack()) router.back(); else router.replace('/learn'); };
  return (
    <Sheet title={lesson.title} footer={<View style={{ flexDirection: 'row' }}><Button icon="checkmark" label={done.includes(lesson.id) ? 'Done' : 'Finish lesson'} onPress={finish} /></View>}>
      <MoroSays pose={lesson.pose} motion={lesson.pose === 'cheer' ? 'cheer' : 'idle'}>{lesson.intro}</MoroSays>
      <Card><View style={{ gap: 10 }}><Body /></View></Card>
    </Sheet>
  );
}
