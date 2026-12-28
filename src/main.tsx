import { MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { Toaster } from "@/components/ui/toast";
import { applyPalette, getPalette } from "@/lib/palette";
import { applyTheme } from "@/lib/theme";
import { router } from "./router";
import "./index.css";

applyPalette(getPalette());
applyTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
      <Toaster />
    </MotionConfig>
  </StrictMode>,
);
