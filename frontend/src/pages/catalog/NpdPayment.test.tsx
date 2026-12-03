import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NpdPayment } from "./NpdPayment";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("checks the entered INN directly with FNS and handles the service limit", async () => {
  const now = vi
    .spyOn(Date, "now")
    .mockReturnValue(Date.parse("2026-12-03T22:00:00Z"));
  const fetch = vi
    .fn<(url: string, init: RequestInit) => Promise<Response>>()
    .mockResolvedValueOnce(
      Response.json({ status: true, message: "Данные ФНС" }),
    )
    .mockResolvedValueOnce(
      Response.json(
        { code: "taxpayer.status.service.limited.error" },
        { status: 422 },
      ),
    );
  vi.stubGlobal("fetch", fetch);
  render(<NpdPayment customer />);
  fireEvent.click(screen.getByText("Проверить самозанятость в ФНС"));
  const input = screen.getByLabelText<HTMLInputElement>("ИНН исполнителя");
  const form = screen.getByRole("form", { name: "Проверка статуса НПД" });
  fireEvent.change(input, { target: { value: "000000000000" } });
  fireEvent.submit(form);
  await screen.findByText("Статус НПД активен на 04.12.2026.");
  expect(input.value).toBe("");
  expect(fetch.mock.calls[0][0]).toBe(
    "https://statusnpd.nalog.ru/api/v1/tracker/taxpayer_status",
  );
  expect(fetch.mock.calls[0][1].credentials).toBe("omit");
  expect(JSON.parse(String(fetch.mock.calls[0][1].body))).toEqual({
    inn: "000000000000",
    requestDate: "2026-12-04",
  });

  fireEvent.change(input, { target: { value: "000000000000" } });
  fireEvent.submit(form);
  await screen.findByText("Повторите проверку через 31 сек.");
  expect(fetch).toHaveBeenCalledTimes(1);
  now.mockReturnValue(Date.parse("2026-12-03T22:00:31Z"));
  fireEvent.submit(form);
  await screen.findByText(/ФНС ограничила количество проверок/);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("gives the worker the official receipt link and no INN form", () => {
  render(<NpdPayment customer={false} />);
  expect(
    screen
      .getByRole("link", { name: "Открыть «Мой налог»" })
      .getAttribute("href"),
  ).toBe("https://lknpd.nalog.ru/");
  expect(screen.queryByRole("form")).toBeNull();
});
