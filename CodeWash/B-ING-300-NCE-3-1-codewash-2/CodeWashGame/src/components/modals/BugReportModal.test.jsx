// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from "@testing-library/react";
import BugReportModal from "./BugReportModal";
import { createMemoryStorage } from "../../test/helpers";

// The bug report as the player sees it (TD-23). The outside world (server, files, screen) is faked;
// the real sending is covered by utils/bugReportSender.integration.test.js.

afterEach(cleanup);

const services = (overrides = {}) => ({
  config: { endpoint: "http://reports.test/reports", email: "dev@school.test" },
  storage: createMemoryStorage(),
  errorLog: { entries: () => [] },
  systemInfo: () => ({}),
  now: () => new Date("2026-12-03T10:15:00.000Z"),
  submit: vi.fn(async () => ({ status: "sent", ticketId: "42" })),
  canCapture: false,
  captureScreen: async () => null,
  waitForRepaint: async () => {},
  readImageFile: async () => "data:image/png;base64,FILE",
  ...overrides,
});

const open = (overrides, onClose = vi.fn()) => {
  render(
    <BugReportModal isOpen onClose={onClose} services={services(overrides)} />,
  );
  return onClose;
};
const describeBug = (text) =>
  fireEvent.change(screen.getByLabelText("What happened?"), {
    target: { value: text },
  });
const send = () =>
  act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Send" })),
  );

describe("BugReportModal", () => {
  it("shows nothing while closed", () => {
    const { container } = render(
      <BugReportModal isOpen={false} onClose={() => {}} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("is a form, no longer the old 'Whoa... That sucks...' message", () => {
    open();
    expect(
      screen.getByRole("dialog", { name: "Discovered a bug?" }),
    ).toBeDefined();
    expect(screen.queryByText("Whoa... That sucks...")).toBeNull();
    expect(screen.getByLabelText("What happened?")).toBeDefined();
    expect(screen.getByText("Add a picture")).toBeDefined();
    expect(screen.queryByText("Capture the screen")).toBeNull(); // canCapture: false
  });

  it("sent: shows the report number given by the server", async () => {
    open();
    describeBug("The game froze in a fight");
    await send();
    expect(screen.getByText("#42")).toBeDefined();
    expect(screen.getByText(/was received/)).toBeDefined();
  });

  it("not sent: tells where the file is and that an e-mail was prepared", async () => {
    const result = {
      status: "saved",
      fileName: "bug-report-x.json",
      email: "dev@school.test",
      reason: "Failed to fetch",
    };
    open({ submit: async () => result });
    describeBug("The game froze in a fight");
    await send();
    expect(
      screen.getByText(/could not be sent \(Failed to fetch\)/),
    ).toBeDefined();
    expect(screen.getByText("bug-report-x.json")).toBeDefined();
    expect(
      screen.getByText(/An e-mail to dev@school.test was prepared/),
    ).toBeDefined();
  });

  it("no contact at all: asks to give the file to an adult", async () => {
    const result = {
      status: "saved",
      fileName: "bug-report-x.json",
      email: null,
      reason: null,
    };
    open({
      config: { endpoint: null, email: null },
      submit: async () => result,
    });
    expect(
      screen.getByText(/saved as a file: give it to your teacher or a parent/),
    ).toBeDefined();
    describeBug("The game froze in a fight");
    await send();
    expect(screen.getByText(/No report server is set up/)).toBeDefined();
    expect(
      screen.getByText("Give this file to your teacher or a parent."),
    ).toBeDefined();
  });

  it("failure: says what went wrong", async () => {
    open({ submit: async () => ({ status: "failed", reason: "disk full" }) });
    describeBug("The game froze in a fight");
    await send();
    expect(screen.getByText("Something went wrong: disk full.")).toBeDefined();
  });

  it("an empty description is not sent", async () => {
    const submit = vi.fn();
    open({ submit });
    await send();
    expect(screen.getByRole("alert").textContent).toMatch(/more/);
    expect(submit).not.toHaveBeenCalled();
  });

  it("a captured screen appears as a picture, and can be removed", async () => {
    open({
      canCapture: true,
      captureScreen: async () => "data:image/jpeg;base64,SCREEN",
    });
    await act(async () =>
      fireEvent.click(screen.getByText("Capture the screen")),
    );
    expect(screen.getByAltText("screen-1.jpg")).toBeDefined();
    fireEvent.click(screen.getByLabelText("Remove screen-1.jpg"));
    expect(screen.queryByAltText("screen-1.jpg")).toBeNull();
  });

  it("a picture chosen from a file appears too", async () => {
    open();
    const file = new File(["png"], "bug.png", { type: "image/png" });
    await act(async () =>
      fireEvent.change(screen.getByTestId("bug-report-file"), {
        target: { files: [file] },
      }),
    );
    expect(screen.getByAltText("bug.png")).toBeDefined();
  });

  it("the save can be left out", async () => {
    const submit = vi.fn(async () => ({ status: "sent", ticketId: "1" }));
    open({ submit });
    fireEvent.click(screen.getByLabelText(/Include my game save/));
    describeBug("The game froze in a fight");
    await send();
    expect(submit.mock.calls[0][0].gameFiles).toBeNull();
  });

  it("Cancel, the cross and the dark background close it", () => {
    const onClose = open();
    fireEvent.click(screen.getByText("Cancel"));
    fireEvent.click(screen.getByLabelText("Close"));
    fireEvent.click(document.querySelector(".backdrop-blur-sm"));
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
