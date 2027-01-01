import { segmentFromLocale } from "@homie/shared";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { auth, demoPage } from "../config/api";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { LocaleLayout } from "./LocaleLayout";
import { getPreferredLocale } from "./localePreference";

const DemoPage = lazy(() =>
  import("../pages/DemoPage").then((page) => ({ default: page.DemoPage }))
);

const StoreFrontPage = lazy(() =>
  import("../pages/StoreFrontPage").then((page) => ({ default: page.StoreFrontPage }))
);

const ProductPage = lazy(() =>
  import("../pages/ProductPage").then((page) => ({ default: page.ProductPage }))
);

const CartPage = lazy(() =>
  import("../pages/CartPage").then((page) => ({ default: page.CartPage }))
);

const AccountPage = lazy(() =>
  import("../account/AccountPage").then((page) => ({ default: page.AccountPage }))
);

const AdminPortal = lazy(() =>
  import("../admin/AdminPortal").then((module) => ({ default: module.AdminPortal }))
);

function RootRedirect() {
  return <Navigate to={`/${segmentFromLocale(getPreferredLocale())}`} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      {auth && (
        <Route
          path="admin-portal/*"
          element={
            <Suspense fallback={null}>
              <AdminPortal />
            </Suspense>
          }
        />
      )}
      <Route path=":localeSegment" element={<LocaleLayout />}>
        <Route index element={<HomePage />} />
        <Route
          path="storefront"
          element={
            <Suspense fallback={null}>
              <StoreFrontPage />
            </Suspense>
          }
        />
        <Route
          path="storefront/:slug"
          element={
            <Suspense fallback={null}>
              <ProductPage />
            </Suspense>
          }
        />
        <Route
          path="cart"
          element={
            <Suspense fallback={null}>
              <CartPage />
            </Suspense>
          }
        />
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
        {auth && (
          <Route
            path="account"
            element={
              <Suspense fallback={null}>
                <AccountPage />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
