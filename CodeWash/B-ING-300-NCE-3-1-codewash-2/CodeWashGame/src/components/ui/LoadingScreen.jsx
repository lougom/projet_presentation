import React, { useEffect } from "react";
import { markStartup } from "../../utils/startupMetrics";
import { useTranslation } from "../../hooks/useTranslation";

/** Full-screen loading view with a progress bar and the percentage of assets loaded. */
const LoadingScreen = ({ percent, done, total }) => {
  const { t } = useTranslation();
  useEffect(() => {
    markStartup("loadingShown");
  }, []);

  return (
    <div
      role="progressbar"
      aria-label={t("loading.label")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="w-full h-full flex flex-col items-center justify-center bg-stone-900 text-stone-100 gap-6"
    >
      <h1 className="text-4xl tracking-widest uppercase">
        {t("loading.title")}
      </h1>
      <div className="w-[640px] h-8 bg-stone-700 border-4 border-stone-500 p-1">
        <div
          className="h-full bg-green-500 transition-[width] duration-150"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="text-2xl font-bold" data-testid="loading-percent">
        {percent}%
      </p>
      <p className="text-sm text-stone-400">
        {t("loading.files", { done, total })}
      </p>
    </div>
  );
};

export default LoadingScreen;
