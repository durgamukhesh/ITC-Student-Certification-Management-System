import React, { useEffect } from "react";
import { useAuth } from "../context/AuthContext";

export default function FlashBanner({ localError, localSuccess, onClearLocal }) {
  const { flash, clearFlash } = useAuth();

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => clearFlash(), 7000);
    return () => clearTimeout(t);
  }, [flash, clearFlash]);

  const items = [];
  if (flash) items.push({ type: flash.type || "info", message: flash.message, onClose: clearFlash });
  if (localError) items.push({ type: "danger", message: localError, onClose: onClearLocal });
  if (localSuccess) items.push({ type: "success", message: localSuccess, onClose: onClearLocal });

  if (!items.length) return null;

  return (
    <div className="mb-3">
      {items.map((item, idx) => (
        <div
          key={idx}
          className={`alert alert-${item.type} alert-dismissible fade show`}
          role="alert"
        >
          {item.message}
          {item.onClose && (
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={item.onClose}
            />
          )}
        </div>
      ))}
    </div>
  );
}
