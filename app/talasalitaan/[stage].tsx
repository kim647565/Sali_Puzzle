import { Redirect, router, useLocalSearchParams } from "expo-router";
import {VocabPractice} from "../../src/components/VocabPractice";
import { Text } from "react-native";
import { puzzle } from "../../src/components/PuzzleScreen";
import { Screen } from "../../src/components/Screen";
import { ScreenHeader } from "../../src/components/ScreenHeader";
import { ContextWords, DefinitionCrossword, Pronunciation, SynonymHunt } from "../../src/components/VocabularyActivities";
import { vocabularyStages } from "../../src/data/vocabularyActivities";
import { useAppStore } from "../../src/store";

const activities = [Pronunciation, DefinitionCrossword, SynonymHunt, ContextWords];

export default function VocabularyActivity() {
  const { stage: param,practice } = useLocalSearchParams<{ practice?:string;stage: string }>();
  const ready = useAppStore((state) => state.ready);
  const player = useAppStore((state) => state.player);
  const stage = Number(param);
  const info = vocabularyStages[stage - 1];
  const Activity = activities[stage - 1];

  if (!ready) return <Screen><Text>Binubuksan ang gawain…</Text></Screen>;
  if (!player) return <Redirect href="/login" />;
  if (!info || !Activity) return <Redirect href="/talasalitaan" />;

  function finish() {
    if (!useAppStore.getState().completeVocabularyStage(stage)) return;
    router.dismissTo("/talasalitaan");
  }

  return <Screen key={`${player.id}:${stage}`} background={puzzle.paper}>
    <ScreenHeader title={info.title} subtitle={practice==="yes"?"Mode ng Pagsasanay":info.detail}
      backLabel="Bumalik sa Talasalitaan" back={() => router.dismissTo(practice==="yes"?"/levels":"/talasalitaan")} />
    {practice==="yes"?<VocabPractice key={player.id+stage} owner={player.id} stage={stage} back={()=>router.dismissTo("/levels")}>{end=><Activity onComplete={end} completeLabel={stage===1?"Nabigkas Ko Na":"Tapusin ang Pagsasanay"}/>}</VocabPractice>:<Activity onComplete={finish} completeLabel={stage === 1 ? "Nabigkas Ko Na" : "Tapusin ang Laro"} />}
  </Screen>;
}
