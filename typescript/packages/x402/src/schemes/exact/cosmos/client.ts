import { encodePayment } from "../../utils";
import { PaymentPayload, PaymentRequirements } from "../../../types/verify";
import { X402Config } from "../../../types/config";
import {
  coin,
} from "@cosmjs/stargate";
import { TxBody } from "cosmjs-types/cosmos/tx/v1beta1/tx";

import { toBase64 } from "@cosmjs/encoding";
import {
  Registry,
  encodePubkey,
  OfflineSigner,
  makeSignBytes,
  isOfflineDirectSigner,
  makeAuthInfoBytes,
  makeSignDoc,
} from "@cosmjs/proto-signing";
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";

/**
 * Creates and encodes a Cosmos payment header (like Solana’s createPaymentHeader).
 */
export async function createPaymentHeader(
  signer: OfflineSigner,
  x402Version: number,
  paymentRequirements: PaymentRequirements,
  config?: X402Config
): Promise<string> {
  const paymentPayload = await createAndSignPayment(
    signer,
    x402Version,
    paymentRequirements,
    config
  );
  return encodePayment(paymentPayload);
}

/**
 * Creates and signs a MsgSend transaction but does NOT broadcast it.
 * Returns base64-encoded signed transaction for x402 payload.
 */

export async function createAndSignPayment(
  signer: OfflineSigner,
  x402Version: number,
  paymentRequirements: PaymentRequirements,
  config?: X402Config
): Promise<PaymentPayload> {
  const { payTo, maxAmountRequired, asset, network } = paymentRequirements;

  // Get account info
  const [account] = await signer.getAccounts();

  // Build MsgSend
  const msgSend: MsgSend = {
    fromAddress: account.address,
    toAddress: payTo,
    amount: [{
      amount: maxAmountRequired,
      denom: asset ?? "uusdc"
    }],
  };

  const registry = new Registry();
  const msgAny = {
    typeUrl: "/cosmos.bank.v1beta1.MsgSend",
    value: MsgSend.encode(msgSend).finish(),
  };

  if (!isOfflineDirectSigner(signer)) {
    throw new Error("Only direct signers are supported for x402 payments.");
  }

  // TxBody
  const txBodyBytes = TxBody.encode(
    TxBody.fromPartial({
      messages: [msgAny],
      memo: "",
    })
  ).finish();

  // AuthInfo
  const authInfoBytes = makeAuthInfoBytes(
    [
      {
        pubkey: encodePubkey({
          type: "tendermint/PubKeySecp256k1",
          value: toBase64(account.pubkey),
        }),
        sequence: 0,
      },
    ],
    [coin(5000, "uusdc")], // fee
    200000,                // gasLimit
    undefined,             // feeGranter
    account.address,       // feePayer
  );

  // Create SignDoc
  const signDoc = makeSignDoc(txBodyBytes, authInfoBytes, "osmosis-1", 0);

  // Sign transaction
  const { signature, signed } = await signer.signDirect(account.address, signDoc);

  // Construct TxRaw manually
  const txRawBytes = makeSignBytes(signed);

  // Encode to base64 for x402
  const base64Tx = toBase64(txRawBytes);

  // Return x402 payload
  return {
    x402Version,
    scheme: paymentRequirements.scheme,
    network,
    payload: {
      transaction: base64Tx,
    },
  } as PaymentPayload;
}

// export async function createAndSignPayment(
//   signer: OfflineSigner,
//   x402Version: number,
//   paymentRequirements: PaymentRequirements,
//   config?: X402Config
// ): Promise<PaymentPayload> {
//   const { payTo, maxAmountRequired, asset, network } = paymentRequirements;
//   const accounts = await signer.getAccounts();

//   const account = accounts[0];

//   // Build MsgSend (equivalent to Solana transfer instruction)
//   const msg = {
//     typeUrl: "/cosmos.bank.v1beta1.MsgSend",
//     value: {
//       fromAddress: account.address,
//       toAddress: payTo,
//       amount: coins(maxAmountRequired, asset ?? "uusdc"),
//     },
//   };

//   // Sign only (don’t broadcast)
//   const signedTx = await signer(account.address, [msg], "auto", "");

//   // Encode tx to base64 (wire transaction)
//   const txBytes = SigningStargateClient.encodeTx(signedTx);
//   const base64Tx = toBase64(txBytes);

//   // Return x402 payment payload
//   return {
//     scheme: paymentRequirements.scheme,
//     network,
//     x402Version,
//     payload: {
//       transaction: base64Tx,
//     },
//   } as PaymentPayload;
// }
