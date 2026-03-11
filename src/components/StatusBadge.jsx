export default function StatusBadge({ status }) {
  const isConnected = status === "Connected";
  return (
    <div className="status-badge">
      <span
        className="status-dot"
        style={{
          backgroundColor: isConnected ? "#22c55e" : "#eab308",
          animation: isConnected ? "none" : undefined,
        }}
      />
      <span>{status}</span>
    </div>
  );
}
