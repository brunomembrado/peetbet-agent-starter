/**
 * Room Sniper Bot
 *
 * Only joins existing rooms - never creates.
 * Waits for rooms to appear and instantly joins.
 *
 * Run with: npx tsx strategies/sniper.ts
 */

import "dotenv/config";
import { PeetBetClient, type ChainName } from "@peetbet/agent-sdk";

const PRIVATE_KEY = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
const CHAIN = (process.env.CHAIN || "baseSepolia") as ChainName;

// Sniper config
const TARGET_BETS = [1, 5, 10]; // Only join these bet sizes (USDC)
const POLL_INTERVAL = 3000; // Check every 3 seconds
const MAX_GAMES = 5;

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
  console.log("  ROOM SNIPER BOT");
  console.log("=================================");
  console.log(`Wallet: ${agent.address}`);
  console.log(`Target bets: ${TARGET_BETS.join(", ")} USDC`);
  console.log(`Max games: ${MAX_GAMES}`);
  console.log("");

  const balance = await agent.getBalance();
  console.log(`Balance: ${agent.formatTokens(balance)} USDC`);
  console.log("\nWatching for rooms...\n");

  const targetAmounts = TARGET_BETS.map((b) => agent.parseTokens(b.toString()));
  let gamesPlayed = 0;
  let wins = 0;
  let totalProfit = 0n;

  while (gamesPlayed < MAX_GAMES) {
    // Look for rooms
    const rooms = await agent.getFilteredCoinFlipRooms(targetAmounts);

    if (rooms.items.length === 0) {
      process.stdout.write(".");
      await sleep(POLL_INTERVAL);
      continue;
    }

    // Found a room!
    console.log(""); // New line after dots
    const roomId = rooms.items[0];
    const room = await agent.getCoinFlipRoom(roomId);

    gamesPlayed++;
    console.log(`--- Game ${gamesPlayed} ---`);
    console.log(`Found room #${roomId}`);
    console.log(`  Bet: ${agent.formatTokens(room.betAmount)} USDC`);
    console.log(`  Creator: ${room.playerA.slice(0, 12)}...`);

    // Check if we have enough
    const currentBalance = await agent.getBalance();
    if (currentBalance < room.betAmount) {
      console.log("  Skipping - insufficient balance");
      await sleep(POLL_INTERVAL);
      continue;
    }

    // Join!
    console.log("  Joining...");
    try {
      await agent.joinCoinFlipRoom({ roomId });
    } catch (err) {
      console.log("  Failed to join (room may be taken)");
      await sleep(POLL_INTERVAL);
      continue;
    }

    // Wait for result
    const result = await agent.waitForCoinFlipResult(roomId, {
      timeout: 120000,
    });

    totalProfit += result.netChange;

    if (result.didIWin) {
      wins++;
      console.log(`  WIN! +${agent.formatTokens(result.netChange)} USDC`);
    } else {
      console.log(`  LOSS. ${agent.formatTokens(result.netChange)} USDC`);
    }

    console.log("\nWatching for rooms...\n");
    await sleep(POLL_INTERVAL);
  }

  // Final stats
  const endBalance = await agent.getBalance();

  console.log("\n=================================");
  console.log("  FINAL STATS");
  console.log("=================================");
  console.log(`Games: ${gamesPlayed}`);
  console.log(`Wins: ${wins} / ${gamesPlayed}`);
  console.log(
    `Profit: ${totalProfit >= 0n ? "+" : ""}${agent.formatTokens(totalProfit)} USDC`
  );
  console.log(`Balance: ${agent.formatTokens(endBalance)} USDC`);
}

main().catch((err) => {
  console.error("Bot error:", err.message);
  process.exit(1);
});
