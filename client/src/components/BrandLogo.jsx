import React from "react";

export default function BrandLogo({ className = "" }) {
  return (
    <span className={`brand-logo ${className}`}>
      <img src="/tenantos-logo.png" alt="" className="brand-logo-image" />
      <span className="brand-logo-text">TenantOS</span>
    </span>
  );
}
