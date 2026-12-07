"use client";
import Link from "next/link";
import { useState } from "react";
import { LockKeyhole, Mail, Store } from "lucide-react";

export default function LoginPage() {
  const [message, setMessage] = useState("");
  return <main className="login-page"><section className="login-card"><div className="brand-mark"><Store size={24}/></div><p className="eyebrow">PS GROUP · MANAGEMENT SYSTEM</p><h1>欢迎回来</h1><p className="muted">登录 PS HQ ERP SYSTEM 管理平台</p><form onSubmit={e => { e.preventDefault(); setMessage("演示版本暂未连接真实登录服务。可返回 Dashboard 浏览模拟资料。"); }}><label>电子邮件 Email</label><div className="input-wrap"><Mail size={17}/><input type="email" placeholder="name@company.com" required /></div><label>密码 Password</label><div className="input-wrap"><LockKeyhole size={17}/><input type="password" placeholder="请输入密码" required /></div><button className="primary-button full" type="submit">登录 Sign in</button></form>{message && <div className="notice">{message}</div>}<Link className="back-link" href="/">返回系统首页 ←</Link><p className="login-foot">安全登录 · 仅供界面演示</p></section></main>;
}
