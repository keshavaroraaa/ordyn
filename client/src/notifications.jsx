import { createPortal } from "react-dom";
import { useState, useEffect } from "react";
export function toast(message, error = false) {
  window.dispatchEvent(
    new CustomEvent("notice", { detail: { message, error } }),
  );
}
export function Toaster() {
  const [notice, set] = useState();
  useEffect(() => {
    let timer;
    function show({ detail }) {
      set(detail);
      clearTimeout(timer);
      timer = setTimeout(() => set(null), 4000);
    }
    window.addEventListener("notice", show);
    return () => {
      window.removeEventListener("notice", show);
      clearTimeout(timer);
    };
  }, []);
  return notice
    ? createPortal(
        <div className="toast" role={notice.error ? "alert" : "status"}>
          {notice.message}
        </div>,
        document.querySelector("dialog[open]") || document.body,
      )
    : null;
}
