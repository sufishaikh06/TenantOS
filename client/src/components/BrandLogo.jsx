import { useTheme } from "../context/ThemeContext.jsx";

export default function BrandLogo({ className = "", alt = "TenantOS logo", ...props }) {
  const { brand } = useTheme();
  return <img src={brand.logoUrl || "/tenantos-logo.png"} alt={alt} className={className} onError={(event) => { event.currentTarget.src = "/tenantos-logo.png"; }} {...props} />;
}
