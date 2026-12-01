(function (root) {
  'use strict';

  const DENOMINATIONS = Object.freeze({ gold: 100, silver: 10, copper: 1 });
  const units = { gold: '金', silver: '银', copper: '铜' };
  const coins = Object.entries(DENOMINATIONS);
  const SLOT_CAP = 50;

  function createState() {
    return {
      v: 1,
      wallet: 0,
      bag: { gold: 0, silver: 0, copper: 0 },
      home: {},
      backpackUnlocked: false,
      allowancePaid: {}
    };
  }

  function legacy(n) { return n * 10; }

  function migrateState(st) {
    const needsEconomy = !st.economy;
    const hasLegacyGold = Object.hasOwn(st, 'gold');
    if (needsEconomy) {
      st.economy = createState();
      const copper = Math.trunc(legacy(st.gold));
      if (validAmount(copper)) st.economy.wallet = copper;
      const flags = st.flags || {};
      st.economy.backpackUnlocked = Number(st.ageY) >= 5 ||
        !!(flags.ch_sisters_grow || flags.ch_reno_arrive || flags.ch_alice_affinity ||
          flags.ch_beatrice_day || flags.ch_micro || flags.ch_interlude_white_night ||
          flags.ch_alice_wind || flags.ch_beatrice_leaves || flags.ch_academy || flags.did_turnpoint) ||
        ['youth', 'academy', 'journey', 'finale'].includes(st.phase);
    }
    if (hasLegacyGold) delete st.gold;
    return needsEconomy || hasLegacyGold;
  }

  function format(c) {
    let rest = Math.abs(Math.trunc(c));
    const parts = [];
    for (const [denom, value] of coins) {
      const n = Math.floor(rest / value);
      if (n) parts.push(n + units[denom]);
      rest %= value;
    }
    return parts.length ? (c < 0 ? '-' : '') + parts.join('') : '0铜';
  }

  function walletCopper() { return root.S.economy.wallet; }
  function bagCoins() { return { ...root.S.economy.bag }; }

  function total(st = root.S) {
    const { wallet, bag } = st.economy;
    return coins.reduce((sum, [denom, value]) => sum + bag[denom] * value, wallet);
  }

  function notifyChange() { document.dispatchEvent(new CustomEvent('wallet:change')); }

  function validAmount(c) { return Number.isSafeInteger(c) && c >= 0; }
  function canAfford(c) { return validAmount(c) && total() >= c; }

  function pay(c, reason) {
    if (!canAfford(c)) return false;
    if (c === 0) return true;
    const economy = root.S.economy;
    const fromWallet = Math.min(c, economy.wallet);
    let wallet = economy.wallet - fromWallet;
    let remaining = c - fromWallet;
    const bag = { ...economy.bag };
    for (const [denom, value] of coins) {
      const n = Math.min(bag[denom], Math.floor(remaining / value));
      bag[denom] -= n;
      remaining -= n * value;
    }
    if (remaining > 0) {
      const [denom, value] = coins.findLast(([denom, value]) => bag[denom] && value >= remaining);
      bag[denom]--;
      wallet += value - remaining;
    }
    Object.assign(economy, { wallet, bag });
    notifyChange();
    return true;
  }

  function spendClamp(c, reason) {
    if (!validAmount(c)) return 0;
    const spent = Math.min(c, total());
    pay(spent, reason);
    return spent;
  }

  function earn(c, reason) {
    if (!validAmount(c) || c === 0 || !Number.isSafeInteger(total() + c)) return;
    root.S.economy.wallet += c;
    notifyChange();
  }

  function slotsUsed() {
    const { inv, cozyBag, equippedStaff, equippedRelics, economy } = root.S;
    const wornRelics = Array.isArray(equippedRelics) ? equippedRelics : [];
    let used = 0;
    for (const item of Array.isArray(inv) ? inv : []) {
      if (!item || wornRelics.includes(item.id)) continue;
      if (equippedStaff && equippedStaff !== 'none' && (item.id === equippedStaff ||
          root.isInvItemStaffMatch?.(item, equippedStaff))) continue;
      used += Number(item.qty) || 1;
    }
    for (const qty of Object.values(cozyBag || {})) used += Number(qty) || 0;
    for (const [denom] of coins) used += economy.bag[denom];
    return used;
  }

  function slotsFree() { return Math.max(0, SLOT_CAP - slotsUsed()); }
  function isBackpackUnlocked() { return root.S.economy.backpackUnlocked; }
  function hasRoom(n = 1) { return !isBackpackUnlocked() || slotsFree() >= n; }

  function unlockBackpack() {
    if (isBackpackUnlocked()) return;
    root.S.economy.backpackUnlocked = true;
    notifyChange();
  }

  function sendHome(itemId, n = 1) {
    if (!itemId || !validAmount(n) || n === 0) return;
    const economy = root.S.economy;
    const qty = Object.hasOwn(economy.home, itemId) ? economy.home[itemId] : 0;
    economy.home = { ...economy.home, [itemId]: qty + n };
  }

  function moveToBag(denom, n) {
    if (!isBackpackUnlocked() || !Object.hasOwn(DENOMINATIONS, denom) ||
        !validAmount(n) || n === 0 || !hasRoom(n)) return false;
    const economy = root.S.economy;
    const c = DENOMINATIONS[denom] * n;
    if (economy.wallet < c) return false;
    economy.wallet -= c;
    economy.bag[denom] += n;
    notifyChange();
    return true;
  }

  function moveToWallet(denom, n) {
    if (!isBackpackUnlocked() || !Object.hasOwn(DENOMINATIONS, denom) ||
        !validAmount(n) || n === 0) return false;
    const economy = root.S.economy;
    if (economy.bag[denom] < n) return false;
    economy.bag[denom] -= n;
    economy.wallet += DENOMINATIONS[denom] * n;
    notifyChange();
    return true;
  }

  function beforeTurnpoint() {
    const { flags, phase } = root.S;
    return !flags?.did_turnpoint && phase !== 'journey' && phase !== 'finale';
  }

  root.WalletEconomy = {
    createState, migrateState, DENOMINATIONS, legacy, format, total, walletCopper, bagCoins,
    canAfford, pay, spendClamp, earn, SLOT_CAP, slotsUsed, slotsFree, hasRoom,
    isBackpackUnlocked, unlockBackpack, sendHome, moveToBag, moveToWallet, beforeTurnpoint
  };
})(window);
