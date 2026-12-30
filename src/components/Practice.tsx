import { router } from "expo-router";
import { Text } from "react-native";
import { getLevel, isLevelUnlocked, levels } from "../data/levels";
import { vocabularyStages } from "../data/vocabularyActivities";
import { answers, loadAttempts } from "../database";
import { clueId } from "../engines/crossword";
import type { AnswerLog } from "../engines/round";
import { useAppStore } from "../store";
import { Panel } from "./Account";
import { PuzzleButton as Button, puzzleText as t } from "./PuzzleScreen";

export function practice(level: string, kind: "hunt" | "cross") {
  if (useAppStore.getState().startRound(level, kind))
    router.push(kind === "hunt" ? `/word-hunt/${level}` : `/crossword/${level}`);
}
export function Review({ id, levelId, logs }: { id: string; levelId: string; logs?: AnswerLog[] }) {
  const player = useAppStore((s) => s.player);
  if (!player) return null;
  return (
    <Panel close="Bumalik sa Resulta" label="Balikan ang mga Maling Sagot">
      <Mistakes levelId={levelId} entries={logs ?? answers(player.id, id)} />
    </Panel>
  );
}
function Mistakes({ levelId, entries }: { levelId: string; entries: AnswerLog[] }) {
  const level = getLevel(levelId);
  const wrong = entries.filter((a) => !a.correct);
  if (!level || !wrong.length) return <Text style={t.body}>Walang detalyadong tala para sa dating larong ito.</Text>;
  return (
    <>
      <Text style={t.heading}>Mga Salitang Dapat Balikan • {level.title}</Text>
      {wrong.map((a, i) => {
        const hunt = a.stage === "word-hunt";
        const clue = !hunt ? level.clues.find((c) => clueId(c) === a.reference) : undefined;
        const words = hunt ? a.reference?.split("|") : clue ? [clue.answer] : undefined;
        return (
          <Text key={i} style={t.body}>
            {clue && `${clue.number}. ${clue.clue}\n`}
            {hunt ? "Napiling Salita" : "Iyong Sagot"} • {a.answer}
            {"\n"}
            {words
              ? (hunt ? "Mga natitirang salita" : "Tamang Sagot") +
                " • " +
                words
                  .map((w) => [w, level.vocabulary.find((v) => v.word === w)?.definition].filter(Boolean).join(" — "))
                  .join("\n")
              : "Walang naitalang tiyak na sagot."}
          </Text>
        );
      })}
      {(["hunt", "cross"] as const).map(
        (kind) =>
          wrong.some((a) => a.stage === (kind === "hunt" ? "word-hunt" : "crossword")) && (
            <Button
              key={kind}
              onPress={() => practice(levelId, kind)}
            >{`Magsanay Muli • ${kind === "hunt" ? "Hanap-Salita" : "Krosword"}`}</Button>
          ),
      )}
      <Button quiet onPress={() => router.push(`/lesson/${levelId}`)}>
        Basahin ang Kaugnay na Aralin
      </Button>
    </>
  );
}
export function Practice() {
  const { player, progress } = useAppStore.getState();
  if (!player) return null;
  const available = levels.filter((l) => isLevelUnlocked(l, progress));
  const previous = loadAttempts(player.id).filter(
    (a) => a.status === "COMPLETED" && a.wrong && available.some((l) => l.id === a.levelId),
  );
  return (
    <>
      <Text style={t.body}>Ang iyong puntos sa pagsasanay ay hindi makaaapekto sa opisyal mong tala.</Text>
      {(["hunt", "cross"] as const).map((kind) => (
        <Panel key={kind} label={kind === "hunt" ? "Hanap-Salita" : "Krosword"}>
          {available.map((l) => (
            <Button quiet key={l.id} onPress={() => practice(l.id, kind)}>
              {l.title}
            </Button>
          ))}
        </Panel>
      ))}
      <Panel label="Talasalitaan">
        {vocabularyStages.map((v, i) => (
          <Button key={i} onPress={() => router.push(`/talasalitaan/${i + 1}?practice=yes`)}>
            {v.title}
          </Button>
        ))}
      </Panel>
      <Panel label="Mga Dating Maling Sagot">
        {!previous.length && <Text style={t.body}>Wala pang maling sagot na babalikan.</Text>}
        {previous.map((a) => (
          <Panel key={a.id} label={getLevel(a.levelId)!.title + " • " + a.completedAt?.slice(0, 10)}>
            <Mistakes levelId={a.levelId} entries={answers(player.id, a.id)} />
          </Panel>
        ))}
      </Panel>
      <Panel label="Natapos na Aralin">
        {!available.some((l) => progress[l.id]?.status === "COMPLETED") && (
          <Text style={t.body}>Wala pang natapos na aralin.</Text>
        )}
        {available
          .filter((l) => progress[l.id]?.status === "COMPLETED")
          .map((l) => (
            <Panel key={l.id} label={l.title}>
              <Button onPress={() => practice(l.id, "hunt")}>Hanap-Salita</Button>
              <Button onPress={() => practice(l.id, "cross")}>Krosword</Button>
            </Panel>
          ))}
      </Panel>
    </>
  );
}
