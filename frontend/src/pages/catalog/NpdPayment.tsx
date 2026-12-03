import { useEffect, useRef, useState, type FormEvent } from "react";

const statusURL = "https://statusnpd.nalog.ru/api/v1/tracker/taxpayer_status";
const statusPage = "https://npd.nalog.ru/check-status/";
const myTax = "https://lknpd.nalog.ru/";
// FNS limits the public API to two requests per minute per IP address.
let nextCheckAt = 0;

const moscowDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Moscow",
  dateStyle: "short",
});

export function NpdPayment({ customer }: { customer: boolean }) {
  const [inn, setInn] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    setResult("");
    setError("");
    if (!/^[0-9]{12}$/.test(inn)) {
      setError("Введите 12 цифр ИНН исполнителя.");
      return;
    }
    const now = Date.now();
    if (now < nextCheckAt) {
      setError(
        `Повторите проверку через ${Math.ceil((nextCheckAt - now) / 1000)} сек.`,
      );
      return;
    }

    nextCheckAt = now + 31_000;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    const day = moscowDay.format(now);
    try {
      const response = await fetch(statusURL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        body: JSON.stringify({ inn, requestDate: day }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(60_000),
        ]),
      });
      const data = (await response.json().catch(() => undefined)) as
        { status?: unknown; code?: unknown } | undefined;
      if (controller.signal.aborted) return;
      if (
        response.status === 429 ||
        data?.code === "taxpayer.status.service.limited.error"
      ) {
        nextCheckAt = Date.now() + 60_000;
        setError("ФНС ограничила количество проверок. Повторите через минуту.");
      } else if (
        response.status === 422 &&
        data?.code === "validation.failed"
      ) {
        setError("ФНС отклонила ИНН. Проверьте цифры и повторите запрос.");
      } else if (response.ok && typeof data?.status === "boolean") {
        const date = day.split("-").reverse().join(".");
        setResult(
          data.status
            ? `Статус НПД активен на ${date}.`
            : `Статус НПД на ${date} не подтверждён.`,
        );
        setInn("");
      } else {
        setError(
          "Проверка сейчас недоступна. Воспользуйтесь сервисом ФНС по ссылке ниже.",
        );
      }
    } catch {
      if (!controller.signal.aborted) {
        setError(
          "Проверка сейчас недоступна. Воспользуйтесь сервисом ФНС по ссылке ниже.",
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  if (!customer)
    return (
      <p className="gig-text">
        После каждого поступления, включая аванс, оформите чек и отправьте его
        заказчику.{" "}
        <a href={myTax} target="_blank" rel="noreferrer">
          Открыть «Мой налог»
        </a>
      </p>
    );

  return (
    <details className="gig-npd-check">
      <summary>Проверить самозанятость в ФНС</summary>
      <form onSubmit={check} aria-label="Проверка статуса НПД">
        <p id="npd-check-hint" className="small muted">
          Уточните ИНН у исполнителя перед оплатой. Браузер отправит его
          напрямую в ФНС.
        </p>
        <div className="gig-npd-fields">
          <div className="form-field">
            <label htmlFor="npd-inn">ИНН исполнителя</label>
            <input
              id="npd-inn"
              inputMode="numeric"
              autoComplete="off"
              maxLength={12}
              pattern="[0-9]{12}"
              required
              disabled={busy}
              value={inn}
              aria-describedby="npd-check-hint"
              onChange={(event) => {
                setInn(event.target.value);
                setResult("");
                setError("");
              }}
            />
          </div>
          <button
            className="button button-secondary"
            type="submit"
            disabled={busy}
          >
            {busy ? "Проверяем…" : "Проверить ИНН"}
          </button>
        </div>
        {result && (
          <p className="gig-text" role="status">
            {result}
          </p>
        )}
        {error && (
          <p className="gig-text" role="alert">
            {error}
          </p>
        )}
        <a className="small" href={statusPage} target="_blank" rel="noreferrer">
          Проверить на сайте ФНС
        </a>
      </form>
    </details>
  );
}
