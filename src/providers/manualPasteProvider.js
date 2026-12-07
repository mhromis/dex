// =============================================================================
// MANUAL PASTE PROVIDER
// =============================================================================
// V1 default. Doesn't actually call any API. Instead, it surfaces the fully-
// assembled prompt so the user can paste it into Claude.ai (their existing
// subscription) and paste the response back. The conversation history is
// preserved exactly as the API provider would, so refinements work the same
// way and the future API swap is a drop-in replacement.
//
// REFINEMENT CONTEXT (Approach 3):
// When the user asks for a refinement, the prompt includes the CURRENT widget
// code (which may include manual edits the user made via Quick Edit). This
// way, Claude always sees the latest state of the widget — not the last
// version it generated — so manual edits are naturally preserved across
// refinement turns.
// =============================================================================

import { PROVIDER_MODES } from './providerInterface.js'

export const manualPasteProvider = {
  mode: PROVIDER_MODES.MANUAL,
  label: 'Manual Paste (Claude.ai)',

  async generate({ systemPrompt, userMessage, conversationHistory, currentWidget }) {
    const isRefinement = !!currentWidget

    const fullPrompt = isRefinement
      ? buildRefinementPrompt(systemPrompt, userMessage, currentWidget)
      : buildInitialPrompt(systemPrompt, userMessage)

    return {
      status: 'awaiting-paste',
      fullPrompt,
      pendingUserMessage: userMessage,
      conversationHistory,
      pendingCurrentWidget: currentWidget,
    }
  },

  // Called by the UI after the user pastes Claude's response.
  // Extracts the widget HTML and updates conversation history.
  submitResponse({ rawResponse, pendingUserMessage, conversationHistory, pendingCurrentWidget }) {
    const widgetHtml = extractWidgetHtml(rawResponse)

    // For the conversation history, we record the user's message including
    // the embedded widget context (if this was a refinement). This is honest
    // about what was actually sent to Claude.
    const userTurnContent = pendingCurrentWidget
      ? buildRefinementUserContent(pendingUserMessage, pendingCurrentWidget)
      : pendingUserMessage

    const updatedHistory = [
      ...conversationHistory,
      { role: 'user', content: userTurnContent },
      { role: 'assistant', content: widgetHtml },
    ]

    return {
      widgetHtml,
      conversationHistory: updatedHistory,
    }
  },
}

// ----- Prompt assembly -------------------------------------------------------

function buildInitialPrompt(systemPrompt, userMessage) {
  return `${systemPrompt}

---

USER REQUEST:
${userMessage}

Respond with the complete widget HTML, CSS, and JavaScript only. Do not include any explanation, preamble, or markdown code fences. Start directly with the <div> or <style> tag.`
}

function buildRefinementPrompt(systemPrompt, userMessage, currentWidget) {
  return `${systemPrompt}

---

CURRENT WIDGET (this is the latest state — preserve all data values, especially manual edits the user made via the editor):

${currentWidget}

---

REFINEMENT REQUEST:
${userMessage}

Modify the widget above to incorporate the requested change. CRITICAL: preserve the existing EDITABLE object's values exactly as they are — they may include manual edits the user made. You may add new fields to EDITABLE if the refinement requires them. Return the complete updated widget code (HTML + CSS + JS). Do not change interaction patterns or visual style unless specifically requested. Respond with code only, no explanation, no markdown code fences.`
}

// Build the user-turn content for conversation history. This is what we
// store as the user's message for this turn — it includes the embedded
// widget context if this was a refinement.
function buildRefinementUserContent(userMessage, currentWidget) {
  return `[Refinement with current widget state]

CURRENT WIDGET:
${currentWidget}

REQUEST:
${userMessage}`
}

// ----- Response extraction ---------------------------------------------------

function extractWidgetHtml(rawResponse) {
  let cleaned = rawResponse.trim()

  // Strip markdown code fences if Claude added them despite instructions
  cleaned = cleaned.replace(/^```(?:html|HTML)?\s*\n?/, '')
  cleaned = cleaned.replace(/\n?```\s*$/, '')

  return cleaned.trim()
}
