import { useState } from "react";
import { I18nProvider } from "react-aria-components/I18nProvider";
import {
  Slider,
  SliderFill,
  SliderThumb,
  SliderTrack,
} from "react-aria-components/Slider";
import { payKopecks, type FilterErrors } from "./filters";

const defaultCeiling = 20000;

function rubles(value: string) {
  const amount = payKopecks(value.trim());
  return Number.isFinite(amount) ? amount / 100 : undefined;
}

function scaleCeiling(amount = 0) {
  return Math.max(
    defaultCeiling,
    Math.ceil(amount / defaultCeiling) * defaultCeiling,
  );
}

export function CatalogPayRange({
  minPay,
  maxPay,
  errors,
  onChange,
}: {
  minPay: string;
  maxPay: string;
  errors: FilterErrors;
  onChange: (minPay: string, maxPay: string) => void;
}) {
  const minimum = rubles(minPay);
  const maximum = rubles(maxPay);
  const [ceiling, setCeiling] = useState(() =>
    scaleCeiling(Math.max(minimum ?? 0, maximum ?? 0)),
  );
  const lower = Math.floor(minimum ?? 0);
  const upper = Math.max(lower, Math.ceil(maximum ?? ceiling));

  return (
    <div className="catalog-pay-range">
      <div className="catalog-pay-amounts">
        {(
          [
            ["minPay", "Оплата от, ₽", "0", minPay],
            ["maxPay", "Оплата до, ₽", "Без лимита", maxPay],
          ] as const
        ).map(([field, label, placeholder, value]) => {
          const id = `filter-${field}`;
          return (
            <div key={field}>
              <label htmlFor={id}>{label}</label>
              <input
                id={id}
                name={field}
                inputMode="decimal"
                placeholder={placeholder}
                value={value}
                aria-invalid={!!errors[field]}
                aria-describedby={errors[field] ? `${id}-error` : undefined}
                onChange={(event) => {
                  const next = event.target.value;
                  setCeiling((previous) =>
                    Math.max(previous, scaleCeiling(rubles(next))),
                  );
                  onChange(
                    field === "minPay" ? next : minPay,
                    field === "maxPay" ? next : maxPay,
                  );
                }}
              />
              {errors[field] && (
                <span id={`${id}-error`} className="field-error" role="alert">
                  {errors[field]}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <I18nProvider locale="ru-RU">
        <Slider
          aria-label="Диапазон оплаты"
          maxValue={ceiling}
          formatOptions={{
            style: "currency",
            currency: "RUB",
            maximumFractionDigits: 0,
          }}
          value={[lower, upper]}
          onChange={([nextLower, nextUpper]) => {
            let from = minPay;
            let to = maxPay;
            if (nextLower !== lower)
              from =
                nextLower > 0
                  ? String(Math.min(nextLower, maximum ?? ceiling))
                  : "";
            if (nextUpper !== upper)
              to =
                nextUpper < ceiling
                  ? String(Math.max(nextUpper, minimum ?? 0))
                  : "";
            onChange(from, to);
          }}
        >
          <SliderTrack className="catalog-pay-track">
            <SliderFill className="catalog-pay-fill" />
            <SliderThumb
              index={0}
              aria-label="Минимальная оплата"
              className="catalog-pay-thumb"
            />
            <SliderThumb
              index={1}
              aria-label="Максимальная оплата"
              className="catalog-pay-thumb"
            />
          </SliderTrack>
        </Slider>
      </I18nProvider>
    </div>
  );
}
