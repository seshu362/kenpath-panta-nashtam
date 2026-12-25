# పంట నష్టం (Panta Nashtam)

A mobile-friendly app that helps agriculture field officers in Andhra Pradesh process **crop damage relief (input subsidy)** applications. It works in **Telugu and English**.

> This is a sample project. All farmers, villages and officers in it are made up.

## Live app

**https://panta-nashtam.onrender.com**

It is on a free server that sleeps when nobody uses it, so the first page can take about a minute to open.

## Demo login

| Username | Password | Who |
|---|---|---|
| `vaa` | `raithu2026` | Village Agriculture Assistant (steps 1 and 2, own village) |
| `mao` | `raithu2026` | Mandal Agriculture Officer (all steps, all villages) |

The login page also shows these. Tap one to fill it in. To test everything with one login, use `mao`.

## Screenshots

The Village Agriculture Assistant works with farmers in the village, so these screens are shown in **Telugu**. The Mandal Agriculture Officer's screens are shown in **English**. Both users can switch language at any time.

**Dashboard (Telugu):** late applications come first.

![Dashboard in Telugu with the late application first](docs/1-dashboard-telugu.png)

| Step 1: Paper check (Telugu) | Step 2: Field visit (Telugu) |
|---|---|
| ![AI points out the missing Aadhaar copy and the name difference](docs/2-paper-check-telugu.png) | ![AI writes the report and warns that the damage does not match the notes](docs/3-field-visit-telugu.png) |

| Step 3: Decision (English) | History (English) |
|---|---|
| ![AI summary with approve, return and reject buttons](docs/4-decision-english.png) | ![History of every action with the letter to the farmer](docs/5-history-english.png) |

## 1. The problem

When a cyclone or flood damages crops, farmers can get an input subsidy. Before that, field staff must list every affected farmer, check records, visit fields and prepare the case for a decision.

**Who it affects**

- **Village Agriculture Assistant (VAA):** gets many applications at once, after a disaster, and works mostly on a phone in the field.
- **Mandal Agriculture Officer (MAO):** must check many files and decide.
- **Farmers, especially tenant farmers:** a wrong name or missing paper can delay the money.

**What I found while researching**

