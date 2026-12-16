# Bodiala operator guide

Open [/admin](https://bodiala.tarantula.ge/admin) for the catalog or [/admin?tab=inbox](https://bodiala.tarantula.ge/admin?tab=inbox) for messages. Both links return to the requested section after sign-in. The inbox badge and browser tab title count unread messages.

## What the operator receives

| Visitor action | What appears under შეტყობინებები | Follow-up |
| --- | --- | --- |
| Chat bubble or mobile menu → მოგვწერე | A conversation with a name, phone number and message history | Reply in the thread. The visitor can reopen it in the same browser for seven days from the first message. |
| Booking request on a tour | Selected tour, party, price, preferences and any visitor notes | Use the contact buttons and update the status. |
| Individual trip request in the catalog | Submitted request, name and phone | Follow up using the supplied contact details. |

The automatic trip finder runs separately. Only submitted requests and direct messages enter the inbox. WhatsApp opens a separate conversation. The site does not mirror WhatsApp or Facebook messages or send background alerts.

Opening an unread conversation marks it read. Marking it unread leaves the booking status intact. Star a conversation to find it again. Save staff notes under **შიდა ჩანაწერი**. These notes stay private to the operator and appear in the CSV download. CSV includes every page of the filtered result, including customer contact information. Treat downloads as private.

Ending a conversation on the visitor's device removes browser access and closes the website reply field. The agency can still review the record. Archiving keeps a record searchable. A new visitor message reopens an archived chat. Confirmed deletion removes the record.

## Catalog

Use search and filters together. The status tabs count matching tours. A manually added tour and a duplicate start as drafts. Use the row menu to publish. Novatour's explicit publish actions go live immediately.

The price column shows GEL per traveler. Select the markup or use the row menu on mobile to preview a price before saving. Older packages can store the operator cost for several people. The editor infers the count when net cost plus markup divided by that count rounds to the saved per-person price. Check the count in the dialog. A price change carries the per-person difference into each month and scales it by party size for the group prices.

## Interaction checks

| Interaction | Question | Previous behavior | Current response |
| --- | --- | --- | --- |
| Contacting Bodiala | Intent | The chat button opened automated search. | One explicit choice opens the agency form. On narrow phones, the menu opens the form directly. A conversation belongs to that browser and expires after 7 days. |
| New messages | Patience | A page load showed a snapshot. | While visible, the inbox checks every 8 seconds, other admin tabs every 20 seconds, and an open visitor conversation every 6 seconds. |
| Finding a record | Repetition | Operators scanned the whole list. | Filters and ordering apply immediately. Each page holds 15 results. |
| Pricing | Limits | Changes could alter per-person prices on group offers. | Each step adjusts markup by 50 GEL with a floor of zero. The preview precedes the save. |
| Row actions and forms | Intent | Many actions competed for space. | Base UI menus group secondary actions. Escape closes one layer at a time. Discarding edits or deleting a record requires confirmation. |
| Sending text | Intent | No on-site operator reply field existed. | Enter inserts a line break. Ctrl or Command plus Enter submits unless a character is still being composed. |
| Save feedback | Patience | Feedback varied by form. | Success notices pause their 4-second timer on hover, focus or a hidden tab. Errors persist until dismissed. |

The existing Base UI select handles option navigation and typeahead. The panel keeps native scrolling and native dialog focus containment. The public trip finder, existing accounts and supplier publishing flow remain available.

## Regression checks

Run `npm run build` and then `node scripts/check-studio.mjs` with Node 24 and Chrome. Set `CHROME_PATH` if needed. The script launches the built app on loopback with temporary credentials and its own SQLite directory. It checks price sorting, filters, package pricing, two-way messaging, browser isolation, notes, closing a conversation and all five admin sections at five widths. It removes the test directory when finished.
