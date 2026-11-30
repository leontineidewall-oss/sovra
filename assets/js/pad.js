// sovra · the one file that talks to the launchpad. Until the pad's SDK is bundled here as window.SovraPadSDK and the
// pad is configured, `live` is false and launch() stops before your wallet: nothing is signed, nothing is sent.
(function(){
const P = window.SovPad = {};
const SDK = () => window.SovraPadSDK || null;
P.NOT_LIVE = "the pad opens soon. nothing was signed and nothing was sent.";
P.live = () => !!SDK();
// launch: build the create transaction (and first buy), the wallet signs it, the rpc sends it
P.launch = async (coin, ctx) => { const z = SDK(); if (!z) { const e = new Error(P.NOT_LIVE); e.code = "NOT_LIVE"; throw e; } return z.launch(coin, ctx); };
})();
