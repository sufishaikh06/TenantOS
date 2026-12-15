
import React from "react";

function BrandLogo({ className = "" }) {
  return (
    <div className={`brand-logo ${className}`}>
      <img
        src="/tenantos-logo.png"
        alt="TenantOS Logo"
        className="brand-logo-icon"
      />

      <span className="brand-logo-text">
        TenantOS
      </span>
    </div>
  );
}

export default BrandLogo;
