import React from "react";
import ReactDOM from "react-dom/client";
import AppLoader from "./AppLoader.jsx";
import I18nProvider from "./i18n/I18nProvider";
import { markStartup } from "./utils/startupMetrics";
import { appErrorLog, installErrorLog } from "./utils/errorLog";
import "./index.css";

markStartup("scriptStart");
// Keeps the errors of the session for the bug report (TD-23).
installErrorLog(appErrorLog, { target: window });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <I18nProvider>
      <AppLoader />
    </I18nProvider>
  </React.StrictMode>,
);

// Full screen scaling
const W = 1920,
  H = 1080;

function fitToScreen() {
  const root = document.getElementById("root");
  root.style.width = W + "px";
  root.style.height = H + "px";
  root.style.transformOrigin = "0 0";
  root.style.transform = `scale(${innerWidth / W}, ${innerHeight / H})`;
}
fitToScreen();
addEventListener("resize", fitToScreen);
