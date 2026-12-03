import type {
  Gig,
  PaymentMethod,
  PaymentTiming,
} from "@/shared/api/generated/api";

export const paymentTimingLabels = {
  by_agreement: "По договорённости",
  before_work: "До начала работы",
  after_work: "После выполнения",
  advance_and_balance: "Аванс до работы, остаток после",
} satisfies Record<PaymentTiming, string>;

export const paymentMethodLabels = {
  by_agreement: "По договорённости",
  cash: "Наличными",
  bank_transfer: "Переводом на карту или счёт",
} satisfies Record<PaymentMethod, string>;

export function formatGigPayment(
  payment: Pick<
    Gig,
    "paymentTiming" | "paymentMethod" | "requiresSelfEmployed"
  >,
) {
  const timing = payment.paymentTiming ?? "by_agreement";
  const method = payment.paymentMethod ?? "by_agreement";
  const terms = [
    timing !== "by_agreement" ? paymentTimingLabels[timing] : "",
    method !== "by_agreement" ? paymentMethodLabels[method] : "",
  ].filter(Boolean);
  if (!terms.length) terms.push("По договорённости");
  if (payment.requiresSelfEmployed) terms.push("Самозанятый с чеком");
  return terms.join(" · ");
}
