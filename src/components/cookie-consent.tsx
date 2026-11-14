"use client";

import { useEffect, useState } from "react";
import { COOKIE_CONSENT_KEY, COOKIE_CONSENT_EVENT } from "./google-analytics";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const check = () => {
      try {
        setVisible(!window.localStorage.getItem(COOKIE_CONSENT_KEY));
      } catch {
        setVisible(false);
      }
    };
    check();
    // 쿠키 정책 페이지의 "다시 선택하기" 버튼이 선택을 지우면 배너를 다시 띄운다.
    window.addEventListener(COOKIE_CONSENT_EVENT, check);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, check);
  }, []);

  const choose = (value: "accepted" | "rejected") => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
    } catch {
      // localStorage 가 막혀 있어도 배너는 닫는다. 다음 방문에서 다시 묻는다.
    }
    window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-olive/20 bg-white px-6 py-4 shadow-[0_-2px_10px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-600">
          We use analytics cookies (Google Analytics) to understand how this
          site is used. You can accept or reject them; your choice is saved in
          this browser and you can change it anytime on our{" "}
          <a href="/cookies" className="underline hover:text-gray-900">
            Cookie Policy
          </a>{" "}
          page.
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose("rejected")}
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="rounded bg-olive px-4 py-2 text-sm font-medium text-white hover:bg-olive-hover"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
