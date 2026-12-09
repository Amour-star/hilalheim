-- Double opt-in links expire: remember when the confirmation token was issued.
alter table public.newsletter_subscribers add column confirm_sent_at timestamptz;
