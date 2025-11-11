import { fromBase64 } from "@cosmjs/encoding";
import { decodeTxRaw, Registry, OfflineSigner } from "@cosmjs/proto-signing";
import { defaultRegistryTypes } from "@cosmjs/stargate";
import {
  VerifyResponse,
  PaymentPayload,
  PaymentRequirements,
  ExactCosmosPayload,
} from "../../../../types/verify";

export async function verify(
  signer: OfflineSigner,
  payload: PaymentPayload,
  requirements: PaymentRequirements
): Promise<VerifyResponse> {
  try {
    const cosmosPayload = payload.payload as ExactCosmosPayload;

    // decode tx
    const txBytes = fromBase64(cosmosPayload.txBase64);
    const decoded = decodeTxRaw(txBytes);

    // create a registry to decode the message
    const registry = new Registry(defaultRegistryTypes);
    const msgAny = decoded.body.messages[0];
    if (!msgAny || msgAny.typeUrl !== "/cosmos.bank.v1beta1.MsgSend") {
      return { isValid: false, invalidReason: "unexpected_verify_error", payer: "" };
    }

    const msg = registry.decode(msgAny) as {
      fromAddress: string;
      toAddress: string;
      amount: { denom: string; amount: string }[];
    };

    if (msg.toAddress !== requirements.payTo) {
      return { isValid: false, invalidReason: "unexpected_verify_error", payer: msg.fromAddress };
    }

    const usdc = msg.amount.find(a => a.denom.includes("uusdc"));
    if (!usdc) {
      return { isValid: false, invalidReason: "unexpected_verify_error", payer: msg.fromAddress };
    }

    const sent = BigInt(usdc.amount);
    const required = BigInt(requirements.maxAmountRequired);
    if (sent < required) {
      return { isValid: false, invalidReason: "unexpected_verify_error", payer: msg.fromAddress };
    }

    return { isValid: true, invalidReason: undefined, payer: msg.fromAddress };
  } catch (err) {
    return { isValid: false, invalidReason: "unexpected_verify_error", payer: "" };
  }
}
