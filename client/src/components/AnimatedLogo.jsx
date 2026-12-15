
import React from "react";
import "./AnimatedLogo.css";

function AnimatedLogo({ className = "" }) {
  return (
    <div className={`animated-logo ${className}`}>
      <div className="logo-stack">
        <span className="logo-layer layer-one"></span>
        <span className="logo-layer layer-two"></span>
        <span className="logo-layer layer-three"></span>
      </div>

      <span className="logo-name">TenantOS</span>
    </div>
  );
}

export default AnimatedLogo;
