import * as XLSX from "xlsx";
import { getLivePrice, type LivePrice } from "./yahoo";

export type Holding = {
  ticker: string;
  companyName: string | null;
  pricePaid: number | null;
  currentPrice: number | null;
  percentChange: number | null;
  sector: string | null;
  quantity: number | null;
  totalValuePaid: number | null;
  totalValue: number | null;
};

export type SoldHolding = {
  ticker: string;
  companyName: string | null;
  pricePaid: number | null;
  salePrice: number | null;
  percentChange: number | null;
  sector: string | null;
  quantitySold: number | null;
  costBasis: number | null;
  proceeds: number | null;
  realizedGain: number | null;
};

export type SectorAllocation = {
  sector: string;
  capital: number | null;
  percentOfPortfolio: number | null;
};

export type PortfolioSummary = {
  totalValue: number | null;
  totalValuePaid: number | null;
  percentChange: number | null;
  numberOfHoldings: number | null;
  cash: number | null;
  realizedGain: number | null;
  percentChangeInclRealized: number | null;
};

export type YtdHolding = {
  ticker: string;
  companyName: string | null;
  priceJan1: number | null;
  priceToday: number | null;
  percentChange: number | null;
  dayChangePercent: number | null;
  shares: number | null;
  totalPricePaid: number | null;
  totalCurrentPrice: number | null;
  sector: string | null;
};

export type YtdSectorPerformance = {
  sector: string;
  percentChange: number | null;
};

export type PortfolioData = {
  summary: PortfolioSummary;
  holdings: Holding[];
  soldHoldings: SoldHolding[];
  sectorAllocation: SectorAllocation[];
  ytdHoldings: YtdHolding[];
  ytdSectorPerformance: YtdSectorPerformance[];
  ytdPortfolioReturn: number | null;
  lastUpdated: string;
};

type Row = unknown[];

type HeaderCell = { col: number; text: string };

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  return String(value).trim();
}

function cellNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number(value.replace(/[,%$]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function getRuns(row: Row): HeaderCell[][] {
  const runs: HeaderCell[][] = [];
  let current: HeaderCell[] = [];
  row.forEach((value, col) => {
    const text = cellText(value);
    if (text) {
      current.push({ col, text });
    } else if (current.length) {
      runs.push(current);
      current = [];
    }
  });
  if (current.length) runs.push(current);
  return runs;
}

function findCol(run: HeaderCell[], matcher: RegExp): number | undefined {
  return run.find((c) => matcher.test(c.text))?.col;
}

function parsePortfolioSheet(rows: Row[]): {
  summary: PortfolioSummary;
  holdings: Holding[];
  soldHoldings: SoldHolding[];
  sectorAllocation: SectorAllocation[];
} {
  let summaryRun: HeaderCell[] | undefined;
  let summaryRowIndex = -1;
  let holdingsRun: HeaderCell[] | undefined;
  let holdingsRowIndex = -1;
  // Below the live holdings table sits a second "Positions Sold" table that
  // reuses the same "Tickers" header label — this is its second occurrence.
  let soldHoldingsRun: HeaderCell[] | undefined;
  let soldHoldingsRowIndex = -1;
  let sectorRun: HeaderCell[] | undefined;
  let sectorRowIndex = -1;

  rows.forEach((row, rowIndex) => {
    const runs = getRuns(row);
    for (const run of runs) {
      const texts = run.map((c) => c.text.toLowerCase());
      if (!summaryRun && texts.some((t) => t.includes("# of holdings"))) {
        summaryRun = run;
        summaryRowIndex = rowIndex;
      }
      if (texts.some((t) => /^tickers?$/.test(t))) {
        if (!holdingsRun) {
          holdingsRun = run;
          holdingsRowIndex = rowIndex;
        } else if (!soldHoldingsRun && rowIndex > holdingsRowIndex) {
          soldHoldingsRun = run;
          soldHoldingsRowIndex = rowIndex;
        }
      }
      if (
        !sectorRun &&
        run.length <= 3 &&
        texts.some((t) => t === "sector") &&
        !texts.some((t) => /^tickers?$/.test(t))
      ) {
        sectorRun = run;
        sectorRowIndex = rowIndex;
      }
    }
  });

  const summary: PortfolioSummary = {
    totalValue: null,
    totalValuePaid: null,
    percentChange: null,
    numberOfHoldings: null,
    cash: null,
    realizedGain: null,
    percentChangeInclRealized: null,
  };

  if (summaryRun && rows[summaryRowIndex + 1]) {
    const valueRow = rows[summaryRowIndex + 1];
    const totalValueCol = findCol(summaryRun, /^total value$/i);
    const totalValuePaidCol = findCol(summaryRun, /^total value paid$/i);
    const percentChangeCol = summaryRun.find(
      (c) => c.text.toLowerCase() === "% change"
    )?.col;
    const holdingsCol = findCol(summaryRun, /# of holdings/i);
    const cashCol = findCol(summaryRun, /^cash$/i);
    const realizedGainCol = findCol(summaryRun, /realized gain/i);
    const percentInclCol = findCol(summaryRun, /% change incl/i);

    summary.totalValue =
      totalValueCol !== undefined ? cellNumber(valueRow[totalValueCol]) : null;
    summary.totalValuePaid =
      totalValuePaidCol !== undefined
        ? cellNumber(valueRow[totalValuePaidCol])
        : null;
    summary.percentChange =
      percentChangeCol !== undefined
        ? cellNumber(valueRow[percentChangeCol])
        : null;
    summary.numberOfHoldings =
      holdingsCol !== undefined ? cellNumber(valueRow[holdingsCol]) : null;
    summary.cash = cashCol !== undefined ? cellNumber(valueRow[cashCol]) : null;
    summary.realizedGain =
      realizedGainCol !== undefined
        ? cellNumber(valueRow[realizedGainCol])
        : null;
    summary.percentChangeInclRealized =
      percentInclCol !== undefined ? cellNumber(valueRow[percentInclCol]) : null;
  }

  const holdings: Holding[] = [];
  if (holdingsRun) {
    const tickerCol = findCol(holdingsRun, /^tickers?$/i)!;
    const nameCol = findCol(holdingsRun, /company name/i);
    const pricePaidCol = findCol(holdingsRun, /^price paid$/i);
    const currentPriceCol = findCol(holdingsRun, /current share price/i);
    const percentChangeCol = holdingsRun.find(
      (c) => c.text.toLowerCase() === "% change"
    )?.col;
    const sectorCol = findCol(holdingsRun, /^sector$/i);
    const quantityCol = findCol(holdingsRun, /^quantity$/i);
    const totalValuePaidCol = findCol(holdingsRun, /^total value paid$/i);
    const totalValueCol = findCol(holdingsRun, /^total value$/i);

    for (let r = holdingsRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      const ticker = cellText(row?.[tickerCol]);
      if (!ticker) break;

      const quantity = quantityCol !== undefined ? cellNumber(row[quantityCol]) : null;
      const totalValue =
        totalValueCol !== undefined ? cellNumber(row[totalValueCol]) : null;
      // A second "positions sold" table below the live holdings reuses the
      // same header labels but has no quantity/market value — treat a row
      // with neither as the end of the live holdings table.
      if (quantity === null && totalValue === null) break;

      holdings.push({
        ticker,
        companyName: nameCol !== undefined ? cellText(row[nameCol]) || null : null,
        pricePaid: pricePaidCol !== undefined ? cellNumber(row[pricePaidCol]) : null,
        currentPrice:
          currentPriceCol !== undefined ? cellNumber(row[currentPriceCol]) : null,
        percentChange:
          percentChangeCol !== undefined ? cellNumber(row[percentChangeCol]) : null,
        sector: sectorCol !== undefined ? cellText(row[sectorCol]) || null : null,
        quantity,
        totalValuePaid:
          totalValuePaidCol !== undefined
            ? cellNumber(row[totalValuePaidCol])
            : null,
        totalValue,
      });
    }
  }

  const soldHoldings: SoldHolding[] = [];
  if (soldHoldingsRun) {
    const tickerCol = findCol(soldHoldingsRun, /^tickers?$/i)!;
    const nameCol = findCol(soldHoldingsRun, /company name/i);
    const pricePaidCol = findCol(soldHoldingsRun, /^price paid$/i);
    const salePriceCol = findCol(soldHoldingsRun, /^sale price$/i);
    const percentChangeCol = soldHoldingsRun.find(
      (c) => c.text.toLowerCase() === "% change"
    )?.col;
    const sectorCol = findCol(soldHoldingsRun, /^sector$/i);
    const quantitySoldCol = findCol(soldHoldingsRun, /quantity sold/i);
    const costBasisCol = findCol(soldHoldingsRun, /^cost basis$/i);
    const proceedsCol = findCol(soldHoldingsRun, /^proceeds$/i);
    const realizedGainCol = findCol(soldHoldingsRun, /realized gain/i);

    for (let r = soldHoldingsRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      const ticker = cellText(row?.[tickerCol]);
      if (!ticker) break;

      soldHoldings.push({
        ticker,
        companyName: nameCol !== undefined ? cellText(row[nameCol]) || null : null,
        pricePaid: pricePaidCol !== undefined ? cellNumber(row[pricePaidCol]) : null,
        salePrice: salePriceCol !== undefined ? cellNumber(row[salePriceCol]) : null,
        percentChange:
          percentChangeCol !== undefined ? cellNumber(row[percentChangeCol]) : null,
        sector: sectorCol !== undefined ? cellText(row[sectorCol]) || null : null,
        quantitySold: quantitySoldCol !== undefined ? cellNumber(row[quantitySoldCol]) : null,
        costBasis: costBasisCol !== undefined ? cellNumber(row[costBasisCol]) : null,
        proceeds: proceedsCol !== undefined ? cellNumber(row[proceedsCol]) : null,
        realizedGain: realizedGainCol !== undefined ? cellNumber(row[realizedGainCol]) : null,
      });
    }
  }

  const sectorAllocation: SectorAllocation[] = [];
  if (sectorRun) {
    const sectorCol = findCol(sectorRun, /^sector$/i)!;
    const capitalCol = findCol(sectorRun, /^capital$/i);
    const percentCol = findCol(sectorRun, /% of port/i);

    for (let r = sectorRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      const sector = cellText(row?.[sectorCol]);
      if (!sector) break;
      sectorAllocation.push({
        sector,
        capital: capitalCol !== undefined ? cellNumber(row[capitalCol]) : null,
        percentOfPortfolio:
          percentCol !== undefined ? cellNumber(row[percentCol]) : null,
      });
    }
  }

  return { summary, holdings, soldHoldings, sectorAllocation };
}

/** Total Price Paid vs. Total Current Price across all YTD-tab holdings — matches the
 * per-row "% Change" formula in the spreadsheet, aggregated to a single portfolio figure. */
function computeYtdPortfolioReturn(holdings: YtdHolding[]): number | null {
  let paid = 0;
  let current = 0;
  let any = false;
  for (const h of holdings) {
    if (h.totalPricePaid !== null && h.totalCurrentPrice !== null) {
      paid += h.totalPricePaid;
      current += h.totalCurrentPrice;
      any = true;
    }
  }
  return any && paid !== 0 ? current / paid - 1 : null;
}

/** A position sold during the year, as listed under "Positions Sold YTD". */
type YtdSoldPosition = {
  sector: string | null;
  costAtJan1: number | null;
  proceeds: number | null;
};

function parseYtdSheet(rows: Row[]): {
  ytdHoldings: YtdHolding[];
  ytdSectorPerformance: YtdSectorPerformance[];
  ytdPortfolioReturn: number | null;
  /** The Total row's Jan 1 cost basis (the YTD return's fixed denominator). */
  ytdTotalPaid: number | null;
  ytdSold: YtdSoldPosition[];
} {
  let holdingsRun: HeaderCell[] | undefined;
  let holdingsRowIndex = -1;
  let sectorRun: HeaderCell[] | undefined;
  let sectorRowIndex = -1;
  // The "Total" row below the holdings carries the sheet's official YTD
  // totals — its cost basis folds in positions sold during the year.
  let totalRowIndex = -1;
  // "Positions Sold YTD" reuses the "Ticker" header label further down.
  let soldRun: HeaderCell[] | undefined;
  let soldRowIndex = -1;

  rows.forEach((row, rowIndex) => {
    const runs = getRuns(row);
    for (const run of runs) {
      const texts = run.map((c) => c.text.toLowerCase());
      if (!holdingsRun && texts.some((t) => /^tickers?$/.test(t))) {
        holdingsRun = run;
        holdingsRowIndex = rowIndex;
      } else if (
        holdingsRun &&
        !soldRun &&
        rowIndex > holdingsRowIndex &&
        texts.some((t) => /^tickers?$/.test(t)) &&
        texts.some((t) => t === "proceeds")
      ) {
        soldRun = run;
        soldRowIndex = rowIndex;
      }
      if (holdingsRun && totalRowIndex === -1 && rowIndex > holdingsRowIndex && texts.includes("total")) {
        totalRowIndex = rowIndex;
      }
      if (
        !sectorRun &&
        run.length <= 3 &&
        texts.some((t) => t === "sector") &&
        !texts.some((t) => /^tickers?$/.test(t))
      ) {
        sectorRun = run;
        sectorRowIndex = rowIndex;
      }
    }
  });

  const ytdHoldings: YtdHolding[] = [];
  if (holdingsRun) {
    const tickerCol = findCol(holdingsRun, /^tickers?$/i)!;
    const nameCol = findCol(holdingsRun, /company name/i);
    const priceJan1Col = findCol(holdingsRun, /jan/i);
    const priceTodayCol = findCol(holdingsRun, /price today/i);
    const percentChangeCol = holdingsRun.find(
      (c) => c.text.toLowerCase() === "% change"
    )?.col;
    const dayChangeCol = findCol(holdingsRun, /day change/i);
    const sharesCol = findCol(holdingsRun, /^shares$/i);
    const totalPricePaidCol = findCol(holdingsRun, /total price paid/i);
    const totalCurrentPriceCol = findCol(holdingsRun, /total current price/i);
    const sectorCol = findCol(holdingsRun, /^sector$/i);

    for (let r = holdingsRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      const ticker = cellText(row?.[tickerCol]);
      if (!ticker) break;
      ytdHoldings.push({
        ticker,
        companyName: nameCol !== undefined ? cellText(row[nameCol]) || null : null,
        priceJan1: priceJan1Col !== undefined ? cellNumber(row[priceJan1Col]) : null,
        priceToday:
          priceTodayCol !== undefined ? cellNumber(row[priceTodayCol]) : null,
        percentChange:
          percentChangeCol !== undefined ? cellNumber(row[percentChangeCol]) : null,
        dayChangePercent:
          dayChangeCol !== undefined ? cellNumber(row[dayChangeCol]) : null,
        shares: sharesCol !== undefined ? cellNumber(row[sharesCol]) : null,
        totalPricePaid:
          totalPricePaidCol !== undefined
            ? cellNumber(row[totalPricePaidCol])
            : null,
        totalCurrentPrice:
          totalCurrentPriceCol !== undefined
            ? cellNumber(row[totalCurrentPriceCol])
            : null,
        sector: sectorCol !== undefined ? cellText(row[sectorCol]) || null : null,
      });
    }
  }

  const ytdSectorPerformance: YtdSectorPerformance[] = [];
  if (sectorRun) {
    const sectorCol = findCol(sectorRun, /^sector$/i)!;
    const percentCol = sectorRun.find((c) => c.text.toLowerCase() === "% change")
      ?.col;

    for (let r = sectorRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      const sector = cellText(row?.[sectorCol]);
      if (!sector) break;
      ytdSectorPerformance.push({
        sector,
        percentChange: percentCol !== undefined ? cellNumber(row[percentCol]) : null,
      });
    }
  }

  // Prefer the sheet's own "Total" row: it adds back the Jan 1 basis of
  // positions sold during the year, which a plain sum of the still-held rows
  // would miss. Fall back to that plain sum if the row isn't there.
  let ytdPortfolioReturn = computeYtdPortfolioReturn(ytdHoldings);
  let ytdTotalPaid: number | null = null;
  if (holdingsRun && totalRowIndex !== -1) {
    const totalRow = rows[totalRowIndex];
    const paidCol = findCol(holdingsRun, /total price paid/i);
    const currentCol = findCol(holdingsRun, /total current price/i);
    const paid = paidCol !== undefined ? cellNumber(totalRow[paidCol]) : null;
    const current = currentCol !== undefined ? cellNumber(totalRow[currentCol]) : null;
    if (paid && current !== null) {
      ytdPortfolioReturn = current / paid - 1;
      ytdTotalPaid = paid;
    }
  }

  const ytdSold: YtdSoldPosition[] = [];
  if (soldRun) {
    const tickerCol = findCol(soldRun, /^tickers?$/i)!;
    const sectorCol = findCol(soldRun, /^sector$/i);
    const costCol = findCol(soldRun, /cost at jan/i);
    const proceedsCol = findCol(soldRun, /^proceeds$/i);
    for (let r = soldRowIndex + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!cellText(row?.[tickerCol])) break;
      ytdSold.push({
        sector: sectorCol !== undefined ? cellText(row[sectorCol]) || null : null,
        costAtJan1: costCol !== undefined ? cellNumber(row[costCol]) : null,
        proceeds: proceedsCol !== undefined ? cellNumber(row[proceedsCol]) : null,
      });
    }
  }

  return { ytdHoldings, ytdSectorPerformance, ytdPortfolioReturn, ytdTotalPaid, ytdSold };
}

// ---------------------------------------------------------------------------
// Live prices
//
// The workbook's prices come from Excel's Stocks data type, which only
// refreshes while someone has the file open — Dropbox just stores the last
// saved values. So the sheet is treated as the source of *positions* (tickers,
// shares, cost basis, sales) and current prices are pulled live from Yahoo,
// then every derived figure is recomputed with the sheet's own formulas.
// Any ticker whose live quote can't be fetched keeps the sheet's price.
// ---------------------------------------------------------------------------

const LIVE_PRICE_CONCURRENCY = 6;
// A live price this far from the sheet's (either way) is more likely a ticker
// mismatch than a real move; keep the sheet value rather than trust it.
const MAX_LIVE_PRICE_RATIO = 3;

const isCash = (sector: string | null) => sector?.trim().toUpperCase() === "CASH";

async function fetchLivePrices(tickers: string[]): Promise<Map<string, LivePrice>> {
  const unique = [...new Set(tickers.map((t) => t.trim().toUpperCase()).filter(Boolean))];
  const prices = new Map<string, LivePrice>();
  let next = 0;
  async function worker() {
    while (next < unique.length) {
      const ticker = unique[next++];
      const quote = await getLivePrice(ticker).catch(() => null);
      if (quote) prices.set(ticker, quote);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(LIVE_PRICE_CONCURRENCY, unique.length) }, worker)
  );
  return prices;
}

function applyLivePrices(
  data: Omit<PortfolioData, "lastUpdated">,
  ytdExtras: { ytdTotalPaid: number | null; ytdSold: YtdSoldPosition[] },
  prices: Map<string, LivePrice>
): void {
  const skipped = new Set<string>();
  function live(ticker: string, sector: string | null, sheetPrice: number | null) {
    if (isCash(sector)) return null;
    const quote = prices.get(ticker.trim().toUpperCase());
    if (!quote) {
      skipped.add(ticker);
      return null;
    }
    if (sheetPrice !== null && sheetPrice > 0) {
      const ratio = quote.price / sheetPrice;
      if (ratio > MAX_LIVE_PRICE_RATIO || ratio < 1 / MAX_LIVE_PRICE_RATIO) {
        skipped.add(ticker);
        return null;
      }
    }
    return quote;
  }

  // --- Portfolio tab ---
  const { summary, holdings, sectorAllocation } = data;
  let totalDelta = 0;
  const sectorDelta = new Map<string, number>();
  for (const h of holdings) {
    const quote = live(h.ticker, h.sector, h.currentPrice);
    if (!quote) continue;
    h.currentPrice = quote.price;
    if (h.pricePaid) h.percentChange = quote.price / h.pricePaid - 1;
    if (h.quantity !== null) {
      const newValue = quote.price * h.quantity;
      if (h.totalValue !== null) {
        const delta = newValue - h.totalValue;
        totalDelta += delta;
        if (h.sector) sectorDelta.set(h.sector, (sectorDelta.get(h.sector) ?? 0) + delta);
      }
      h.totalValue = newValue;
    }
  }

  if (summary.totalValue !== null) {
    const oldTotal = summary.totalValue;
    const newTotal = oldTotal + totalDelta;
    summary.totalValue = newTotal;
    if (summary.totalValuePaid) summary.percentChange = newTotal / summary.totalValuePaid - 1;
    // Sheet: Total Value / (fixed realized-adjusted basis) - 1. Recover that
    // basis from the saved values, then apply it to the live total.
    if (summary.percentChangeInclRealized !== null && summary.percentChangeInclRealized !== -1) {
      const basis = oldTotal / (summary.percentChangeInclRealized + 1);
      if (basis) summary.percentChangeInclRealized = newTotal / basis - 1;
    }
    // Sheet: Capital = SUMIF(sector, Total Value); % = Capital / (Total Value + Cash).
    const denominator = newTotal + (summary.cash ?? 0);
    for (const s of sectorAllocation) {
      if (s.capital === null) continue;
      s.capital += sectorDelta.get(s.sector) ?? 0;
      if (denominator) s.percentOfPortfolio = s.capital / denominator;
    }
  }

  // --- YTD tab ---
  let ytdDelta = 0;
  for (const h of data.ytdHoldings) {
    const quote = live(h.ticker, h.sector, h.priceToday);
    if (!quote) continue;
    h.priceToday = quote.price;
    if (h.priceJan1) h.percentChange = quote.price / h.priceJan1 - 1;
    if (quote.previousClose) h.dayChangePercent = quote.price / quote.previousClose - 1;
    if (h.shares !== null) {
      const newValue = quote.price * h.shares;
      if (h.totalCurrentPrice !== null) ytdDelta += newValue - h.totalCurrentPrice;
      h.totalCurrentPrice = newValue;
    }
  }

  // Sheet Total row: SUM(held current) / fixed Jan 1 basis - 1.
  if (ytdExtras.ytdTotalPaid && data.ytdPortfolioReturn !== null) {
    data.ytdPortfolioReturn += ytdDelta / ytdExtras.ytdTotalPaid;
  } else {
    data.ytdPortfolioReturn = computeYtdPortfolioReturn(data.ytdHoldings);
  }

  // Sheet sector % = (held current + sold proceeds) / (held cost + sold cost at Jan 1) - 1.
  for (const s of data.ytdSectorPerformance) {
    let current = 0;
    let paid = 0;
    for (const h of data.ytdHoldings) {
      if (h.sector !== s.sector) continue;
      current += h.totalCurrentPrice ?? 0;
      paid += h.totalPricePaid ?? 0;
    }
    for (const sold of ytdExtras.ytdSold) {
      if (sold.sector !== s.sector) continue;
      current += sold.proceeds ?? 0;
      paid += sold.costAtJan1 ?? 0;
    }
    s.percentChange = paid ? current / paid - 1 : 0;
  }

  if (skipped.size) {
    console.warn(
      `Live prices unavailable for ${[...skipped].join(", ")}; using spreadsheet values.`
    );
  }
}

function toDirectDropboxUrl(url: string): string {
  const u = new URL(url);
  u.searchParams.set("dl", "1");
  return u.toString();
}

async function fetchWorkbook(): Promise<XLSX.WorkBook> {
  const sourceUrl = process.env.PORTFOLIO_XLSX_URL;
  if (!sourceUrl) {
    throw new Error("PORTFOLIO_XLSX_URL environment variable is not set");
  }

  const response = await fetch(toDirectDropboxUrl(sourceUrl), {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch portfolio workbook: ${response.status} ${response.statusText}`
    );
  }

  const buffer = await response.arrayBuffer();
  return XLSX.read(buffer, { type: "array" });
}

function sheetToRows(workbook: XLSX.WorkBook, name: string): Row[] {
  const sheet = workbook.Sheets[name];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<Row>(sheet, {
    header: 1,
    raw: true,
    defval: null,
    blankrows: false,
  });
}

const CACHE_TTL_MS = Number(process.env.PORTFOLIO_CACHE_TTL_MS ?? 5 * 60 * 1000);

let cache: { data: PortfolioData; fetchedAt: number } | null = null;
let inFlight: Promise<PortfolioData> | null = null;

async function loadPortfolioData(): Promise<PortfolioData> {
  const workbook = await fetchWorkbook();
  const portfolioSheetName =
    workbook.SheetNames.find((n) => n.toLowerCase() === "portfolio") ??
    workbook.SheetNames[0];
  const ytdSheetName = workbook.SheetNames.find((n) => n.toLowerCase() === "ytd");

  const portfolioRows = sheetToRows(workbook, portfolioSheetName);
  const { summary, holdings, soldHoldings, sectorAllocation } = parsePortfolioSheet(portfolioRows);

  let ytdHoldings: YtdHolding[] = [];
  let ytdSectorPerformance: YtdSectorPerformance[] = [];
  let ytdPortfolioReturn: number | null = null;
  let ytdExtras: { ytdTotalPaid: number | null; ytdSold: YtdSoldPosition[] } = {
    ytdTotalPaid: null,
    ytdSold: [],
  };
  if (ytdSheetName) {
    const ytdRows = sheetToRows(workbook, ytdSheetName);
    const parsed = parseYtdSheet(ytdRows);
    ytdHoldings = parsed.ytdHoldings;
    ytdSectorPerformance = parsed.ytdSectorPerformance;
    ytdPortfolioReturn = parsed.ytdPortfolioReturn;
    ytdExtras = { ytdTotalPaid: parsed.ytdTotalPaid, ytdSold: parsed.ytdSold };
  }

  const data = {
    summary,
    holdings,
    soldHoldings,
    sectorAllocation,
    ytdHoldings,
    ytdSectorPerformance,
    ytdPortfolioReturn,
  };

  const tickers = [...holdings, ...ytdHoldings]
    .filter((h) => !isCash(h.sector))
    .map((h) => h.ticker);
  const prices = await fetchLivePrices(tickers);
  applyLivePrices(data, ytdExtras, prices);

  return { ...data, lastUpdated: new Date().toISOString() };
}

export async function getPortfolioData(): Promise<PortfolioData> {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.data;
  }
  if (inFlight) {
    return inFlight;
  }

  inFlight = loadPortfolioData()
    .then((data) => {
      cache = { data, fetchedAt: Date.now() };
      return data;
    })
    .catch((err) => {
      if (cache) {
        console.error("Portfolio refresh failed, serving stale cache:", err);
        return cache.data;
      }
      throw err;
    })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
