<p align="center">
  <a href="https://kharcha-topaz.vercel.app">
    <img src="docs/images/banner.png" alt="Kharcha. Spend like you mean it. The pocket expense tracker with a wallet for a mascot." width="100%">
  </a>
</p>

<p align="center">
  <a href="https://kharcha-topaz.vercel.app"><img alt="Open the web app" src="https://img.shields.io/badge/Open_the_web_app-FFD43B?style=for-the-badge&logo=googlechrome&logoColor=141414"></a>
  <a href="https://github.com/abbasahamed/kharcha-app/releases/latest/download/kharcha.apk"><img alt="Download for Android" src="https://img.shields.io/badge/Download_for_Android-FF5A36?style=for-the-badge&logo=android&logoColor=141414"></a>
</p>

<p align="center">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK_58-FAF6EF?style=flat-square&logo=expo&logoColor=FAF6EF&labelColor=141414">
  <img alt="React Native 0.88" src="https://img.shields.io/badge/React_Native-0.88-8EC5FF?style=flat-square&logo=react&logoColor=8EC5FF&labelColor=141414">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6.0-C3B5FF?style=flat-square&logo=typescript&logoColor=C3B5FF&labelColor=141414">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-7ED6A5?style=flat-square&logo=supabase&logoColor=7ED6A5&labelColor=141414">
</p>

**Kharcha** (खर्चा, Hindi for *spending*) is an expense tracker for students and anyone living on a monthly budget. It works offline, needs no account, and comes with Bittu, a small yellow wallet with opinions about your food orders.

One codebase runs both the Android app and a web app you can install on an iPhone.

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/abbasahamed/kharcha-app@main/docs/video/kharcha.mp4">
    <img src="docs/video/preview.webp" alt="A 15-second tour of Kharcha: logging an expense, seeing where the month went, and splitting a trip" width="100%">
  </a>
  <br>
  <a href="https://cdn.jsdelivr.net/gh/abbasahamed/kharcha-app@main/docs/video/kharcha.mp4"><b>Watch it with sound</b></a> (15 seconds)
</p>

<br>

<img src="docs/images/everyday.png" alt="Home, the Logged screen and Insights" width="100%">

- **A budget that talks back.** See what's left, what you can spend per day, and which category is over its limit.
- **Everything searchable.** Every month in one list, with search by note, category or amount, and spreadsheet export.
- **Repeats itself.** Rent, a weekly pass or pocket money can log themselves.

<img src="docs/images/trips.png" alt="Starting a trip, its expenses, and who owes whom" width="100%">

- **Join in seconds.** A 6-letter code, a link or a QR. Friends don't need an account.
- **Works with no signal.** Everyone keeps a full copy, and changes sync when the phone is back online.
- **Fewer payments.** Balances turn into a short list of who should pay whom.
- **Your budget stays honest.** Count only your share of a trip, or everything you paid.

<img src="docs/images/plan.png" alt="Bills, savings goals and the monthly story" width="100%">

- **Bills and subscriptions** with due dates and autopay marks. The Android app also sends reminders.
- **Income and savings goals** that show what's left over each month.
- **Your month, wrapped.** A short story of where the money went.

<img src="docs/images/widgets.png" alt="Six Android home screen widgets" width="100%">

<br>

## Get it

| | How |
|---|---|
| **Android 7+** | [Download the APK](https://github.com/abbasahamed/kharcha-app/releases/latest/download/kharcha.apk), open it, and allow installs from your browser if Android asks. |
| **iPhone** | Open [kharcha-topaz.vercel.app](https://kharcha-topaz.vercel.app) in Safari, tap **Share**, then **Add to Home Screen**. |
| **Computer** | Open [kharcha-topaz.vercel.app](https://kharcha-topaz.vercel.app) in any modern browser. |

## Private by default

- Your expenses stay on your device unless you sign up. Signing up backs them up to your account.
- Shared trips go online when you open the invite screen, and only the people on the trip can read them.
- Every database table uses row-level security, checked by automated tests that try to break in.
- On Android, sign-in tokens are kept in the phone's secure storage.

## How it's built

```mermaid
flowchart TB
  UI["Screens<br/>Expo Router"] --> Store["Store<br/>Zustand"]
  Widgets["Android widgets"] --> Store
  Store --> Device[("On the device<br/>SQLite or browser storage")]
  Store <-. "after signing up" .-> Sync["Account sync"]
  Store <-. "shared trips" .-> Trips["Trip sync"]
  Sync <--> DB[("Supabase<br/>Postgres + row-level security")]
  Trips <--> DB
```

Screens only ever read what's on the device, so nothing waits for the network. Files ending in `.web.tsx` hold the browser version where the two platforms differ. On the web, animations run in CSS and the browser's own animation engine, so the animation library isn't shipped at all.

| Folder | What's inside |
|---|---|
| `src/app` | Screens. Each file is a route |
| `src/components` | Shared interface pieces, Bittu included |
| `src/lib` | Budgets, dates, money, search and export |
| `src/account`, `src/trips` | Sign-in, backup and shared trips |
| `src/widgets`, `modules` | Android home screen widgets |
| `supabase` | Database tables, privacy rules and email templates |
| `tests` | Unit tests, and privacy tests for a real database |

## Run it yourself

You need [Node.js](https://nodejs.org) 22.15 or newer. Android builds also need Android Studio.

```bash
git clone https://github.com/abbasahamed/kharcha-app.git
cd kharcha-app
npm install
```

```bash
npm run web          # web app, in the browser
npm run android      # Android app, on a phone or emulator
npm run build:web    # finished web app, in dist/
npm run serve:web    # open the finished web app
```

It runs without any setup. Accounts and live trip sharing need your own Supabase project: copy `.env.example` to `.env`, fill in the two values, and apply `supabase/migrations`.

```bash
npm test             # unit tests
npm run typecheck
npm run lint
```

More detail: [accounts, trips and emails](docs/ACCOUNTS.md) · [hosting and installing the web app](docs/WEB-APP.md)

<br>

<p align="center">
  <img src="assets/logo/kharcha-mark.svg" width="72" alt="Kharcha logo"><br>
  <sub>Bittu says: that second chai counts too.</sub>
</p>
