# Space Inc ERP Dashboard

Demo of an accounts dashboard for an interiors and construction company. All clients, vendors and amounts are made up.

- **Clients:** cash remaining, spending, unpaid bills and money still to collect, for each client and project
- **Company:** every expense across all clients, with filters
- **Materials:** bought, used and left on site, and total purchases
- **Daily report:** preview of the daily email, with its recipients and time (8:30 am covers the day before)
- **Planning:** budget against actual cost, steps and dates
- **Purchasing:** requests, quotes, owner approval, orders and receipts
- **Stock:** each site and the main store, with moves between them
- **Invoices:** GST invoices, what is overdue, reminders
- **Wages:** attendance and weekly wage bills
- **Accounts:** profit and loss, balance sheet, trial balance, ledgers, GST estimate, bank matching, closing a period
- **People and access:** Owner, Accounts and Site roles, change history, backup and restore
- **Quotes and BOQ:** items, cost by item, payment stages and extra work
- **Contractors:** work orders, bills, advances and TDS
- **Workers:** everyone who worked on a project and the work done
- **On site:** daily reports with photos, design approvals, snags, handover and warranties
- **Reminders:** worked out for each project, plus ones added by hand
- **Backup:** a zip of everything, for two people at most
- **Import:** Excel (.xlsx) and CSV files, including Tally day book exports. Try the files in `samples/`

This version keeps data in the browser only. It has no logins and does not send email, so do not enter real accounts.

To run it: `python -m http.server 8130`, then open http://localhost:8130

`index.html` holds the page and styles, `app.js` the clients, entries and report, `erp.js` the business modules, `site.js` the construction and interiors modules, `remind.js` reminders and the backup zip, `import.js` the file reader.

## Monthly GST

`gst.js` prepares a zip for each month: GSTR-1 sheets, a GSTR-3B summary, a purchase register and a list of things to check. It does not file. The CSV columns follow the GST offline tool from memory, so compare them with the current template before importing.

## Guide

`guide/` holds the user guide (PDF) and the tutorial video (MP4).
