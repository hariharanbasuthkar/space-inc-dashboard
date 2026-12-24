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
- **Import:** Excel (.xlsx) and CSV files, including Tally day book exports. Try the files in `samples/`

This version keeps data in the browser only. It has no logins and does not send email, so do not enter real accounts.

To run it: `python -m http.server 8130`, then open http://localhost:8130

`index.html` holds the page and styles, `app.js` the clients, entries and report, `erp.js` the other modules, `import.js` the file reader.
