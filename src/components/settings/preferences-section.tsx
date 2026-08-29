"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useUpdateUserConfig } from "@/hooks/userConfig";
import { getErrorMessage } from "@/lib/errors";
import type {
  Currency,
  Theme,
  UpdateUserConfigRequest,
  UserConfigResponse,
} from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ThemeToggle } from "./theme-toggle";

/**
 * 환경설정 섹션 — 테마·기본 통화·마케팅 수신 동의. 변경 즉시 자동 저장한다.
 * 테마는 next-themes가 즉시 적용하므로 일관성을 위해 통화·마케팅도 자동 저장으로 통일했다.
 * 테마는 next-themes(시각)와 서버(theme, 기기 간 동기화) 양쪽에 기록한다.
 */
export function PreferencesSection({ config }: { config: UserConfigResponse }) {
  const update = useUpdateUserConfig();
  const [currency, setCurrency] = useState<Currency>(config.defaultCurrency);
  const [marketing, setMarketing] = useState(config.marketingAgreedAt !== null);

  const save = (body: UpdateUserConfigRequest) => {
    update.mutate(body, {
      onError: (e) => toast.error(getErrorMessage(e)),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>환경설정</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <ThemeToggle onChange={(theme) => save({ theme: theme as Theme })} />

        <div className="space-y-1.5">
          <Label htmlFor="default-currency">기본 통화</Label>
          <Select
            id="default-currency"
            value={currency}
            onChange={(e) => {
              const next = e.target.value as Currency;
              setCurrency(next);
              save({ defaultCurrency: next });
            }}
            className="w-40"
          >
            <option value="KRW">원화 (KRW)</option>
            <option value="USD">미국 달러 (USD)</option>
          </Select>
        </div>

        <label className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <span>
            <span className="block text-sm font-medium text-text-primary">
              마케팅 수신 동의
            </span>
            <span className="block text-xs text-text-secondary">
              혜택·소식 등 마케팅 정보를 이메일로 받습니다(선택).
            </span>
          </span>
          <Checkbox
            aria-label="마케팅 수신 동의"
            checked={marketing}
            onChange={(e) => {
              const next = e.target.checked;
              setMarketing(next);
              save({ agreedMarketing: next });
            }}
          />
        </label>
      </CardContent>
    </Card>
  );
}
