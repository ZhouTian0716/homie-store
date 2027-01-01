import { segmentFromLocale, type Locale } from "@homie/shared";
import { useLocation, useNavigate } from "react-router";

/** Switches language by changing the first URL segment, keeping the rest of the page path. */
export function useSwitchLocale() {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  return (next: Locale) => {
    const rest = pathname.split("/").slice(2).join("/");
    void navigate(`/${segmentFromLocale(next)}${rest ? `/${rest}` : ""}${search}${hash}`);
  };
}
