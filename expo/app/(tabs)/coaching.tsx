// Coaching and video: the way in to video analysis, highlights, progress tracking and coaching.
// These features run on the SHIFTUP website, so each row opens that page inside the app
// (see web.tsx), already signed in.
// Phase 10B: presentation only. The rows, their order, their destinations and the wording are unchanged.

import { Fragment } from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/theme';
import { BackBar } from '../../components/BackBar';
import { Row, RowList, SectionLabel, WsPage } from '../../components/workspaces/Kit';

type RowDef = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  detail: string;
  /** A page on the website, or a screen in the app */
  path?: string;
  screen?: '/(tabs)/coaches' | '/academy' | '/development' | '/my-progress' | '/player-report' | '/analyse';
  camera?: boolean;
};

const SECTIONS: { heading: string; rows: RowDef[] }[] = [
  {
    heading: 'Video analysis',
    rows: [
      { icon: 'videocam', title: 'Analyse my technique', detail: 'Film your batting or bowling live, or upload a clip. Get a score out of 100 with tips for each part of your action.', screen: '/analyse' },
      { icon: 'film', title: 'My highlights', detail: 'The best three clips from your latest session.', path: '/highlights' },
      { icon: 'albums', title: 'All sessions', detail: 'Every session you have filmed, newest first.', path: '/highlights/sessions' },
    ],
  },
  {
    heading: 'My development',
    rows: [
      { icon: 'trending-up', title: 'Development', detail: 'Where each mark is heading over your next 5 sessions.', screen: '/development' },
      { icon: 'time', title: 'My Progress', detail: 'Your technique marks over time.', screen: '/my-progress' },
      { icon: 'document-text', title: 'Player Report', detail: 'A note on your last 10 matches: strengths, focus, and a target.', screen: '/player-report' },
      { icon: 'school', title: 'Academy lessons', detail: 'Short lessons and a weekly practice plan.', screen: '/academy' },
    ],
  },
  {
    heading: 'Coaching',
    rows: [
      { icon: 'calendar', title: 'Book coaching', detail: 'One-to-one and group sessions at your club. Coaches manage their sessions here too.', path: '/coaching' },
      { icon: 'people', title: 'Find a coach', detail: 'Browse coaches, levels and rates.', screen: '/(tabs)/coaches' },
      { icon: 'ribbon', title: 'Courses and qualifications', detail: 'ECB courses and the qualifications you hold.', path: '/qualifications' },
    ],
  },
];

export default function CoachingScreen() {
  const router = useRouter();

  const open = (row: RowDef) => {
    if (row.screen) router.push(row.screen);
    else if (row.path) router.push({ pathname: '/web', params: { path: row.path, title: row.title, camera: row.camera ? '1' : '0' } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <BackBar />
      <WsPage title="Coaching" intro="Film your technique, follow your progress and find a coach." edges={['bottom']}>
        {SECTIONS.map((section) => (
          <Fragment key={section.heading}>
            <SectionLabel>{section.heading}</SectionLabel>
            <RowList>
              {section.rows.map((row, i) => (
                <Row
                  key={row.title} title={row.title} sub={row.detail} last={i === section.rows.length - 1} onPress={() => open(row)}
                  leading={<Ionicons name={row.icon} size={22} color={colors.brandPrimary} style={{ width: 28, textAlign: 'center' }} />}
                  trailing={<Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
                />
              ))}
            </RowList>
          </Fragment>
        ))}
        <Text style={{ fontSize: 13, lineHeight: 19, color: colors.textMuted, textAlign: 'center' }}>
          Technique clips stay on this phone. Net Lab saves each delivery in your private library.
        </Text>
      </WsPage>
    </SafeAreaView>
  );
}
