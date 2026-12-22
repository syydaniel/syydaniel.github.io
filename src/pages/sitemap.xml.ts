import type { APIRoute } from 'astro';
import { NAV } from '../lib/site';
// Both languages of every page, each pointing at the other.
export const GET: APIRoute = ({ site }) => {
  const at = (p: string) => new URL(p, site).href;
  const pages = ['/', ...NAV.map((n) => n.path), '/gallery/', '/nya-translator/'];
  const alt = (p: string) => `<xhtml:link rel="alternate" hreflang="en" href="${at(p)}"/><xhtml:link rel="alternate" hreflang="zh-CN" href="${at('/zh' + p)}"/>`;
  const body = pages.flatMap((p) => [p, '/zh' + p].map((u) => `  <url><loc>${at(u)}</loc>${alt(p)}</url>`)).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
