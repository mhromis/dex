// =============================================================================
// PROVIDER HOOK
// =============================================================================
// The single point of swap. Change the import below to switch between
// manual paste and (eventually) the API provider. Nothing else in the app
// needs to change.
// =============================================================================

import { manualPasteProvider } from '../providers/manualPasteProvider.js'
// import { anthropicApiProvider } from '../providers/anthropicApiProvider.js'

// To switch to the API provider later, comment out the line above and
// uncomment the import + change `export const provider = ...` below.
export const provider = manualPasteProvider
// export const provider = anthropicApiProvider
