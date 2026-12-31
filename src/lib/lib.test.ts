import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import * as XLSX from "xlsx";
import { decodeBase64, encodeBase64 } from "./base64";
import { convertData } from "./data";
import { mergePdf, parseRanges, splitPdf } from "./pdfOps";
import { baseName, fileMatchesKind } from "./types";
import { TOOLS, toolBySlug } from "./tools";
import { POSTS, postBySlug } from "./posts";

const pdf = async (pages: number, name = "a.pdf") => {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([100 + i, 200]);
  return new File([(await d.save()) as BlobPart], name, { type: "application/pdf" });
};
const pageCount = async (blob: Blob) => (await PDFDocument.load(await blob.arrayBuffer())).getPageCount();

describe("base64", () => {
  it.each(["hello", "Halo dunia", "José Müller 日本語 🎉", "", "a\nb\tc"])("round-trips %j", (t) => {
    expect(decodeBase64(encodeBase64(t))).toBe(t);
  });
  it("matches the standard encoding", () => expect(encodeBase64("Man")).toBe("TWFu"));
  it("decodes URL-safe base64 and missing padding (JWT style)", () => {
    const std = encodeBase64("??>>subjects?");
    const urlSafe = std.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    expect(urlSafe).not.toBe(std);
    expect(decodeBase64(urlSafe)).toBe("??>>subjects?");
  });
  it("ignores whitespace and line breaks inside the input", () => {
    expect(decodeBase64("TWFu\nTWFu  \r\nTQ==")).toBe("ManManM");
  });
  it("returns empty string for blank input and throws for garbage", () => {
    expect(decodeBase64("   ")).toBe("");
    expect(() => decodeBase64("***not base64***")).toThrow();
  });
});

describe("baseName / fileMatchesKind", () => {
  it.each([["photo.jpg", "photo"], ["archive.tar.gz", "archive.tar"], ["noext", "noext"], [".hidden", ".hidden"], ["a.b.c", "a.b"], ["", ""]])(
    "baseName(%j) = %j", (n, out) => expect(baseName(n)).toBe(out));
  it("matches by extension or mime, case-insensitively", () => {
    expect(fileMatchesKind(new File([], "A.JPG", { type: "" }), "image")).toBe(true);
    expect(fileMatchesKind(new File([], "x", { type: "image/png" }), "image")).toBe(true);
    expect(fileMatchesKind(new File([], "doc.pdf", { type: "application/pdf" }), "image")).toBe(false);
    expect(fileMatchesKind(new File([], "d.csv", { type: "" }), "data")).toBe(true);
    expect(fileMatchesKind(new File([], "d.txt", { type: "text/plain" }), "data")).toBe(false);
  });
});

describe("parseRanges", () => {
  it.each([
    ["1-3,5,8", 10, [0, 1, 2, 4, 7]],
    ["5", 3, []],
    ["0", 3, []],
    ["2-9", 4, [1, 2, 3]],
    ["1, 3 - 4 ,", 5, [0, 2, 3]],
    ["3,1,3,2", 5, [0, 1, 2]],
    ["5-3", 10, []],
    ["abc,-3,1-3-5,1.5", 10, []],
    ["", 5, []],
  ])("%j with %i pages", (input, n, out) => expect(parseRanges(input, n)).toEqual(out));
  it("does not loop over a huge range", () => {
    const t = Date.now();
    expect(parseRanges("1-999999999", 3)).toEqual([0, 1, 2]);
    expect(Date.now() - t).toBeLessThan(200);
  });
});

describe("pdf merge and split", () => {
  it("merge needs at least two files and sums the pages", async () => {
    await expect(mergePdf([await pdf(1)])).rejects.toThrow(/minimal 2/);
    const r = await mergePdf([await pdf(2), await pdf(3)]);
    expect(r.filename).toBe("gabungan.pdf");
    expect(await pageCount(r.blob)).toBe(5);
  });
  it("split extracts the requested pages, in order, once", async () => {
    const r = await splitPdf(await pdf(5, "laporan.pdf"), "4,2,2-3");
    expect(r.filename).toBe("laporan-halaman.pdf");
    const out = await PDFDocument.load(await r.blob.arrayBuffer());
    expect(out.getPages().map((p) => p.getWidth())).toEqual([101, 102, 103]); // pages 2,3,4 ascending
  });
  it("empty range keeps all pages; invalid range throws", async () => {
    expect(await pageCount((await splitPdf(await pdf(3), "  ")).blob)).toBe(3);
    await expect(splitPdf(await pdf(3), "9-12")).rejects.toThrow(/tidak valid/);
    await expect(splitPdf(await pdf(3), "1-3-5")).rejects.toThrow(/tidak valid/);
  });
});

describe("convertData", () => {
  const csvFile = (text: string, name = "data.csv") => new File([text], name, { type: "text/csv" });
  const rowsOf = async (blob: Blob) => JSON.parse(await blob.text());
  it("csv to json keeps UTF-8 text (not mojibake)", async () => {
    const r = await convertData(csvFile("nama,kota\nJosé Müller,Yogyakarta\n日本語,Surabaya\n"), "json");
    expect(r.filename).toBe("data.json");
    expect(await rowsOf(r.blob)).toEqual([{ nama: "José Müller", kota: "Yogyakarta" }, { nama: "日本語", kota: "Surabaya" }]);
  });
  it("csv with a BOM parses the first header correctly", async () => {
    const r = await convertData(csvFile("\uFEFFnama,umur\nBudi,30\n"), "json");
    expect(await rowsOf(r.blob)).toEqual([{ nama: "Budi", umur: 30 }]);
  });
  it("csv to xlsx and back keeps values", async () => {
    const x = await convertData(csvFile("a,b\nCafé,2\n"), "xlsx");
    expect(x.filename).toBe("data.xlsx");
    const wb = XLSX.read(await x.blob.arrayBuffer(), { type: "array" });
    expect(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]])).toEqual([{ a: "Café", b: 2 }]);
  });
  it("xlsx to csv uses the first sheet", async () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["x", "y"], [1, "dua"]]), "S1");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["z"], [9]]), "S2");
    const bytes = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const r = await convertData(new File([bytes], "book.xlsx"), "csv");
    expect(r.filename).toBe("book.csv");
    expect((await r.blob.text()).trim()).toBe("x,y\n1,dua");
  });
  it("rejects unsupported targets", async () => {
    await expect(convertData(csvFile("a\n1"), "png")).rejects.toThrow(/tidak didukung/);
  });
});

describe("content registry", () => {
  it("tool and post slugs are unique and resolvable", () => {
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(TOOLS.length);
    expect(new Set(POSTS.map((p) => p.slug)).size).toBe(POSTS.length);
    for (const t of TOOLS) expect(toolBySlug(t.slug)).toBe(t);
    for (const p of POSTS) expect(postBySlug(p.slug)).toBe(p);
    expect(toolBySlug("nope")).toBeUndefined();
  });
  it("every tool has the fields the page and SEO need", () => {
    for (const t of TOOLS) {
      expect(t.slug).toMatch(/^[a-z0-9-]+$/);
      for (const k of ["title", "description"] as const) expect((t as unknown as Record<string, string>)[k]?.trim(), `${t.slug}.${k}`).toBeTruthy();
    }
  });
});
