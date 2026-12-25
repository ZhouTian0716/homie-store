import { segmentFromLocale } from "@homie/shared";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { LocaleLayout } from "./LocaleLayout";
import { getPreferredLocale } from "./localePreference";

// Development only: production builds leave this page out.
const DemoPage = import.meta.env.DEV
  ? lazy(() => import("../pages/DemoPage").then((page) => ({ default: page.DemoPage })))
  : null;

function RootRedirect() {
  return <Navigate to={`/${segmentFromLocale(getPreferredLocale())}`} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path=":localeSegment" element={<LocaleLayout />}>
        <Route index element={<HomePage />} />
        {DemoPage && (
          <Route
            path="demo"
            element={
              <Suspense fallback={null}>
                <DemoPage />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
