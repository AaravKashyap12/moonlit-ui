// The site has every part's styles in its one stylesheet (site/parts.css). Without this each preview that wakes brings
// its own copy as well, and each copy makes the browser work out the look of the whole page again.
module.exports = () => "export {};";
