"use client";

import { useEffect, useState } from "react";
import { COOKIE_CONSENT_KEY, COOKIE_CONSENT_EVENT } from "./google-analytics";

// 쿠키 정책 페이지에 두는 버튼. 저장된 선택을 지우고 동의 배너를 다시 띄운다.
export default function CookiePreferencesButton() {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    try {
      setCurrent(window.localStorage.getItem(COOKIE_CONSENT_KEY));
    } catch {
      setCurrent(null);
    }
  }, []);

  const reset = () => {
    try {
      window.localStorage.removeItem(COOKIE_CONSENT_KEY);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
    setCurrent(null);
  };

  return (
    <div className="mt-2 rounded border border-gray-200 bg-gray-50 px-4 py-3 text-sm not-prose">
      <p className="text-gray-600">
        Current choice in this browser:{" "}
        <strong>
          {current === "accepted"
            ? "Analytics cookies accepted"
            : current === "rejected"
              ? "Analytics cookies rejected"
              : "Not yet chosen"}
        </strong>
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-2 rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100"
      >
        Change my choice
      </button>
    </div>
  );
}
