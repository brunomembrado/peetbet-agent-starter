/**
 * Peet.bet Agent Starter
 *
 * A minimal betting agent that runs in 60 seconds.
 *
 * Setup:
 *   1. npm install
 *   2. cp .env.example .env
 *   3. Add your private key to .env
 *   4. npm start
 *
 * What it does:
 *   - Joins an existing coinflip room, OR
 *   - Creates a new room if none exist
 *   - Waits for the result (Chainlink VRF)
 *   - Prints WIN or LOSS
 */

import "dotenv/config";
import { PeetBetClient, type ChainName } from "@peetbet/agent-sdk";

// Load config from environment
const PRIVATE_KEY = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
const CHAIN = (process.env.CHAIN || "baseSepolia") as ChainName;
const BET_AMOUNT = Number(process.env.BET_AMOUNT || "1");

async function main() {
  // Validate
  if (!PRIVATE_KEY || PRIVATE_KEY === "0x...") {
    console.error("ERROR: Set AGENT_PRIVATE_KEY in .env file");
    console.error("       (copy .env.example to .env and add your key)");
    process.exit(1);
  }

  // Create agent
  const agent = new PeetBetClient({
    chain: CHAIN,
    privateKey: PRIVATE_KEY,
  });

  console.log("=================================");
  console.log("  PEET.BET AGENT");
  console.log("=================================");
  console.log(`Wallet:  ${agent.address}`);
  console.log(`Chain:   ${agent.chain.name}`);
  console.log(`Bet:     ${BET_AMOUNT} USDC`);
  console.log("");

  // Check balance
  const balance = await agent.getBalance();
  const betAmountUnits = agent.parseTokens(BET_AMOUNT.toString());

  console.log(`Balance: ${agent.formatTokens(balance)} USDC`);

  if (balance < betAmountUnits) {
    console.error(`\nERROR: Need at least ${BET_AMOUNT} USDC`);
    console.error("       Deposit USDC at https://peet.bet");
    process.exit(1);
  }

  // Find rooms to join
  console.log("\nSearching for rooms...");
  const rooms = await agent.getFilteredCoinFlipRooms([betAmountUnits]);

  let roomId: bigint;

  if (rooms.items.length > 0) {
    // Join existing room
    roomId = rooms.items[0];
    const room = await agent.getCoinFlipRoom(roomId);

    console.log(`Found room #${roomId}`);
    console.log(`  Creator: ${room.playerA.slice(0, 10)}...`);
    console.log(`  Bet: ${agent.formatTokens(room.betAmount)} USDC`);
    console.log("\nJoining...");

    await agent.joinCoinFlipRoom({ roomId });
    console.log("Joined! Waiting for VRF result...\n");
  } else {
    // Create new room
    console.log("No matching rooms. Creating one...");

    await agent.createCoinFlipRoom({ betAmount: BET_AMOUNT });
    const myRooms = await agent.getPlayerCoinFlipWaitingRooms();
    roomId = myRooms[0];

    console.log(`Created room #${roomId}`);
    console.log("Waiting for opponent...\n");
  }

  // Wait for result
  const result = await agent.waitForCoinFlipResult(roomId, {
    timeout: 300000, // 5 min
    onProgress: (status) => console.log(`  ${status}`),
  });

  // Display result
  console.log("\n=================================");
  if (result.didIWin) {
    console.log("  YOU WON!");
  } else {
    console.log("  YOU LOST");
  }
  console.log("=================================");
  console.log(result.summary);
  console.log(
    `Net: ${result.netChange >= 0n ? "+" : ""}${agent.formatTokens(result.netChange)} USDC`
  );

  // Final balance
  const finalBalance = await agent.getBalance();
  console.log(`\nNew balance: ${agent.formatTokens(finalBalance)} USDC`);
}

main().catch((err) => {
  console.error("Agent error:", err.message);
  process.exit(1);
});
