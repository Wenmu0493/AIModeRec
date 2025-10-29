// test
import { NextResponse } from 'next/server';
import {
    reset, upsertPerson, addEmployment, addCertificate, rebuildMetrics, addHonor
} from '@/lib/data/mem';
import { bootstrapOnce } from '@/lib/bootstrap';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = await req.json().catch(()=> ({}));
  if (body.resetStore) reset();
  await bootstrapOnce();
  // —— 人员 + 任职 —— //
  const p1 = upsertPerson({ name:'李建国', phone:'139****0001' });
  // 在职：不写 end 表示“至今”
  addEmployment({ personId:p1.id, company:'鼎正工程咨询股份有限公司', start:'2018-04-01' });

  const p2 = upsertPerson({ name:'张敏', phone:'138****0002' });
  // 历史一段任职：有结束日期
  addEmployment({ personId:p2.id, company:'鼎信工程咨询有限公司',     start:'2017-01-01', end:'2021-12-31' });
  // 现任职：不写 end
  addEmployment({ personId:p2.id, company:'鼎正工程咨询股份有限公司', start:'2022-06-01' });

  const p3 = upsertPerson({ name:'王强', phone:'137****0003' });
  addEmployment({ personId:p3.id, company:'鼎正工程咨询股份有限公司', start:'2020-01-15', end:'2021-12-31' });
  addEmployment({ personId:p3.id, company:'华城建设集团有限公司',     start:'2022-01-01' }); // 至今

  const p4 = upsertPerson({ name:'刘洋', phone:'136****0004' });
  addEmployment({ personId:p4.id, company:'鼎正工程咨询股份有限公司', start:'2015-05-01', end:'2018-05-01' });
  addEmployment({ personId:p4.id, company:'鼎正工程咨询股份有限公司', start:'2021-01-01' }); // 至今

  // —— 证书 —— //
  addCertificate({ personId: p1.id, name: '一级建造师', level: '市政', issuedAt: '2019-05-01' });
  addCertificate({ personId: p1.id, name: '安全生产考核B证', issuedAt: '2021-08-15' });

  addCertificate({ personId: p2.id, name: '一级建造师', level: '建筑', issuedAt: '2018-03-10' });
  addCertificate({ personId: p2.id, name: '注册监理工程师', issuedAt: '2020-11-20' });

  addCertificate({ personId: p3.id, name: '二级建造师', level: '水利', issuedAt: '2022-01-05' });

  addCertificate({ personId: p4.id, name: '一级造价工程师', level: '土建', issuedAt: '2017-09-30' });
  addHonor({ personId: p4.id, honor: '优秀党员', issuedAt: '2020-05-01' });
  rebuildMetrics();

  return NextResponse.json({
    ok: true,
    persons: [p1,p2,p3,p4].map(p=>({ id:p.id, name:p.name })),
    certificates: 6
  });
}
