// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import App from "./App";
import I18nProvider from "./i18n/I18nProvider";
import { createFakeAudio } from "./test/helpers";

// The real game screen in French, as main.jsx mounts it (TD-24, docs_justif/TRANSLATION.md).

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("Audio", createFakeAudio().FakeAudio);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderGame = () => {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  return render(
    <I18nProvider browserLanguages={[]}>
      <App />
    </I18nProvider>,
    { container: root },
  );
};

describe("App in French", () => {
  it("the screens, the buttons and the game data are in French", () => {
    localStorage.setItem("language_v1", "fr");
    renderGame();
    for (const title of ["Réglages", "Thèmes et cosmétiques", "Succès"]) {
      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    }
    expect(
      screen.getByRole("button", { name: "Signaler un bug" }),
    ).toBeTruthy();
    expect(screen.getAllByText("Table d'enchantement").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText("Cuivre").length).toBeGreaterThan(0);
    expect(screen.queryByText("Enchanting Table")).toBeNull();
  });

  it("the language menu switches the whole game to English and remembers it", () => {
    localStorage.setItem("language_v1", "fr");
    renderGame();
    fireEvent.click(screen.getByRole("button", { name: "Langue" }));
    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(screen.getByRole("heading", { name: "Settings" })).toBeTruthy();
    expect(screen.getAllByText("Enchanting Table").length).toBeGreaterThan(0);
    expect(localStorage.getItem("language_v1")).toBe("en");
  });
});
