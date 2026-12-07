// =============================================================================
// ANTHROPIC API PROVIDER (STUB — NOT YET ACTIVE IN V1)
// =============================================================================
// This file is a placeholder showing exactly where the API integration will go
// when you're ready to switch from manual paste to direct API calls.
//
// To activate:
//   1. Get an API key from console.anthropic.com
//   2. Implement the body of `generate()` below using fetch() to call
//      https://api.anthropic.com/v1/messages
//   3. In src/lib/useProvider.js, change the import from
//      manualPasteProvider to anthropicApiProvider
//   4. The rest of the app does not change. The editor calls the same
//      `generate()` function and gets back the same shape of result.
//
// The contract:
//   Input:  { systemPrompt, userMessage, conversationHistory, currentWidget }
//   Output: { widgetHtml, conversationHistory }
//
// The manual provider returns an intermediate "awaiting-paste" status because
// the human is in the loop. The API provider will return the final result
// directly because the API call is synchronous (from the app's perspective).
//
// IMPORTANT: For refinements (when currentWidget is provided), embed the
// current widget code in the user message — this is how manual edits are
// preserved across refinement turns.
// =============================================================================

import { PROVIDER_MODES } from './providerInterface.js'

export const anthropicApiProvider = {
  mode: PROVIDER_MODES.API,
  label: 'Anthropic API',

  async generate({ systemPrompt, userMessage, conversationHistory, currentWidget }) {
    throw new Error(
      'Anthropic API provider is not yet implemented. ' +
      'See src/providers/anthropicApiProvider.js for the integration plan.'
    )

    // Future implementation sketch:
    //
    // const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY
    // if (!apiKey) throw new Error('Missing VITE_ANTHROPIC_API_KEY')
    //
    // // For refinements, embed the current widget in the user message
    // // so manual edits are preserved.
    // const messageContent = currentWidget
    //   ? `CURRENT WIDGET (preserve all values):\n\n${currentWidget}\n\nREQUEST: ${userMessage}`
    //   : userMessage
    //
    // const response = await fetch('https://api.anthropic.com/v1/messages', {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     'x-api-key': apiKey,
    //     'anthropic-version': '2023-06-01'
    //   },
    //   body: JSON.stringify({
    //     model: 'claude-sonnet-4-5',
    //     max_tokens: 8192,
    //     system: systemPrompt,
    //     messages: [
    //       { role: 'user', content: messageContent }
    //     ]
    //   })
    // })
    //
    // const data = await response.json()
    // const widgetHtml = data.content[0].text
    //
    // return {
    //   widgetHtml,
    //   conversationHistory: [
    //     ...conversationHistory,
    //     { role: 'user', content: messageContent },
    //     { role: 'assistant', content: widgetHtml }
    //   ]
    // }
  },
}
