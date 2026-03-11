import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import socket from "../lib/socket.js";
import {
  createPeerConnection,
  getLocalStream,
  handleOffer,
  addIceCandidate,
} from "../lib/webrtc.js";
import {
  loadModels,
  startEngagementLoop,
  stopEngagementLoop,
} from "../lib/engagement.js";
import VideoPlayer from "../components/VideoPlayer.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import MediaControls from "../components/MediaControls.jsx";

export default function StudentPage() {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [status, setStatus] = useState("Waiting for tutor...");
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const pcRef = useRef(null);
  const navigate = useNavigate();
  const sessionStartRef = useRef(null);
  const timelineRef = useRef([]);

  useEffect(() => {
    let stream;

    async function init() {
      const [s] = await Promise.all([getLocalStream(), loadModels()]);
      stream = s;
      setLocalStream(stream);

      socket.connect();
      socket.emit("join", { role: "student" });

      socket.on("peer-joined", ({ role }) => {
        if (role === "tutor") {
          setStatus("Tutor joined, waiting for call...");
        }
      });

      socket.on("offer", async (offer) => {
        if (pcRef.current) {
          pcRef.current.close();
          pcRef.current = null;
        }

        const pc = createPeerConnection(
          (remote) => {
            setRemoteStream(remote);
            setStatus("Connected");
          },
          (candidate) => socket.emit("ice-candidate", candidate)
        );
        pcRef.current = pc;

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const answer = await handleOffer(pc, offer);
        socket.emit("answer", answer);

        setTimeout(() => {
          const videoEl = document.querySelector(".local-video video");
          if (videoEl) {
            sessionStartRef.current = Date.now();
            timelineRef.current = [];
            startEngagementLoop(videoEl, (data) => {
              // Record client-side with relative time (seconds)
              const relTime = Math.round(
                (Date.now() - sessionStartRef.current) / 1000
              );
              timelineRef.current.push({ time: relTime, level: data.score });
              socket.emit("engagement-update", data);
            });
          }
        }, 1500);
      });

      socket.on("ice-candidate", async (candidate) => {
        if (pcRef.current) {
          await addIceCandidate(pcRef.current, candidate);
        }
      });

      socket.on("call-ended", () => {
        stopEngagementLoop();
        localStorage.setItem(
          "engagement-timeline",
          JSON.stringify(timelineRef.current)
        );
        navigate("/summary");
      });
    }

    init();

    return () => {
      stopEngagementLoop();
      socket.off("peer-joined");
      socket.off("offer");
      socket.off("ice-candidate");
      socket.off("call-ended");
      socket.disconnect();
      if (pcRef.current) pcRef.current.close();
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [navigate]);

  function toggleCam() {
    if (!localStream) return;
    const track = localStream.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCamOn(track.enabled);
    }
  }

  function toggleMic() {
    if (!localStream) return;
    const track = localStream.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMicOn(track.enabled);
    }
  }

  function endCall() {
    stopEngagementLoop();
    // Save client-side timeline to localStorage for summary page
    localStorage.setItem(
      "engagement-timeline",
      JSON.stringify(timelineRef.current)
    );
    socket.emit("call-ended");
    if (pcRef.current) pcRef.current.close();
    if (localStream) localStream.getTracks().forEach((t) => t.stop());
    navigate("/summary");
  }

  return (
    <div className="page">
      <div className="call-header">
        <div className="call-header-left">
          <span className="brand">Tutor4You</span>
          <h1>Student View</h1>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="video-area">
        <div className="video-main">
          <VideoPlayer stream={remoteStream} label="Tutor" />
        </div>
        <div className="video-pip local-video">
          <VideoPlayer stream={localStream} muted label="You" />
        </div>
      </div>

      <div className="call-actions">
        <MediaControls
          camOn={camOn}
          micOn={micOn}
          onToggleCam={toggleCam}
          onToggleMic={toggleMic}
        />
        <button className="end-call-btn" onClick={endCall}>
          End Call
        </button>
      </div>
    </div>
  );
}
