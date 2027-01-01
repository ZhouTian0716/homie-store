import { segmentFromLocale } from "@homie/shared";
import { useQuery } from "@tanstack/react-query";
import { Navigate, Route, Routes, useLocation } from "react-router";
import type { AccountPageState } from "../account/AccountPage";
import { getPreferredLocale } from "../app/localePreference";
import { sessionQuery } from "../lib/auth";
import { AdminLayout } from "./AdminLayout";
import { AdminHomePage } from "./pages/AdminHomePage";
import { AdminNotFoundPage } from "./pages/AdminNotFoundPage";
import { ProductEditingPage } from "./pages/ProductEditingPage";
import { ProductsPage } from "./pages/ProductsPage";
import { UsersPage } from "./pages/UsersPage";
import { PoliciesEditingPage } from "./pages/PoliciesEditingPage";

/**
 * Everything under `/admin-portal`, loaded only when someone opens it.
 * English only (Business Plan §5.1), so text here doesn't use translation files.
 *
 * This check only decides what to show, because anyone can download this code. Real data must
 * come from the API through `adminProcedure`.
 */
export function AdminPortal() {
  const { data: session, isPending } = useQuery(sessionQuery);
  const { pathname } = useLocation();

  if (isPending) return null;
  if (!session?.isAdmin) {
    const state: AccountPageState = session ? { notice: "adminOnly" } : { returnTo: pathname };
    return (
      <Navigate to={`/${segmentFromLocale(getPreferredLocale())}/account`} state={state} replace />
    );
  }

  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<AdminHomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:productId/edit" element={<ProductEditingPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="settings/policies" element={<PoliciesEditingPage />} />
        <Route path="*" element={<AdminNotFoundPage />} />
      </Route>
    </Routes>
  );
}
