import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

export const Region = Schema.Literals([
  "rome",
  "benelux",
  "swabia",
  "syria",
  "bavaria",
  "france",
  "uk",
  "norway",
]);
export type Region = typeof Region.Type;

export const Vehicle = Schema.Literals([
  "scooter",
  "bakfiets",
  "roadster",
  "taxi",
  "tractor",
  "van",
  "cab",
  "camper",
]);
export type Vehicle = typeof Vehicle.Type;

export const Mode = Schema.Literals(["classic", "express"]);
export type Mode = typeof Mode.Type;

export const Settings = Schema.Struct({
  mode: Mode,
  startingCash: Schema.Literals([1000, 1500, 2000]),
  turnSeconds: Schema.Literals([0, 20, 45, 60, 90, 120, 180]),
  auctions: Schema.Boolean,
  restStopPot: Schema.Boolean,
  doubleStart: Schema.Boolean,
  manualTolls: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  minutes: Schema.Literals([15, 20]),
});
export type Settings = typeof Settings.Type;

export const PlayerId = Schema.String.pipe(Schema.brand("PlayerId"));
export type PlayerId = typeof PlayerId.Type;

export const Tile = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 39 }));

export const Money = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 1_000_000 }));

export const Trick = Schema.Literals([
  "shield",
  "cruise",
  "roadblock",
  "swap",
  "takeover",
  "festival",
]);
export type Trick = typeof Trick.Type;

export const TurboFace = Schema.Literals(["plus1", "plus2", "plus3", "steer", "express"]);
export type TurboFace = typeof TurboFace.Type;

export const Deck = Schema.Literals(["radio", "postcard"]);
export type Deck = typeof Deck.Type;

export const CardId = Schema.Literals([
  "radio-start",
  "radio-bryggen",
  "radio-bamberg",
  "radio-tuebingen",
  "radio-antwerp",
  "radio-station-a",
  "radio-station-b",
  "radio-utility",
  "radio-back",
  "radio-jam",
  "radio-pass",
  "radio-speeding",
  "radio-dividend",
  "radio-repairs",
  "radio-round",
  "radio-carpool",
  "postcard-start",
  "postcard-doener",
  "postcard-cigkofte",
  "postcard-refund",
  "postcard-birthday",
  "postcard-jam",
  "postcard-pass",
  "postcard-doctor",
  "postcard-parking",
  "postcard-photo",
  "postcard-inheritance",
  "postcard-facades",
  "postcard-paperfish",
  "postcard-insurance",
  "postcard-flea-market",
  "postcard-school",
  "postcard-choir",
  "postcard-leak-diary",
  "postcard-leak-dentist",
  "postcard-leak-password",
  "postcard-leak-bowling",
  "postcard-leak-lawyer",
  "postcard-note-ash",
  "postcard-note-joni",
  "postcard-note-steppi",
  "postcard-note-cardano",
  "postcard-note-plastic",
  "postcard-torrent-game",
  "postcard-torrent-movie",
  "postcard-torrent-series",
  "postcard-torrent-music",
]);
export type CardId = typeof CardId.Type;

export const Incident = Schema.Literals([
  "chai",
  "baklava",
  "falafel",
  "frog",
  "gladiator",
  "diamond",
  "saxophone",
  "garden",
  "bicycle",
  "windmill",
  "punt",
  "fog",
  "stationmaster",
  "ovation",
  "lullaby",
  "backgammon",
  "voucher",
  "beer",
  "sausages",
  "platform",
  "wine",
  "treasure",
  "charging",
  "lift",
  "balloon",
  "steamTrain",
  "drawbridge",
  "tea",
  "aurora",
  "umbrella",
]);
export type Incident = typeof Incident.Type;

export const TollRule = Schema.Literals(["normal", "double", "tenfold"]);
export type TollRule = typeof TollRule.Type;

export const HeadlineKind = Schema.Literals(["festival", "closure", "bonus", "sale", "payday"]);
export type HeadlineKind = typeof HeadlineKind.Type;

export const Headline = Schema.Struct({
  kind: HeadlineKind,
  region: Schema.NullOr(Region),
});
export type Headline = typeof Headline.Type;

export const Player = Schema.Struct({
  id: PlayerId,
  name: Schema.String,
  vehicle: Vehicle,
  bot: Schema.Boolean,
  autopilot: Schema.Boolean,
  cash: Schema.Int,
  tile: Tile,
  jam: Schema.Int,
  passes: Schema.Int,
  bankrupt: Schema.Boolean,
  breakdowns: Schema.Int,
  shield: Schema.Boolean,
  sitsOut: Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  tricks: Schema.Array(Schema.NullOr(Trick)),
});
export type Player = typeof Player.Type;

export const Deed = Schema.Struct({
  owner: Schema.NullOr(PlayerId),
  level: Schema.Int,
  mortgaged: Schema.Boolean,
  festival: Schema.Boolean,
});
export type Deed = typeof Deed.Type;

