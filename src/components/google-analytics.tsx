"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

// 쿠키 동의 전에는 이 스크립트가 아예 실행되지 않는다. 동의 상태는
// 브라우저 localStorage 에 저장하고 쿠키 정책 페이지에서 다시 바꿀 수 있다.
export const COOKIE_CONSENT_KEY = "hannune_cookie_consent";
export const COOKIE_CONSENT_EVENT = "hannune-cookie-consent-changed";

const GA_ID = "G-N1RSRJSC5X";

export default function GoogleAnalytics() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const check = () => {
      try {
        setEnabled(window.localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted");
      } catch {
        setEnabled(false);
      }
    };
    check();
    window.addEventListener(COOKIE_CONSENT_EVENT, check);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, check);
  }, []);

  if (!enabled) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga-setup" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
      </Script>
    </>
  );
}
