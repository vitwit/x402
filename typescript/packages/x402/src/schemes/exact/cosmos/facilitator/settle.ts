import { fromBase64 } from "@cosmjs/encoding";
import { SigningStargateClient } from "@cosmjs/stargate";
import { OfflineSigner } from "@cosmjs/proto-signing";
import { PaymentPayload, PaymentRequirements, SettleResponse } from "./../../../../types";
import { verify } from "./verify";

export async function settle(
  signer: OfflineSigner,
  payload: PaymentPayload,
  paymentRequirements: PaymentRequirements,
): Promise<SettleResponse> {
  const check = await verify(signer, payload, paymentRequirements);
  if (!check.isValid) {
    return {
      success: false,
      errorReason: check.invalidReason,
      transaction: "",
      network: payload.network,
      payer: check.payer,
    };
  }

  try {
    const txBase64 = (payload.payload as any)?.txBase64;
    if (!txBase64) {
      return {
        success: false,
        errorReason: "insufficient_funds",
        transaction: "",
        network: payload.network,
        payer: check.payer,
      };
    }

    const txBytes = fromBase64(txBase64);

    // ✅ Create a client from the OfflineSigner
    const client = await SigningStargateClient.connectWithSigner("payload.rpc", signer);

    const result = await client.broadcastTx(txBytes);

    return {
      success: result.code === 0,
      transaction: result.transactionHash ?? "",
      network: payload.network,
      payer: check.payer,
      errorReason: result.code === 0 ? undefined : "insufficient_funds",
    };
  } catch {
    return {
      success: false,
      errorReason: "insufficient_funds",
      transaction: "",
      network: payload.network,
      payer: check.payer,
    };
  }
}
