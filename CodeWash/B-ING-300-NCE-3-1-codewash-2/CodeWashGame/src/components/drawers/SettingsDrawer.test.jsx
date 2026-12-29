// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import SettingsDrawer from "./SettingsDrawer";
import I18nProvider from "../../i18n/I18nProvider";
import { createMemoryStorage } from "../../test/helpers";

afterEach(cleanup);

const names = { 1: "Player 1", 2: "Ada", 3: "Player 3" };
const drawer = (
  <SettingsDrawer
    isOpen
    profileNames={names}
    currentProfile={1}
    getProfileStats={() => ({ totalLevel: 0, skills: [] })}
    onSwitchProfile={vi.fn()}
    onRenameProfile={vi.fn()}
    onReset={vi.fn()}
    currentSkills={[]}
  />
);

it("shows the profiles that were never renamed in the current language", () => {
  render(
    <I18nProvider storage={createMemoryStorage()} browserLanguages={["fr"]}>
      {drawer}
    </I18nProvider>,
  );
  expect(screen.getByText(/Joueur 1/)).toBeTruthy();
  expect(screen.getByText(/Ada/)).toBeTruthy();
});
