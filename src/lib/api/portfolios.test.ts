import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/api/client", () => ({
  api: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({})),
    patch: vi.fn(() => Promise.resolve({})),
    put: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve(undefined)),
  },
}));

import { api } from "@/lib/api/client";
import {
  listPortfolios,
  getPortfolio,
  createPortfolio,
  updatePortfolio,
  deletePortfolio,
  addHolding,
  updateHolding,
  deleteHolding,
  toggleLongTerm,
  reorderHoldings,
  getPortfolioStatus,
  simulatePortfolio,
} from "./portfolios";

const get = vi.mocked(api.get);
const post = vi.mocked(api.post);
const patch = vi.mocked(api.patch);
const put = vi.mocked(api.put);
const del = vi.mocked(api.delete);

beforeEach(() => {
  get.mockClear();
  post.mockClear();
  patch.mockClear();
  put.mockClear();
  del.mockClear();
});

describe("포트폴리오 API 함수 (모두 Bearer 필요 — auth 기본값)", () => {
  it("listPortfolios → GET /portfolios", () => {
    listPortfolios();
    expect(get).toHaveBeenCalledWith("/portfolios");
  });

  it("getPortfolio → GET /portfolios/{id}", () => {
    getPortfolio("p1");
    expect(get).toHaveBeenCalledWith("/portfolios/p1");
  });

  it("createPortfolio → POST /portfolios (바디 전달)", () => {
    const body = {
      name: "내 한국주식",
      currency: "KRW" as const,
      stockRatio: 70,
      cashBalance: 1000000,
    };
    createPortfolio(body);
    expect(post).toHaveBeenCalledWith("/portfolios", body);
  });

  it("updatePortfolio → PATCH /portfolios/{id}", () => {
    updatePortfolio("p1", { name: "변경" });
    expect(patch).toHaveBeenCalledWith("/portfolios/p1", { name: "변경" });
  });

  it("deletePortfolio → DELETE /portfolios/{id}", () => {
    deletePortfolio("p1");
    expect(del).toHaveBeenCalledWith("/portfolios/p1");
  });

  it("addHolding → POST /portfolios/{id}/holdings", () => {
    const body = { assetId: 5, quantity: 10, weight: 3 };
    addHolding("p1", body);
    expect(post).toHaveBeenCalledWith("/portfolios/p1/holdings", body);
  });

  it("updateHolding → PATCH /portfolios/{id}/holdings/{hid}", () => {
    updateHolding("p1", 7, { weight: 5 });
    expect(patch).toHaveBeenCalledWith("/portfolios/p1/holdings/7", {
      weight: 5,
    });
  });

  it("deleteHolding → DELETE /portfolios/{id}/holdings/{hid}", () => {
    deleteHolding("p1", 7);
    expect(del).toHaveBeenCalledWith("/portfolios/p1/holdings/7");
  });

  it("toggleLongTerm → PATCH .../long-term (바디 없음)", () => {
    toggleLongTerm("p1", 7);
    expect(patch).toHaveBeenCalledWith("/portfolios/p1/holdings/7/long-term");
  });

  it("reorderHoldings → PUT /portfolios/{id}/holdings/order ({ holdingIds })", () => {
    reorderHoldings("p1", [30, 12, 9, 7]);
    expect(put).toHaveBeenCalledWith("/portfolios/p1/holdings/order", {
      holdingIds: [30, 12, 9, 7],
    });
  });

  it("getPortfolioStatus → GET /portfolios/{id}/status", () => {
    getPortfolioStatus("p1");
    expect(get).toHaveBeenCalledWith("/portfolios/p1/status");
  });

  it("simulatePortfolio → POST /portfolios/{id}/simulate (바디 전달)", () => {
    const body = { additionalCash: 1000000, fullRebalance: true };
    simulatePortfolio("p1", body);
    expect(post).toHaveBeenCalledWith("/portfolios/p1/simulate", body);
  });
});
