import type { Metadata } from "next";
import "./styles.css";
import "./extra.css";
import "./product-master.css";
import "./product-master-v2.css";

export const metadata: Metadata = { title: "PS HQ ERP SYSTEM", description: "PS 集团中央管理系统" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
