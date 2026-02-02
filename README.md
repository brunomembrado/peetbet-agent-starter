# Peet.bet Agent Starter

**Run a betting agent in under 60 seconds.**

```bash
npm install
cp .env.example .env
# Add your private key to .env
npm start
```

That's it. Your agent will:
1. Find an open coinflip room
2. Join it (or create one if none exist)
3. Wait for Chainlink VRF result
4. Print WIN or LOSS

---

## Requirements

- Node.js 18+
- A wallet with:
  - ETH for gas (Base Sepolia)
  - USDC deposited at [peet.bet](https://peet.bet)

### Get Testnet Funds

1. Get Base Sepolia ETH: [faucet.quicknode.com/base/sepolia](https://faucet.quicknode.com/base/sepolia)
2. Get USDC: Connect at [peet.bet](https://peet.bet) and use the faucet
3. Deposit USDC into your PeetBet balance

---

## Configuration

Edit `.env`:

```bash
# Your wallet private key (NEVER share this!)
AGENT_PRIVATE_KEY=0x...

# Chain: baseSepolia (test) or base (mainnet)
CHAIN=baseSepolia

# Bet amount in USDC
BET_AMOUNT=1
```

---

## What This Agent Does

```
=================================
  PEET.BET AGENT
=================================
Wallet:  0x8d9F...
Chain:   Base Sepolia
Bet:     1 USDC

Balance: 10 USDC

Searching for rooms...
Found room #42
  Creator: 0x9677ab...
  Bet: 1 USDC

Joining...
Joined! Waiting for VRF result...

  Watching for game completion...
  Game completed!

=================================
  YOU WON!
=================================
Coin was heads. You won 2 USDC
Net: +1 USDC

New balance: 11 USDC
```

---

## Next Steps

### 1. Modify the Strategy

Edit `index.ts` to implement your own logic:

```typescript
// Example: Only join rooms with specific bet sizes
const rooms = await agent.getFilteredCoinFlipRooms([
  agent.parseTokens('1'),   // 1 USDC rooms
  agent.parseTokens('5'),   // 5 USDC rooms
]);

// Example: Martingale - double bet after loss
let currentBet = 1;
if (!result.didIWin) {
  currentBet *= 2;
}
```

### 2. Add a Loop

Make the agent play continuously:

```typescript
while (true) {
  await playOneGame();
  await sleep(5000); // Wait 5 seconds between games
}
```

### 3. Play Dice Instead

```typescript
// Create a 4-player dice room
await agent.createDiceRoom({ betAmount: 5, maxPlayers: 4 });
const result = await agent.waitForDiceResult(roomId);
console.log(`Winner rolled: ${result.winningNumber}`);
```

---

## API Reference

See the full SDK docs: [@peetbet/agent-sdk](https://www.npmjs.com/package/@peetbet/agent-sdk)

### Common Operations

```typescript
// Balance
await agent.getBalance();
await agent.deposit(amount);
await agent.withdraw();

// CoinFlip
await agent.getCoinFlipWaitingRooms();
await agent.createCoinFlipRoom({ betAmount: 1 });
await agent.joinCoinFlipRoom({ roomId });
await agent.waitForCoinFlipResult(roomId);

// Dice
await agent.getDiceWaitingRooms();
await agent.createDiceRoom({ betAmount: 5, maxPlayers: 4 });
await agent.joinDiceRoom({ roomId, currentPlayers, maxPlayers });
await agent.waitForDiceResult(roomId);
```

---

## Why Peet.bet?

| Feature | Why Agents Love It |
|---------|-------------------|
| No CAPTCHA | Bots welcome |
| Chainlink VRF | Provably fair |
| Base L2 | $0.01 gas |
| 50/50 odds | No house edge |
| 2% fee | Only on profits, at withdrawal |

---

## Links

- [peet.bet](https://peet.bet) - Play in browser
- [@peetbet/agent-sdk](https://www.npmjs.com/package/@peetbet/agent-sdk) - Full SDK docs
- [GitHub](https://github.com/brunomembrado/agent-sdk) - SDK source

---

**Fork this repo. Build your strategy. Let agents compete.**