export const TradeSide = Schema.Struct({
  cash: Money,
  tiles: Schema.Array(Tile),
  passes: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 10 })),
});
export type TradeSide = typeof TradeSide.Type;

export const Trade = Schema.Struct({
  id: Schema.Int,
  from: PlayerId,
  to: PlayerId,
  give: TradeSide,
  want: TradeSide,
});
export type Trade = typeof Trade.Type;

export const Bid = Schema.Struct({
  player: PlayerId,
  amount: Schema.NullOr(Schema.Int),
});
export type Bid = typeof Bid.Type;

export const Standing = Schema.Struct({
  player: PlayerId,
  worth: Schema.Int,
});
export type Standing = typeof Standing.Type;

export const Phase = Schema.Union([
  Schema.TaggedStruct("Roll", {}),
  Schema.TaggedStruct("Steer", { tiles: Schema.Array(Tile) }),
  Schema.TaggedStruct("Card", { deck: Deck, card: CardId }),
  Schema.TaggedStruct("Chai", { tile: Tile, tollRule: TollRule }),
  Schema.TaggedStruct("Toll", { tile: Tile, amount: Schema.Int, collectable: Schema.Boolean }),
  Schema.TaggedStruct("Buy", { tile: Tile }),
  Schema.TaggedStruct("Auction", {
    tile: Tile,
    bid: Schema.Int,
    bidder: Schema.NullOr(PlayerId),
    passed: Schema.Array(PlayerId),
  }),
  Schema.TaggedStruct("SealedAuction", { tile: Tile, bids: Schema.Array(Bid) }),
  Schema.TaggedStruct("Debt", {}),
  Schema.TaggedStruct("Manage", {}),
  Schema.TaggedStruct("Over", { standings: Schema.Array(Standing) }),
]);
export type Phase = typeof Phase.Type;

export const PayReason = Schema.Literals([
  "toll",
  "tax",
  "card",
  "start",
  "jam",
  "pot",
  "headline",
  "takeover",
  "tailwind",
  "incident",
]);
export type PayReason = typeof PayReason.Type;

export const Debt = Schema.Struct({
  debtor: PlayerId,
  creditor: Schema.NullOr(PlayerId),
  amount: Schema.Int,
  reason: PayReason,
});
export type Debt = typeof Debt.Type;

export const Turn = Schema.Struct({
  player: PlayerId,
  doubles: Schema.Int,
  dice: Schema.NullOr(Schema.Tuple([Schema.Int, Schema.Int])),
  rollAgain: Schema.Boolean,
  trickPlayed: Schema.Boolean,
  tradeOffered: Schema.Boolean,
  builds: Schema.Int,
  pendingSteps: Schema.Int,
  pendingExpress: Schema.Boolean,
});
export type Turn = typeof Turn.Type;

export const Secrets = Schema.Struct({
  rng: Schema.Int,
  radio: Schema.Array(CardId),
  postcard: Schema.Array(CardId),
});
export type Secrets = typeof Secrets.Type;

export const Game = Schema.Struct({
  settings: Settings,
  players: Schema.Array(Player),
  deeds: Schema.Array(Schema.NullOr(Deed)),
  turn: Turn,
  phase: Phase,
  debts: Schema.Array(Debt),
  trades: Schema.Array(Trade),
  nextTradeId: Schema.Int,
  pot: Schema.Int,
  round: Schema.Int,
  headline: Schema.NullOr(Headline),
  tollFactor: Schema.Number,
  roadblocks: Schema.Array(Tile),
  startedAt: Schema.Int,
  endsAt: Schema.NullOr(Schema.Int),
  finalRound: Schema.Boolean,
  deadline: Schema.NullOr(Schema.Int),
  pausedAt: Schema.NullOr(Schema.Int),
  secrets: Schema.NullOr(Secrets),
});
export type Game = typeof Game.Type;

