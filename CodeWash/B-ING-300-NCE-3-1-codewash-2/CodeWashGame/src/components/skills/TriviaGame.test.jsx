// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import TriviaGame from "./TriviaGame";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Fake the API: it sends one question, "Capital of France?", whose answer is "Paris".
const fakeApi = (response_code = 0) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({
      json: async () => ({
        response_code,
        results: [
          {
            question: "Capital%20of%20France%3F",
            correct_answer: "Paris",
            incorrect_answers: ["Rome", "Oslo", "Bern"],
          },
        ],
      }),
    })),
  );

it("shows the question and reports a right answer", async () => {
  fakeApi();
  const onResult = vi.fn();
  render(<TriviaGame difficulty={3} onResult={onResult} />);

  expect(screen.getByText("Loading a question...")).toBeTruthy();
  expect(await screen.findByText("Capital of France?")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Paris" }));
  expect(onResult).toHaveBeenCalledWith(true);
});

it("reports a wrong answer", async () => {
  fakeApi();
  const onResult = vi.fn();
  render(<TriviaGame difficulty={6} onResult={onResult} />);

  fireEvent.click(await screen.findByRole("button", { name: "Rome" }));
  expect(onResult).toHaveBeenCalledWith(false);
});

it("shows an error when the API fails, and retry asks again", async () => {
  fakeApi(5);
  render(<TriviaGame difficulty={1} onResult={vi.fn()} />);
  expect(await screen.findByText(/No question could be loaded/)).toBeTruthy();

  fakeApi();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByText("Capital of France?")).toBeTruthy();
});
