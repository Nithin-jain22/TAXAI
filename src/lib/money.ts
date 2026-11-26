import Decimal from "decimal.js";

// TaxAI Statutory Money Helpers — strict Decimal.js with HALF_UP rounding
Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export function d(val: number | string | Decimal): Decimal {
  if (val instanceof Decimal) return val;
  if (val === "" || val === null || val === undefined) return new Decimal(0);
  return new Decimal(val);
}

export function round2(val: number | string | Decimal): number {
  return d(val).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

export function formatINR(val: number | string | Decimal): string {
  const num = round2(val);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function calcItemProfit(purchasePrice: number, sellingPrice: number) {
  const buy = d(purchasePrice);
  const sell = d(sellingPrice);
  const profit = sell.minus(buy);
  const marginPct = sell.gt(0) ? profit.div(sell).mul(100) : new Decimal(0);
  return {
    unitProfit: round2(profit),
    marginPct: round2(marginPct),
  };
}

export function calcLineTotals(params: {
  qty: number;
  unitPurchasePrice: number;
  unitSellingPrice: number;
  discountPct: number;
  gstRate: number;
  isInterState: boolean;
}) {
  const qty = d(params.qty);
  const grossSell = qty.mul(d(params.unitSellingPrice));
  const discountAmt = grossSell.mul(d(params.discountPct)).div(100);
  const taxableValue = grossSell.minus(discountAmt);
  const totalGst = taxableValue.mul(d(params.gstRate)).div(100);

  const cgst = params.isInterState ? new Decimal(0) : totalGst.div(2);
  const sgst = params.isInterState ? new Decimal(0) : totalGst.div(2);
  const igst = params.isInterState ? totalGst : new Decimal(0);

  const lineTotal = taxableValue.plus(totalGst);
  const lineCogs = qty.mul(d(params.unitPurchasePrice));
  // Profit is strictly computed on tax-exclusive taxableValue minus COGS
  const lineProfit = taxableValue.minus(lineCogs);

  return {
    taxableValue: round2(taxableValue),
    cgst: round2(cgst),
    sgst: round2(sgst),
    igst: round2(igst),
    lineTotal: round2(lineTotal),
    lineCogs: round2(lineCogs),
    lineProfit: round2(lineProfit),
  };
}
