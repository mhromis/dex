// =============================================================================
// AI PROVIDER INTERFACE
// =============================================================================
// All providers implement the same shape so the editor doesn't care which one
// is active. Swapping in a real API later means writing a new file that exports
// these same functions and changing the import in `useProvider.js`.
//
// Contract:
//   - generate(systemPrompt, userMessage, conversationHistory)
//       Returns: Promise<{ widgetHtml, conversationHistory }>
//   - mode: 'manual' | 'api'
//       Tells the UI which interaction pattern to render.
//   - label: string
//       Display name shown in the editor header.
// =============================================================================

export const PROVIDER_MODES = {
  MANUAL: 'manual',
  API: 'api',
}
