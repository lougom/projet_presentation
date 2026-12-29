import React from "react";
import { Camera, CheckCircle, ImagePlus, Mail, X } from "lucide-react";
import { useBugReport } from "../../hooks/useBugReport";
import { useTranslation } from "../../hooks/useTranslation";
import { MAX_DESCRIPTION_LENGTH, MAX_SCREENSHOTS } from "../../utils/bugReport";

// Bug report (TD-23, docs_justif/BUG_REPORT.md). The form lives in its own component, mounted only
// while the modal is open, so closing the modal forgets the report that was being written.

const BUTTON =
  "py-3 px-6 rounded-lg font-bold uppercase tracking-wider transition-all border-2";
const SECONDARY = `${BUTTON} bg-stone-700 hover:bg-stone-600 text-white border-stone-500`;
const PRIMARY = `${BUTTON} bg-green-700 hover:bg-green-600 text-white border-green-500`;

const Screenshots = ({ report }) => {
  const { t } = useTranslation();
  return (
    <div className="mb-4">
      <p className="text-stone-300 font-bold mb-2">
        {t("bugReport.pictures", {
          count: report.screenshots.length,
          max: MAX_SCREENSHOTS,
        })}
      </p>
      <div className="flex gap-3 flex-wrap mb-3">
        {report.screenshots.map((shot, index) => (
          <div key={`${shot.name}-${index}`} className="relative">
            <img
              src={shot.dataUrl}
              alt={shot.name}
              className="w-32 h-20 object-cover rounded border-2 border-stone-600"
            />
            <button
              type="button"
              aria-label={t("bugReport.removePicture", { name: shot.name })}
              onClick={() => report.removeScreenshot(index)}
              className="absolute -top-2 -right-2 bg-red-700 rounded-full p-1 text-white"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        {report.canCapture && (
          <button
            type="button"
            onClick={report.capture}
            disabled={!report.canAddScreenshot}
            className={SECONDARY}
          >
            <Camera size={18} className="inline mr-2" />
            {t("bugReport.capture")}
          </button>
        )}
        <label className={`${SECONDARY} cursor-pointer`}>
          <ImagePlus size={18} className="inline mr-2" />
          {t("bugReport.addPicture")}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={!report.canAddScreenshot}
            onChange={(event) => report.addImageFiles(event.target.files)}
            className="hidden"
            data-testid="bug-report-file"
          />
        </label>
      </div>
    </div>
  );
};

const Destination = ({ config }) => {
  const { t } = useTranslation();
  if (config.endpoint) return t("bugReport.destination.server");
  if (config.email)
    return t("bugReport.destination.email", { email: config.email });
  return t("bugReport.destination.file");
};

const ReportForm = ({ report, onClose }) => {
  const { t } = useTranslation();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        report.send();
      }}
    >
      <label
        htmlFor="bug-report-description"
        className="block text-stone-300 font-bold mb-2"
      >
        {t("bugReport.description")}
      </label>
      <textarea
        id="bug-report-description"
        value={report.description}
        onChange={(event) => report.setDescription(event.target.value)}
        maxLength={MAX_DESCRIPTION_LENGTH}
        rows={4}
        autoFocus
        placeholder={t("bugReport.placeholder")}
        className="w-full bg-black/40 text-white border-2 border-stone-600 rounded-lg p-3 mb-4 text-lg"
      />
      <Screenshots report={report} />
      <label className="flex items-center gap-2 text-stone-300 mb-2">
        <input
          type="checkbox"
          checked={report.includeSave}
          onChange={(event) => report.setIncludeSave(event.target.checked)}
        />
        {t("bugReport.includeSave")}
      </label>
      <p className="text-stone-500 text-sm mb-4">
        {t("bugReport.alwaysIncluded")} <Destination config={report.config} />
      </p>
      {report.error && (
        <p role="alert" className="text-red-400 mb-4">
          {t(report.error.key, report.error.params)}
        </p>
      )}
      <div className="flex gap-4">
        <button
          type="button"
          onClick={onClose}
          className={`flex-1 ${SECONDARY}`}
        >
          {t("common.cancel")}
        </button>
        <button
          type="submit"
          disabled={report.phase === "sending"}
          className={`flex-1 ${PRIMARY}`}
        >
          {t(
            report.phase === "sending" ? "bugReport.sending" : "bugReport.send",
          )}
        </button>
      </div>
    </form>
  );
};

const ResultMessage = ({ result }) => {
  const { t } = useTranslation();
  if (result.status === "sent") {
    return (
      <p className="text-green-400 text-xl">
        <CheckCircle className="inline mr-2" />
        {t("bugReport.result.sentBefore")}{" "}
        <span className="font-bold">#{result.ticketId}</span>{" "}
        {t("bugReport.result.sentAfter")}
      </p>
    );
  }
  if (result.status === "saved") {
    return (
      <div className="text-stone-300 text-lg space-y-2">
        <p>
          {result.reason
            ? t("bugReport.result.notSent", { reason: result.reason })
            : t("bugReport.result.noServer")}{" "}
          <span className="font-bold text-white">{result.fileName}</span>.
        </p>
        <p>
          <Mail className="inline mr-2" size={20} />
          {result.email
            ? t("bugReport.result.email", { email: result.email })
            : t("bugReport.result.giveFile")}
        </p>
      </div>
    );
  }
  return (
    <p className="text-red-400 text-lg">
      {t("bugReport.result.failed", { reason: result.reason })}
    </p>
  );
};

const BugReportDialog = ({ onClose, services }) => {
  const { t } = useTranslation();
  const report = useBugReport(services);
  if (report.phase === "capturing") return null; // hidden, so the capture shows the game

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <div
        role="dialog"
        aria-labelledby="bug-report-title"
        className="relative bg-stone-900 border-4 border-stone-600 rounded-2xl p-8 w-[720px] shadow-2xl"
      >
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
        >
          <X size={24} />
        </button>
        <h2
          id="bug-report-title"
          className="text-3xl font-bold text-slate-300 uppercase tracking-wider mb-6"
        >
          {t("bugReport.title")}
        </h2>
        {report.phase === "done" ? (
          <>
            <ResultMessage result={report.result} />
            <button
              type="button"
              onClick={onClose}
              className={`mt-6 w-full ${SECONDARY}`}
            >
              {t("common.close")}
            </button>
          </>
        ) : (
          <ReportForm report={report} onClose={onClose} />
        )}
      </div>
    </div>
  );
};

/** `services` replaces the real outside world in tests (see useBugReport). */
const BugReportModal = ({ isOpen, onClose, services }) =>
  isOpen ? <BugReportDialog onClose={onClose} services={services} /> : null;

export default BugReportModal;
