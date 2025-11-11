import {
  DirectSecp256k1Wallet,
  OfflineSigner,
} from "@cosmjs/proto-signing";
import { StargateClient } from "@cosmjs/stargate";
import { fromBase64 } from "@cosmjs/encoding";
import { Network, SupportedCosmosNetworks } from "../../types/shared";
import { getRpcClient } from "./rpc";

export type CosmosConnectedClient = OfflineSigner;
export type CosmosSigner = OfflineSigner;

/**
 * Creates a public client configured for the specified Cosmos network
 *
 * @param network - The network to connect to
 * @returns A public client instance connected to the specified chain
 */
export async function createCosmosConnectedClient(network: string): Promise<StargateClient> {
  if (!SupportedCosmosNetworks.find(n => n === network)) {
    throw new Error(`Unsupported Cosmos network: ${network}`);
  }
  const rpc = getRpcClient(network as Network);
  return rpc;
}

/**
 * Creates a Cosmos signer from a base64-encoded private key
 *
 * @param privateKey - The base64 encoded private key to create a signer from.
 * @returns A Cosmos signer wallet.
 */
export async function createSignerFromBase64(privateKey: string): Promise<OfflineSigner> {
  const bytes = fromBase64(privateKey);

  if (bytes.length !== 32) {
    throw new Error(`Unexpected key length: ${bytes.length}. Expected 32 bytes.`);
  }

  return await DirectSecp256k1Wallet.fromKey(bytes);
}

/**
 * Checks if the given wallet is a Cosmos transaction signer wallet.
 *
 * @param wallet - The object wallet to check.
 * @returns True if the wallet satisfies the OfflineSigner interface.
 */
export function isCosmosSignerWallet(wallet: unknown): wallet is OfflineSigner {
  return typeof wallet === "object" && wallet !== null;
}
