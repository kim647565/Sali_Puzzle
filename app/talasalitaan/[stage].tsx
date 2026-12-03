import { Redirect, router, useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { puzzle } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { ScreenHeader } from "../../src/components/ScreenHeader";
import { ContextWords, DefinitionCrossword, Pronunciation, SynonymHunt } from "../../src/components/VocabularyActivities";
import { vocabularyStages } from "../../src/data/vocabularyActivities";
import { useAppStore } from "../../src/store";

const activities = [Pronunciation, DefinitionCrossword, SynonymHunt, ContextWords];

export default function VocabularyActivity() {
  const { stage: param } = useLocalSearchParams<{ stage: string }>();
  const ready = useAppStore((state) => state.ready);
  const player = useAppStore((state) => state.player);
  const completed = useAppStore((state) => state.vocabularyProgress);
  const stage = Number(param);
  const info = vocabularyStages[stage - 1];
  const Activity = activities[stage - 1];
  const last = stage === activities.length;

  if (!ready) return <Screen><Text>Binubuksan ang gawain…</Text></Screen>;
  if (!player) return <Redirect href="/login" />;
  if (!info || !Activity || stage > completed + 1) return <Redirect href="/talasalitaan" />;

  function finish() {
    if (!useAppStore.getState().completeVocabularyStage(stage)) return;
    if (last) router.dismissTo("/talasalitaan");
    else router.replace(`/talasalitaan/${stage + 1}`);
  }

  return <Screen key={`${player.id}:${stage}`} background={puzzle.paper}>
    <ScreenHeader title={info.title} subtitle={`Gawain ${stage} sa ${activities.length}`}
      backLabel="Bumalik sa Talasalitaan" back={() => router.dismissTo("/talasalitaan")} />
    <Activity onComplete={finish} completeLabel={last ? "Tapusin ang mga Gawain" : stage === 1 ? "Nabigkas Ko Na · Susunod na Gawain" : "Susunod na Gawain"} />
  </Screen>;
}
