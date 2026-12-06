
const Storage = (() => {
  const NS = 'mindlend:v1:';
  const make = (area) => ({
    get(key, fallback = null) {
      try {
        const raw = window[area].getItem(NS + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window[area].setItem(NS + key, JSON.stringify(value));
        return true;
      } catch (err) {
        return false;
      }
    },
    remove(key) {
      try {
        window[area].removeItem(NS + key);
      } catch (err) {
        /* ignore */
      }
    },
  });
  return { local: make('localStorage'), session: make('sessionStorage') };
})();
