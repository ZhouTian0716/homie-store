import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Provider as ReduxProvider } from "react-redux";
import { ToastContainer } from "react-toastify";
import { queryClient } from "../lib/queryClient";
import { store } from "../state/store";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        {children}
        <ToastContainer position="bottom-right" />
      </QueryClientProvider>
    </ReduxProvider>
  );
}
