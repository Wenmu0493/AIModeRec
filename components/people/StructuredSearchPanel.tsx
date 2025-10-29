'use client';

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Filters = {
  company?: string;
  minTenureYears?: number;
  certificates?: string[];
  honor?: string;
  sort?: 'updated_desc' | 'name_asc' | 'name_desc';
};

type Props = {
  onResults?: (res: any) => void;
  defaultCollapsed?: boolean;
};

export default function StructuredSearchPanel({ onResults }: Props) {
  const [companyOptions, setCompanyOptions] = useState<string[]>([]);
  const [certificateOptions, setCertificateOptions] = useState<string[]>([]);
  const [honorOptions, sethonorOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // 表单状态
  const [company, setCompany] = useState<string>('');
  const [minTenureYears, setMinTenureYears] = useState('');
  const [selectedCertificates, setSelectedCertificates] = useState<string>('');
  const [selectedhonor, setSelectedhonor] = useState<string>('');
  const [sort, setSort] = useState<'updated_desc' | 'name_asc' | 'name_desc'>('updated_desc');
  // 仅加载候选项（⚠️ 不自动搜索）
  useEffect(() => {
    (async () => {
      const opts = await fetch('/api/people/options', { cache: 'no-store' }).then(r => r.json());
      setCompanyOptions(opts.companies || []);
      setCertificateOptions(opts.certificates || []);
      sethonorOptions(opts.honors || []);
    })();
  }, []);

  async function doSearch() {
    const f: Filters = {
      company: company || undefined,
      minTenureYears: minTenureYears ? Number(minTenureYears) : undefined,
      certificates: selectedCertificates ? [selectedCertificates] : undefined,
      honor: selectedhonor || undefined,
      sort,
    };

    setLoading(true); setErr(null);
    try {
      const sp = new URLSearchParams();
      if (f.company) sp.set('company', f.company);
      f.certificates?.forEach(c => sp.append('certificate', c));
      if (f.honor) sp.set('honor', f.honor);
      if (typeof f.minTenureYears === 'number') sp.set('minTenureYears', String(f.minTenureYears));
      if (f.sort && f.sort !== 'updated_desc') sp.set('sort', f.sort);

      const res = await fetch(`/api/people/search?${sp.toString()}`, { cache: 'no-store' }).then(r => r.json());
      onResults?.(res);
    } catch (e:any) {
      setErr(e?.message || '请求失败');
      onResults?.(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-4 space-y-3">
      <form onSubmit={(e)=>{ e.preventDefault(); doSearch(); }} className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <select
          value={company}
          onChange={e=>setCompany(e.target.value)}
          className="border p-2 rounded"
        >
          <option value="">公司(全部)</option>
          {companyOptions.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={selectedCertificates}
          onChange={e=>{
            setSelectedCertificates(e.target.value);
          }}
          className="border p-2 rounded"
        >
          <option value="">证书(任意)</option>
          {certificateOptions.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={selectedhonor}
          onChange={e=>setSelectedhonor(e.target.value)}
          className="border p-2 rounded"
        >
          <option value="">荣誉(任意)</option>
          {honorOptions.map(q => <option key={q} value={q}>{q}</option>)}
        </select>

        <select value={sort} onChange={e=>setSort(e.target.value as any)} className="border p-2 rounded">
          <option value="updated_desc">按更新时间(默认)</option>
          <option value="name_asc">姓名升序</option>
          <option value="name_desc">姓名降序</option>
        </select>
        <Input value={minTenureYears} onChange={e=>setMinTenureYears(e.target.value)} placeholder="任职年限≥(年)" />
        <div className="col-span-2 md:col-span-1 flex gap-2 items-end">
          <Button disabled={loading} type="submit" className="flex-1">搜索</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={()=>{
              setCompany('');
              setSelectedCertificates('');
              setSelectedhonor('');
              setMinTenureYears('');
              setSort('updated_desc');
            }}
          >
            清空
          </Button>
        </div>
      </form>

      {companyOptions.length === 0 && (
        <div className="text-xs text-muted-foreground">暂无公司数据</div>
      )}

      {err && <div className="text-sm text-red-600">错误：{err}</div>}
    </Card>
  );
}
