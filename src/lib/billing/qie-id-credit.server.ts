// Whether the signed-in account holds a QIE ID.
//
// DevStation does not have a separate QIE ID login (that needs QIE's Partner
// Portal). The account's linked wallet is the proof: the same reverse lookup
// the rest of DevStation uses (lib/qie/names.server.ts), on QIE Mainnet.
// A name counts only when it resolves back to that wallet.

import { primaryName } from "@/lib/qie/names.server";
import { userStore } from "@/lib/users/store.server";
import { normalizeQieName } from "./launch-credit";

const ADDRESS = /^0x[a-fA-F0-9]{40}$/;

export interface QieIdStatus {
  /** The linked wallet, if the account has one. */
  wallet: string | null;
  /** "name.qie" when the wallet holds one that points back to it. */
  name: string | null;
  /** The chain could not be asked, so this is not "no name". */
  unknown: boolean;
}

export async function qieIdForEmail(email: string | null | undefined): Promise<QieIdStatus> {
  if (!email) return { wallet: null, name: null, unknown: false };
  const store = await userStore().catch(() => null);
  const user = store ? await store.byEmail(email).catch(() => null) : null;
  const wallet = user?.wallet?.address?.toLowerCase() ?? null;
  if (!wallet || !ADDRESS.test(wallet)) return { wallet: null, name: null, unknown: false };
  const resolved = await primaryName(wallet).catch(() => undefined);
  if (resolved === undefined) return { wallet, name: null, unknown: true };
  return { wallet, name: normalizeQieName(resolved?.full ?? null), unknown: false };
}
