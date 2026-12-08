import {
  CAPTIONS,
  STORY_CONFIG,
  type SceneBeat,
  type SceneCaption,
  type SceneConfig,
  type StickmanPose,
} from "../data/story";

export interface ResolvedBeat extends SceneBeat {
  startFrame: number;
}

export interface TimelineScene {
  index: number;
  scene: SceneConfig;
  caption: SceneCaption;
  startFrame: number;
  frames: number;
  beats: ResolvedBeat[];
}

export interface FrameState {
  sceneIndex: number;
  sceneFrame: number;
  frames: number;
  ratio: number;
  pose: StickmanPose;
  beatIndex: number;
  beatFrame: number;
  isSpeaking: boolean;
  scene: TimelineScene;
}

function build(): { scenes: TimelineScene[]; total: number } {
  const fps = STORY_CONFIG.fps;
  let cursor = 0;
  const scenes: TimelineScene[] = STORY_CONFIG.scenes.map((scene, index) => {
    const caption: SceneCaption = CAPTIONS.scenes.find((c) => c.id === scene.id) ?? {
      id: scene.id,
      audioFile: `audio/scene-${scene.id}.mp3`,
      durationMs: 4500,
      words: [],
    };
    const frames = Math.max(45, Math.ceil((caption.durationMs / 1000) * fps));
    const rawBeats: SceneBeat[] =
      scene.beats && scene.beats.length > 0
        ? scene.beats
        : [{ atRatio: 0, pose: scene.pose, cameraZoom: 1 }];
    const beats = rawBeats.map((b) => ({
      ...b,
      startFrame: Math.round(b.atRatio * frames),
    }));
    const t: TimelineScene = {
      index,
      scene,
      caption,
      startFrame: cursor,
      frames,
      beats,
    };
    cursor += frames;
    return t;
  });
  return { scenes, total: cursor };
}

export const TIMELINE = build();

export function stateAt(frame: number): FrameState {
  const fps = STORY_CONFIG.fps;
  let t = TIMELINE.scenes[TIMELINE.scenes.length - 1];
  for (const s of TIMELINE.scenes) {
    if (frame < s.startFrame + s.frames) {
      t = s;
      break;
    }
  }
  const sceneFrame = Math.max(0, Math.min(t.frames - 1, frame - t.startFrame));
  let beatIndex = 0;
  for (let i = 0; i < t.beats.length; i++) {
    if (sceneFrame >= t.beats[i].startFrame) beatIndex = i;
  }
  const beat = t.beats[beatIndex];
  const ms = (sceneFrame / fps) * 1000;
  const isSpeaking = t.caption.words.some(
    (w) => ms >= w.startMs - 30 && ms <= w.endMs + 40
  );
  return {
    sceneIndex: t.index,
    sceneFrame,
    frames: t.frames,
    ratio: sceneFrame / Math.max(1, t.frames - 1),
    pose: beat.pose,
    beatIndex,
    beatFrame: sceneFrame - beat.startFrame,
    isSpeaking,
    scene: t,
  };
}
