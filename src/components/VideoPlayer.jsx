import { useEffect, useRef } from "react";

export default function VideoPlayer({ stream, muted = false, label }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <>
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted}
        />
      ) : (
        <div className="video-placeholder">
          {label === "You" ? "Starting camera..." : `Waiting for ${label || "peer"}...`}
        </div>
      )}
      {label && <span className="video-label">{label}</span>}
    </>
  );
}
