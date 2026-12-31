-- The website counts a visitor's recent referral_clicks rows before creating one, and the app's
-- find_likely_inviter filters on the same two columns. Neither has an index leading on ip_hash
-- (the unique index leads on code). NOT APPLIED from this repo: the app repo owns the live
-- database's migrations, so port it there and apply it on the owner's word. The site works
-- without it, only slower as the table grows.
create index if not exists referral_clicks_ip_hash_created_idx
  on public.referral_clicks (ip_hash, created_at)
  where ip_hash is not null;
