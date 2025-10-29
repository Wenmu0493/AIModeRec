'use client';

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Props = {
  onResults?: (res: any) => void;
  examples?: string[];
  autoSearchOnExampleClick?: boolean;
};

export default function AISearchPanel({
  onResults,
  examples = [
    "找在鼎正工程咨询工作5年以上，做过水利，累计两亿元以上的工程师",
    "交通方向，单项过1亿，姓名升序",
    "市政方向，单项体量≥2亿",
    "水利方向（不设体量，尽量多列）",
    "鼎正3年以上，交通方向",
  ],
  autoSearchOnExampleClick = true,
}: Props) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [filtersEcho, setFiltersEcho] = useState<any>(null);

  async function run(qText: string) {
    if (!qText.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(`/api/people/nlsearch?q=${encodeURIComponent(qText)}`, { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      setFiltersEcho(j.filters || null);
      onResults?.(j);
    } catch (e: any) {
      setErr(e?.message || "请求失败");
      onResults?.(null);
    } finally {
      setLoading(false);
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    run(q);
  };

  const useExample = (text: string) => {
    setQ(text);
    if (autoSearchOnExampleClick) run(text);
  };

  return (
    <Card className="p-4 space-y-3">
      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="自然语言: 鼎正5年以上 水利 单项过1亿…（1亿=10000万）"
        />
        <Button disabled={loading} type="submit">{loading ? "解析中…" : "搜索"}</Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {examples.map((ex) => (
          <Button key={ex} type="button" variant="secondary" size="sm" className="rounded-full"
                  onClick={() => useExample(ex)} disabled={loading}>
            {ex}
          </Button>
        ))}
      </div>

      {filtersEcho && (
        <div className="text-xs text-muted-foreground">
          解析条件：{JSON.stringify(filtersEcho)}
        </div>
      )}
      {err && <div className="text-sm text-red-600">错误：{err}</div>}
    </Card>
  );
}
