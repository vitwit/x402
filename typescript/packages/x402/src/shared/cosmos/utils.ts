import {
  DirectSecp256k1HdWallet,
  decodeTxRaw,
  EncodeObject,
  DecodedTxRaw
} from "@cosmjs/proto-signing";
import { SigningStargateClient, StargateClient } from "@cosmjs/stargate";
import { fromBase64 } from "@cosmjs/encoding";
import { TxRaw } from "cosmjs-types/cosmos/tx/v1beta1/tx";

/**
 * Decode a base64-encoded transaction payload into a TxRaw object.
 */
export function decodeTransactionFromPayload(base64Payload: string): DecodedTxRaw {
  const bytes = fromBase64(base64Payload);
  return decodeTxRaw(bytes);
}

/**
 * Initialize a SigningStargateClient using a signer.
 */
export async function getSigningClient(rpcUrl: string, signer: DirectSecp256k1HdWallet) {
  return await SigningStargateClient.connectWithSigner(rpcUrl, signer);
}

/**
 * Initialize a read-only Stargate client.
 */
export async function getRpcClient(rpcUrl: string) {
  return await StargateClient.connect(rpcUrl);
}

/**
 * Extract the sender (payer) address from a TxRaw.
 */
export function getPayerFromTx(txRaw: TxRaw): string {
  const body = txRaw.bodyBytes ? txRaw.bodyBytes : new Uint8Array();
  const sender = txRaw.authInfoBytes ? txRaw.authInfoBytes.toString() : "";
  // Placeholder: better to extract from signer info if needed
  return sender;
}

/**
 * Simulate a transaction before broadcasting (to check gas or failure).
 */
export async function simulateTx(
  client: SigningStargateClient,
  signerAddress: string,
  messages: readonly EncodeObject[],
  memo = ""
): Promise<boolean> {
  try {
    const gasEstimation = await client.simulate(signerAddress, messages, memo);
    return gasEstimation > 0;
  } catch (err) {
    console.error("Simulation failed:", err);
    return false;
  }
}
