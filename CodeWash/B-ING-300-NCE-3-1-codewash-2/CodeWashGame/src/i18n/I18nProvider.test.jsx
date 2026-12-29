// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import I18nProvider from "./I18nProvider";
import LanguageMenu from "../components/ui/LanguageMenu";
import { useTranslation } from "../hooks/useTranslation";
import { createMemoryStorage } from "../test/helpers";

afterEach(cleanup);

const Title = () => {
  const { t } = useTranslation();
  return <h1>{t("settings.title")}</h1>;
};

const mount = ({ saved, browserLanguages = [], onToggle } = {}) => {
  const storage = createMemoryStorage(saved ? { language_v1: saved } : {});
  render(
    <I18nProvider storage={storage} browserLanguages={browserLanguages}>
      <Title />
      <LanguageMenu onToggle={onToggle} />
    </I18nProvider>,
  );
  return storage;
};
const title = () => screen.getByRole("heading").textContent;

describe("I18nProvider", () => {
  it("without a provider, the game is in English (tests of the components)", () => {
    render(<Title />);
    expect(title()).toBe("Settings");
  });

  it("starts in the language of the browser when nothing was chosen", () => {
    mount({ browserLanguages: ["fr-FR", "en-US"] });
    expect(title()).toBe("Réglages");
    expect(document.documentElement.lang).toBe("fr");
    expect(document.title).toBe("CodeWash - RPG de progression");
  });

  it("the saved choice wins over the browser", () => {
    mount({ saved: "en", browserLanguages: ["fr-FR"] });
    expect(title()).toBe("Settings");
    expect(document.documentElement.lang).toBe("en");
  });

  it("English when the browser speaks a language the game does not have", () => {
    mount({ browserLanguages: ["ja-JP"] });
    expect(title()).toBe("Settings");
  });
});

describe("LanguageMenu", () => {
  const menuButton = () => screen.getByRole("button", { expanded: false });

  it("shows the current language and lists every language, each in its own language", () => {
    mount({ saved: "fr" });
    expect(menuButton().textContent).toBe("fr");
    expect(menuButton().getAttribute("aria-label")).toBe("Langue");
    expect(screen.queryByRole("button", { name: "English" })).toBeNull();

    fireEvent.click(menuButton());
    expect(screen.getByRole("button", { name: "English" })).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Français" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("choosing a language changes every text at once, saves it and closes the list", () => {
    const onToggle = vi.fn();
    const storage = mount({ saved: "en", onToggle });
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByRole("button", { name: "Français" }));

    expect(title()).toBe("Réglages");
    expect(storage.getItem("language_v1")).toBe("fr");
    expect(document.documentElement.lang).toBe("fr");
    expect(screen.queryByRole("button", { name: "English" })).toBeNull();
    expect(onToggle).toHaveBeenCalledTimes(2); // a click sound on open and on choice
  });

  it("closes without change when the button is clicked again", () => {
    const storage = mount({ saved: "en" });
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByRole("button", { expanded: true }));
    expect(screen.queryByRole("button", { name: "Français" })).toBeNull();
    expect(storage.getItem("language_v1")).toBe("en");
  });
});

describe("setLanguage", () => {
  it("ignores a language the game does not have", () => {
    const storage = createMemoryStorage();
    const AskGerman = () => {
      const { language, setLanguage } = useTranslation();
      return <button onClick={() => setLanguage("de")}>{language}</button>;
    };
    render(
      <I18nProvider storage={storage} browserLanguages={[]}>
        <AskGerman />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button").textContent).toBe("en");
    expect(storage.getItem("language_v1")).toBeNull();
  });
});
