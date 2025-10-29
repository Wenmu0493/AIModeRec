'use client';

import { useEffect, useState } from 'react';
import AISearchPanel from '@/components/people/AISearchPanel';
import StructuredSearchPanel from '@/components/people/StructuredSearchPanel';
import PersonCard from '@/components/shared/PersonCard';
import { Button } from '@/components/ui/button';

const CATEGORY_DEFS = [
  { id: 'bidding', label: '招标文件', unit: '份', supportsSearch: false },
  { id: 'people', label: '人员资料', unit: '人', supportsSearch: true },
  { id: 'performance', label: '企业业绩', unit: '条', supportsSearch: false },
  { id: 'awards', label: '企业获奖及荣誉', unit: '项', supportsSearch: false },
  { id: 'certs', label: '企业认证', unit: '项', supportsSearch: false },
  { id: 'finance', label: '财务审计报告', unit: '份', supportsSearch: false },
  { id: 'credit', label: '资质资信', unit: '项', supportsSearch: false },
];

export default function Page() {
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [initialMode, setInitialMode] = useState(true);
  const [category, setCategory] = useState<string>('people');
  const [skipNextAutoLoad, setSkipNextAutoLoad] = useState(false);

  const currentCategory = CATEGORY_DEFS.find((c) => c.id === category) ?? CATEGORY_DEFS[0];

  const handleResults = (res: any) => {
    setInitialMode(false);
    if (!res) { setItems([]); setTotal(0); return; }
    setItems(res.items || []);
    setTotal(res.total || 0);
  };

  useEffect(() => {
    if (category !== 'people') {
      setItems([]);
      setTotal(0);
      setInitialMode(true);
      setLoading(false);
      return;
    }
    if (skipNextAutoLoad) {
      setSkipNextAutoLoad(false);
      return;
    }
    if (!initialMode) return;
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        const r = await fetch('/api/people/search?page=1&pageSize=6', { cache: 'no-store' });
        const j = await r.json();
        if (!ignore) {
          setItems(j.items || []);
          setTotal(j.total || 0);
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [category, initialMode, skipNextAutoLoad]);

  async function reloadRecent() {
    if (category !== 'people') return;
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

  function handleRequireCategory(
    id: string,
    opts?: { skipAutoLoad?: boolean; presetResults?: any },
  ) {
    if (opts?.skipAutoLoad) {
      setSkipNextAutoLoad(true);
    }
    if (opts?.presetResults) {
      const data = opts.presetResults;
      setItems(data.items || []);
      setTotal(data.total || 0);
      setInitialMode(false);
      setLoading(false);
    }
    if (id === category) return;
    setCategory(id);
    if (id !== 'people' && !opts?.presetResults) {
      setItems([]);
      setTotal(0);
      setInitialMode(true);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold">资料检索中心</h1>

      <div className="flex flex-wrap gap-2">
        {CATEGORY_DEFS.map((c) => {
          const active = c.id === category;
          return (
            <Button
              key={c.id}
              type="button"
              variant={active ? 'default' : 'secondary'}
              size="sm"
              onClick={() => handleRequireCategory(c.id)}
            >
              {c.label}
            </Button>
          );
        })}
      </div>

      <AISearchPanel
        onResults={handleResults}
        category={category}
        onRequireCategory={handleRequireCategory}
      />

      <details>
        <summary className="cursor-pointer list-none select-none rounded border px-4 py-2 hover:bg-muted/50">
          <span className="text-sm font-medium">高级筛选（结构化）</span>
          <span className="ml-2 text-xs text-muted-foreground">
            {category === 'people' ? '（默认收起，点击展开）' : '（仅人员资料可用）'}
          </span>
        </summary>
        <div className="mt-3">
          <StructuredSearchPanel onResults={handleResults} category={category} />
        </div>
      </details>

      <div className="flex items-center justify-between text-sm text-muted-foreground mt-2">
        <div>
          {initialMode ? '最近更新' : '检索结果'}：共 {initialMode ? items.length : total} {currentCategory.unit}
        </div>
        <div className="flex gap-2">
          {category === 'people' && (
            initialMode ? (
              <Button variant="secondary" size="sm" onClick={reloadRecent} disabled={loading}>
                刷新最近
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={reloadRecent} disabled={loading}>
                返回最近
              </Button>
            )
          )}
        </div>
      </div>

      <div className="grid gap-3">
        {category === 'people' ? (
          items.map((p: any) => (
            <PersonCard key={`${p.id}-${p.updatedAt}`} p={p} />
          ))
        ) : (
          <div className="rounded border border-dashed p-6 text-sm text-muted-foreground">
            {currentCategory.label} 的搜索功能建设中，敬请期待。
          </div>
        )}
      </div>
    </div>
  );
}
