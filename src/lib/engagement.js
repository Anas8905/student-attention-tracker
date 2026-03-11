import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

// ===== Configurable thresholds =====
export const ENGAGEMENT_INTERVAL_MS = 3000; // detection every 3s
export const MISS_THRESHOLD = 2; // consecutive misses before "low"
const BLINK_THRESHOLD = 0.6; // blendshape score above this = eye closed (0=open, 1=shut)
const GAZE_AWAY_THRESHOLD = 0.5; // gaze blendshape above this = looking away
const CENTER_THRESHOLD = 0.35; // face center within this ratio of frame center
const EYE_CLOSE_STREAK = 2; // consecutive readings with eyes closed before marking eyes shut

let faceLandmarker = null;
let consecutiveMisses = 0;
let eyeCloseCount = 0; // tracks consecutive eye-closed readings
let intervalId = null;

export async function loadModels() {
  if (faceLandmarker) return;

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  );

  faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    outputFaceBlendshapes: true,
    numFaces: 1,
  });
}

function getBlendshapes(result) {
  if (
    !result.faceBlendshapes ||
    result.faceBlendshapes.length === 0
  ) {
    return null;
  }
  const map = {};
  result.faceBlendshapes[0].categories.forEach((b) => {
    map[b.categoryName] = b.score;
  });
  return map;
}

export function detectEngagement(videoElement) {
  if (!videoElement || !faceLandmarker || videoElement.readyState < 2) {
    return null;
  }

  const result = faceLandmarker.detectForVideo(videoElement, performance.now());

  const details = {
    faceDetected: false,
    eyesOpen: false,
    lookingAtScreen: false,
    faceCentered: false,
    blink: 0, // average blink score for tutor panel
  };

  let score;

  const shapes = getBlendshapes(result);

  if (shapes && result.faceLandmarks && result.faceLandmarks.length > 0) {
    consecutiveMisses = 0;
    details.faceDetected = true;

    // 1. Eye blink detection — MediaPipe gives a direct 0-1 score per eye
    //    Uses temporal smoothing: a single high-blink frame (natural blink) is ignored.
    //    Eyes are only marked closed after EYE_CLOSE_STREAK consecutive readings.
    const blinkL = shapes.eyeBlinkLeft || 0;
    const blinkR = shapes.eyeBlinkRight || 0;
    const avgBlink = (blinkL + blinkR) / 2;
    details.blink = Math.round(avgBlink * 100) / 100;
    if (avgBlink >= BLINK_THRESHOLD) {
      eyeCloseCount++;
    } else {
      eyeCloseCount = 0;
    }
    details.eyesOpen = eyeCloseCount < EYE_CLOSE_STREAK;

    // 2. Gaze direction — are they looking at the screen?
    const gazeAway = Math.max(
      shapes.eyeLookOutLeft || 0,
      shapes.eyeLookOutRight || 0,
      shapes.eyeLookDownLeft || 0,
      shapes.eyeLookDownRight || 0,
      shapes.eyeLookUpLeft || 0,
      shapes.eyeLookUpRight || 0
    );
    details.lookingAtScreen = gazeAway < GAZE_AWAY_THRESHOLD;

    // 3. Face centering — check nose tip landmark (index 1) relative to frame
    const landmarks = result.faceLandmarks[0];
    const noseTip = landmarks[1]; // normalized 0-1 coordinate
    const offsetX = Math.abs(noseTip.x - 0.5) / 0.5; // 0 = centered, 1 = edge
    details.faceCentered = offsetX <= CENTER_THRESHOLD;

    // Composite scoring
    if (details.faceCentered && details.eyesOpen && details.lookingAtScreen) {
      score = "high";
    } else if (details.faceDetected && (details.eyesOpen || details.lookingAtScreen)) {
      score = "medium";
    } else {
      score = "low";
    }
  } else {
    consecutiveMisses++;
    score = consecutiveMisses >= MISS_THRESHOLD ? "low" : "medium";
  }

  return { score, timestamp: Date.now(), details };
}

export function startEngagementLoop(videoElement, onUpdate) {
  stopEngagementLoop();
  // Fire immediately
  const first = detectEngagement(videoElement);
  if (first) onUpdate(first);
  intervalId = setInterval(() => {
    const result = detectEngagement(videoElement);
    if (result) onUpdate(result);
  }, ENGAGEMENT_INTERVAL_MS);
}

export function stopEngagementLoop() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  consecutiveMisses = 0;
  eyeCloseCount = 0;
}
