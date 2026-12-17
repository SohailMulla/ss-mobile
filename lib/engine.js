import { LOAN_COMMISSION, DEFAULT_WRITEOFF, DAY_TARGET, REPAIR } from "./data";

export const rupees = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function priceFor(phone, mode) {
  if (mode === "discount") return phone.price - 1000;
  if (mode === "premium") return phone.price + 1500;
  return phone.price;
}

export function fitScore(phone, customer, mode) {
  let sum = 0;
  let weight = 0;
  for (const key of Object.keys(customer.needs)) {
    sum += (phone.specs[key] ?? 5) * customer.needs[key];
    weight += customer.needs[key];
  }
  let fit = (sum / weight / 10) * 100;
  if (mode === "discount") fit += 8;
  if (mode === "premium") fit -= 10;
  return clamp(Math.round(fit), 0, 100);
}

export function emiPlan(phone, customer, mode) {
  const price = priceFor(phone, mode);
  const down = Math.min(customer.cash, Math.round(price * 0.3));
  const amount = Math.max(0, price - down);
  const emi = Math.round(amount / 6);
  const share = customer.income > 0 ? emi / customer.income : 1;
  let risk = "safe";
  if (share > 0.4) risk = "default";
  else if (share > 0.25) risk = "tight";
  return { price, down, amount, emi, share, risk };
}

// The whole game is this function: did the phone fit the person, and could they pay for it.
export function resolve(phone, customer, mode, loan) {
  const price = priceFor(phone, mode);
  const fit = fitScore(phone, customer, mode);
  const over = price > customer.budget;
  // Only a customer who actually wants the EMI takes the EMI.
  const wantsLoan = loan && customer.loanOk;
  const plan = wantsLoan ? emiPlan(phone, customer, mode) : null;
  const isPreferred = (customer.prefers || []).includes(phone.id);
  const isSecond = (customer.second || []).includes(phone.id);
  const isTrap = (customer.traps || []).includes(phone.id);

  // 1. money gate. no loan, and the price is past what they have.
  if (over && !loan) {
    return {
      kind: "walk",
      sale: false,
      price,
      profit: 0,
      rep: -2,
      fit,
      line: customer.broke,
      label: "Walked out",
      why: "Past the budget",
      note: `${customer.name} walked: ${phone.name} at ${rupees(price)} was over the ${rupees(customer.budget)} budget`,
    };
  }
  if (over && loan && !customer.loanOk) {
    return {
      kind: "walk",
      sale: false,
      price,
      profit: 0,
      rep: -2,
      fit,
      line: customer.broke,
      label: "Walked out",
      why: "Did not want the EMI",
      note: `${customer.name} walked: EMI on a phone past the budget did not land`,
    };
  }

  // 2. the phone itself is wrong for this person.
  if (isTrap || fit < 45) {
    return {
      kind: "walk",
      sale: false,
      price,
      profit: 0,
      rep: -8,
      fit,
      line: customer.bad,
      label: "Walked out",
      why: "Wrong phone for them",
      note: `${customer.name} walked: ${phone.name} did not fit what they needed`,
    };
  }

  // 3. sold, but how well.
  const good = isPreferred || isSecond || fit >= 65;
  const meh = !good && fit >= 45;
  const refusedLoan = loan && !customer.loanOk;
  const rep = meh ? -3 : refusedLoan ? 4 : 6;
  const line = meh
    ? customer.meh
    : isPreferred
      ? customer.good
      : isSecond && customer.goodAlt
        ? customer.goodAlt
        : customer.good;

  return {
    kind: "sale",
    sale: true,
    price,
    profit: price - phone.cost + (wantsLoan ? LOAN_COMMISSION : 0),
    rep,
    fit,
    line,
    label: "Sold",
    why: meh
      ? "Sold, but not what they needed"
      : refusedLoan
        ? "Cash sale, they did not want the EMI"
        : "Right phone, right person",
    risk: plan ? plan.risk : null,
    emi: plan ? plan.emi : null,
    down: plan ? plan.down : null,
    loan: wantsLoan,
    commission: wantsLoan ? LOAN_COMMISSION : 0,
    who: customer.name,
    note: `${customer.name} bought ${phone.name} at ${rupees(price)}${
      wantsLoan ? ` with EMI (${rupees(LOAN_COMMISSION)} commission)` : ""
    }`,
  };
}

export function repairJob(customer) {
  return {
    kind: "repair",
    sale: false,
    price: REPAIR.charge,
    profit: REPAIR.charge - REPAIR.cost,
    rep: 8,
    fit: 100,
    line: customer.good,
    label: "Repaired",
    why: "Fixed what he actually came for",
    note: REPAIR.note,
  };
}

export function letGo(customer) {
  return {
    kind: "walk",
    sale: false,
    price: 0,
    profit: 0,
    rep: customer.repair ? -4 : 0,
    fit: 0,
    line: customer.repair
      ? customer.broke
      : "Theek hai bhaiya, main dekh leta hoon.",
    label: "Walked out",
    why: "You let them go",
    note: `${customer.name} left without buying`,
  };
}

export function tally(results) {
  let takings = 0;
  let profit = 0;
  let rep = 60;
  let sold = 0;
  let walked = 0;
  const notes = [];
  for (const r of results) {
    if (r.sale) takings += r.price;
    profit += r.profit;
    rep += r.rep;
    if (r.sale) sold += 1;
    if (r.kind === "walk") walked += 1;
  }
  for (const r of results) {
    if (r.risk === "default") {
      profit -= DEFAULT_WRITEOFF;
      rep -= 10;
      notes.push(
        `${r.who} missed the first EMI. ${rupees(DEFAULT_WRITEOFF)} written off.`,
      );
    } else if (r.risk === "tight") {
      notes.push(
        `${r.who}'s EMI is more than a third of the salary. It went through, but it is tight.`,
      );
    }
  }
  return { takings, profit, rep: clamp(rep, 0, 100), sold, walked, notes };
}

export function grade(stats) {
  const hit = stats.profit >= DAY_TARGET;
  const rep = stats.rep;
  const bounced = stats.notes.some((n) => n.includes("written off"));
  const tip = bounced
    ? "Tomorrow: check the salary before you offer EMI."
    : stats.walked >= 2
      ? "Tomorrow: ask what the phone has to do before you quote a model."
      : hit && rep >= 70
        ? "Tomorrow: try the +₹1,500 price on a customer who already trusts you."
        : "Tomorrow: one more question before you name a price.";
  if (hit && rep >= 70)
    return {
      title: "Din ban gaya",
      line: "Takings up, people happy, and the shop number got saved by three regulars. That is the day you want every day.",
      stars: 3,
      tip,
    };
  if (hit)
    return {
      title: "Paisa aaya, naam nahi",
      line: "The counter did its numbers, but a couple of people left with the wrong phone in their hand. They will not come back.",
      stars: 2,
      tip,
    };
  if (rep >= 70)
    return {
      title: "Naam bana, paisa nahi",
      line: "Everyone left happy and told someone about you. The cash box is thin though, and rent is on the 1st.",
      stars: 2,
      tip,
    };
  return {
    title: "Din kharaab",
    line: "Half the counter walked out and the ones who bought got the wrong thing. Tomorrow, ask one more question before you quote.",
    stars: 1,
    tip,
  };
}
