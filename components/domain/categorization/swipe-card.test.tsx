import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SuggestionGroup } from "@/lib/categorization/suggest";
import { SwipeCard } from "./swipe-card";

const group: SuggestionGroup = {
  groupKey: "clinic:expense",
  merchantKey: "clinic",
  label: "Clinica",
  transactionIds: ["movement-1"],
  transactionDescriptions: ["Bonifico disposto a favore di Clinica"],
  transactionDates: ["2026-12-01"],
  transactionAmounts: [-80],
  totalAmount: -80,
  suggestion: null,
  hasDivergentSuggestions: false,
};

function renderCard(movements: SuggestionGroup) {
  return renderToStaticMarkup(
    <SwipeCard
      group={movements}
      currency="EUR"
      changing={false}
      remember={false}
      onRememberChange={vi.fn()}
      onConfirm={vi.fn()}
      onChange={vi.fn()}
      onSkip={vi.fn()}
    />,
  );
}

describe("SwipeCard movement details", () => {
  it("offers a direct details button even for a single transaction", () => {
    expect(renderCard(group)).toMatch(/<button\b[^>]*>[^<]*Dettaglio del movimento/);
  });

  it("offers to reveal the remaining transactions in a larger group", () => {
    expect(renderCard({
      ...group,
      transactionIds: ["movement-1", "movement-2", "movement-3", "movement-4"],
      transactionDescriptions: ["Bonifico", "Secondo bonifico", "Terzo bonifico", "Quarto bonifico"],
      transactionDates: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
      transactionAmounts: [-80, -15, -20, -40],
      totalAmount: -155,
    })).toMatch(/<button\b[^>]*aria-expanded="false"[^>]*>[^<]*Mostra altri movimenti/);
  });
});
