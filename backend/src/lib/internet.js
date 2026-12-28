const { httpError } = require('./http');

// This shop runs offline: the app reaches the internet only when ALLOW_INTERNET=1.
const internetAllowed = () => process.env.ALLOW_INTERNET === '1';

function requireInternet(feature) {
  if (!internetAllowed()) throw httpError(`${feature} needs the internet, which is turned off for this shop (ALLOW_INTERNET).`, 503);
}

module.exports = { internetAllowed, requireInternet };
