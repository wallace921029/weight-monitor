import { createBrowserRouter } from "react-router";
import AppLayout from "@/components/app-layout";
import AccountPage from "@/pages/account";
import HistoryPage from "@/pages/history";
import HomePage from "@/pages/home";
import PlazaPage from "@/pages/plaza";
import SettingsPage from "@/pages/settings";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/history", element: <HistoryPage /> },
      { path: "/plaza", element: <PlazaPage /> },
      { path: "/account", element: <AccountPage /> },
      { path: "/settings", element: <SettingsPage /> },
    ],
  },
]);
