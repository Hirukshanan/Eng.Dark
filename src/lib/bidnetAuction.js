const startingPrice = 100000n;

export const initialAuction = {
  price: startingPrice,
  minimum: startingPrice,
  leader: null,
  version: 0,
  closed: false
};

export function formatCents(cents) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

export function placeDemoBid(auction, bidder, input) {
  const amount = input.trim();
  if (auction.closed) return { auction, reason: 'AUCTION_CLOSED' };
  if (amount.length > 64 || !/^-?[0-9]+(?:\.[0-9]+)?$/.test(amount)) return { auction, reason: 'INVALID_AMOUNT' };
  const [whole, fraction = ''] = amount.split('.');
  if (fraction.length > 2) return { auction, reason: 'TOO_MANY_DECIMAL_PLACES' };
  if (whole.startsWith('-')) return { auction, reason: 'NON_POSITIVE_AMOUNT' };
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (cents === 0n) return { auction, reason: 'NON_POSITIVE_AMOUNT' };
  if (cents < auction.minimum) return { auction, reason: 'BID_TOO_LOW' };
  return {
    auction: {
      ...auction,
      price: cents,
      minimum: (cents * 105n + 99n) / 100n,
      leader: bidder,
      version: auction.version + 1
    },
    reason: null
  };
}

export function closeDemoAuction(auction) {
  return auction.closed ? auction : { ...auction, closed: true, version: auction.version + 1 };
}
