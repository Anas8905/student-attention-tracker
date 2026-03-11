import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Format seconds as mm:ss
function fmtTime(sec) {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

// Collapse consecutive same-level entries into ranges
function collapseRanges(points, intervalSec) {
  if (points.length === 0) return [];
  const ranges = [];
  let cur = { level: points[0].level, start: points[0].time };

  for (let i = 1; i < points.length; i++) {
    if (points[i].level !== cur.level) {
      cur.end = points[i].time;
      ranges.push({ ...cur });
      cur = { level: points[i].level, start: points[i].time };
    }
  }
  cur.end = points[points.length - 1].time + intervalSec;
  ranges.push(cur);
  return ranges;
}

function computeStats(points) {
  const total = points.length;
  if (total === 0) return { high: 0, medium: 0, low: 0, duration: 0 };
  const counts = { high: 0, medium: 0, low: 0 };
  points.forEach((p) => counts[p.level]++);
  const duration = points[points.length - 1].time - points[0].time;
  return {
    high: Math.round((counts.high / total) * 100),
    medium: Math.round((counts.medium / total) * 100),
    low: Math.round((counts.low / total) * 100),
    duration,
  };
}

const LEVEL_COLORS = { high: "#22c55e", medium: "#eab308", low: "#ef4444" };
const LEVEL_HEIGHT = { high: 100, medium: 55, low: 20 };

export default function SummaryPage() {
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Try client-side localStorage first (most recent, relative timestamps)
    const local = localStorage.getItem("engagement-timeline");
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPoints(parsed); // [{time, level}]
          setLoading(false);
          return;
        }
      } catch {
        /* fall through to server */
      }
    }

    // 2. Fallback: fetch from server API
    fetch("/api/summary")
      .then((r) => r.json())
      .then((data) => {
        const tl = data.timeline || [];
        if (tl.length > 0) {
          const startTs = tl[0].timestamp;
          setPoints(
            tl.map((t) => ({
              time: Math.round((t.timestamp - startTs) / 1000),
              level: t.score,
            }))
          );
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page">
        <div className="summary-header">
          <p>Loading summary...</p>
        </div>
      </div>
    );
  }

  if (points.length === 0) {
    return (
      <div className="page">
        <div className="empty-state">
          <h1>Session Summary</h1>
          <p>No engagement data was recorded for this session.</p>
          <div className="summary-links">
            <Link to="/tutor">New Session as Tutor</Link>
            <Link to="/student">New Session as Student</Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = computeStats(points);
  const ranges = collapseRanges(points, 5);

  const dominant =
    stats.high >= stats.medium && stats.high >= stats.low
      ? "High"
      : stats.medium >= stats.low
        ? "Medium"
        : "Low";

  return (
    <div className="page">
      <div className="summary-header">
        <h1>Session Summary</h1>
        <p>Engagement breakdown for your tutoring session</p>
      </div>

      {/* Stat cards */}
      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-card-label">Duration</div>
          <div className="stat-card-value">{fmtTime(stats.duration)}</div>
          <div className="stat-card-sub">{points.length} data points</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Overall</div>
          <div
            className="stat-card-value"
            style={{ color: LEVEL_COLORS[dominant.toLowerCase()] }}
          >
            {dominant}
          </div>
          <div className="stat-card-sub">{stats.high}% high engagement</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Breakdown</div>
          <div className="stat-card-value" style={{ fontSize: "1rem" }}>
            <span style={{ color: LEVEL_COLORS.high }}>{stats.high}%</span>
            {" / "}
            <span style={{ color: LEVEL_COLORS.medium }}>{stats.medium}%</span>
            {" / "}
            <span style={{ color: LEVEL_COLORS.low }}>{stats.low}%</span>
          </div>
          <div className="stat-card-sub">High / Medium / Low</div>
        </div>
      </div>

      {/* Bar chart — one bar per data point */}
      <div className="section-label">Engagement Chart</div>
      <div className="timeline-card">
        <div className="chart-area">
          {/* Y-axis labels */}
          <div className="chart-y-axis">
            <span>High</span>
            <span>Med</span>
            <span>Low</span>
          </div>
          {/* Bars */}
          <div className="chart-bars">
            {points.map((p, i) => (
              <div
                key={i}
                className="chart-bar-col"
                title={`${fmtTime(p.time)} — ${p.level}`}
              >
                <div
                  className="chart-bar"
                  style={{
                    height: `${LEVEL_HEIGHT[p.level]}%`,
                    backgroundColor: LEVEL_COLORS[p.level],
                  }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="timeline-labels">
          <span>0:00</span>
          <span>{fmtTime(stats.duration)}</span>
        </div>
      </div>

      {/* Text timeline */}
      <div className="section-label">Timeline Details</div>
      <div className="timeline-card">
        <div className="text-timeline">
          {ranges.map((r, i) => (
            <div key={i} className="text-timeline-row">
              <span className="text-timeline-time">
                {fmtTime(r.start)} – {fmtTime(r.end)}
              </span>
              <span className="text-timeline-arrow">&rarr;</span>
              <span
                className="text-timeline-level"
                style={{ color: LEVEL_COLORS[r.level] }}
              >
                {r.level.charAt(0).toUpperCase() + r.level.slice(1)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="summary-links">
        <Link to="/tutor">New Session as Tutor</Link>
        <Link to="/student">New Session as Student</Link>
      </div>
    </div>
  );
}
