
(function boot() {
  const stopEnterAnimation = () => ($('#v').style.animation = 'none');

  function runSplash() {
    if (S.sc == 'splash')
      setTimeout(() => {
        if (S.sc != 'splash') return;
        S.sc = 'splash2';
        draw();
        stopEnterAnimation();
        runSplash();
      }, 3800);
    else if (S.sc == 'splash2')
      setTimeout(() => {
        if (S.sc != 'splash2') return;
        S.sc = 'ob';
        S.arg = { i: 0 };
        draw();
        stopEnterAnimation();
      }, 2800);
  }

  bindEvents();
  const restored = Store.restore();
  if (!restored) S.sc = 'splash';
  Store.applyTheme();
  draw();
  stopEnterAnimation();
  runSplash();
})();
