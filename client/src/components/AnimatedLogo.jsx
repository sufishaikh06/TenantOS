import React from "react";
import "./AnimatedLogo.css";

// The supplied brand mark is used directly so the logo proportions stay exact.
export default function AnimatedLogo({ className = "" }) {
  return (
    <div className={`animated-logo ${className}`}>
      <img src="/tenantos-logo.png" alt="TenantOS logo" />
      <span>TenantOS</span>
    </div>
  );
}
