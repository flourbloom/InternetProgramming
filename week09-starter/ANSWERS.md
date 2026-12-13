# Week 9 — Explain It Answers

## 1. Why does Prisma's `contains` stop SQL injection, when the hand-written query did not? What does the database receive in each case?

With the hand-written `$queryRawUnsafe` query, user input was concatenated directly into the SQL string, so PostgreSQL received executable SQL like `WHERE (title ILIKE '%' OR '1'='1%' ...)` and treated the quotes and keywords as SQL syntax instead of text. Prisma's `contains` (with `mode: 'insensitive'`) uses a **parameterized query**: the database receives the SQL template with placeholders separately from the parameter value (e.g., `WHERE "title" ILIKE $1` with `['%\' OR \'1\'=\'1%']`). Because the SQL structure and the data are sent separately, the database always treats the search term strictly as literal text and never as executable SQL.

## 2. The API has a `ValidationPipe` with `whitelist: true`. Why did it not stop the `role` field, and what change made it stop it?

`whitelist: true` only strips (and with `forbidNonWhitelisted: true`, rejects with `400`) properties that are **not** declared with validation decorators on the DTO class. Because `RegisterDto` explicitly declared `role?: 'STUDENT' | 'ORGANISER'` with `@IsOptional()` and `@IsIn(['STUDENT', 'ORGANISER'])`, `ValidationPipe` treated `role` as a valid, allowed field and passed it through to the service. Removing the `role` property and its decorators from `RegisterDto` made `ValidationPipe` reject any request containing `role` with `400 Bad Request`.

## 3. Our API takes the token from the `Authorization` header, not from a cookie. Why does that protect us from CSRF? What would we need if we moved the token to a cookie?

Browsers automatically attach cookies to cross-site requests sent from an attacker's page, which is what allows CSRF attacks to succeed. By contrast, browsers never automatically attach a custom `Authorization: Bearer <token>` header—JavaScript on the calling page must explicitly read and add it, and cross-origin sites cannot read the token from our origin's storage. If we moved the token into a cookie, we would need defenses such as `SameSite=Lax` (or `Strict`) on the cookie, CSRF tokens (double-submit or synchronizer token pattern) on state-changing requests, and `Origin`/`Referer` verification.

## 4. The CORS test still gets a `200` from the evil origin. So what does CORS protect, and what does it not protect?

CORS is a **browser** security mechanism, not server-side access control or authentication. It protects users by instructing browsers to block JavaScript running on an untrusted origin (`https://evil.example`) from reading responses from our API unless our server explicitly allows that origin in `Access-Control-Allow-Origin`. It does **not** prevent the request from reaching our server or stop non-browser clients (like `curl`, scripts, or REST Client) from calling the API and receiving a `200` response.

## 5. Behind Nginx on the VPS every request comes from `127.0.0.1`. What happens to the rate limit, and how do you fix it?

Because the NestJS app only sees the proxy's TCP address (`127.0.0.1`), an IP-based rate limiter puts **every user into the same bucket**. That means a single attacker (or just a few normal users) sending 5 login requests in a minute triggers `429 Too Many Requests` for everyone on the site. To fix it, configure Nginx to forward the real client IP via `X-Forwarded-For` (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`) and enable `trust proxy` in Express/NestJS (`app.set('trust proxy', 1)`) so the rate limiter uses the real client IP rather than `127.0.0.1`.
