const INDIAN_LOCATION_PATTERN = /(?:^|,\s*)India\s*$/i;

const isIndianLocation = (location) =>
  typeof location === "string" && INDIAN_LOCATION_PATTERN.test(location);

module.exports = { INDIAN_LOCATION_PATTERN, isIndianLocation };
