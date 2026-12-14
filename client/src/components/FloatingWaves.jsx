import React from "react";
import "./FloatingWaves.css";

export default function FloatingWaves() {
  return (
    <div className="login-ocean" aria-hidden="true">
      <div className="ocean-glow ocean-glow-one" />
      <div className="ocean-glow ocean-glow-two" />
      <svg className="ocean-waves" viewBox="0 0 1600 520" preserveAspectRatio="none">
        <defs>
          <linearGradient id="waveDeep" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8fcaff" stopOpacity=".34" />
            <stop offset="100%" stopColor="#397fbd" stopOpacity=".16" />
          </linearGradient>
          <linearGradient id="waveMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5eaff0" stopOpacity=".30" />
            <stop offset="100%" stopColor="#9edcff" stopOpacity=".28" />
          </linearGradient>
          <linearGradient id="waveLight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9f3ff" stopOpacity=".72" />
            <stop offset="100%" stopColor="#a9d9f8" stopOpacity=".40" />
          </linearGradient>
        </defs>
        <path className="wave-shape wave-deep" fill="url(#waveDeep)" d="M0 250 C210 170 350 170 560 250 S930 340 1160 250 S1430 170 1600 235 L1600 520 L0 520Z" />
        <path className="wave-shape wave-mid" fill="url(#waveMid)" d="M0 300 C220 220 390 220 610 300 S980 390 1200 300 S1430 220 1600 285 L1600 520 L0 520Z" />
        <path className="wave-shape wave-light" fill="url(#waveLight)" d="M0 355 C230 285 410 290 650 360 S1030 440 1240 355 S1450 290 1600 345 L1600 520 L0 520Z" />
        <path className="wave-ridge ridge-one" d="M0 250 C210 170 350 170 560 250 S930 340 1160 250 S1430 170 1600 235" />
        <path className="wave-ridge ridge-two" d="M0 300 C220 220 390 220 610 300 S980 390 1200 300 S1430 220 1600 285" />
      </svg>
    </div>
  );
}
