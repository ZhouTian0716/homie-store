import { Route, Routes } from "react-router";
import { AdminLayout } from "./AdminLayout";
import { AdminHomePage } from "./pages/AdminHomePage";
import { AdminNotFoundPage } from "./pages/AdminNotFoundPage";
import { StockItemsPage } from "./pages/StockItemsPage";
import { UsersPage } from "./pages/UsersPage";

/**
 * Everything under `/admin-portal`, loaded only when someone opens it.
 * English only (Business Plan §5.1), so text here doesn't use translation files.
 */
export function AdminPortal() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<AdminHomePage />} />
        <Route path="stock-items" element={<StockItemsPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="*" element={<AdminNotFoundPage />} />
      </Route>
    </Routes>
  );
}
