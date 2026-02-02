/**
 * Martingale Strategy Bot
 *
 * Classic martingale: double bet after each loss, reset after win.
 *
 * WARNING: This is for educational purposes. Martingale can drain
 * your balance fast on a losing streak!
 *
 * Run with: npx tsx strategies/martingale.ts
 */

import "dotenv/config";
import { PeetBetClient, type ChainName } from "@peetbet/agent-sdk";

const PRIVATE_KEY = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
const CHAIN = (process.env.CHAIN || "baseSepolia") as ChainName;

// Martingale config
const BASE_BET = 1; // Starting bet in USDC
const MAX_BET = 16; // Stop if bet exceeds this
const MAX_GAMES = 10; // Stop after this many games

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  if (!PRIVATE_KEY || PRIVATE_KEY === "0x...") {
    console.error("Set AGENT_PRIVATE_KEY in .env");
    process.exit(1);
  }

  const agent = new PeetBetClient({ chain: CHAIN, privateKey: PRIVATE_KEY });

  console.log("=================================");
  console.log("  MARTINGALE BOT");
  console.log("=================================");
  console.log(`Wallet: ${agent.address}`);
  console.log(`Base bet: ${BASE_BET} USDC`);
  console.log(`Max bet: ${MAX_BET} USDC`);
  console.log(`Max games: ${MAX_GAMES}`);
  console.log("");

  let currentBet = BASE_BET;
  let gamesPlayed = 0;
  let wins = 0;
  let losses = 0;
  let totalProfit = 0n;

  const startBalance = await agent.getBalance();
  console.log(`Starting balance: ${agent.formatTokens(startBalance)} USDC\n`);

  while (gamesPlayed < MAX_GAMES) {
    gamesPlayed++;
    console.log(`--- Game ${gamesPlayed} ---`);
    console.log(`Bet: ${currentBet} USDC`);

    // Check balance
    const balance = await agent.getBalance();
    const betUnits = agent.parseTokens(currentBet.toString());

    if (balance < betUnits) {
      console.log("Insufficient balance. Stopping.");
      break;
    }

    // Find or create room
    const rooms = await agent.getFilteredCoinFlipRooms([betUnits]);
    let roomId: bigint;

    if (rooms.items.length > 0) {
      roomId = rooms.items[0];
      console.log(`Joining room #${roomId}...`);
      await agent.joinCoinFlipRoom({ roomId });
    } else {
      console.log("Creating room...");
      await agent.createCoinFlipRoom({ betAmount: currentBet });
      const myRooms = await agent.getPlayerCoinFlipWaitingRooms();
      roomId = myRooms[0];
      console.log(`Created room #${roomId}, waiting for opponent...`);
    }

    // Wait for result
    const result = await agent.waitForCoinFlipResult(roomId, {
      timeout: 300000,
    });

    totalProfit += result.netChange;

    if (result.didIWin) {
      wins++;
      console.log(`WIN! Net: +${agent.formatTokens(result.netChange)} USDC`);
      currentBet = BASE_BET; // Reset to base bet
    } else {
      losses++;
      console.log(`LOSS. Net: ${agent.formatTokens(result.netChange)} USDC`);
      currentBet *= 2; // Double the bet

      if (currentBet > MAX_BET) {
        console.log(`\nBet would exceed max (${MAX_BET}). Stopping.`);
        break;
      }
    }

    console.log(`Next bet: ${currentBet} USDC\n`);

    // Small delay between games
    await sleep(2000);
  }

  // Final stats
  const endBalance = await agent.getBalance();

  console.log("=================================");
  console.log("  FINAL STATS");
  console.log("=================================");
  console.log(`Games: ${gamesPlayed}`);
  console.log(`Wins: ${wins}`);
  console.log(`Losses: ${losses}`);
  console.log(`Win rate: ${((wins / gamesPlayed) * 100).toFixed(1)}%`);
  console.log(
    `Total profit: ${totalProfit >= 0n ? "+" : ""}${agent.formatTokens(totalProfit)} USDC`
  );
  console.log(`Final balance: ${agent.formatTokens(endBalance)} USDC`);
}

main().catch((err) => {
  console.error("Bot error:", err.message);
  process.exit(1);
});