export const GameEvent = Schema.Union([
  Schema.TaggedStruct("TurnStarted", { player: PlayerId, round: Schema.Int }),
  Schema.TaggedStruct("Rolled", {
    player: PlayerId,
    dice: Schema.Tuple([Schema.Int, Schema.Int]),
    turbo: Schema.NullOr(TurboFace),
  }),
  Schema.TaggedStruct("Drove", { player: PlayerId, from: Tile, steps: Schema.Int }),
  Schema.TaggedStruct("Towed", { player: PlayerId, from: Tile }),
  Schema.TaggedStruct("Swapped", { player: PlayerId, target: PlayerId, from: Tile, to: Tile }),
  Schema.TaggedStruct("RoadblockHit", { player: PlayerId, tile: Tile }),
  Schema.TaggedStruct("Paid", {
    from: Schema.NullOr(PlayerId),
    to: Schema.NullOr(PlayerId),
    amount: Schema.Int,
    reason: PayReason,
  }),
  Schema.TaggedStruct("TollWaived", { player: PlayerId, tile: Tile }),
  Schema.TaggedStruct("TollMissed", { player: PlayerId, tile: Tile }),
  Schema.TaggedStruct("Bought", { player: PlayerId, tile: Tile, price: Schema.Int }),
  Schema.TaggedStruct("Dealt", { player: PlayerId, tile: Tile }),
  Schema.TaggedStruct("AuctionStarted", { tile: Tile }),
  Schema.TaggedStruct("BidPlaced", { player: PlayerId, amount: Schema.Int }),
  Schema.TaggedStruct("AuctionEnded", {
    tile: Tile,
    winner: Schema.NullOr(PlayerId),
    amount: Schema.Int,
    bids: Schema.Array(Bid),
  }),
  Schema.TaggedStruct("CardDrawn", { player: PlayerId, deck: Deck, card: CardId }),
  Schema.TaggedStruct("CardAnswered", { player: PlayerId, deck: Deck, card: CardId }),
  Schema.TaggedStruct("IncidentHappened", { player: PlayerId, tile: Tile, incident: Incident }),
  Schema.TaggedStruct("ChaiAnswered", { player: PlayerId, accepted: Schema.Boolean }),
  Schema.TaggedStruct("SatOut", { player: PlayerId }),
  Schema.TaggedStruct("Built", { player: PlayerId, tile: Tile, level: Schema.Int }),
  Schema.TaggedStruct("Demolished", { player: PlayerId, tile: Tile, level: Schema.Int }),
  Schema.TaggedStruct("Mortgaged", { player: PlayerId, tile: Tile }),
  Schema.TaggedStruct("Redeemed", { player: PlayerId, tile: Tile }),
  Schema.TaggedStruct("TrickDrawn", { player: PlayerId, trick: Schema.NullOr(Trick) }),
  Schema.TaggedStruct("TrickPlayed", {
    player: PlayerId,
    trick: Trick,
    tile: Schema.NullOr(Tile),
    target: Schema.NullOr(PlayerId),
  }),
  Schema.TaggedStruct("HeadlineChanged", { headline: Headline }),
  Schema.TaggedStruct("TollsRaised", { factor: Schema.Number }),
  Schema.TaggedStruct("TradeOffered", { trade: Trade }),
  Schema.TaggedStruct("TradeAccepted", { trade: Trade }),
  Schema.TaggedStruct("TradeClosed", { trade: Trade }),
  Schema.TaggedStruct("JamCleared", { player: PlayerId }),
  Schema.TaggedStruct("StayedInJam", { player: PlayerId }),
  Schema.TaggedStruct("WentBankrupt", {
    player: PlayerId,
    creditor: Schema.NullOr(PlayerId),
    out: Schema.Boolean,
  }),
  Schema.TaggedStruct("FinalRound", {}),
  Schema.TaggedStruct("GameEnded", { standings: Schema.Array(Standing) }),
]);
export type GameEvent = typeof GameEvent.Type;

export const Action = Schema.Union([
  Schema.TaggedStruct("Roll", {}),
  Schema.TaggedStruct("PayJam", {}),
  Schema.TaggedStruct("UsePass", {}),
  Schema.TaggedStruct("Steer", { tile: Tile }),
  Schema.TaggedStruct("AnswerCard", {}),
  Schema.TaggedStruct("AnswerChai", { accept: Schema.Boolean }),
  Schema.TaggedStruct("PayToll", {}),
  Schema.TaggedStruct("CollectToll", {}),
  Schema.TaggedStruct("SkipToll", {}),
  Schema.TaggedStruct("Buy", {}),
  Schema.TaggedStruct("Decline", {}),
  Schema.TaggedStruct("Bid", { amount: Money }),
  Schema.TaggedStruct("PassBid", {}),
  Schema.TaggedStruct("Build", { tile: Tile }),
  Schema.TaggedStruct("Demolish", { tile: Tile }),
  Schema.TaggedStruct("Mortgage", { tile: Tile }),
  Schema.TaggedStruct("Redeem", { tile: Tile }),
  Schema.TaggedStruct("PlayTrick", {
    trick: Trick,
    tile: Schema.NullOr(Tile),
    target: Schema.NullOr(PlayerId),
    steps: Schema.NullOr(Schema.Int),
  }),
  Schema.TaggedStruct("OfferTrade", { to: PlayerId, give: TradeSide, want: TradeSide }),
  Schema.TaggedStruct("AcceptTrade", { trade: Schema.Int }),
  Schema.TaggedStruct("CloseTrade", { trade: Schema.Int }),
  Schema.TaggedStruct("GiveUp", {}),
  Schema.TaggedStruct("EndTurn", {}),
]);
export type Action = typeof Action.Type;

export const RuleError = Schema.Literals([
  "not-your-turn",
  "wrong-phase",
  "not-enough-cash",
  "not-owner",
  "not-buildable",
  "uneven-build",
  "build-limit",
  "no-houses-left",
  "has-buildings",
  "already-mortgaged",
  "not-mortgaged",
  "bid-too-low",
  "invalid-target",
  "no-such-trick",
  "no-pass",
  "trade-gone",
  "paused",
]);
export type RuleError = typeof RuleError.Type;
