# DataVision

Open the DataVision folder in VS Code and press F5, or run node server.js and visit http://127.0.0.1:4195. Node.js 24 is installed. No npm install needed. Stop with Shift+F5. Run node --test for parser and calculation tests.

## Quick demo

Start with sample sales. Change Group by to City, choose Average and try Donut. Filter by category, search, sort a table header and download the filtered CSV. HTML report includes the chart and all grouped results. Print shows the current table page.

Import UTF-8 CSV, TSV or standard unencrypted XLSX files with a header row. Choose a worksheet as needed. Maximum 15 MB upload, 50,000 data rows, 200 columns, one million cells. Formulas use stored results, with no recalculation. Percent signs in text represent percentage points. Excel percentages are read as raw numeric values. Use decimal points and comma thousands separators. Charts display the first twelve groups. Clearing or refreshing the tab loses imported data.

data.mjs contains parsing and grouping. app.mjs manages the chart, filters and reports. JSZip is bundled locally under vendor. The HTTP server serves static assets only.
