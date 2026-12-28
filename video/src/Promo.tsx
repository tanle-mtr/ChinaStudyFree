import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { FontLoader } from "./components/FontLoader";
import { SceneFade } from "./components/Motion";
import { SceneIntro, SCENE_INTRO_FRAMES } from "./scenes/SceneIntro";
import { ScenePlatforms, SCENE_PLATFORMS_FRAMES } from "./scenes/ScenePlatforms";
import { SceneTeachThenQuiz, SCENE_TEACH_FRAMES } from "./scenes/SceneTeachThenQuiz";
import { SceneNumbers, SCENE_NUMBERS_FRAMES } from "./scenes/SceneNumbers";
import { SceneGamification, SCENE_GAME_FRAMES } from "./scenes/SceneGamification";
import { SceneOutro, SCENE_OUTRO_FRAMES } from "./scenes/SceneOutro";

export const TOTAL_FRAMES =
  SCENE_INTRO_FRAMES +
  SCENE_PLATFORMS_FRAMES +
  SCENE_TEACH_FRAMES +
  SCENE_NUMBERS_FRAMES +
  SCENE_GAME_FRAMES +
  SCENE_OUTRO_FRAMES;

export const Promo: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  let offset = 0;
  const s1 = offset;
  offset += SCENE_INTRO_FRAMES;
  const s2 = offset;
  offset += SCENE_PLATFORMS_FRAMES;
  const s3 = offset;
  offset += SCENE_TEACH_FRAMES;
  const s4 = offset;
  offset += SCENE_NUMBERS_FRAMES;
  const s5 = offset;
  offset += SCENE_GAME_FRAMES;
  const s6 = offset;

  return (
    <FontLoader>
      <AbsoluteFill style={{ backgroundColor: "#0B0D17" }}>
        <Sequence from={s1} durationInFrames={SCENE_INTRO_FRAMES}>
          <SceneFade durationInFrames={SCENE_INTRO_FRAMES}>
            <SceneIntro />
          </SceneFade>
        </Sequence>
        <Sequence from={s2} durationInFrames={SCENE_PLATFORMS_FRAMES}>
          <SceneFade durationInFrames={SCENE_PLATFORMS_FRAMES}>
            <ScenePlatforms />
          </SceneFade>
        </Sequence>
        <Sequence from={s3} durationInFrames={SCENE_TEACH_FRAMES}>
          <SceneFade durationInFrames={SCENE_TEACH_FRAMES}>
            <SceneTeachThenQuiz />
          </SceneFade>
        </Sequence>
        <Sequence from={s4} durationInFrames={SCENE_NUMBERS_FRAMES}>
          <SceneFade durationInFrames={SCENE_NUMBERS_FRAMES}>
            <SceneNumbers />
          </SceneFade>
        </Sequence>
        <Sequence from={s5} durationInFrames={SCENE_GAME_FRAMES}>
          <SceneFade durationInFrames={SCENE_GAME_FRAMES}>
            <SceneGamification />
          </SceneFade>
        </Sequence>
        <Sequence from={s6} durationInFrames={SCENE_OUTRO_FRAMES}>
          <SceneFade durationInFrames={SCENE_OUTRO_FRAMES} fadeOut={2}>
            <SceneOutro />
          </SceneFade>
        </Sequence>

        {withAudio && <Audio src={staticFile("audio/bgm.mp3")} />}
      </AbsoluteFill>
    </FontLoader>
  );
};
