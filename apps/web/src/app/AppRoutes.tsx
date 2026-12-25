import { segmentFromLocale } from "@homie/shared";
import { Navigate, Route, Routes } from "react-router";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { LocaleLayout } from "./LocaleLayout";
import { getPreferredLocale } from "./localePreference";

function RootRedirect() {
  return <Navigate to={`/${segmentFromLocale(getPreferredLocale())}`} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path=":localeSegment" element={<LocaleLayout />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
