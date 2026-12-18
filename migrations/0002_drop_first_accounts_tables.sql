-- Sign-in moved to WorkOS (Dec 18), which keeps the people and their sessions itself.
-- The tables of the first try (Better Auth, 0001) were never used: drop them.

drop table if exists "session";
drop table if exists "account";
drop table if exists "verification";
drop table if exists "rateLimit";
drop table if exists "user";
