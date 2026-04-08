import ExcelJS from "exceljs";
import type { Opportunity, DashboardMetrics } from "@/types";
import { formatCurrency, formatDate } from "./utils";
import { STAGE_LABELS, CONTRACT_TYPE_LABELS } from "@/types";

export async function exportOpportunitiesToExcel(
  opportunities: Opportunity[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Pixellot Pipeline";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Opportunities");

  // Header style
  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: "FFFFFFFF" }, size: 11 },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF0066CC" } },
    alignment: { vertical: "middle", horizontal: "center" },
    border: {
      bottom: { style: "thin", color: { argb: "FF004C99" } },
    },
  };

  sheet.columns = [
    { header: "Opportunity Name", key: "name", width: 30 },
    { header: "Stage", key: "stage", width: 15 },
    { header: "Step", key: "stageStep", width: 8 },
    { header: "Next Stage Date", key: "targetNextStageDate", width: 18 },
    { header: "Target Signature", key: "targetSignatureDate", width: 18 },
    { header: "ARR (USD)", key: "arr", width: 15 },
    { header: "TCV (USD)", key: "tcv", width: 15 },
    { header: "Contract Duration (mo)", key: "contractDurationMonths", width: 22 },
    { header: "Contract Type", key: "contractType", width: 18 },
    { header: "Sales Owner", key: "salesOwner", width: 20 },
    { header: "CS Owner", key: "csOwner", width: 20 },
    { header: "Monday Board URL", key: "mondayBoardUrl", width: 35 },
    { header: "Monday Group URL", key: "mondayGroupUrl", width: 35 },
    { header: "Notes", key: "notes", width: 40 },
    { header: "Created At", key: "createdAt", width: 18 },
  ];

  // Apply header styles
  sheet.getRow(1).eachCell((cell) => {
    Object.assign(cell, { style: headerStyle });
  });
  sheet.getRow(1).height = 28;

  // Add data rows
  opportunities.forEach((opp, index) => {
    const row = sheet.addRow({
      name: opp.name,
      stage: STAGE_LABELS[opp.stage] || opp.stage,
      stageStep: opp.stageStep,
      targetNextStageDate: opp.targetNextStageDate ? new Date(opp.targetNextStageDate) : "",
      targetSignatureDate: opp.targetSignatureDate ? new Date(opp.targetSignatureDate) : "",
      arr: Number(opp.arr),
      tcv: Number(opp.tcv),
      contractDurationMonths: opp.contractDurationMonths || "",
      contractType: opp.contractType ? CONTRACT_TYPE_LABELS[opp.contractType] : "",
      salesOwner: opp.salesOwner?.name || "",
      csOwner: opp.csOwner?.name || "",
      mondayBoardUrl: opp.mondayBoardUrl || "",
      mondayGroupUrl: opp.mondayGroupUrl || "",
      notes: opp.notes || "",
      createdAt: new Date(opp.createdAt),
    });

    // Alternate row colors
    if (index % 2 === 1) {
      row.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF0F7FF" },
        };
      });
    }

    // Format currency cells
    ["arr", "tcv"].forEach((key) => {
      const col = sheet.getColumn(key);
      const cell = row.getCell(col.number);
      cell.numFmt = '"$"#,##0';
    });

    // Format date cells
    ["targetNextStageDate", "targetSignatureDate", "createdAt"].forEach((key) => {
      const col = sheet.getColumn(key);
      const cell = row.getCell(col.number);
      if (cell.value) cell.numFmt = "mmm dd, yyyy";
    });
  });

  // Auto-filter
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: sheet.columnCount },
  };

  // Freeze header row
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function exportDashboardToExcel(
  metrics: DashboardMetrics
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Pixellot Pipeline";
  workbook.created = new Date();

  // Summary sheet
  const summarySheet = workbook.addWorksheet("Dashboard Summary");

  const titleStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, size: 14, color: { argb: "FF0066CC" } },
  };
  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: "FFFFFFFF" } },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF0066CC" } },
    alignment: { horizontal: "center" },
  };

  summarySheet.getCell("A1").value = "Pixellot Pipeline Dashboard";
  summarySheet.getCell("A1").style = titleStyle;
  summarySheet.getCell("A2").value = `Generated: ${formatDate(new Date())}`;
  summarySheet.getCell("A2").font = { italic: true, color: { argb: "FF666666" } };

  summarySheet.addRow([]);
  summarySheet.addRow(["Metric", "Value"]);
  summarySheet.getRow(4).eachCell((cell) => { Object.assign(cell, { style: headerStyle }); });

  summarySheet.addRow(["Total Opportunities", metrics.totalOpportunities]);
  summarySheet.addRow(["Total ARR", formatCurrency(metrics.totalARR)]);
  summarySheet.addRow(["Total TCV", formatCurrency(metrics.totalTCV)]);

  summarySheet.addRow([]);
  summarySheet.addRow(["Stage Breakdown"]);
  summarySheet.addRow(["Stage", "Count", "ARR", "TCV"]);
  const stageHeaderRow = summarySheet.lastRow!;
  stageHeaderRow.eachCell((cell) => { Object.assign(cell, { style: headerStyle }); });

  metrics.byStage.forEach((s) => {
    summarySheet.addRow([
      STAGE_LABELS[s.stage],
      s.count,
      formatCurrency(s.arr),
      formatCurrency(s.tcv),
    ]);
  });

  summarySheet.columns = [
    { width: 25 },
    { width: 15 },
    { width: 18 },
    { width: 18 },
  ];

  // Closing This Quarter sheet
  const closingSheet = workbook.addWorksheet("Closing This Quarter");
  closingSheet.columns = [
    { header: "Opportunity", key: "name", width: 30 },
    { header: "Stage", key: "stage", width: 15 },
    { header: "Target Signature", key: "targetSignatureDate", width: 18 },
    { header: "ARR", key: "arr", width: 15 },
    { header: "TCV", key: "tcv", width: 15 },
    { header: "Sales Owner", key: "salesOwner", width: 20 },
  ];
  closingSheet.getRow(1).eachCell((cell) => { Object.assign(cell, { style: headerStyle }); });

  metrics.closingThisQuarter.forEach((opp) => {
    closingSheet.addRow({
      name: opp.name,
      stage: STAGE_LABELS[opp.stage],
      targetSignatureDate: opp.targetSignatureDate ? new Date(opp.targetSignatureDate) : "",
      arr: Number(opp.arr),
      tcv: Number(opp.tcv),
      salesOwner: opp.salesOwner?.name || "",
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export async function parseOpportunitiesUpload(
  buffer: Buffer
): Promise<Partial<Opportunity>[]> {
  const workbook = new ExcelJS.Workbook();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(buffer as any);

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("No worksheet found in uploaded file");

  const opportunities: Partial<Opportunity>[] = [];
  const headers: string[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      row.eachCell((cell) => {
        headers.push(String(cell.value || "").toLowerCase().trim().replace(/\s*\*+$/, ""));
      });
      return;
    }

    const rowData: Record<string, unknown> = {};
    row.eachCell((cell, colNumber) => {
      const header = headers[colNumber - 1];
      if (header) rowData[header] = cell.value;
    });

    const name = String(rowData["opportunity name"] || rowData["name"] || "").trim();
    // Skip blank rows, example rows, and template instruction rows
    if (!name) return;
    const nameLower = name.toLowerCase();
    if (
      nameLower.startsWith("example:") ||
      nameLower.startsWith("* ") ||
      nameLower.startsWith("date format") ||
      nameLower.startsWith("contract type")
    ) return;

    const opp: Partial<Opportunity> = {
      name,
      arr: Number(rowData["arr (usd)"] || rowData["arr"] || 0),
      tcv: Number(rowData["tcv (usd)"] || rowData["tcv"] || 0),
      notes: String(rowData["notes"] || ""),
      mondayBoardUrl: String(rowData["monday board url"] || ""),
      mondayGroupUrl: String(rowData["monday group url"] || ""),
    };

    const contractDuration = Number(rowData["contract duration (mo)"] || rowData["contractdurationmonths"] || 0);
    if (contractDuration > 0) opp.contractDurationMonths = contractDuration;

    opportunities.push(opp);
  });

  return opportunities;
}

export async function generateOpportunitiesTemplate(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Opportunities Template");

  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: "FFFFFFFF" }, size: 11 },
    fill: { type: "pattern", pattern: "solid", fgColor: { argb: "FF0066CC" } },
    alignment: { vertical: "middle", horizontal: "center" },
  };

  sheet.columns = [
    { header: "Opportunity Name *", key: "name", width: 30 },
    { header: "ARR (USD)", key: "arr", width: 15 },
    { header: "TCV (USD)", key: "tcv", width: 15 },
    { header: "Contract Duration (mo)", key: "contractDurationMonths", width: 22 },
    { header: "Contract Type", key: "contractType", width: 20 },
    { header: "Target Next Stage Date", key: "targetNextStageDate", width: 22 },
    { header: "Target Signature Date", key: "targetSignatureDate", width: 22 },
    { header: "Sales Owner Email", key: "salesOwnerEmail", width: 25 },
    { header: "CS Owner Email", key: "csOwnerEmail", width: 25 },
    { header: "Monday Board URL", key: "mondayBoardUrl", width: 35 },
    { header: "Monday Group URL", key: "mondayGroupUrl", width: 35 },
    { header: "Notes", key: "notes", width: 40 },
  ];

  sheet.getRow(1).eachCell((cell) => { Object.assign(cell, { style: headerStyle }); });
  sheet.getRow(1).height = 28;

  // Add example row
  sheet.addRow({
    name: "Example: FC Barcelona Deal",
    arr: 120000,
    tcv: 360000,
    contractDurationMonths: 36,
    contractType: "CaaS",
    targetNextStageDate: "2026-04-15",
    targetSignatureDate: "2026-06-30",
    salesOwnerEmail: "sales@pixellot.tv",
    csOwnerEmail: "cs@pixellot.tv",
    mondayBoardUrl: "https://monday.com/boards/123456",
    mondayGroupUrl: "https://monday.com/boards/123456/groups/group_1",
    notes: "Example notes",
  });

  // Style the example row
  sheet.getRow(2).eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF3CD" } };
    cell.font = { italic: true, color: { argb: "FF856404" } };
  });

  // Add instruction note
  const noteRow = sheet.addRow([]);
  sheet.addRow(["* Required field"]);
  sheet.addRow(["Contract Types: CaaS, Per Game, CAPEX + License, Other"]);
  sheet.addRow(["Date format: YYYY-MM-DD"]);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
