// In-memory engagement timeline — stores only { timestamp, score } objects
// Lost on server restart (fine for demo)

class EngagementStore {
  constructor() {
    this.timeline = [];
  }

  add({ score, timestamp }) {
    // Only accept valid scores
    if (!["high", "medium", "low"].includes(score)) return;
    if (typeof timestamp !== "number") return;
    this.timeline.push({ score, timestamp });
  }

  getTimeline() {
    return [...this.timeline];
  }

  clear() {
    this.timeline = [];
  }
}

export const engagementStore = new EngagementStore();

export function summaryRoute(req, res) {
  const timeline = engagementStore.getTimeline();
  res.json({ timeline });
}
