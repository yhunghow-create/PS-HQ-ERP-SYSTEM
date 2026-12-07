"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowDown, ArrowUp, Check, ChevronLeft, ChevronRight, ClipboardList, Package, Pencil, Plus, Search, Tags, X } from "lucide-react";
import sourceProducts from "../lib/product-master-data.json";

const CATEGORIES = ["Disposable", "E-Liquid & Open Pod", "Device & Pod"] as const;
const PAGE_SIZE = 50;
const STORAGE_KEY = "ps-hq-erp-product-master-v2";
const STOCK_OPERATOR = "管理员（本地演示）";

type Category = typeof CATEGORIES[number];
type Product = {
  sku: string; productName: string; productLine: string; category: Category; brand: string;
  stock: number | null; listedPrice: number | null; barcode: string | null;
  duplicateWarning: string | null; manualReviewed?: boolean; sourceSheet: string; sourceRow: number;
  sourceMenuStatus?: string | null;
};
type Brand = { id: string; name: string; categories: Category[]; system?: boolean };
type StockAdjustment = { id: string; sku: string; before: number | null; delta: number; after: number; reason: string; operator: string; at: string; kind: "count" | "increase" | "decrease" };
type Store = { products: Product[]; brands: Brand[]; adjustments: StockAdjustment[] };
const initialProducts = sourceProducts as Product[];
const initialBrands: Brand[] = [{ id: "brand-unassigned", name: "Unassigned Brand", categories: [...CATEGORIES], system: true }];

function computedStockStatus(stock: number | null) {
  if (stock === null) return { label: "Pending Stock Count", className: "pending" };
  return stock > 0 ? { label: "Available", className: "available" } : { label: "Out Of Stock", className: "out" };
}
const money = (value: number | null) => value == null ? <em>Pending</em> : `RM ${Number(value).toFixed(2)}`;

