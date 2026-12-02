# Week 08 Answers

1. **Give one request on the Campus Events API that returns 401 and one that returns 403. What is the difference?**

   `POST /events` without an `Authorization` header (or with an invalid/expired token) returns `401 Unauthorized`. `POST /events` with a valid token belonging to a `STUDENT` (or `PATCH /events/:id` by an `ORGANISER` who does not own the event) returns `403 Forbidden`. `401` means the client is not authenticated (the server cannot verify who they are), whereas `403` means the client is authenticated but lacks permission for that action.

2. **The database leaks. Why can the attacker not log in as Dara, even though they have her passwordHash? What would change if we had used SHA-256 without a salt?**

   `argon2` is a slow, memory-hard, one-way password hashing algorithm with a unique random salt per user, so the attacker cannot reverse the hash to recover Dara's plaintext password or log in using the hash itself. If we had used unsalted SHA-256, identical passwords would produce identical hashes, allowing attackers to crack passwords with precomputed rainbow tables and spot users with the same password. Unsalted SHA-256 is also orders of magnitude faster to compute on GPUs, making brute-force guessing practical.

3. **The JWT payload says `"role": "STUDENT"`. A student edits it to `ORGANISER` and sends it. Which line of code refuses it, and why?**

   Line 28 of `api/src/auth/jwt-auth.guard.ts` (`const payload = await this.jwt.verifyAsync<JwtPayload>(token);`) refuses it and triggers a `401` response. Editing the payload changes the token's content without updating its cryptographic signature, which can only be generated with the server's `JWT_SECRET`. When `verifyAsync` checks the signature, the mismatch causes verification to fail.

4. **The Vue router guard already hides `/events/new` from students. Why must the API check the role again?**

   Client-side router guards only run in the browser and can be bypassed—anyone can send a direct `POST /events` request using `curl`, Postman, or browser DevTools. The API is the actual security boundary protecting the database, so it must enforce authentication and role/ownership checks on every request.

5. **We keep the token in `localStorage`. What can an XSS attack do with it, and what would an `httpOnly` cookie change?**

   Because `localStorage` is accessible to any JavaScript running on the page, an XSS attack can read the JWT and exfiltrate it to an attacker's server, allowing them to impersonate the user until the token expires. Storing the token in an `httpOnly` cookie prevents JavaScript (`document.cookie`) from reading it, so an XSS payload cannot steal the token directly (though it could still trigger authenticated requests from the victim's browser, requiring `SameSite`/CSRF protections).

