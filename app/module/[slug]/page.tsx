import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BellRing, CircleHelp, Construction, FileText, Package, Store, Users, Warehouse } from "lucide-react";

const modules: Record<string, { title: string; en: string; desc: string; icon: typeof Package; features: string[] }> = {
  products: { title: "产品资料", en: "Product Master", desc: "管理集团产品、口味、规格与基础资料。", icon: Package, features: ["产品分类与产品编号", "口味及规格管理", "条码字段预留", "当前为模拟资料阶段"] },
  warehouse: { title: "HQ 中央仓库", en: "HQ Warehouse", desc: "查看中央仓库的模拟库存与仓储流程。", icon: Warehouse, features: ["仓库库存总览", "收货与上架流程规划", "库存变动记录规划", "当前展示模拟数据"] },
  purchasing: { title: "采购及进货", en: "Purchasing", desc: "规划采购订单、供应商和到货验收流程。", icon: FileText, features: ["采购订单流程规划", "到货验收流程规划", "供应商资料预留", "当前不创建真实采购单"] },
  transfers: { title: "分店调货", en: "Stock Transfer", desc: "规划分店向 HQ 申请库存及 HQ 发货流程。", icon: Construction, features: ["门店补货申请", "HQ 拣货与发货", "收货确认及库存流水", "当前不提交真实调货"] },
  stores: { title: "门店管理", en: "Store Management", desc: "查看集团 HQ 与门店的模拟地点资料。", icon: Store, features: ["HQ 中央仓库", "PS Seri Alam Masai", "PS Taman Daya 与 Baby Boss", "未来可增加新地点"] },
  sales: { title: "销售追踪", en: "Sales Tracking", desc: "规划各门店销售表现与趋势查看。", icon: FileText, features: ["按门店查看销售规划", "销售趋势图表规划", "销售数据来源尚未接入", "当前不连接 Loyverse"] },
  inventory: { title: "库存管理", en: "Inventory Management", desc: "规划多地点库存查询与库存调整流程。", icon: Package, features: ["按产品与地点查询", "低库存提醒规划", "库存盘点流程规划", "库存流水尚未写入数据库"] },
  invoices: { title: "分店发票", en: "Store Invoices", desc: "规划 HQ 发货后开具分店 Invoice 的流程。", icon: FileText, features: ["分店与商品明细规划", "发票编号与状态规划", "打印与导出规划", "当前不会产生正式发票"] },
  finance: { title: "财务及利润", en: "Finance & Profit", desc: "规划集团收入、成本与利润总览。", icon: FileText, features: ["销售收入汇总规划", "采购成本规划", "毛利与利润报表规划", "当前数字为演示资料"] },
  reports: { title: "报表中心", en: "Reports", desc: "规划库存、销售和营运报表。", icon: FileText, features: ["库存报表规划", "门店销售报表规划", "采购及调货报表规划", "导出功能尚未开发"] },
  staff: { title: "员工管理", en: "Staff Management", desc: "规划集团员工与门店归属资料。", icon: Users, features: ["员工资料规划", "员工与门店关联规划", "邀请与状态管理规划", "目前没有真实员工资料"] },
  permissions: { title: "用户权限", en: "User Permissions", desc: "规划员工角色与操作权限设置。", icon: Users, features: ["老板与管理员角色规划", "HQ 与门店权限规划", "敏感操作审计规划", "当前尚未启用真实权限"] },
};

export function generateStaticParams() { return Object.keys(modules).map(slug => ({ slug })); }
export default async function ModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const item = modules[slug]; if (!item) notFound(); const Icon = item.icon;
  return <main className="module-page"><header className="module-top"><Link href="/" className="back-link"><ArrowLeft size={16}/> 返回 Dashboard</Link><span>PS HQ ERP SYSTEM</span></header><section className="module-content"><p className="eyebrow">PS GROUP · MANAGEMENT SYSTEM</p><div className="module-title"><i><Icon size={24}/></i><div><h1>{item.title}</h1><span>{item.en}</span></div></div><p className="module-desc">{item.desc}</p><div className="module-notice"><BellRing size={18}/><div><strong>第一阶段演示页面</strong><p>此页面用于检查导航和功能规划，内容使用演示说明，不会读取或保存真实公司数据。</p></div></div><section className="module-panel"><h2>功能规划 <small>Planned Features</small></h2><ul>{item.features.map(f=><li key={f}>{f}</li>)}</ul></section><div className="module-footer"><CircleHelp size={15}/> 此页面的业务操作将在后续开发阶段逐步实现。</div></section></main>;
}
