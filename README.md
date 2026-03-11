# Tutor4You

1-to-1 online tutoring demo with real-time student engagement detection.

## What It Does

A tutor and student join a browser-based video call. While the session runs, the student's webcam is analyzed **locally in their browser** using MediaPipe to detect:

- **Face presence** — is the student in frame?
- **Eye state** — are their eyes open?
- **Gaze direction** — are they looking at the screen?
- **Face centering** — are they facing the camera?

The tutor sees a live engagement indicator (green/yellow/red) updating every 3 seconds. When the call ends, both sides see a summary page with a bar chart and text timeline of how engagement changed over time.

No video, images, or biometric data leaves the student's browser — only engagement levels (`high` / `medium` / `low`) are transmitted.

## Quick Start

```bash
npm install
npm run dev
```

Open two browser tabs:

| Tab | URL |
|---|---|
| Tutor | http://localhost:5173/tutor |
| Student | http://localhost:5173/student |

Or go to http://localhost:5173 and pick your role from the home page.

Allow camera/mic when prompted. Click **End Call** to see the session summary.

## Production Build

```bash
npm run build
npm start
```

App runs at http://localhost:3000.

## How It Works

```
Student Browser                Server (Express)              Tutor Browser
┌──────────────┐              ┌──────────────┐              ┌──────────────┐
│ Webcam feed  │──WebRTC P2P──│  Signaling   │──WebRTC P2P──│ Remote video │
│              │              │  (Socket.io) │              │              │
│ MediaPipe    │              │              │              │ Engagement   │
│ face detect  │──engagement──│──  relay  ────│──────────────│ panel (live) │
│ (runs local) │   scores     │              │              │ green/yel/red│
└──────────────┘              └──────────────┘              └──────────────┘
```

**Key points:**
- Video goes peer-to-peer via WebRTC (never touches the server)
- Signaling (offer/answer/ICE) relayed through Socket.io
- Engagement detection runs in the student's browser using [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker)
- Only numeric scores are sent to the server and tutor

## Routes

| Route | Purpose |
|---|---|
| `/` | Home page — pick Tutor or Student |
| `/tutor` | Tutor view — video + live engagement panel |
| `/student` | Student view — video + local engagement detection |
| `/summary` | Post-session summary with chart and timeline |

## Engagement Scoring

| Level | Criteria |
|---|---|
| **High** | Face centered + eyes open + looking at screen |
| **Medium** | Face detected + at least one of: eyes open or looking at screen |
| **Low** | Face not detected, or eyes closed + looking away |

Scores are recorded every 3 seconds with relative timestamps and stored client-side in memory during the session. On end call, the timeline is saved for the summary page.

## Session Summary

After a call ends, the summary page shows:

- **Stat cards** — duration, overall engagement level, percentage breakdown
- **Bar chart** — one bar per data point, height = engagement level, color-coded
- **Text timeline** — collapsed ranges like `00:00 – 01:30 → High`

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite |
| Backend | Express 5, Socket.io 4 |
| Video | WebRTC (peer-to-peer) |
| Engagement | MediaPipe Face Landmarker (in-browser, GPU-accelerated) |
| Styling | CSS custom properties, Inter font |

## Project Structure

```
tutuor4you/
├── server/
│   ├── index.js              # Express + Socket.io server
│   ├── signaling.js          # WebRTC signaling + engagement relay
│   └── engagement-store.js   # In-memory engagement storage
├── src/
│   ├── main.jsx              # React entry point
│   ├── App.jsx               # Router setup
│   ├── App.css               # All styles
│   ├── pages/
│   │   ├── HomePage.jsx      # Role selection
│   │   ├── TutorPage.jsx     # Tutor call view
│   │   ├── StudentPage.jsx   # Student call view
│   │   └── SummaryPage.jsx   # Post-session summary
│   ├── components/
│   │   ├── VideoPlayer.jsx   # Video element wrapper
│   │   ├── EngagementBar.jsx # Live engagement panel
│   │   ├── MediaControls.jsx # Camera/mic toggles
│   │   └── StatusBadge.jsx   # Connection status dot
│   └── lib/
│       ├── engagement.js     # MediaPipe detection + scoring logic
│       ├── webrtc.js         # Peer connection helpers
│       └── socket.js         # Socket.io client instance
├── index.html
├── vite.config.js
└── package.json
```

## Configuration

Edit `src/lib/engagement.js` to tune thresholds:

| Constant | Default | What it controls |
|---|---|---|
| `ENGAGEMENT_INTERVAL_MS` | `3000` | Detection frequency (ms) |
| `BLINK_THRESHOLD` | `0.6` | Eye-closed sensitivity (0–1, higher = less sensitive) |
| `GAZE_AWAY_THRESHOLD` | `0.5` | Gaze-away sensitivity (0–1, higher = less sensitive) |
| `CENTER_THRESHOLD` | `0.35` | Face centering tolerance (0 = must be dead center) |
| `EYE_CLOSE_STREAK` | `2` | Consecutive closed-eye readings before flagging |

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |
| `DISABLE_STORAGE` | `false` | Disable server-side engagement storage |

## Privacy

- Engagement detection runs entirely in the student's browser
- No video or images are stored or transmitted to the server
- Only engagement levels and timestamps leave the client
- Server stores scores in memory only (cleared on restart)
- Set `DISABLE_STORAGE=true` to disable even in-memory storage

## Deploy

Push to GitHub, connect to [Render.com](https://render.com):

- **Build:** `npm install && npm run build`
- **Start:** `node server/index.js`

No API keys or external services required. MediaPipe model loads from Google's CDN.
