import { StudentSync } from "../src/components/Classroom";
import { Stack, useSegments } from "expo-router";
import { useEffect,useState } from "react";
import { AppState,Text } from "react-native";
import { useFonts } from "expo-font";
import { initializeDatabase } from "../src/database";
import { hydratePlayers, useAppStore } from "../src/store";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PuzzleAudioProvider } from "../src/components/PuzzleAudio";
import {Screen} from "../src/components/Screen";
import {PuzzleButton,puzzleText} from "../src/components/PuzzleScreen";
import { fontAssets } from "../src/theme";

export default function Layout() {
  const [screen] = useSegments();
  const paused = useAppStore((state) => state.round?.paused);
  const roundId = useAppStore((state) => state.round?.id);
  const gameplay = screen === "word-hunt" || screen === "crossword";
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [failed,setFailed]=useState(false);
  function start(){
    try{initializeDatabase();hydratePlayers();setFailed(false)}
    catch{setFailed(true)}
  }
  useEffect(()=>{const task=setTimeout(start,0);return ()=>clearTimeout(task)}, []);
  useEffect(() => {
    const store = useAppStore.getState();
    const sync = (activity: string | null) => store.setClockRunning(gameplay && !paused && activity === "active");
    sync(AppState.currentState ?? "active");
    const subscription = AppState.addEventListener("change", sync);
    const timer = gameplay && !paused ? setInterval(store.checkpoint, 10000) : undefined;
    return () => {
      subscription.remove();
      clearInterval(timer);
      store.setClockRunning(false);
    };
  }, [gameplay, roundId, paused]);
  if(failed)return <Screen><Text style={puzzleText.body}>Hindi mabuksan ang mga tala. Huwag burahin ang datos ng app.</Text><PuzzleButton onPress={start}>Subukan muli</PuzzleButton></Screen>;
  if (!fontsLoaded && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PuzzleAudioProvider>
        <StudentSync />
        <Stack screenOptions={{ headerShown: false, animation: "fade" }} />
      </PuzzleAudioProvider>
    </GestureHandlerRootView>
  );
}
