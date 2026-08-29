import { describe, it, expect } from "vitest";
import { queryKeys } from "./queryKeys";

describe("queryKeys", () => {
  it("portfolio detail 키는 all 접두사로 시작한다 (all 무효화 시 detail도 포함)", () => {
    const all = queryKeys.portfolios.all;
    const detail = queryKeys.portfolios.detail("p1");
    expect(detail.slice(0, all.length)).toEqual([...all]);
  });

  it("list와 detail 키는 구분된다", () => {
    expect(queryKeys.portfolios.lists()).not.toEqual(
      queryKeys.portfolios.detail("p1"),
    );
  });

  it("detail은 id별로 다른 키를 만든다", () => {
    expect(queryKeys.portfolios.detail("a")).not.toEqual(
      queryKeys.portfolios.detail("b"),
    );
  });

  it("status 키는 detail과 구분되며 all 접두사를 공유한다", () => {
    const all = queryKeys.portfolios.all;
    const status = queryKeys.portfolios.status("p1");
    expect(status.slice(0, all.length)).toEqual([...all]);
    expect(status).not.toEqual(queryKeys.portfolios.detail("p1"));
  });

  it("asset search 키는 q와 currency를 반영한다", () => {
    expect(queryKeys.assets.search("삼성", "KRW")).not.toEqual(
      queryKeys.assets.search("삼성", "USD"),
    );
    expect(queryKeys.assets.search("a")).toEqual(
      queryKeys.assets.search("a", undefined),
    );
  });

  it("notifications list/unread-count는 all 접두사를 공유하고 서로 구분된다", () => {
    const all = queryKeys.notifications.all;
    const list = queryKeys.notifications.list();
    const unread = queryKeys.notifications.unreadCount();
    expect(list.slice(0, all.length)).toEqual([...all]);
    expect(unread.slice(0, all.length)).toEqual([...all]);
    expect(list).not.toEqual(unread);
  });
});
