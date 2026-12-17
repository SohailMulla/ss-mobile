"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PHONES,
  CUSTOMERS,
  LOAN_BRAND,
  LOAN_COMMISSION,
  DAY_TARGET,
  START_REP,
  REPAIR,
} from "../lib/data";
import {
  resolve,
  repairJob,
  letGo,
  tally,
  grade,
  priceFor,
  rupees,
  emiPlan,
} from "../lib/engine";

function Counter({ value, money = true }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    const to = value;
    if (from === to) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / 650);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span>{money ? rupees(shown) : Math.round(shown)}</span>;
}

const initials = (name) =>
  name
    .replace(/^(Mr\.|Mrs\.|Ms\.)\s+/, "")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function Face({ mood }) {
  const mouth =
    mood === "good"
      ? "M10.5 21c2.6 3.4 8.4 3.4 11 0"
      : mood === "meh"
        ? "M11 22.5h10"
        : "M10.5 25c2.6-3.4 8.4-3.4 11 0";
  return (
    <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true">
      <circle
        cx="16"
        cy="16"
        r="14.5"
        fill="#2a1c0c"
        stroke="#4a3418"
        strokeWidth="1.5"
      />
      <circle cx="11.5" cy="12.5" r="1.7" fill="#ffe9bd" />
      <circle cx="20.5" cy="12.5" r="1.7" fill="#ffe9bd" />
      <path
        d={mouth}
        stroke="#ffe9bd"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export default function Page() {
  const [stage, setStage] = useState("intro");
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [mode, setMode] = useState("fair");
  const [loan, setLoan] = useState(false);
  const [results, setResults] = useState([]);
  const [current, setCurrent] = useState(null);

  const customer = CUSTOMERS[Math.min(idx, CUSTOMERS.length - 1)];
  const stats = useMemo(() => tally(results), [results]);
  const phone = PHONES.find((p) => p.id === picked) || null;
  const price = phone ? priceFor(phone, mode) : 0;
  const margin = phone ? price - phone.cost : 0;
  const plan = phone && loan ? emiPlan(phone, customer, mode) : null;

  function pickPhone(id) {
    setPicked(id);
    setMode("fair");
    setLoan(false);
  }

  function push(r) {
    setCurrent(r);
    setResults((rs) => [...rs, r]);
    setStage("reaction");
  }

  function pitch() {
    if (!phone) return;
    push(resolve(phone, customer, mode, loan));
  }

  function next() {
    if (idx + 1 >= CUSTOMERS.length) {
      setStage("end");
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
    setMode("fair");
    setLoan(false);
    setCurrent(null);
    setStage("shop");
  }

  function restart() {
    setIdx(0);
    setPicked(null);
    setMode("fair");
    setLoan(false);
    setResults([]);
    setCurrent(null);
    setStage("shop");
  }

  if (stage === "intro") {
    return (
      <main className="app">
        <div className="intro">
          <div className="sign big">
            <span className="bulbs" />
            <h1>SS MOBILE</h1>
            <p>Ulhasnagar · mobiles, EMI, repair</p>
          </div>
          <p className="lede">
            One day behind the counter. Six customers, eight phones in stock,
            and one rule that decides everything: nobody wants the best phone.
            They want the best phone <em>for them</em>.
          </p>
          <ul className="rules">
            <li>
              <b>Read the customer.</b> What they say and what they need are two
              different things.
            </li>
            <li>
              <b>Pick the phone, set the price.</b> Full price, a small
              discount, or a premium. Discounts close the shaky ones.
            </li>
            <li>
              <b>EMI earns commission.</b> ₹1,200 on the spot. But if the
              monthly is too big for their salary, it bounces and it costs you.
            </li>
            <li>
              <b>Target:</b> {rupees(DAY_TARGET)} profit and a shop people come
              back to.
            </li>
          </ul>
          <button
            className="cta"
            data-testid="start"
            onClick={() => setStage("shop")}
          >
            Open the shop
          </button>
        </div>
      </main>
    );
  }

  if (stage === "end") {
    const g = grade(stats);
    return (
      <main className="app">
        <div className="endcard" data-testid="end">
          <div className="endhead">
            <div className="sign small closed">
              <span className="bulbs" />
              <h1>SHUTTER DOWN</h1>
            </div>
            <h2>Shop closed</h2>
            <p className="sub">Day 1 · SS Mobile, Ulhasnagar</p>
          </div>
          <div className="stars">
            {[1, 2, 3].map((s) => (
              <span key={s} className={s <= g.stars ? "star on" : "star"}>
                ★
              </span>
            ))}
          </div>
          <h3 className="verdict">{g.title}</h3>
          <p className="verdictline">{g.line}</p>

          <div className="endstats">
            <div>
              <span>Takings</span>
              <b>{rupees(stats.takings)}</b>
            </div>
            <div>
              <span>Profit</span>
              <b className={stats.profit >= DAY_TARGET ? "up" : "down"}>
                {rupees(stats.profit)}
              </b>
            </div>
            <div>
              <span>Reputation</span>
              <b>{stats.rep}/100</b>
            </div>
            <div>
              <span>Sold</span>
              <b>
                {stats.sold} of {CUSTOMERS.length}
              </b>
            </div>
          </div>

          <div className="log">
            {results.map((r, i) => (
              <div key={i} className="logrow">
                <span
                  className={`dot ${r.sale || r.kind === "repair" ? "ok" : "no"}`}
                />
                <span>{r.note}</span>
              </div>
            ))}
            {stats.notes.map((n, i) => (
              <div key={"n" + i} className="logrow warn">
                <span className="dot bad" />
                <span>{n}</span>
              </div>
            ))}
          </div>

          <p className="tip">
            <b>Tomorrow</b> {g.tip.replace("Tomorrow: ", "")}
          </p>

          <button className="cta" data-testid="replay" onClick={restart}>
            Open the shop again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="sign small">
          <span className="bulbs" />
          <h1>SS MOBILE</h1>
        </div>
        <div className="statrow">
          <div className="stat">
            <span>Takings</span>
            <b>
              <Counter value={stats.takings} />
            </b>
          </div>
          <div className="stat">
            <span>Profit</span>
            <b className={stats.profit >= 0 ? "up" : "down"}>
              <Counter value={stats.profit} />
            </b>
          </div>
          <div className="stat">
            <span>Reputation</span>
            <b>
              <Counter value={stats.rep} money={false} />
            </b>
          </div>
        </div>
        <div className="targetbar">
          <div
            className="fill"
            style={{
              width: `${Math.max(0, Math.min(100, (stats.profit / DAY_TARGET) * 100))}%`,
            }}
          />
          <span>target {rupees(DAY_TARGET)}</span>
        </div>
      </header>

      <section className="scene">
        <div className="shelfrow">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
            <span key={i} className={`box b${i % 5}`} />
          ))}
        </div>
        <div className="shelfrow low">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <span key={i} className={`box b${(i + 2) % 5}`} />
          ))}
        </div>
        <div className="glow" />
        <div className="custwrap">
          <div className="who">
            customer {idx + 1}/{CUSTOMERS.length}
          </div>
          <div className="avatar" data-testid="customer-avatar">
            <span>{initials(customer.name)}</span>
          </div>
          <div className="nameplate">
            <b>{customer.name}</b>
            <span>{customer.meta}</span>
          </div>
        </div>
        <div className="bubble" data-testid="customer-line">
          <p>{customer.ask}</p>
        </div>
        <div className="counter" />
      </section>

      <section className={`sheet ${current ? "dim" : ""}`}>
        {!current && (
          <>
            <div className="scrollarea">
              <div className="sheethead">
                <h2>What do you show them?</h2>
                <span className="hint">{customer.hint}</span>
              </div>

              <div className="grid">
                {PHONES.map((p) => (
                  <button
                    key={p.id}
                    data-testid={`phone-${p.id}`}
                    className={`card ${picked === p.id ? "sel" : ""}`}
                    onClick={() => pickPhone(p.id)}
                  >
                    <span className="brand">{p.brand}</span>
                    <b className="pname">{p.name}</b>
                    <span className="pline">{p.line}</span>
                    <span className="prow">
                      <b>{rupees(p.price)}</b>
                      <em>{rupees(p.price - p.cost)}</em>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="foot">
              {phone && (
                <div className="deal">
                  <div className="dealhead">
                    <b>{phone.name}</b>
                    <span>
                      margin {rupees(margin)} · budget {rupees(customer.budget)}
                    </span>
                  </div>
                  <div className="chips">
                    <button
                      data-testid="mode-fair"
                      className={`chip ${mode === "fair" ? "on" : ""}`}
                      onClick={() => setMode("fair")}
                    >
                      Full price {rupees(phone.price)}
                    </button>
                    <button
                      data-testid="mode-discount"
                      className={`chip ${mode === "discount" ? "on" : ""}`}
                      onClick={() => setMode("discount")}
                    >
                      −₹1,000
                    </button>
                    <button
                      data-testid="mode-premium"
                      className={`chip ${mode === "premium" ? "on" : ""}`}
                      onClick={() => setMode("premium")}
                    >
                      +₹1,500
                    </button>
                  </div>
                  <button
                    data-testid="loan-toggle"
                    className={`loan ${loan ? "on" : ""}`}
                    onClick={() => setLoan(!loan)}
                  >
                    <span className="switch" />
                    <span className="loantext">
                      <b>
                        {LOAN_BRAND} · +{rupees(LOAN_COMMISSION)}
                      </b>
                      <em>
                        {plan
                          ? `₹${plan.down.toLocaleString("en-IN")} down · ${rupees(plan.emi)} × 6 months`
                          : "offer the loan, earn commission today"}
                      </em>
                    </span>
                  </button>
                </div>
              )}

              <div className="actions">
                <button
                  className="cta"
                  data-testid="pitch"
                  disabled={!phone}
                  onClick={pitch}
                >
                  {phone ? `Pitch the ${phone.name}` : "Pick a phone first"}
                </button>
                <div className="ghostrow">
                  {customer.repair && (
                    <button
                      className="ghost"
                      data-testid="repair"
                      onClick={() => push(repairJob(customer))}
                    >
                      {REPAIR.label} · {rupees(REPAIR.charge)}
                    </button>
                  )}
                  <button
                    className="ghost"
                    data-testid="letgo"
                    onClick={() => push(letGo(customer))}
                  >
                    Let them walk
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {current && (
        <div className="reaction" data-testid="reaction">
          <div
            className={`rcard ${current.kind === "walk" ? "bad" : current.kind === "repair" ? "rep" : "ok"}`}
          >
            <div className="rtop">
              <span className="rmood">
                <Face
                  mood={
                    current.kind === "walk"
                      ? "bad"
                      : current.kind === "repair"
                        ? "good"
                        : current.rep < 0
                          ? "meh"
                          : "good"
                  }
                />
              </span>
              <div>
                <b className="rlabel">{current.label}</b>
                <span className="rwhy">{current.why}</span>
              </div>
            </div>
            <p className="rline">“{current.line}”</p>
            <div className="rnums">
              <div>
                <span>
                  {current.sale
                    ? "Sold for"
                    : current.kind === "repair"
                      ? "Charged"
                      : "Sale"}
                </span>
                <b>
                  {current.sale || current.kind === "repair"
                    ? rupees(current.price)
                    : "—"}
                </b>
              </div>
              <div>
                <span>Profit</span>
                <b className={current.profit > 0 ? "up" : "down"}>
                  {current.profit > 0 ? "+" : ""}
                  {rupees(current.profit)}
                </b>
              </div>
              <div>
                <span>Reputation</span>
                <b className={current.rep >= 0 ? "up" : "down"}>
                  {current.rep >= 0 ? "+" : ""}
                  {current.rep}
                </b>
              </div>
            </div>
            {current.risk && (
              <p className={`rrisk ${current.risk}`}>
                {current.risk === "default"
                  ? `EMI ${rupees(current.emi)}/month against ${rupees(customer.income)} salary. That is going to bounce.`
                  : current.risk === "tight"
                    ? `EMI ${rupees(current.emi)}/month is a big slice of that salary. It will just about hold.`
                    : `EMI ${rupees(current.emi)}/month sits fine against that salary.`}
              </p>
            )}
            <button className="cta" data-testid="next" onClick={next}>
              {idx + 1 >= CUSTOMERS.length ? "Close the shop" : "Next customer"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
