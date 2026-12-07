"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, Check, ChevronLeft, ChevronRight, Package, Pencil, Plus, Search, X } from "lucide-react";
import sourceProducts from "../lib/product-master-data.json";

type Product = {
  sku: string; productName: string; productLine: string; category: string; menuStatus?: string;
  brand?: string; stock?: number | null; sourceMenuStatus?: string | null;
  listedPrice: number | null; barcode: string | null; openingStock?: number | null;
  duplicateWarning: string | null; sourceSheet: string; sourceRow: number; manualReviewed?: boolean;
};
const categories = [...new Set((sourceProducts as Product[]).map(p => p.category))].sort();
const PAGE_SIZE = 50;

function statusLabel(status: string) {
  if (status === "Available") return "Available";
  if (status === "Out Of Stock") return "Out Of Stock";
  return "Pending Review";
}

export default function ProductMaster() {
  const [items, setItems] = useState<Product[]>(sourceProducts as Product[]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");

  const filtered = useMemo(() => items.filter(p => {
    const q = query.trim().toLocaleLowerCase();
    const matchesQuery = !q || [p.sku, p.productName, p.productLine, p.category].some(v => (v || "").toLocaleLowerCase().includes(q));
    const matchesCategory = category === "all" || p.category === category;
    const normalizedStatus = statusLabel(p.menuStatus || "");
    const matchesStatus = status === "all" || normalizedStatus === status;
    return matchesQuery && matchesCategory && matchesStatus;
  }), [items, query, category, status]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const warningCount = items.filter(p => p.duplicateWarning).length;
  const pendingStatusCount = items.filter(p => statusLabel(p.menuStatus || "") === "Pending Review").length;
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 3000); };

  function openCreate() { setEditing(null); setFormError(""); setIsCreating(true); }
  function openEdit(product: Product) { setEditing(product); setFormError(""); setIsCreating(true); }
  function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError("");
    const form = new FormData(event.currentTarget);
    const productName = String(form.get("productName") || "").trim();
    const productLine = String(form.get("productLine") || "").trim();
    const productCategory = String(form.get("category") || "");
    if (!productName || !productLine || !productCategory) { setFormError("请填写产品名称、产品系列和分类。"); return; }
    const priceValue = String(form.get("listedPrice") || "").trim();
    const stockValue = String(form.get("openingStock") || "").trim();
    const base: Product = {
      sku: editing?.sku || `PS-NEW-${String(Date.now()).slice(-6)}`,
      productName, productLine, category: productCategory,
      menuStatus: String(form.get("menuStatus") || "原清单未注明"),
      listedPrice: priceValue ? Number(priceValue) : null,
      barcode: String(form.get("barcode") || "").trim() || null,
      openingStock: stockValue ? Number(stockValue) : null,
      duplicateWarning: editing?.duplicateWarning || null,
      sourceSheet: editing?.sourceSheet || "LOCAL TEST DATA",
      sourceRow: editing?.sourceRow || 0,
      manualReviewed: editing?.manualReviewed || false,
    };
    if (editing) {
      setItems(current => current.map(p => p.sku === editing.sku ? base : p));
      notify(`${base.sku} 已在本地测试数据中更新。`);
    } else {
      setItems(current => [base, ...current]); setPage(1); setQuery(""); setCategory("all"); setStatus("all");
      notify(`${base.sku} 已加入本地测试数据。`);
    }
    setIsCreating(false); setEditing(null);
  }
  function toggleReviewed(product: Product) {
    setItems(current => current.map(p => p.sku === product.sku ? { ...p, manualReviewed: !p.manualReviewed } : p));
  }

  return <main className="product-master-page">
    <header className="pm-topbar"><Link href="/" className="pm-back"><ArrowLeft size={16}/> 返回 Dashboard</Link><strong>PS HQ ERP SYSTEM</strong></header>
    <div className="pm-content">
      <div className="pm-heading"><div className="pm-heading-icon"><Package size={22}/></div><div><p className="eyebrow">库存与营运 · OPERATIONS</p><h1>产品资料 <small>Product Master</small></h1><p className="pm-subtitle">管理集团产品、口味、条码与菜单资料。当前使用本地测试数据。</p></div><button className="primary-button pm-add" onClick={openCreate}><Plus size={17}/>新增产品</button></div>
      <div className="pm-stats"><article><span>产品记录 Total Products</span><strong>{items.length}</strong><small>每个 SKU 独立一条</small></article><article><span>重复候选 Duplicate Warnings</span><strong>{warningCount}</strong><small>保留原始记录，不自动合并</small></article><article><span>待复核状态 Pending Review</span><strong>{pendingStatusCount}</strong><small>原清单没有注明状态</small></article></div>
      <section className="pm-panel">
        <div className="pm-toolbar"><div className="pm-search"><Search size={17}/><input aria-label="搜索产品" placeholder="搜索 SKU、产品名称或系列…" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/><button aria-label="清除搜索" onClick={()=>{setQuery("");setPage(1)}}><X size={15}/></button></div><select aria-label="按分类筛选" value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}><option value="all">所有分类</option>{categories.map(c=><option value={c} key={c}>{c}</option>)}</select><select aria-label="按状态筛选" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="all">所有状态</option><option value="Available">Available</option><option value="Out Of Stock">Out Of Stock</option><option value="Pending Review">Pending Review</option></select><span className="pm-result-count">显示 {filtered.length} 条</span></div>
        <div className="pm-list-head"><span>产品 PRODUCT</span><span>分类 CATEGORY</span><span>菜单状态 MENU STATUS</span><span>标价 LISTED PRICE</span><span>条码 BARCODE</span><span>期初库存 OPENING STOCK</span><span>操作 ACTION</span></div>
        <div className="pm-products">{visible.map(p=><article className={`pm-product-row ${p.duplicateWarning ? "has-warning" : ""}`} key={p.sku}>
          <div className="pm-product-main"><div className="pm-product-glyph"><Package size={17}/></div><div className="pm-product-copy"><strong>{p.productName}</strong><span>{p.sku} · {p.productLine}</span><small>Source: {p.sourceSheet} · Row {p.sourceRow || "New"}</small>{p.duplicateWarning && <div className="duplicate-warning"><AlertTriangle size={13}/><span>Duplicate Warning · {p.manualReviewed ? "已人工检查" : "待人工检查"}</span><button onClick={()=>toggleReviewed(p)}>{p.manualReviewed ? "取消标记" : "标记已检查"}</button></div>}</div></div>
          <div className="pm-category"><span className="mobile-field-label">Category</span>{p.category}</div>
          <div><span className="mobile-field-label">Menu Status</span><span className={`pm-status ${p.menuStatus === "Available" ? "available" : p.menuStatus === "Out Of Stock" ? "out" : "pending"}`}>{statusLabel(p.menuStatus || "")}</span></div>
          <div className="pm-value"><span className="mobile-field-label">Listed Price</span>{p.listedPrice == null ? <em>Pending</em> : `RM ${Number(p.listedPrice).toFixed(2)}`}</div>
          <div className="pm-value"><span className="mobile-field-label">Barcode</span>{p.barcode || <em>Not Assigned</em>}</div>
          <div className="pm-value"><span className="mobile-field-label">Opening Stock</span>{p.openingStock == null ? <em>Pending Stock Count</em> : p.openingStock}</div>
          <div className="pm-action"><button aria-label={`编辑 ${p.sku}`} onClick={()=>openEdit(p)}><Pencil size={15}/><span>编辑</span></button></div>
        </article>)}{visible.length===0 && <div className="pm-empty">没有符合条件的产品。请调整搜索词或筛选条件。</div>}</div>
        <div className="pm-pagination"><span>第 {page} / {pageCount} 页 · 共 {filtered.length} 条结果（系统共 {items.length} 条）</span><div><button aria-label="上一页" disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))}><ChevronLeft size={17}/></button><button aria-label="下一页" disabled={page>=pageCount} onClick={()=>setPage(p=>Math.min(pageCount,p+1))}><ChevronRight size={17}/></button></div></div>
      </section>
      <p className="pm-footnote"><Check size={14}/> Opening Stock 是独立盘点字段；Available / Out Of Stock 只代表原菜单状态，不会转换成库存数量。</p>
    </div>
    {toast && <div className="pm-toast" role="status">{toast}</div>}
    {isCreating && <div className="pm-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget){setIsCreating(false);setEditing(null)}}}><section className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm-modal-title"><div className="pm-modal-head"><div><h2 id="pm-modal-title">{editing ? "编辑产品" : "新增产品"}</h2><p>{editing ? `SKU ${editing.sku} · 本次更改只保存在本地测试数据` : "新产品仅添加到本地测试数据"}</p></div><button aria-label="关闭" onClick={()=>{setIsCreating(false);setEditing(null)}}><X size={18}/></button></div><form onSubmit={saveProduct} className="pm-form">
      <label>产品名称 Product Name<input name="productName" required defaultValue={editing?.productName || ""}/></label><label>产品系列 Product Line<input name="productLine" required defaultValue={editing?.productLine || ""}/></label><label>分类 Category<select name="category" required defaultValue={editing?.category || categories[0]}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>菜单状态 Menu Status<select name="menuStatus" defaultValue={editing?.menuStatus || "原清单未注明"}><option>Available</option><option>Out Of Stock</option><option>原清单未注明</option></select></label><label>标价 Listed Price (RM)<input name="listedPrice" type="number" min="0" step="0.01" defaultValue={editing?.listedPrice ?? ""} placeholder="留空显示 Pending"/></label><label>条码 Barcode<input name="barcode" defaultValue={editing?.barcode || ""} placeholder="留空显示 Not Assigned"/></label><label>期初库存 Opening Stock<input name="openingStock" type="number" min="0" step="1" defaultValue={editing?.openingStock ?? ""} placeholder="盘点后填写"/></label>
      {formError && <p className="pm-form-error" role="alert">{formError}</p>}<div className="pm-form-actions"><button type="button" className="secondary-button" onClick={()=>{setIsCreating(false);setEditing(null)}}>取消</button><button type="submit" className="primary-button">{editing ? "保存修改" : "新增产品"}</button></div>
    </form></section></div>}
  </main>;
}
