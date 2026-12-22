<div align="center">
  <img src="assets/ss-mobile-banner.png" alt="SS Mobile" width="100%" />
</div>

# SS Mobile, Ulhasnagar

A one-day shop sim. You stand behind the counter at SS Mobile. Six customers walk in,
eight phones are in stock, and the day's target is ₹10,000 profit without wrecking your name.

The skill is not the profit counter. It is reading the customer: nobody wants "the best
phone", they want the best phone **for them**, and they do not always say what that is.

![A customer at the counter, phones laid out with their margins](assets/ss-mobile-shot.png)

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Build a static copy (this is what goes on GitHub Pages):

```bash
npm run build      # writes ./out
npx serve out      # or any static file server
```

For GitHub Pages under a repo path, build with the base path set:

```bash
NEXT_BASE_PATH=/ss-mobile npm run build
```

then publish the `out` folder.

## Deploy to GitHub Pages

`.github/workflows/deploy.yml` is already in the repo and does this for you.

1. Push this folder to a repo, for example `ss-mobile`.
2. Repo Settings -> Pages -> Source: **GitHub Actions**.
3. Push to `main`. The workflow builds with `NEXT_BASE_PATH=/<repo-name>` and publishes `out/`.

A project page lives at `https://<user>.github.io/<repo>/`, which is why the build takes a base
path. For a `<user>.github.io` repo, delete the `env:` block in the workflow and it builds for the
domain root instead.

## What is in the slice

- Six customers with their own voice, budget, income and a need they may not say out loud
- Eight phones with specs, wholesale cost and retail price in rupees
- Three prices (full, −₹1,000, +₹1,500) and an EMI toggle: ₹1,200 commission today,
  but the monthly instalment is checked against the customer's salary, and a bad one
  bounces at closing time
- One customer who does not want a phone at all
- End of day: takings, profit, reputation, three stars, and a log of every call you made

## Files

- `lib/data.js` - phones, customers, dialogue, the loan brand string
- `lib/engine.js` - fit scoring, sale resolution, EMI risk, the day's tally and grade
- `app/page.jsx` - the whole UI and game loop
- `app/globals.css` - the shop

Phone brands are invented near-names on purpose: real marks and logos do not belong on a
public page. `LOAN_BRAND` in `lib/data.js` is one string if you want a different name on the
EMI scheme.
