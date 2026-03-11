const COLORS = {
  high: "#22c55e",
  medium: "#eab308",
  low: "#ef4444",
};

const LABELS = {
  high: "HIGH",
  medium: "MEDIUM",
  low: "LOW",
};

function Indicator({ active, label, activeColor, sublabel }) {
  return (
    <div className="eng-indicator">
      <span
        className={`eng-dot ${active ? "eng-dot-active" : ""}`}
        style={
          active
            ? { backgroundColor: activeColor, boxShadow: `0 0 6px ${activeColor}` }
            : { backgroundColor: "#333" }
        }
      />
      <div className="eng-indicator-text">
        <span className={`eng-indicator-label ${active ? "" : "eng-dim"}`}>
          {label}
        </span>
        {sublabel != null && (
          <span className="eng-indicator-sub">{sublabel}</span>
        )}
      </div>
    </div>
  );
}

export default function EngagementBar({ score, details }) {
  const color = COLORS[score] || "#55556a";
  const label = LABELS[score] || "WAITING";
  const d = details || {};

  return (
    <div className="engagement-panel" style={{ borderLeftColor: color }}>
      <div className="eng-header">
        <span className="eng-title">Engagement Monitor</span>
        <span className="eng-badge" style={{ backgroundColor: color }}>
          {label}
        </span>
      </div>

      <div className="eng-bar-wrap">
        <div className="eng-bar-track">
          <div
            className="eng-bar-fill"
            style={{
              width:
                score === "high" ? "100%" : score === "medium" ? "55%" : "20%",
              backgroundColor: color,
            }}
          />
        </div>
      </div>

      <div className="eng-details">
        <Indicator
          active={d.faceDetected}
          label="Face Detected"
          activeColor="#22c55e"
        />
        <Indicator
          active={d.eyesOpen}
          label="Eyes Open"
          activeColor="#3b82f6"
          sublabel={d.blink != null ? `Blink: ${d.blink}` : null}
        />
        <Indicator
          active={d.lookingAtScreen}
          label="Looking at Screen"
          activeColor="#8b5cf6"
        />
        <Indicator
          active={d.faceCentered}
          label="Centered"
          activeColor="#06b6d4"
        />
      </div>
    </div>
  );
}
