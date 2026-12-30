import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Text } from "react-native";
import { randomUUID } from "expo-crypto";
import { resume, savePractice } from "../database";
import { formatDuration } from "../engines/round";
import { PuzzleButton as Button, puzzleText as t } from "./PuzzleScreen";
import { Panel } from "./Account";

type Entry = { answer: string; target: string; correct: boolean };
type Checkpoint = { id: string; values: Record<string, unknown>; answers: Entry[]; elapsed: number };
function session(owner: string, stage: number) {
  const kind = "vocab" + stage;
  const data =
    resume<Checkpoint>(owner, kind) ?? ({ id: randomUUID(), values: {}, answers: [], elapsed: 0 } as Checkpoint);
  let stamp = Date.now();
  function persist(done = false) {
    const now = Date.now();
    data.elapsed += Math.max(0, now - stamp);
    stamp = now;
    savePractice(owner, data.id, kind, data, done);
  }
  function answer(answer: string, target: string, correct: boolean) {
    data.answers.push({ answer, target, correct });
    persist();
  }
  function change(name: string, value: unknown) {
    data.values[name] = value;
    persist();
  }
  return { data, persist, answer, change };
}
const Context = createContext<ReturnType<typeof session> | null>(null);
export function useCheckpoint<T>(name: string, initial: T) {
  const saved = useContext(Context);
  const [value, set] = useState<T>(() => (saved?.data.values[name] as T) ?? initial);
  useEffect(() => {
    saved?.change(name, value);
  }, [name, value, saved]);
  return [value, set] as const;
}
export function useSubmission() {
  return useContext(Context)?.answer;
}
export function VocabPractice({
  owner,
  stage,
  children,
  back,
}: {
  owner: string;
  stage: number;
  children: (finish: () => void) => ReactNode;
  back: () => void;
}) {
  const [saved, S] = useState(() => session(owner, stage)),
    [done, D] = useState(false);
  const { answers, elapsed } = saved.data;
  const wrong = answers.filter((a) => !a.correct);
  if (done)
    return (
      <>
        <Text style={t.heading}>Mode ng Pagsasanay</Text>
        <Text style={t.body}>Oras ng pagsasanay • {formatDuration(Math.floor(elapsed / 1000))}</Text>
        {answers.length > 0 && (
          <Text style={t.body}>
            {answers.length - wrong.length} tama • {wrong.length} mali •{" "}
            {Math.round((100 * (answers.length - wrong.length)) / answers.length)}%
          </Text>
        )}
        {wrong.length > 0 && (
          <Panel label="Balikan ang mga Maling Sagot">
            {wrong.map((a, i) => (
              <Text key={i} style={t.body}>
                Iyong sagot • {a.answer} • Tamang salita • {a.target}
              </Text>
            ))}
          </Panel>
        )}
        <Button
          onPress={() => {
            S(session(owner, stage));
            D(false);
          }}
        >
          Magsanay Muli
        </Button>
        <Button quiet onPress={back}>
          Bumalik sa Mga Antas
        </Button>
      </>
    );
  return (
    <Context.Provider value={saved}>
      {children(() => {
        saved.persist(true);
        D(true);
      })}
    </Context.Provider>
  );
}
