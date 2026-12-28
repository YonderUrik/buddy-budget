# Transaction details on categorization cards

Single-transaction cards link directly to the existing detail dialog so users can read the original bank text before deciding.
Grouped cards keep their compact preview and can expand to show every transaction, each with its own detail.
The same API and `transaction_detail_opened` event with `from: categorizza` are reused. The suggestion pipeline and database are unchanged.
