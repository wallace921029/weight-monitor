import { createBrowserRouter } from "react-router";
import AppLayout from "@/components/app-layout";
import AccountPage from "@/pages/account";
import HomePage from "@/pages/home";
import PlazaPage from "@/pages/plaza";

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/plaza", element: <PlazaPage /> },
      { path: "/account", element: <AccountPage /> },
    ],
  },
]);
