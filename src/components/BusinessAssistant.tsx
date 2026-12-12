import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2, X } from 'lucide-react';
import {
  ASSISTANT_STARTER_CHIPS,
  AssistantAction,
  AssistantResponse,
  ComputedProduct,
  DataMode,
  PortfolioSummary,
  RowDecision,
  answerAssistantQuestion,
  buildCalculationString,
  formatINR,
  tryAcceptPriceInAssistant,
} from '../engine';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  response?: AssistantResponse;
  resolvedConfirmation?: string;
}

export function BusinessAssistant({
  isOpen,
  onToggleOpen,
  computedProducts,
  portfolioSummary,
  marginFloorPct,
  decisions,
  onAcceptProduct,
  onOpenProduct,
  onOpenTrends,
  dataMode = 'sample',
  uploadedFileName = null,
}: {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  computedProducts: ComputedProduct[];
  portfolioSummary: PortfolioSummary;
  marginFloorPct: number;
  decisions: Record<string, RowDecision>;
  onAcceptProduct: (productId: string) => void;
  onOpenProduct: (productId: string) => void;
  onOpenTrends: () => void;
  dataMode?: DataMode;
  uploadedFileName?: string | null;
}) {
  const [inputValue, setInputValue] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onToggleOpen(false);
        triggerBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => {
      document.removeEventListener('keydown', handleKey);
      window.clearTimeout(timer);
    };
  }, [isOpen, onToggleOpen]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [turns, isOpen]);

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const response = answerAssistantQuestion(trimmed, {
      products: computedProducts,
      summary: portfolioSummary,
      marginFloorPct,
      decisions,
    });

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}-${Math.random()}`,
      role: 'user',
      text: trimmed,
    };
    const botTurn: ChatTurn = {
      id: `a-${Date.now()}-${Math.random()}`,
      role: 'assistant',
      text: response.answer,
      response,
    };

    setTurns((prev) => [...prev, userTurn, botTurn]);
    setInputValue('');
    setLiveAnnouncement(response.answer);
  };

  const handleActionClick = (turnId: string, action: AssistantAction) => {
    if (action.type === 'ask_question' && action.questionText) {
      sendQuestion(action.questionText);
      return;
    }

    if (action.type === 'open_product' && action.productId) {
      onOpenProduct(action.productId);
      return;
    }

    if (action.type === 'open_trends') {
      onOpenTrends();
      return;
    }

    if (action.type === 'show_calculation' && action.productId) {
      const prod = computedProducts.find((p) => p.raw.id === action.productId);
      if (!prod) return;
      const calcText = buildCalculationString(prod, marginFloorPct);
      const calcTurn: ChatTurn = {
        id: `a-calc-${Date.now()}`,
        role: 'assistant',
        text: calcText,
        response: {
          answer: `Calculation for ${prod.raw.name}: ${calcText}`,
          numbers: [
            `Cost: ${formatINR(prod.raw.cost)} · Floor (${marginFloorPct}%): ${formatINR(prod.floorPrice)}`,
            `Market median: ${formatINR(prod.marketMedian)} (${prod.includedCount} matched listings)`,
          ],
          basedOn: `Based on: Cost ${formatINR(prod.raw.cost)}, ${marginFloorPct}% floor rule, ${prod.includedCount} competitor listings, sample dataset.`,
          actions: [
            {
              type: 'open_product',
              label: 'Open product',
              productId: prod.raw.id,
            },
          ],
          isUnsupported: false,
          isAmbiguous: false,
          matchedProductIds: [prod.raw.id],
        },
      };
      setTurns((prev) => [...prev, calcTurn]);
      setLiveAnnouncement(calcTurn.text);
      return;
    }

    if (action.type === 'accept_price' && action.productId) {
      const prod = computedProducts.find((p) => p.raw.id === action.productId);
      if (!prod) return;
      const targetPrice = action.targetPrice ?? prod.recommendedPrice;
      const check = tryAcceptPriceInAssistant(prod, targetPrice, marginFloorPct);
      if (!check.allowed) {
        const blockedTurn: ChatTurn = {
          id: `a-blk-${Date.now()}`,
          role: 'assistant',
          text: check.reason,
          response: {
            answer: check.reason,
            numbers: [`Floor (${marginFloorPct}%): ${formatINR(prod.floorPrice)}`],
            basedOn: `Based on: ${marginFloorPct}% minimum margin guardrail.`,
            actions: [
              {
                type: 'open_product',
                label: 'Open product',
                productId: prod.raw.id,
              },
            ],
            isUnsupported: false,
            isAmbiguous: false,
            blockedByFloor: true,
            matchedProductIds: [prod.raw.id],
          },
        };
        setTurns((prev) => [...prev, blockedTurn]);
        setLiveAnnouncement(check.reason);
        return;
      }

      const confirmTurn: ChatTurn = {
        id: `a-ask-${Date.now()}`,
        role: 'assistant',
        text: `Confirm applying ${formatINR(targetPrice)} for ${prod.raw.name}?`,
        response: {
          answer: `Confirm applying ${formatINR(targetPrice)} for ${prod.raw.name}? This updates your workspace decisions and KPIs.`,
          numbers: [
            `Current ${formatINR(prod.raw.currentPrice)} → Accepted ${formatINR(prod.recommendedPrice)}`,
            `Floor (${marginFloorPct}%): ${formatINR(prod.floorPrice)}`,
          ],
          basedOn: `Based on: ${prod.includedCount} matched listings and ${marginFloorPct}% margin floor.`,
          actions: [
            {
              type: 'confirm_accept',
              label: `Confirm accept (${formatINR(targetPrice)})`,
              productId: prod.raw.id,
              targetPrice,
            },
            {
              type: 'cancel_accept',
              label: 'Cancel',
              productId: prod.raw.id,
            },
          ],
          isUnsupported: false,
          isAmbiguous: false,
          pendingConfirmation: {
            productId: prod.raw.id,
            productName: prod.raw.name,
            targetPrice,
          },
          matchedProductIds: [prod.raw.id],
        },
      };
      setTurns((prev) => [...prev, confirmTurn]);
      setLiveAnnouncement(confirmTurn.text);
      return;
    }

    if (action.type === 'confirm_accept' && action.productId) {
      const prod = computedProducts.find((p) => p.raw.id === action.productId);
      if (!prod) return;
      const targetPrice = action.targetPrice ?? prod.recommendedPrice;
      const check = tryAcceptPriceInAssistant(prod, targetPrice, marginFloorPct);
      if (!check.allowed) {
        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? { ...t, resolvedConfirmation: check.reason }
              : t
          )
        );
        setLiveAnnouncement(check.reason);
        return;
      }
      onAcceptProduct(prod.raw.id);
      const okMsg = `Accepted recommended price (${formatINR(prod.recommendedPrice)}) for ${prod.raw.name}. Portfolio KPIs updated.`;
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId ? { ...t, resolvedConfirmation: okMsg } : t
        )
      );
      setLiveAnnouncement(okMsg);
      return;
    }

    if (action.type === 'cancel_accept') {
      const cancelMsg = 'Cancelled — no price decision changed.';
      setTurns((prev) =>
        prev.map((t) =>
          t.id === turnId ? { ...t, resolvedConfirmation: cancelMsg } : t
        )
      );
      setLiveAnnouncement(cancelMsg);
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          ref={triggerBtnRef}
          type="button"
          data-action="assistant-open"
          onClick={() => onToggleOpen(true)}
          aria-label="Open rule-based price assistant"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-[16px] bg-[#101B3F] px-4 py-3 text-[14px] font-bold text-[#FFFFFF] border-2 border-[#FFC93C] shadow-lg hover:bg-[#2B4FD8] transition-colors"
        >
          <MessageSquare className="h-4 w-4 text-[#FFC93C]" aria-hidden="true" />
          <span>Ask about your prices</span>
        </button>
      )}

      {isOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-panel-title"
          className="fixed inset-0 sm:inset-auto sm:right-4 sm:bottom-4 sm:top-4 sm:w-[430px] z-50 flex flex-col bg-[#FFFFFF] border border-[#D5DEF0] sm:rounded-[16px] shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#101B3F] text-[#FFFFFF] px-4 py-3.5 border-b border-white/15 flex items-start justify-between gap-3">
            <div>
              <h2
                id="assistant-panel-title"
                className="font-display text-[18px] font-extrabold text-[#FFFFFF]"
              >
                Ask about your prices
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#FFC93C] font-semibold">
                Rule-based assistant. It reads only the data in this app.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {turns.length > 0 && (
                <button
                  type="button"
                  data-action="assistant-clear"
                  onClick={() => {
                    setTurns([]);
                    setLiveAnnouncement('Conversation cleared.');
                  }}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-white/25 px-2.5 py-1 text-[12px] font-semibold text-[#FFFFFF] hover:bg-white/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                data-action="assistant-close"
                aria-label="Close assistant panel"
                onClick={() => {
                  onToggleOpen(false);
                  triggerBtnRef.current?.focus();
                }}
                className="rounded-[6px] p-1.5 text-[#FFFFFF] hover:bg-white/10 min-h-[36px] min-w-[36px] inline-flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Screen-reader live region */}
          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {liveAnnouncement}
          </div>

          {/* Conversation body */}
          <div className="flex-1 overflow-y-auto bg-[#F4F7FC] p-4 space-y-4">
            {turns.length === 0 ? (
              <div className="space-y-3">
                <div className="rounded-[16px] border border-[#D5DEF0] bg-[#FFFFFF] p-4 text-[13.5px] text-[#2D3A5F]">
                  <p className="font-semibold text-[#101B3F]">
                    Ask a question about your {computedProducts.length} products, margin floor ({marginFloorPct}%), competitor medians, or simulated demand.
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#3D4A6B]">
                    All numbers come straight from the local engine.{' '}
                    {dataMode === 'upload' && uploadedFileName
                      ? `Uploaded by owner: ${uploadedFileName}.`
                      : 'Sample data (synthetic).'}
                  </p>
                </div>

                <div>
                  <p className="text-[12.5px] font-bold text-[#3D4A6B]">
                    Starter questions
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ASSISTANT_STARTER_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        data-action="assistant-starter-chip"
                        onClick={() => sendQuestion(chip)}
                        className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-left text-[13px] font-semibold text-[#101B3F] hover:border-[#2B4FD8] hover:text-[#2B4FD8]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {turns.map((turn) =>
                  turn.role === 'user' ? (
                    <div key={turn.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-[12px] bg-[#2B4FD8] px-3.5 py-2 text-[13.5px] font-medium text-white">
                        {turn.text}
                      </div>
                    </div>
                  ) : (
                    <div
                      key={turn.id}
                      className="rounded-[12px] border border-[#D5DEF0] bg-[#FFFFFF] p-3.5 space-y-2.5 text-[13.5px] text-[#101B3F]"
                    >
                      <p className="font-medium leading-[1.55] text-[#101B3F]">
                        {turn.response?.answer ?? turn.text}
                      </p>

                      {turn.response && turn.response.numbers.length > 0 && (
                        <ul className="space-y-1 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] p-2.5 text-[12.5px] text-[#2D3A5F] tabular-price">
                          {turn.response.numbers.map((numLine) => (
                            <li key={numLine}>• {numLine}</li>
                          ))}
                        </ul>
                      )}

                      {turn.response?.basedOn && (
                        <p className="text-[12px] text-[#3D4A6B]">
                          {turn.response.basedOn}
                        </p>
                      )}

                      {turn.resolvedConfirmation ? (
                        <p className="rounded-[6px] bg-[#E6EDFA] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#101B3F]">
                          {turn.resolvedConfirmation}
                        </p>
                      ) : (
                        turn.response &&
                        turn.response.actions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {turn.response.actions.map((action) => (
                              <button
                                key={`${turn.id}-${action.label}`}
                                type="button"
                                data-action={`assistant-action-${action.type}`}
                                onClick={() => handleActionClick(turn.id, action)}
                                className={`rounded-[6px] px-2.5 py-1 text-[12px] font-semibold ${
                                  action.type === 'confirm_accept'
                                    ? 'bg-[#15803D] text-white'
                                    : action.type === 'accept_price'
                                      ? 'bg-[#2B4FD8] text-white'
                                      : 'border border-[#D5DEF0] bg-[#F4F7FC] text-[#101B3F] hover:border-[#2B4FD8]'
                                }`}
                              >
                                {action.label}
                              </button>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  )
                )}

                {/* Quick starter chips below chat for convenience */}
                <div className="pt-2 border-t border-[#D5DEF0]">
                  <p className="text-[12px] font-semibold text-[#3D4A6B]">
                    More questions
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {ASSISTANT_STARTER_CHIPS.slice(0, 3).map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        data-action="assistant-quick-chip"
                        onClick={() => sendQuestion(chip)}
                        className="rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-medium text-[#101B3F] hover:border-[#2B4FD8]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Input composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(inputValue);
            }}
            className="border-t border-[#D5DEF0] bg-[#FFFFFF] p-3 flex items-center gap-2"
          >
            <label htmlFor="assistant-question-input" className="sr-only">
              Ask a question about your prices
            </label>
            <input
              ref={inputRef}
              id="assistant-question-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask e.g. Which prices went up?"
              className="flex-1 min-w-0 rounded-[6px] border border-[#D5DEF0] bg-[#F4F7FC] px-3 py-2 text-[14px] text-[#101B3F]"
            />
            <button
              type="submit"
              data-action="assistant-submit"
              aria-label="Send question"
              className="inline-flex items-center justify-center rounded-[6px] bg-[#2B4FD8] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#2240B5] min-h-[40px]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
