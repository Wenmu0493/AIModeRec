'use client';

import { useEffect, useState } from 'react';
import AISearchPanel from '@/components/people/AISearchPanel';
import StructuredSearchPanel from '@/components/people/StructuredSearchPanel';
import PersonCard from '@/components/shared/PersonCard';
import { Button } from '@/components/ui/button';

export default function Page() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [initialMode, setInitialMode] = useState(true);

  const handleResults = (res: any) => {
    setInitialMode(false);
    if (!res) { setItems([]); setTotal(0); return; }
    setItems(res.items || []);
    setTotal(res.total || 0);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const r = await fetch('/api/people/search?page=1&pageSize=6', { cache: 'no-store' });
        const j = await r.json();
        setItems(j.items || []);
        setTotal(j.total || 0);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function reloadRecent() {
    setLoading(true);
    setInitialMode(true);
    try {
      const r = await fetch('/api/people/search?page=1&pageSize=6', { cache: 'no-store' });
      const j = await r.json();
      setItems(j.items || []);
      setTotal(j.total || 0);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold">人员检索</h1>

      <AISearchPanel onResults={handleResults} />

      <details>
        <summary className="cursor-pointer list-none select-none rounded border px-4 py-2 hover:bg-muted/50">
          <span className="text-sm font-medium">高级筛选（结构化）</span>
          <span className="ml-2 text-xs text-muted-foreground">（默认收起，点击展开）</span>
        </summary>
        <div className="mt-3">
          <StructuredSearchPanel onResults={handleResults} />
        </div>
      </details>

      <div className="flex items-center justify-between text-sm text-muted-foreground mt-2">
        <div>
          {initialMode ? '最近更新' : '检索结果'}：共 {initialMode ? items.length : total} 人
        </div>
        <div className="flex gap-2">
          {initialMode ? (
            <Button variant="secondary" size="sm" onClick={reloadRecent} disabled={loading}>
              刷新最近
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={reloadRecent} disabled={loading}>
              返回最近
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3">
        {items.map((p: any) => (
          <PersonCard key={`${p.id}-${p.updatedAt}`} p={p} />
        ))}
      </div>
    </div>
  );
}
