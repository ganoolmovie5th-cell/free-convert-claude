import { baseName, ConvertResult, TargetFormat } from "./types";

// xlsx is ~1.4MB. Load it only when a data conversion actually runs, so the
// 15+ other tools that import Converter don't pay for it.
async function readWorkbook(file: File) {
  const XLSX = await import("xlsx");
  // SheetJS reads a CSV ArrayBuffer as Latin-1 ("José" -> "JosÃ©"). Decode CSV as UTF-8 text instead.
  const isCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
  if (isCsv) return { XLSX, wb: XLSX.read(await file.text(), { type: "string" }) };
  return { XLSX, wb: XLSX.read(await file.arrayBuffer(), { type: "array" }) };
}

export async function convertData(
  file: File,
  target: TargetFormat,
): Promise<ConvertResult> {
  const { XLSX, wb } = await readWorkbook(file);
  const first = wb.SheetNames[0];
  const sheet = wb.Sheets[first];
  const name = baseName(file.name);

  if (target === "csv") {
    const csv = XLSX.utils.sheet_to_csv(sheet);
    return {
      blob: new Blob([csv], { type: "text/csv;charset=utf-8" }),
      filename: `${name}.csv`,
    };
  }

  if (target === "json") {
    const rows = XLSX.utils.sheet_to_json(sheet);
    return {
      blob: new Blob([JSON.stringify(rows, null, 2)], {
        type: "application/json",
      }),
      filename: `${name}.json`,
    };
  }

  if (target === "xlsx") {
    const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    return {
      blob: new Blob([out], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      filename: `${name}.xlsx`,
    };
  }

  throw new Error("Format data tidak didukung: " + target);
}
