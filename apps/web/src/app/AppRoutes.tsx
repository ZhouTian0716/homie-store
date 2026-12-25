import { segmentFromLocale } from "@homie/shared";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { demoPage } from "../config/api";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { LocaleLayout } from "./LocaleLayout";
import { getPreferredLocale } from "./localePreference";

const DemoPage = lazy(() =>
  import("../pages/DemoPage").then((page) => ({ default: page.DemoPage }))
);

function RootRedirect() {
  return <Navigate to={`/${segmentFromLocale(getPreferredLocale())}`} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path=":localeSegment" element={<LocaleLayout />}>
        <Route index element={<HomePage />} />
        {demoPage && (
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