export default function ProductMasterV2() {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");
  const [productDialog, setProductDialog] = useState<Product | null | "new">(null);
  const [stockDialog, setStockDialog] = useState<Product | null>(null);
  const [brandDialog, setBrandDialog] = useState<Brand | null | "new">(null);
  const [showBrandManager, setShowBrandManager] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [formError, setFormError] = useState("");
  const [draftCategory, setDraftCategory] = useState<Category>(CATEGORIES[0]);
  const [draftBrand, setDraftBrand] = useState("Unassigned Brand");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Store>;
        if (Array.isArray(parsed.products) && parsed.products.length === 409) setProducts(parsed.products);
        if (Array.isArray(parsed.brands) && parsed.brands.some(b => b.id === "brand-unassigned")) setBrands(parsed.brands);
        if (Array.isArray(parsed.adjustments)) setAdjustments(parsed.adjustments);
      }
    } catch { /* damaged local demo state is ignored; the packaged seed remains available */ }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, brands, adjustments } satisfies Store));
  }, [hydrated, products, brands, adjustments]);

  const availableBrands = useMemo(() => brands.filter(b => category === "all" || b.categories.includes(category as Category)), [brands, category]);
  const filtered = useMemo(() => products.filter(p => {
    const q = query.trim().toLocaleLowerCase();
    const matchesText = !q || [p.sku, p.productName, p.productLine, p.brand, p.category].some(v => (v || "").toLocaleLowerCase().includes(q));
    return matchesText && (category === "all" || p.category === category) && (brandFilter === "all" || p.brand === brandFilter);
  }), [products, query, category, brandFilter]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const duplicateCount = products.filter(p => p.duplicateWarning).length;
  const pendingCount = products.filter(p => p.stock === null).length;
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 3200); };
  const resetPage = () => setPage(1);

  function submitProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setFormError(""); const form = new FormData(e.currentTarget);
    const sku = String(form.get("sku") || "");
    const name = String(form.get("productName") || "").trim();
    const line = String(form.get("productLine") || "").trim();
    const newCategory = String(form.get("category") || "") as Category;
    const selectedBrand = String(form.get("brand") || "Unassigned Brand");
    if (!name || !line || !CATEGORIES.includes(newCategory) || !brands.some(b => b.name === selectedBrand && b.categories.includes(newCategory))) {
      setFormError("请填写产品名称、Product Line、有效 Category 和对应品牌。"); return;
    }
    const priceText = String(form.get("listedPrice") || "").trim();
    const barcode = String(form.get("barcode") || "").trim() || null;
    const existing = products.find(p => p.sku === sku);
    if (existing) {
      setProducts(current => current.map(p => p.sku === sku ? { ...p, productName: name, productLine: line, category: newCategory, brand: selectedBrand, listedPrice: priceText ? Number(priceText) : null, barcode } : p));
      notify(`${sku} 产品资料已保存。`);
    } else {
      const next: Product = { sku: `PS-NEW-${Date.now().toString().slice(-6)}`, productName: name, productLine: line, category: newCategory, brand: selectedBrand, stock: null, listedPrice: priceText ? Number(priceText) : null, barcode, duplicateWarning: null, sourceSheet: "LOCAL TEST DATA", sourceRow: 0 };
      setProducts(current => [next, ...current]); setCategory("all"); setBrandFilter("all"); setQuery(""); resetPage(); notify(`${next.sku} 已加入本地模拟资料，库存待盘点。`);
    }
    setProductDialog(null);
  }

  function submitStockAdjustment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setFormError(""); if (!stockDialog) return;
    const form = new FormData(e.currentTarget); const reason = String(form.get("reason") || "").trim();
    const amount = Number(form.get("amount")); const mode = String(form.get("kind") || (stockDialog.stock === null ? "count" : "increase")) as StockAdjustment["kind"];
    if (!reason) { setFormError("请填写库存调整原因。"); return; }
    if (!Number.isInteger(amount) || amount < 0 || (mode !== "count" && amount < 1)) { setFormError(mode === "count" ? "盘点数量必须是零或正整数。" : "调整数量必须是大于零的整数。"); return; }
    const before = stockDialog.stock;
    const delta = mode === "count" ? amount - (before ?? 0) : mode === "increase" ? amount : -amount;
    const after = mode === "count" ? amount : (before ?? 0) + delta;
    if (after < 0) { setFormError("库存不能低于 0，请检查减少数量。"); return; }
    const record: StockAdjustment = { id: crypto.randomUUID(), sku: stockDialog.sku, before, delta, after, reason, operator: STOCK_OPERATOR, at: new Date().toISOString(), kind: mode };
    setProducts(current => current.map(p => p.sku === stockDialog.sku ? { ...p, stock: after } : p));
    setAdjustments(current => [record, ...current]);
    notify(`${stockDialog.sku} 库存已更新为 ${after}。`); setStockDialog(null);
  }

  function submitBrand(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setFormError(""); const form = new FormData(e.currentTarget);
    const name = String(form.get("brandName") || "").trim();
    const selectedCategories = CATEGORIES.filter((_, i) => form.get(`cat-${i}`) === "on");
    if (!name || !selectedCategories.length) { setFormError("请输入品牌名称，并至少选择一个 Category。"); return; }
    const duplicate = brands.some(b => b.name.toLocaleLowerCase() === name.toLocaleLowerCase() && b.id !== (typeof brandDialog === "object" && brandDialog ? brandDialog.id : ""));
    if (duplicate) { setFormError("品牌名称已存在。可以编辑现有品牌并关联多个 Category。"); return; }
    if (brandDialog && brandDialog !== "new") {
      const affected = products.filter(p => p.brand === brandDialog.name);
      if (affected.some(p => !selectedCategories.includes(p.category))) { setFormError("此品牌仍有产品属于未选择的 Category，请保留这些分类或先调整产品品牌。"); return; }
      setBrands(current => current.map(b => b.id === brandDialog.id ? { ...b, name, categories: selectedCategories } : b));
      if (brandDialog.name !== name) setProducts(current => current.map(p => p.brand === brandDialog.name ? { ...p, brand: name } : p));
    } else setBrands(current => [...current, { id: crypto.randomUUID(), name, categories: selectedCategories }]);
    setBrandDialog(null); notify("品牌资料已保存在本地模拟数据中。");
  }

  function removeBrand(brand: Brand) {
    const inUse = products.filter(p => p.brand === brand.name).length;
    if (brand.system) { notify("Unassigned Brand 是系统默认品牌，不能删除。"); return; }
    if (inUse) { notify(`无法删除：仍有 ${inUse} 个产品使用 ${brand.name}。`); return; }
    setBrands(current => current.filter(b => b.id !== brand.id)); if (brandFilter === brand.name) setBrandFilter("all"); notify(`${brand.name} 已删除。`);
  }

  return <main className="product-master-page pm2-page">
    <header className="pm-topbar"><Link href="/" className="pm-back"><ArrowLeft size={16}/> 返回 Dashboard</Link><strong>PS HQ ERP SYSTEM</strong></header>
    <div className="pm-content">
      <div className="pm-heading"><div className="pm-heading-icon"><Package size={22}/></div><div><p className="eyebrow">库存与营运 · OPERATIONS</p><h1>产品资料 <small>Product Master</small></h1><p className="pm-subtitle">HQ 中央仓库库存 · 本地模拟数据库，不代表分店库存</p></div><button className="primary-button pm-add" onClick={() => { setFormError(""); setDraftCategory(CATEGORIES[0]); setDraftBrand("Unassigned Brand"); setProductDialog("new"); }}><Plus size={17}/>新增产品</button></div>
      <div className="pm2-callout"><AlertTriangle size={15}/> 409 条来源记录没有期初库存；库存待盘点时显示 Pending Stock Count。原菜单状态不会用于推算库存。</div>
      <div className="pm-stats"><article><span>产品记录 Total Products</span><strong>{products.length}</strong><small>409 条原始产品均保留</small></article><article><span>重复候选 Duplicate Warnings</span><strong>{duplicateCount}</strong><small>不自动合并或删除</small></article><article><span>待盘点 Pending Stock Count</span><strong>{pendingCount}</strong><small>仅代表 HQ 当前测试数据</small></article></div>
      <div className="pm2-actions"><button className="secondary-button" onClick={() => setShowBrandManager(v => !v)}><Tags size={15}/>{showBrandManager ? "收起品牌管理" : "管理品牌"}</button><button className="secondary-button" onClick={() => setShowHistory(v => !v)}><ClipboardList size={15}/>{showHistory ? "收起调整记录" : `库存调整记录 (${adjustments.length})`}</button></div>
      {showBrandManager && <section className="pm-panel pm2-brand-panel"><div className="pm2-section-heading"><div><h2>品牌管理 <small>Brand Management</small></h2><p>品牌可关联一个或多个 Category；删除前会检查关联产品。</p></div><button className="primary-button" onClick={() => { setFormError(""); setBrandDialog("new"); }}><Plus size={15}/>新增品牌</button></div><div className="pm2-brand-grid">{brands.filter(b => category === "all" || b.categories.includes(category as Category)).map(b => { const used = products.filter(p => p.brand === b.name).length; return <article key={b.id} className="pm2-brand-chip"><div><strong>{b.name}</strong><span>{b.categories.join(" · ")} · {used} 个产品</span></div><button aria-label={`编辑品牌 ${b.name}`} onClick={() => { setFormError(""); setBrandDialog(b); }}><Pencil size={14}/></button><button aria-label={`删除品牌 ${b.name}`} onClick={() => removeBrand(b)} disabled={b.system || used > 0}><X size={14}/></button></article>; })}</div></section>}
      {showHistory && <section className="pm-panel pm2-history"><div className="pm2-section-heading"><div><h2>库存调整记录 <small>Stock Adjustment History</small></h2><p>记录保存在此浏览器的本地模拟数据库。</p></div></div>{adjustments.length ? <div className="pm2-log-list">{adjustments.map(a => <article key={a.id}><div><strong>{a.sku}</strong><span>{a.reason}</span></div><div className="pm2-log-numbers"><span>调整前 {a.before === null ? "未盘点" : a.before}</span><b className={a.delta < 0 ? "negative" : "positive"}>{a.delta > 0 ? "+" : ""}{a.delta}</b><span>调整后 {a.after}</span></div><div className="pm2-log-meta"><span>{a.operator}</span><time>{new Date(a.at).toLocaleString("zh-CN")}</time></div></article>)}</div> : <div className="pm-empty">还没有库存调整记录。</div>}</section>}
      <section className="pm-panel">
        <div className="pm-toolbar"><div className="pm-search"><Search size={17}/><input aria-label="搜索产品" placeholder="搜索 SKU、产品名称、品牌或系列…" value={query} onChange={e=>{setQuery(e.target.value);resetPage();}}/><button aria-label="清除搜索" onClick={()=>{setQuery("");resetPage();}}><X size={15}/></button></div><select aria-label="按分类筛选" value={category} onChange={e=>{setCategory(e.target.value);setBrandFilter("all");resetPage();}}><option value="all">所有分类</option>{CATEGORIES.map(c=><option value={c} key={c}>{c}</option>)}</select><select aria-label="按品牌筛选" value={brandFilter} onChange={e=>{setBrandFilter(e.target.value);resetPage();}}><option value="all">所有品牌</option>{availableBrands.map(b=><option value={b.name} key={b.id}>{b.name}</option>)}</select><span className="pm-result-count">显示 {filtered.length} 条</span></div>
        <div className="pm2-list-head"><span>SKU</span><span>PRODUCT NAME</span><span>BRAND</span><span>PRODUCT LINE</span><span>CATEGORY</span><span>PRODUCT STOCK</span><span>STOCK STATUS</span><span>LISTED PRICE</span><span>BARCODE</span><span>ACTION</span></div>
        <div className="pm2-products">{rows.map(p => { const state = computedStockStatus(p.stock); return <article className={`pm2-product-row ${p.duplicateWarning ? "has-warning" : ""}`} key={p.sku}>
          <div className="pm2-sku"><span className="mobile-field-label">SKU</span><strong>{p.sku}</strong><small>Source: {p.sourceSheet} · Row {p.sourceRow || "New"}</small></div>
          <div className="pm2-name"><span className="mobile-field-label">Product Name</span><strong>{p.productName}</strong>{p.duplicateWarning && <div className="duplicate-warning"><AlertTriangle size={12}/><span>Duplicate Warning · {p.manualReviewed ? "已人工检查" : "待人工检查"}</span><button onClick={() => setProducts(current => current.map(x => x.sku === p.sku ? { ...x, manualReviewed: !x.manualReviewed } : x))}>{p.manualReviewed ? "取消标记" : "标记已检查"}</button></div>}</div>
          <div><span className="mobile-field-label">Brand</span>{p.brand}</div><div><span className="mobile-field-label">Product Line</span>{p.productLine}</div><div><span className="mobile-field-label">Category</span>{p.category}</div>
          <div className="pm2-stock"><span className="mobile-field-label">Product Stock · HQ</span>{p.stock === null ? <em>Pending Stock Count</em> : p.stock}</div>
          <div><span className="mobile-field-label">Stock Status</span><span className={`pm-status ${state.className}`}>{state.label}</span></div>
          <div className="pm-value"><span className="mobile-field-label">Listed Price</span>{money(p.listedPrice)}</div><div className="pm-value"><span className="mobile-field-label">Barcode</span>{p.barcode || <em>Not Assigned</em>}</div>
          <div className="pm2-row-actions"><button aria-label={`调整库存 ${p.sku}`} onClick={() => { setFormError(""); setStockDialog(p); }} title="调整 HQ 库存"><ArrowUp size={14}/><ArrowDown size={14}/></button><button aria-label={`编辑产品 ${p.sku}`} onClick={() => { setFormError(""); setDraftCategory(p.category); setDraftBrand(p.brand); setProductDialog(p); }} title="编辑产品"><Pencil size={14}/></button></div>
        </article>; })}{rows.length === 0 && <div className="pm-empty">没有符合条件的产品。</div>}</div>
        <div className="pm-pagination"><span>第 {page} / {pages} 页 · 共 {filtered.length} 条结果（系统共 {products.length} 条）</span><div><button aria-label="上一页" disabled={page <= 1} onClick={() => setPage(v => Math.max(1, v - 1))}><ChevronLeft size={17}/></button><button aria-label="下一页" disabled={page >= pages} onClick={() => setPage(v => Math.min(pages, v + 1))}><ChevronRight size={17}/></button></div></div>
      </section>
      <p className="pm-footnote"><Check size={14}/> Stock Status is calculated from HQ Product Stock only. It is not a total across branches. Product Line remains separate from Brand.</p>
    </div>
    {toast && <div className="pm-toast" role="status">{toast}</div>}
    {productDialog && <div className="pm-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setProductDialog(null); }}><section className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm2-product-title"><div className="pm-modal-head"><div><h2 id="pm2-product-title">{productDialog === "new" ? "新增产品" : "编辑产品"}</h2><p>库存仅能通过“调整库存”记录变更；原有 SKU 保持不变。</p></div><button aria-label="关闭" onClick={() => setProductDialog(null)}><X size={18}/></button></div><form className="pm-form" onSubmit={submitProduct}>
      {productDialog !== "new" && <label>SKU<input name="sku" value={productDialog.sku} readOnly /></label>}<label>产品名称 Product Name<input name="productName" required defaultValue={productDialog === "new" ? "" : productDialog.productName}/></label><label>品牌 Brand<select name="brand" value={draftBrand} onChange={e=>setDraftBrand(e.target.value)}>{brands.filter(b => b.categories.includes(draftCategory)).map(b => <option key={b.id}>{b.name}</option>)}</select></label><label>Product Line<input name="productLine" required defaultValue={productDialog === "new" ? "" : productDialog.productLine}/></label><label>Category<select name="category" required value={draftCategory} onChange={e=>{const next=e.target.value as Category;setDraftCategory(next);if(!brands.some(b=>b.name===draftBrand&&b.categories.includes(next)))setDraftBrand("Unassigned Brand");}}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label><label>Listed Price (RM)<input name="listedPrice" type="number" min="0" step="0.01" defaultValue={productDialog === "new" ? "" : productDialog.listedPrice ?? ""} placeholder="留空显示 Pending"/></label><label>Barcode<input name="barcode" defaultValue={productDialog === "new" ? "" : productDialog.barcode || ""} placeholder="留空显示 Not Assigned"/></label>
      {formError && <p className="pm-form-error" role="alert">{formError}</p>}<div className="pm-form-actions"><button className="secondary-button" type="button" onClick={() => setProductDialog(null)}>取消</button><button className="primary-button" type="submit">保存产品</button></div>
    </form></section></div>}
    {stockDialog && <div className="pm-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setStockDialog(null); }}><section className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm2-stock-title"><div className="pm-modal-head"><div><h2 id="pm2-stock-title">HQ 库存调整</h2><p>{stockDialog.sku} · {stockDialog.productName} · 调整前：{stockDialog.stock === null ? "待盘点" : stockDialog.stock}</p></div><button aria-label="关闭" onClick={() => setStockDialog(null)}><X size={18}/></button></div><form className="pm-form" onSubmit={submitStockAdjustment}>
      {stockDialog.stock === null ? <><label>盘点后的实际数量<input name="amount" type="number" min="0" step="1" required placeholder="可填 0 或正整数"/><input name="kind" type="hidden" value="count"/></label><p className="pm2-form-hint">此产品尚未盘点。请先输入 HQ 实际盘点数量，之后才能增加或减少库存。</p></> : <><label>调整方向<select name="kind" defaultValue="increase"><option value="increase">增加库存 Increase</option><option value="decrease">减少库存 Decrease</option></select></label><label>调整数量<input name="amount" type="number" min="1" step="1" required/></label></>}
      <label className="pm2-reason">调整原因 Reason<textarea name="reason" required rows={3} placeholder="例如：HQ 采购收货、盘点差异、损坏报废…"/></label>{formError && <p className="pm-form-error" role="alert">{formError}</p>}<div className="pm-form-actions"><button className="secondary-button" type="button" onClick={() => setStockDialog(null)}>取消</button><button className="primary-button" type="submit">保存库存记录</button></div>
    </form></section></div>}
    {brandDialog && <div className="pm-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setBrandDialog(null); }}><section className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm2-brand-title"><div className="pm-modal-head"><div><h2 id="pm2-brand-title">{brandDialog === "new" ? "新增品牌" : "编辑品牌"}</h2><p>一个品牌可以关联多个 Category。</p></div><button aria-label="关闭" onClick={() => setBrandDialog(null)}><X size={18}/></button></div><form className="pm-form pm2-brand-form" onSubmit={submitBrand}><label className="pm2-brand-name">品牌名称 Brand<input name="brandName" required defaultValue={brandDialog === "new" ? "" : brandDialog.name} readOnly={brandDialog !== "new" && brandDialog.system}/></label><fieldset><legend>适用 Category</legend>{CATEGORIES.map((c, i) => <label key={c}><input type="checkbox" name={`cat-${i}`} defaultChecked={brandDialog !== "new" && brandDialog.categories.includes(c) || brandDialog === "new" && category === c}/> {c}</label>)}</fieldset>{formError && <p className="pm-form-error" role="alert">{formError}</p>}<div className="pm-form-actions"><button className="secondary-button" type="button" onClick={() => setBrandDialog(null)}>取消</button><button className="primary-button" type="submit">保存品牌</button></div></form></section></div>}
  </main>;
}
