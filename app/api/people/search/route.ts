import { bootstrapOnce } from "@/lib/bootstrap";
import { NextResponse } from "next/server";
import { search } from '@/lib/data/mem'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    await bootstrapOnce();

    const sp = new URL(req.url).searchParams;
    const page = Number(sp.get('page') ?? 1);
    const pageSize = Number(sp.get('pageSize') ?? 10);
    const sort = (sp.get('sort') ?? undefined) as 'updated_desc' | 'name_asc' | 'name_desc' | undefined;
    const company = sp.get('company') || undefined;
    const honor = sp.get('honor') || undefined;

    const certificateParams = [
        ...sp.getAll('certificate'),
        ...sp.getAll('certificates'),
    ].filter(Boolean);

    let certificate: string | string[] | undefined;
    if (certificateParams.length > 1) certificate = certificateParams;
    else if (certificateParams.length === 1) certificate = certificateParams[0];

    const out = search({
        company,
        certificate,
        honor,
        sort,
        page,
        pageSize
    });
    return NextResponse.json(out);
}