- The damage must be [33% or more, and cultivators, including tenants, are registered in e-Crop](https://apagrisnet.gov.in/pdf/NC%20English.pdf).
- Lists of affected farmers were [prepared by village teams and displayed in the village](https://deccanchronicle.com/nation/current-affairs/090523/input-subsidy-ap-calls-for-list-of-affected-farmers-by-may-21.html).
- After Cyclone Montha, [tenant farmers were worried about getting relief](https://www.deccanchronicle.com/southern-states/andhra-pradesh/tenant-farmers-worried-about-relief-they-may-get-after-cyclone-montha-1913969). The same report mentions ₹10,000 per acre.

**What I simplified or assumed**

- The real process has more levels (division, district, state) and a public list. I kept the village and mandal part.
- I did not find an official document with the exact sign-off steps, so the split of work between VAA and MAO is my understanding.
- The rates for each crop, the 5 acre maximum and the 15 day limit are **sample values**. They are all in `server/rules.js` and must be checked with the current government order.
- e-Crop and bank details are sample data. There is no connection to real government systems.

## 2. What the app does

| Step | Who | What happens |
|---|---|---|
| 1. Check papers | VAA | Compare the form with e-Crop and bank records, tick the papers received |
| 2. Field visit | VAA | Enter damage %, area, photo and notes (typing or voice) |
| 3. Decision | MAO | Approve, reject or return, and send a letter to the farmer |

- **Dashboard:** late applications come first, then the ones near the time limit, then the ones sent back.
- **Return:** an application can go back to the farmer or to an earlier step. A reason is always needed.
- **History:** every action is saved with the name, date, reason and letter. The app never edits or deletes history.
- **Access:** a VAA sees only their own village. The MAO sees all villages and can also do steps 1 and 2.

## 3. Where AI helps and why

| Step | AI help | Why AI and not normal code |
|---|---|---|
| Check papers | Explains differences, for example "Lakshmi" and "Laxmi" | Telugu names are spelled in many ways in English. Normal code only knows "same" or "different" |
| Field visit | Turns rough notes into a clear report and points out when the notes, numbers and photo do not agree | Officers are standing in a field and don't have time to write well |
| Decision | Summarises the file and writes the first draft of the letter in Telugu | Saves reading and writing time, and farmers get a clear reason |

**What AI is not allowed to do**

- It never approves, rejects or moves an application. The AI code cannot change an application.
- It is told not to recommend a decision.
- The 33% rule and the money are calculated with normal code (`server/rules.js`).
- Everything from AI is blue on the screen, and the officer can change it before saving.
- If AI is not working, every step can still be done by hand. The letter uses a ready-made text.

**Privacy:** phone numbers and survey numbers are not sent to the AI. Names are sent as fields only for the spelling check. Officer notes and photos are sent as they are, so officers should not write private details in them. On Gemini's free plan, Google can use the content to improve its products. That is fine here because all data is made up, but **real farmer data must not be used with the free plan**. A real launch would need a paid or government-approved AI setup.

## 4. How I would measure impact

The dashboard already shows the first four numbers.

| Measure | Why | Goal to test in a pilot |
|---|---|---|
| Average days to a decision | Farmers need money before the next sowing | 30% fewer days |
| Finished within 15 days | Shows if "do these first" works | More than 90% |
| Sent back at least once | Fewer mistakes at the start | Half of today |
| AI texts used, and how many were changed | If officers change everything, the AI is not useful | Look at it every week |
| Decisions changed after an appeal | Being fast should not make decisions worse | No increase |

**Pilot plan:** first measure the current paper process for two weeks. Then use the app in a few villages, keep similar villages on the old process, and compare. The goals are my guesses until real numbers are measured.

**Why I think it will work:** delays often come from small things like a missing paper or a different name that is found late. This app shows them at step 1, before the field visit. It also uses the officer's own language and works on a phone.

## 5. Main technical decisions

- **React + Express in one app.** One link and one server, so it is simple to deploy.
- **PostgreSQL.** Applications and history are connected data. On my computer it uses PGlite (PostgreSQL in a folder), so nothing needs to be installed.
- **Update and history are saved together** in one transaction, so there is never a change without history.
- **Two officers, same file:** a step is saved only if the application is still at that step.
- **Google Gemini is called only from the server,** so the key is never in the browser. I chose it because it has a free plan and can read Telugu text and photos. In my test the bigger free models took 15 to 25 seconds or were busy, and Gemini 3.5 Flash-Lite usually took 4 to 8 seconds. Officers in the field can't wait, so Flash-Lite is the main model and 3.6 Flash is the backup. All AI code is in `server/ai.js`, so another AI service can be used later.
- **Own login with sessions.** Passwords are hashed with scrypt and the cookie cannot be read by JavaScript. A real launch should use the government login.
- **Photos are made smaller on the phone** before upload, for slow internet. They are stored in the database to keep it simple. A real launch should use file storage.
- **All words are in one file** (`client/src/text.js`), so a third language is easy to add.

## 6. Run it on your computer

You need Node.js 22 or newer.

```
npm run setup
cp .env.example .env
npm run build
npm start
```

Open http://localhost:3000

**Login:** use the demo logins at the top of this page. To change the password, change `DEMO_PASSWORD` in `.env` and run `npm run seed`.

**AI:** get a free key from [Google AI Studio](https://aistudio.google.com/apikey) and put it in `GEMINI_API_KEY` in the `.env` file. Without it the app still works.

Other commands:

```
npm test            # run the tests
npm run seed        # delete everything and add the sample data again (stop the server first)
npm run dev         # server that restarts on changes
npm run dev:client  # screens that refresh on changes, in a second terminal
```

## 7. Put it online

1. Create a free PostgreSQL database on [Neon](https://neon.tech) and copy the connection link.
2. On [Render](https://render.com), choose **New > Blueprint** and select this repository. It reads `render.yaml`.
3. Fill in `DATABASE_URL` and `GEMINI_API_KEY`.

Tables and sample data are created the first time the server starts.

## 8. Folder guide

```
server/
  index.js         starts the server
  app.js           Express setup
  auth.js          login and sessions
  applications.js  dashboard and the workflow steps
  rules.js         33% rule, money, time limit, who can do what
  ai.js            everything about AI
  db.js, schema.sql, seed.js
client/src/
  pages/           login, dashboard, application page
  components/      one file for each step and small parts
  text.js          Telugu and English words
test/              tests for the rules and the full workflow
```

## 9. What I would do next

- Test the Telugu words with real field officers
- Work without internet and send the data later
- Connect to e-Crop
- Add a form for new applications and the public list of farmers
