import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/api/client", () => ({
  api: { get: vi.fn(() => Promise.resolve({})) },
}));

import { api } from "@/lib/api/client";
import { searchAssets, lookupAsset } from "./assets";

const get = vi.mocked(api.get);

beforeEach(() => get.mockClear());

describe("종목 API 함수", () => {
  it("searchAssets → GET /assets/search?q=", () => {
    searchAssets({ q: "삼성" });
    expect(get).toHaveBeenCalledWith("/assets/search?q=%EC%82%BC%EC%84%B1");
  });

  it("searchAssets → currency 지정 시 쿼리에 포함", () => {
    searchAssets({ q: "AAPL", currency: "USD" });
    expect(get).toHaveBeenCalledWith("/assets/search?q=AAPL&currency=USD");
  });

  it("lookupAsset → GET /assets/lookup?ticker=", () => {
    lookupAsset({ ticker: "NVDA" });
    expect(get).toHaveBeenCalledWith("/assets/lookup?ticker=NVDA");
  });

  it("lookupAsset → market 지정 시 쿼리에 포함", () => {
    lookupAsset({ ticker: "NVDA", market: "NASDAQ" });
    expect(get).toHaveBeenCalledWith("/assets/lookup?ticker=NVDA&market=NASDAQ");
  });
});
