# Unlock Verse

**Project Title:** Unlock Verse

## Project Description
Unlock Verse is a pay-to-unlock dApp built on Stellar testnet. A user connects Freighter, pays 2 XLM, and the app reveals one featured thought from a small private set.

## Project Vision
The goal is to keep gated content simple. The payment step, the unlock moment, and the reveal all happen in a short flow that feels direct instead of heavy.

## Key Features
- Freighter wallet connection and transaction signing
- On-chain 2 XLM payment on Stellar testnet
- Locked and unlocked UI states with a clear reveal flow
- Random featured-thought selection after payment confirmation
- Reset action to lock the content again and unlock a new thought

## Deployed Smartcontract Details
- Contract ID: `CDGP...HVDH`
- Deployed on Stellar testnet
- Block explorer screenshot: ![Block explorer showing the deployed contract details](docs/Pasted%20image.png)

## UI Screenshots
### Locked state
![Locked state screenshot](docs/Screenshot%20From%202026-04-07%2022-05-56.png)

### Payment in progress
![Freighter confirmation screenshot](docs/Screenshot%20From%202026-04-07%2022-06-39.png)

### Unlocked state
![Unlocked state screenshot](docs/Screenshot%20From%202026-04-07%2022-06-54.png)

## Project Setup Guide
1. Install the frontend dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. Start the local development server:

   ```bash
   npm run dev
   ```

3. Open the app in the browser, connect Freighter, and use the pay button to unlock the featured thought.

## Future Scope
- Replace the demo payment destination with the final production contract flow
- Let the unlocked content come from contract storage instead of the local thought list
- Add persistence so each wallet keeps its own unlock history
- Expand the reveal experience with richer media and more content types
