import { Card } from "@/components/ui/card"

type Props = {
  p: {
    id: number;
    name: string;
    phone?: string;
    companies: string[];
    certificates: Array<{ name: string; level?: string | null; issuer?: string | null; issuedAt?: string | null; }>;
    honors: Array<{ honor: string; title?: string | null; issuer?: string | null; issuedAt?: string | null; }>;
    updatedAt?: number;
  };
};


export default function PersonCard({ p }: Props) {
    const companySummary = (p.companies || []).join(" / ");
    const certSummary = (p.certificates || []).map(c => {
        const parts = [c.name];
        if (c.level) parts.push(`(${c.level})`);
        if (c.issuedAt) parts.push(`获证：${c.issuedAt}`);
        if (c.issuer) parts.push(`发证：${c.issuer}`);
        return parts.join(" ");
    }).join("；");
    const honorSummary = (p.honors || []).map(h => {
        const primary = h.title && h.title !== h.honor ? `${h.title} ${h.honor}` : h.honor;
        const parts = [primary];
        if (h.issuedAt) parts.push(`授予：${h.issuedAt}`);
        if (h.issuer) parts.push(`单位：${h.issuer}`);
        return parts.join(" ");
    }).join("；");

    return (
        <Card className="p-4">
        <div className="flex items-start justify-between gap-3">
            <div>
            <div className="text-base font-medium">{p.name}</div>
            <div className="text-xs text-muted-foreground">
                {p.phone || "—"}
            </div>
            </div>
            <div className="text-xs text-muted-foreground">
            {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : ""}
            </div>
        </div>
        {companySummary && (
            <div className="mt-2 text-sm text-muted-foreground">
                公司：{companySummary}
            </div>
        )}
        {certSummary ? (
            <div className="mt-2 text-sm text-muted-foreground">
                证书：{certSummary}
            </div>
        ) : (
            <div className="mt-2 text-sm text-muted-foreground">暂无证书信息</div>
        )}
        {honorSummary && (
            <div className="mt-2 text-sm text-muted-foreground">
                荣誉：{honorSummary}
            </div>
        )}
        </Card>
    );
}
