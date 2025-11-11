import { StargateClient } from "@cosmjs/stargate";
import { Network } from "../../types/shared";

const RPC_ENDPOINTS: Record<string, string> = {
  "cosmoshub-4": "https://rpc.cosmos.network",
  "osmosis-1": "https://rpc.osmosis.zone",
};

/**
 * Returns a public RPC client for the given Cosmos network.
 *
 * @param network - The network identifier (e.g. "cosmos", "osmo", "arka")
 * @returns A connected StargateClient instance
 */
export async function getRpcClient(network: Network): Promise<StargateClient> {
  const rpcUrl = RPC_ENDPOINTS[network];
  if (!rpcUrl) throw new Error(`Unsupported Cosmos network: ${network}`);
  return await StargateClient.connect(rpcUrl);
}
