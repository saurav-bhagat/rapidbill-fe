/** Headers from GSTN GSTR1_Excel_Workbook_Template_V2.2.xlsx, downloaded 2026-12-08.
 * https://tutorial.gst.gov.in/offlineutilities/returns/gst_offline_tool.zip
 * Keep row offsets and sheet names identical; this is not an independently invented template. */
export const GST_TEMPLATE: Record<string, (string | number)[][]> = {
  "b2b,sez,de": [
    [
      "Summary For B2B, SEZ, DE (4A, 4B, 6B, 6C)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP",
      ""
    ],
    [
      "No. of Recipients",
      "",
      "No. of Invoices",
      "",
      "Total Invoice Value",
      "",
      "",
      "",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess",
      ""
    ],
    [
      0,
      "",
      0,
      "",
      0,
      "",
      "",
      "",
      "",
      "",
      "",
      0,
      0,
      ""
    ],
    [
      "GSTIN/UIN of Recipient",
      "Receiver Name",
      "Invoice Number",
      "Invoice date",
      "Invoice Value",
      "Place Of Supply",
      "Reverse Charge",
      "Applicable % of Tax Rate",
      "Invoice Type",
      "E-Commerce GSTIN",
      "Rate",
      "Taxable Value",
      "Cess Amount",
      ""
    ]
  ],
  "b2ba": [
    [
      "Summary For B2BA",
      "Original details ",
      "",
      "",
      "Revised Details ",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Recipients",
      "",
      "No. of Invoices",
      "",
      "",
      "",
      "Total Invoice Value",
      "",
      "",
      "",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      "",
      "",
      0,
      "",
      "",
      "",
      "",
      "",
      0,
      0,
      0
    ],
    [
      "GSTIN/UIN of Recipient",
      "Receiver Name",
      "Original Invoice Number",
      "Original Invoice date",
      "Revised Invoice Number",
      "Revised Invoice date",
      "Invoice Value",
      "Place Of Supply",
      "Reverse Charge",
      "Applicable % of Tax Rate",
      "Invoice Type",
      "E-Commerce GSTIN",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "b2cl": [
    [
      "Summary For B2CL(5)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Invoices",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      ""
    ],
    [
      0,
      "",
      0,
      "",
      "",
      "",
      0,
      0,
      ""
    ],
    [
      "Invoice Number",
      "Invoice date",
      "Invoice Value",
      "Place Of Supply",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount",
      "E-Commerce GSTIN"
    ]
  ],
  "b2cla": [
    [
      "Summary For B2CLA",
      "Original details ",
      "",
      "",
      "Revised Details ",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Invoices",
      "",
      "",
      "",
      "",
      "Total Inv Value",
      "",
      "",
      "Total Taxable Value",
      "Total Cess",
      ""
    ],
    [
      0,
      "",
      "",
      "",
      "",
      0,
      "",
      "",
      0,
      0,
      ""
    ],
    [
      "Original Invoice Number",
      "Original Invoice date",
      "Original Place Of Supply",
      "Revised Invoice Number",
      "Revised Invoice date",
      "Invoice Value",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount",
      "E-Commerce GSTIN"
    ]
  ],
  "b2cs": [
    [
      "Summary For B2CS(7)",
      "",
      "",
      "",
      "",
      "",
      "HELP",
      ""
    ],
    [
      "",
      "",
      "",
      "",
      "Total Taxable  Value",
      "Total Cess",
      "",
      ""
    ],
    [
      "",
      "",
      "",
      "",
      0,
      0,
      "",
      ""
    ],
    [
      "Type",
      "Place Of Supply",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount",
      "E-Commerce GSTIN",
      ""
    ]
  ],
  "b2csa": [
    [
      "Summary For B2CSA",
      "Original details ",
      "Revised details",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "",
      "",
      "",
      "Total Taxable  Value",
      "Total Cess",
      ""
    ],
    [
      "",
      "",
      "",
      "",
      "",
      "",
      0,
      0,
      ""
    ],
    [
      "Financial Year",
      "Original Month",
      "Place Of Supply",
      "Type",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount",
      "E-Commerce GSTIN"
    ]
  ],
  "cdnr": [
    [
      "Summary For CDNR(9B)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Recipients",
      "",
      "No. of Notes",
      "",
      "",
      "",
      "",
      "",
      "Total Note Value",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      "",
      "",
      "",
      "",
      0,
      "",
      "",
      0,
      0
    ],
    [
      "GSTIN/UIN of Recipient",
      "Receiver Name",
      "Note Number",
      "Note Date",
      "Note Type",
      "Place Of Supply",
      "Reverse Charge",
      "Note Supply Type",
      "Note Value",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "cdnra": [
    [
      "Summary For CDNRA",
      "Original details ",
      "",
      "",
      "Revised details",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Recipients",
      "",
      "No. of Notes/Vouchers",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "Total Note Value",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      0,
      "",
      "",
      0,
      0
    ],
    [
      "GSTIN/UIN of Recipient",
      "Receiver Name",
      "Original Note Number",
      "Original Note Date",
      "Revised Note Number",
      "Revised Note Date",
      "Note Type",
      "Place Of Supply",
      "Reverse Charge",
      "Note Supply Type",
      "Note Value",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "cdnur": [
    [
      "Summary For CDNUR(9B)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "No. of Notes/Vouchers",
      "",
      "",
      "",
      "Total Note Value",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      "",
      0,
      "",
      "",
      "",
      0,
      "",
      "",
      0,
      0
    ],
    [
      "UR Type",
      "Note Number",
      "Note Date",
      "Note Type",
      "Place Of Supply",
      "Note Value",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "cdnura": [
    [
      "Summary For CDNURA",
      "Original details ",
      "",
      "Revised details",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "No. of Notes/Vouchers",
      "",
      "",
      "",
      "",
      "",
      "Total Note Value",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      "",
      0,
      "",
      "",
      "",
      "",
      "",
      0,
      "",
      "",
      0,
      0
    ],
    [
      "UR Type",
      "Original Note Number",
      "Original Note Date",
      "Revised Note Number",
      "Revised Note Date",
      "Note Type",
      "Place Of Supply",
      "Note Value",
      "Applicable % of Tax Rate",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "exp": [
    [
      "Summary For EXP(6)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "No. of Invoices",
      "",
      "Total Invoice Value",
      "",
      "No. of Shipping Bill",
      "",
      "",
      "",
      "Total Taxable Value"
    ],
    [
      "",
      0,
      "",
      0,
      "",
      0,
      "",
      "",
      "",
      0
    ],
    [
      "Export Type",
      "Invoice Number",
      "Invoice date",
      "Invoice Value",
      "Port Code",
      "Shipping Bill Number",
      "Shipping Bill Date",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "expa": [
    [
      "Summary For EXPA",
      "Original details ",
      "",
      "Revised details",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "No. of Invoices",
      "",
      "",
      "",
      "Total Invoice Value",
      "",
      "No. of Shipping Bill",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      "",
      0,
      "",
      "",
      "",
      0,
      "",
      0,
      "",
      "",
      0,
      0
    ],
    [
      "Export Type",
      "Original Invoice Number",
      "Original Invoice date",
      "Revised Invoice Number",
      "Revised Invoice date",
      "Invoice Value",
      "Port Code",
      "Shipping Bill Number",
      "Shipping Bill Date",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "at": [
    [
      "Summary For Advance Received (11B) ",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "Total Advance Received",
      "Total Cess"
    ],
    [
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Place Of Supply",
      "Applicable % of Tax Rate",
      "Rate",
      "Gross Advance Received",
      "Cess Amount"
    ]
  ],
  "ata": [
    [
      "Summary For Amended Tax Liability(Advance Received) ",
      "Original details ",
      "",
      "Revised details",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "",
      "",
      "Total Advance Received",
      "Total Cess"
    ],
    [
      "",
      "",
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Financial Year",
      "Original Month",
      "Original Place Of Supply",
      "Applicable % of Tax Rate",
      "Rate",
      "Gross Advance Received",
      "Cess Amount"
    ]
  ],
  "atadj": [
    [
      "Summary For Advance Adjusted (11B) ",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "Total Advance Adjusted",
      "Total Cess"
    ],
    [
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Place Of Supply",
      "Applicable % of Tax Rate",
      "Rate",
      "Gross Advance Adjusted",
      "Cess Amount"
    ]
  ],
  "atadja": [
    [
      "Summary For Amendement Of Adjustment Advances",
      "Original details ",
      "",
      "Revised details",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "",
      "",
      "Total Advance Adjusted",
      "Total Cess"
    ],
    [
      "",
      "",
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Financial Year",
      "Original Month",
      "Original Place Of Supply",
      "Applicable % of Tax Rate",
      "Rate",
      "Gross Advance Adjusted",
      "Cess Amount"
    ]
  ],
  "exemp": [
    [
      "Summary For Nil rated, exempted and non GST outward supplies (8)",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "Total Nil Rated Supplies",
      "Total Exempted Supplies",
      "Total Non-GST Supplies"
    ],
    [
      "",
      0,
      0,
      0
    ],
    [
      "Description",
      "Nil Rated Supplies",
      "Exempted(other than nil rated/non GST supply)",
      "Non-GST Supplies"
    ]
  ],
  "hsn(b2b)": [
    [
      "Summary For HSN(12)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of HSN",
      "",
      "",
      "",
      "Total Value",
      "",
      "Total Taxable Value",
      "Total Integrated Tax",
      "Total Central Tax",
      "Total State/UT Tax",
      "Total Cess"
    ],
    [
      0,
      "",
      "",
      "",
      0,
      "",
      0,
      0,
      0,
      0,
      0
    ],
    [
      "HSN",
      "Description",
      "UQC",
      "Total Quantity",
      "Total Value",
      "Rate",
      "Taxable Value",
      "Integrated Tax Amount",
      "Central Tax Amount",
      "State/UT Tax Amount",
      "Cess Amount"
    ]
  ],
  "hsn(b2c)": [
    [
      "Summary For HSN(12)",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of HSN",
      "",
      "",
      "",
      "Total Value",
      "",
      "Total Taxable Value",
      "Total Integrated Tax",
      "Total Central Tax",
      "Total State/UT Tax",
      "Total Cess"
    ],
    [
      0,
      "",
      "",
      "",
      0,
      "",
      0,
      0,
      0,
      0,
      0
    ],
    [
      "HSN",
      "Description",
      "UQC",
      "Total Quantity",
      "Total Value",
      "Rate",
      "Taxable Value",
      "Integrated Tax Amount",
      "Central Tax Amount",
      "State/UT Tax Amount",
      "Cess Amount"
    ]
  ],
  "docs": [
    [
      "Summary of documents issued during the tax period (13)",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "Total Number",
      "Total Cancelled"
    ],
    [
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Nature of Document",
      "Sr. No. From",
      "Sr. No. To",
      "Total Number",
      "Cancelled"
    ]
  ],
  "eco": [
    [
      "Summary For Supplies through ECO-14",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "No. of E-Commerce Operator",
      "",
      "Total Net Value of Supplies",
      "Total Integrated Tax",
      "Total Central Tax ",
      "Total State/UT Tax ",
      "Total Cess"
    ],
    [
      "",
      0,
      "",
      0,
      0,
      0,
      0,
      0
    ],
    [
      "Nature of Supply",
      "GSTIN of E-Commerce Operator",
      "E-Commerce Operator Name",
      "Net value of supplies",
      "Integrated tax",
      "Central tax",
      "State/UT tax",
      "Cess"
    ]
  ],
  "ecoa": [
    [
      "Summary For Amended Supplies through ECO-14A",
      "Original details ",
      "",
      "Revised details",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "",
      "No. of E-Commerce Operator",
      "",
      "",
      "Total Net Value of Supplies",
      "Total Integrated Tax",
      "Total Central Tax ",
      "Total State/UT Tax ",
      "Total Cess"
    ],
    [
      "",
      "",
      "",
      0,
      "",
      "",
      0,
      0,
      0,
      0,
      0
    ],
    [
      "Nature of Supply",
      "Financial Year",
      "Original Month/Quarter",
      "Original GSTIN of E-Commerce Operator",
      "Revised GSTIN of E-Commerce Operator",
      "E-Commerce Operator Name",
      "Revised Net value of supplies",
      "Integrated tax",
      "Central tax",
      "State/UT tax",
      "Cess"
    ]
  ],
  "ecob2b": [
    [
      "Summary For Supplies U/s 9(5)-15-B2B",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Supplier",
      "",
      "No. of Recipients",
      "",
      "No. of Documents",
      "",
      "Total value of supplies made",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      0,
      "",
      0,
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Supplier GSTIN/UIN",
      "Supplier Name",
      "Recipient GSTIN/UIN",
      "Recipient Name",
      "Document Number",
      "Document Date",
      "Value of supplies made",
      "Place Of Supply",
      "Document type",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "ecourp2b": [
    [
      "Summary For Supplies U/s 9(5)-15-URP2B",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Recipients",
      "",
      "No. of Documents",
      "",
      "Total value of supplies made",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      0,
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Recipient GSTIN/UIN",
      "Recipient Name",
      "Document Number",
      "Document Date",
      "Value of supplies made",
      "Place Of Supply",
      "Document type",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "ecob2c": [
    [
      "Summary For Supplies U/s 9(5)-15-B2C",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Supplier",
      "",
      "",
      "Total Taxable Value",
      "",
      "Total Cess"
    ],
    [
      0,
      "",
      "",
      0,
      "",
      0
    ],
    [
      "Supplier GSTIN/UIN",
      "Supplier Name",
      "Place Of Supply",
      "Taxable Value",
      "Rate",
      "Cess Amount"
    ]
  ],
  "ecourp2c": [
    [
      "Summary For Supplies U/s 9(5)-15-URP2C",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "Total Taxable Value",
      "",
      "Total Cess"
    ],
    [
      "",
      0,
      "",
      0
    ],
    [
      "Place Of Supply",
      "Taxable Value",
      "Rate",
      "Cess Amount"
    ]
  ],
  "ecoab2b": [
    [
      "Summary For Supplies U/s 9(5) - 15A-B2B",
      "Original details ",
      "",
      "",
      "",
      "",
      "Revised details ",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Supplier",
      "",
      "No. of Recipients",
      "",
      "No. of Documents",
      "",
      "",
      "",
      "Total value of supplies made",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      0,
      "",
      "",
      "",
      0,
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Supplier GSTIN/UIN",
      "Supplier Name",
      "Recipient GSTIN/UIN",
      "Recipient Name",
      "Original Document Number",
      "Original Document Date",
      "Revised Document Number",
      "Revised Document Date",
      "Value of supplies made",
      "Place Of Supply",
      "Document type",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "ecoab2c": [
    [
      "Summary For Supplies U/s 9(5)-15A-B2C",
      "Original details ",
      "",
      "",
      "Revised details ",
      "",
      "",
      "HELP"
    ],
    [
      "",
      "",
      "No. of Supplier",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      "",
      "",
      0,
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Financial Year",
      "Original Month",
      "Supplier GSTIN/UIN",
      "Supplier Name",
      "Place Of Supply",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "ecoaurp2b": [
    [
      "Summary For Supplies U/s 9(5)-15A-URP2B",
      "Original details ",
      "",
      "",
      "Revised details ",
      "",
      "",
      "",
      "",
      "",
      "",
      "HELP"
    ],
    [
      "No. of Recipients",
      "",
      "No. of Documents",
      "",
      "",
      "",
      "Total value of supplies made",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess"
    ],
    [
      0,
      "",
      0,
      "",
      "",
      "",
      0,
      "",
      "",
      "",
      0,
      0
    ],
    [
      "Recipient GSTIN/UIN",
      "Recipient Name",
      "Original Document Number",
      "Original Document Date",
      "Revised Document Number",
      "Revised Document Date",
      "Value of supplies made",
      "Document type",
      "Place Of Supply",
      "Rate",
      "Taxable Value",
      "Cess Amount"
    ]
  ],
  "ecoaurp2c": [
    [
      "Summary For Supplies U/s 9(5)-15A-URP2C",
      "Original details ",
      "Revised details ",
      "",
      "",
      "HELP",
      "",
      "",
      "",
      "",
      ""
    ],
    [
      "",
      "",
      "",
      "",
      "Total Taxable Value",
      "Total Cess",
      "",
      "",
      "",
      "",
      ""
    ],
    [
      "",
      "",
      "",
      "",
      0,
      0,
      "",
      "",
      "",
      "",
      ""
    ],
    [
      "Financial Year",
      "Original Month",
      "Place Of Supply",
      "Rate",
      "Taxable Value",
      "Cess Amount",
      "",
      "",
      "",
      "",
      ""
    ]
  ]
}
