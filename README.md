# ProptyChain

Institutional-grade **real estate asset tokenization**. Each property is issued as a KYC-gated ERC-20 share class. Investors subscribe in USDC. Issuers list buildings, review onboarding, and reconcile sales on-chain.

This repository is a complete local stack: Solidity + OpenZeppelin contracts, Hardhat tests, a seeded marketplace, and a professional Next.js console for both **investors** and **admins**.

---

## What it does

| Actor | Capabilities |
| --- | --- |
| **Investor (client)** | Connect wallet, submit KYC, mint demo USDC, browse offerings, buy property shares, view portfolio |
| **Issuer (admin)** | List a property (deploys a new ERC-20), pause/resume sales, approve or reject KYC, inspect the sales ledger, withdraw proceeds |

Transfers of property tokens are blocked unless both sender and recipient are KYC-approved (the marketplace vault is exempt so primary issuance can settle).

---

## Architecture

```mermaid
flowchart LR
  Admin[Issuer wallet] --> Market[PropertyMarketplace]
  Admin --> KYC[KYCRegistry]
  Investor[Investor wallet] --> KYC
  Investor --> Market
  Market --> Token[PropertyToken ERC-20]
  Market --> USDC[MockUSDC]
  Token --> KYC
```

| Contract | Role |
| --- | --- |
| `KYCRegistry` | Investor file: pending / approved / rejected. `KYC_OFFICER_ROLE` reviews submissions. |
| `PropertyToken` | OpenZeppelin ERC-20 + pausable. One contract per building. 1 token = 1 share. |
| `PropertyMarketplace` | Factory + primary book. Lists assets, collects USDC, delivers shares, stores the sales ledger. |
| `MockUSDC` | 6-decimal dollar token with a faucet for local demos. |

OpenZeppelin primitives used: `ERC20`, `ERC20Pausable`, `AccessControl`, `Ownable`, `Pausable`, `ReentrancyGuard`, `SafeERC20`.

---

## Repository layout

```
contracts/          Solidity sources
scripts/deploy.js   Deploy + seed five live offerings
test/               Protocol tests
frontend/           Next.js 14 app (client + admin)
```

---

## Quick start

Requirements: Node.js 18+, MetaMask.

```bash
# 1. Install
npm install
npm install --prefix frontend

# 2. Tests
npm test

# 3. Local chain (leave this terminal open)
npx hardhat node

# 4. Deploy and seed the book (second terminal)
npm run deploy:local

# 5. App
npm run frontend
```

Open [http://localhost:3000](http://localhost:3000).

### MetaMask

1. Add network **Hardhat Local** — RPC `http://127.0.0.1:8545`, chain ID `31337`.
2. Import these Hardhat keys (local only, never use on mainnet):

| Role | Account | Private key |
| --- | --- | --- |
| Admin / issuer | `#0` `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| KYC officer | `#1` `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| Demo investor | `#2` `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |

The deploy script mints 2,000,000 demo USDC to the investor. Any wallet can also press **Mint demo USDC** on an offering page.

### Typical demo path

1. Investor submits KYC at `/kyc`.
2. Admin (or officer) opens `/admin/kyc` and approves the wallet.
3. Investor buys shares on `/marketplace`.
4. Admin reviews volume and trades at `/admin` and `/admin/sales`.
5. Admin lists a new building at `/admin/add-property`.

---

## App map

**Client**

- `/` — landing
- `/marketplace` — live offerings
- `/property/[id]` — subscribe
- `/portfolio` — share balances and trades
- `/kyc` — onboarding

**Admin** — `/admin` (deployer or KYC officer)

- Overview KPIs
- Property inventory (pause / resume)
- List asset (deploys `PropertyToken`)
- KYC desk
- Sales ledger + withdraw proceeds

---

## Sepolia

Copy `.env.example` to `.env` and set `PRIVATE_KEY`, `SEPOLIA_RPC_URL`, `ETHERSCAN_API_KEY`. Then:

```bash
npm run deploy:sepolia
```

Update `frontend/src/config/deployed.json` if you point the UI at that deployment, and set `NEXT_PUBLIC_CHAIN_ID=11155111` in `frontend/.env.local`.

---

## Disclaimer

ProptyChain is an educational prototype. It is not a securities offering, not audited for production, and not suitable for real investor funds.

MIT licensed. See `LICENSE`.
