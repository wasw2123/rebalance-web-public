"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * 비밀번호 입력 — 표시/숨김 토글(눈 아이콘) + Caps Lock 경고.
 * RHF register()의 ref/onChange/onBlur를 그대로 전달받으며(핸들러는 compose),
 * type만 토글로 제어한다.
 */
function PasswordInput({ className, ...props }: React.ComponentProps<"input">) {
  const [visible, setVisible] = React.useState(false);
  const [capsOn, setCapsOn] = React.useState(false);

  const syncCaps = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // React 합성 이벤트의 getModifierState를 우선 사용(브라우저 표준).
    // 일부 이벤트 경로에선 메서드가 없을 수 있으므로 함수일 때만 호출한다.
    if (typeof e.getModifierState === "function") {
      setCapsOn(e.getModifierState("CapsLock"));
    } else if (typeof e.nativeEvent?.getModifierState === "function") {
      setCapsOn(e.nativeEvent.getModifierState("CapsLock"));
    }
  };

  return (
    <>
      <div className="relative">
        <Input
          type={visible ? "text" : "password"}
          className={cn("pr-9", className)}
          {...props}
          onKeyDown={(e) => {
            syncCaps(e);
            props.onKeyDown?.(e);
          }}
          onKeyUp={(e) => {
            syncCaps(e);
            props.onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setCapsOn(false);
            props.onBlur?.(e);
          }}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "비밀번호 숨기기" : "비밀번호 표시"}
          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-muted-foreground hover:text-foreground"
        >
          {visible ? (
            <EyeOff className="size-4" />
          ) : (
            <Eye className="size-4" />
          )}
        </button>
      </div>
      {capsOn && (
        <p role="status" className="mt-1 text-xs text-warning">
          Caps Lock이 켜져 있습니다.
        </p>
      )}
    </>
  );
}

export { PasswordInput };
