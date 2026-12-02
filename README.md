# Event Registration System | CIU Web Programming Autumn 2026

A simple event registration web application built with HTML, CSS, JavaScript, Node.js, Express.js and MongoDB Atlas.

## Implemented in Version 1
- User account registration and login
- Password hashing using bcrypt
- JWT authentication stored in an HttpOnly cookie
- Logout
- Public event listing
- Admin-only event creation and deletion
- User event registration
- Automatic seat decrement and full-event protection
- A user can view only their own registrations
- Browser and server-side validation
- Basic security protections

## Intentionally deferred for later Git updates
1. Admin edit/update event.
2. User cancel registration (including restoring the seat).

These are deliberately not implemented in Version 1. Do not claim that they work in your demo or report.

## Requirements
- Node.js 18 or newer
- npm
- MongoDB Atlas account
- Git

## Setup
1. Extract the project ZIP and open this folder in VS Code.
2. Open a terminal in this folder and run:

   ```bash
   npm install
   ```

3. In MongoDB Atlas, create a free cluster, create a database user, and allow your development IP in Network Access. Copy the Node.js connection string.
4. Copy `.env.example` to a new file named `.env`.
5. Fill in your own values:

   ```env
   PORT=3000
   MONGODB_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=a_long_random_secret_with_at_least_32_random_characters
   JWT_EXPIRES_IN=1d
   NODE_ENV=development
   ADMIN_EMAIL=your_admin_email@example.com
   ADMIN_PASSWORD=Use_A_Strong_Password_At_Least_12_Chars
   ADMIN_NAME=Event Administrator
   ```

   Replace the example values. Do not share your `.env` file or commit it to GitHub.

6. Create the admin account:

   ```bash
   npm run seed:admin
   ```

7. Start the server:

   ```bash
   npm run dev
   ```

8. Open `http://localhost:3000`.

## How to test
- Register a normal user through the website.
- Log in as that user, register for an event and open **My registrations**.
- Log out.
- Log in using the admin email and password configured in `.env`.
- Open **Admin**, create an event, and test deleting an event that has no registrations.
- Try registering two times for the same event. The second attempt should be rejected.
- Set a small seat limit and register until no seats remain. Further registration should be rejected.

## Admin account
The admin is created by the seed script, not by the public registration form. Publicly registered accounts always receive the `user` role. Never allow a user to choose their own role from the browser.

## API route summary

| Method | URL | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create user account |
| POST | `/api/auth/login` | Public | Log in |
| POST | `/api/auth/logout` | Public | Clear login cookie |
| GET | `/api/auth/me` | Logged in | Current account |
| GET | `/api/events` | Public | List events |
| POST | `/api/events` | Admin | Create event |
| DELETE | `/api/events/:id` | Admin | Delete event if no registrations |
| POST | `/api/registrations/:eventId` | Logged in | Register for event |
| GET | `/api/registrations/my` | Logged in | List own registrations |
| GET | `/api/health` | Public | Health check |

## Database design

### users
- `name`: user's full name
- `email`: unique, lowercase email
- `password`: bcrypt password hash
- `role`: `user` or `admin`
- timestamps

### events
- `title`: event title
- `description`: event description
- `date`: event date/time
- `venue`: event venue
- `seatLimit`: original capacity
- `seatsAvailable`: remaining seats
- `createdBy`: admin user reference
- timestamps

### registrations
- `user`: user reference
- `event`: event reference
- timestamps
- unique compound index on `user` + `event`

## Security threat analysis for the report

| Threat | Risk | Protection in this project |
|---|---|---|
| NoSQL injection | An attacker may submit MongoDB operators in login input. | Login accepts strings and constructs a fixed equality query. Never pass `req.body` directly to a MongoDB query. |
| Weak authentication | Plain-text passwords or permanent sessions can expose accounts. | bcrypt hashes passwords with 12 salt rounds. JWT has an expiry and is stored in an HttpOnly, SameSite cookie. |
| Broken access control | A normal user may attempt admin operations or access another user's registrations. | `requireAuth` verifies the token; `requireAdmin` checks the database role. `/my` uses the authenticated user's ID, not an ID supplied by the browser. |
| Cross-site scripting (XSS) | An event title/description could contain HTML or JavaScript. | Frontend `safeText()` escapes user-controlled text before HTML insertion. Avoid using `innerHTML` with unescaped data. |
| Missing validation | Invalid or oversized values can damage data quality. | Client HTML constraints and server-side validation check title, date, venue, password, email and seat limit. |
| Brute-force login | Repeated password guesses may compromise an account. | Authentication endpoints use rate limiting. |

## Git workflow and the two planned updates

Start with a clean first-version commit:

```bash
git init
git add .
git commit -m "Initial version: event registration system"
```

After the initial version is tested, implement the two deferred features separately.

**Update 1: Admin event editing**
```bash
git add .
git commit -m "Add admin event update functionality"
```

**Update 2: User registration cancellation**
```bash
git add .
git commit -m "Add event registration cancellation and restore seats"
```

The commands above are a suggested future workflow, not existing commit history. Run each commit only after you have implemented and tested that change. Push your work to a GitHub repository.

## Deployment notes
A Node.js hosting service such as Render can host the Express application, while MongoDB Atlas hosts the database.

1. Push the project to GitHub, excluding `.env`.
2. Create a new web service from the repository on your hosting provider.
3. Set the build command to `npm install`.
4. Set the start command to `npm start`.
5. Add `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV=production`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_NAME` in the hosting provider's environment settings.
6. Deploy, then run the admin seed script once using the provider's shell or a one-time command.
7. Open the deployed URL and test user registration, login, admin event creation and event registration.

For production, use HTTPS, restrict MongoDB Atlas network access appropriately, use a strong unique JWT secret, and review cookie settings and CSRF protections before handling real users.

## Screenshots to add to your submitted report
Capture your own running application screenshots:
1. Home page and event list.
2. User registration and login.
3. User's own registrations.
4. Admin dashboard and create event.
5. Successful event registration and updated available seats.
6. GitHub repository and commit history.
7. Deployed application.

## Report outline
1. Cover page (CIU, course title/code, student name and ID, term).
2. System overview and objectives.
3. Technologies used.
4. Database design and collections.
5. Route list and screenshots.
6. Security threat analysis table.
7. Git history summary, including the two later updates after you complete them.
8. Deployment steps and live link.
9. Problems faced.
10. Conclusion.

## Important limitations
- Version 1 intentionally does not include event editing or registration cancellation.
- Event deletion is blocked when registrations exist, to avoid orphaned registration records.
- The seat decrement uses an atomic MongoDB update. If the registration insert fails, the seat count is restored. For high-concurrency production systems, use MongoDB transactions with a replica set and additional consistency monitoring.
- Add CSRF protection before production use because authentication uses cookies.
