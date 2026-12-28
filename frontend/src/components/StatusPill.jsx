import React from "react";

export default function StatusPill({ status }) {
  const normalized = status === "SUBMITTED" ? "PENDING" : status;
  return (
    <span className={`status-pill st-${normalized}`}>
      {String(status || "").replace(/_/g, " ")}
    </span>
  );
}
