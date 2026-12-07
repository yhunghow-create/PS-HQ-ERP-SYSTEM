export type Product = { id: string; name: string; category: string; variants: number; stock: number; status: "正常" | "需补货" };
export type Location = { id: string; name: string; englishName: string; type: "HQ 仓库" | "零售门店"; stock: number; status: "营业中" };

// 以下资料仅用于界面演示，不代表真实库存或销售数据。
export const products: Product[] = [
  { id: "PRD-001", name: "Vape Pod 设备", category: "设备 Devices", variants: 3, stock: 248, status: "正常" },
  { id: "PRD-002", name: "Classic 烟弹", category: "烟弹 Pods", variants: 12, stock: 86, status: "需补货" },
  { id: "PRD-003", name: "水果系列烟油", category: "烟油 E-liquid", variants: 18, stock: 412, status: "正常" },
  { id: "PRD-004", name: "冰感系列烟油", category: "烟油 E-liquid", variants: 10, stock: 175, status: "正常" },
  { id: "PRD-005", name: "替换雾化芯", category: "配件 Accessories", variants: 4, stock: 32, status: "需补货" },
];

export const locations: Location[] = [
  { id: "LOC-001", name: "HQ 中央仓库", englishName: "HQ Central Warehouse", type: "HQ 仓库", stock: 12840, status: "营业中" },
  { id: "LOC-002", name: "PS Seri Alam Masai", englishName: "PS Seri Alam Masai", type: "零售门店", stock: 1860, status: "营业中" },
  { id: "LOC-003", name: "PS Taman Daya", englishName: "PS Taman Daya", type: "零售门店", stock: 1425, status: "营业中" },
  { id: "LOC-004", name: "Baby Boss", englishName: "Baby Boss", type: "零售门店", stock: 980, status: "营业中" },
];

export const recentActivity = [
  { title: "补货申请已提交", detail: "PS Seri Alam Masai · Classic 烟弹", time: "10 分钟前", kind: "transfer" },
  { title: "采购订单已创建", detail: "PO-2026-0048 · 供应商模拟资料", time: "1 小时前", kind: "purchase" },
  { title: "库存已调整", detail: "HQ 中央仓库 · 水果系列烟油", time: "昨天 16:42", kind: "stock" },
];
