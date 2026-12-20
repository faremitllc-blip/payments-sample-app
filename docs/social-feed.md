# Mondo feed

Optional social feed. People follow each other, post after a transaction, and share a picture card.

## Switching it on
1. Run `supabase/add-social.sql` once in the Supabase SQL Editor (five tables, row level security on, no policies).
2. Upload the files and redeploy with the build cache unticked.
3. Footer on the Bridge page should read "Bridge page v158".

## What the person sees
- First visit to Home after signing in: "Set up your Mondo feed" (name, handle, audience, auto-post, amounts). "Not now" keeps everything private and asks again after a week.
- Feed page: Following, Discover (public posts), My posts; post a note; find people by handle; follow requests.
- After sending money: a Share button opens a sheet to add words, pick the audience, show the amount, post to the feed, or share a picture.
- Feed settings: auto-post on/off, per-activity switches (send, top-up, bridge, set aside), show amounts.

## Privacy rules built in
- Auto-post is on by default, but until the person finishes set-up every post is "Only me".
- Amounts are hidden unless the person (or the post) turns them on.
- A post never carries a wallet address, recipient name or balance.
- Only activities that really happened can be shared (checked against the audit log, top-ups and bridge records).
- Notes are plain text, 280 characters, links removed.
- Followers-only people approve each follow request. Public people accept at once.
- Reserved handles (mondo, admin, support, ...) cannot be taken.
- Posting is best effort: a failure never stops a payment.

## What is posted automatically
Send (money out), top-up credited (card, Meld), bridge completed, "set aside" in a currency wallet.
Not hooked yet: ACH and open-banking top-ups, property investments, bank deposits.

## Not built yet (worth doing before a large public launch)
- Comments, blocking a person, an admin screen for reports (reports are stored in `social_reports`).
- Notifications for new followers and likes.
- Social previews for shared links (the app is client-rendered, so a link shows no preview card; the picture card is the main way to share).
