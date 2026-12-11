try {
  var storedScheme = localStorage.getItem('readveylo.color-scheme');
  if (storedScheme === 'light' || storedScheme === 'dark') {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = storedScheme;
    }
  }
  var rawSettings = localStorage.getItem('readveylo.settings.v1');
  if (rawSettings) {
    var parsedSettings = JSON.parse(rawSettings);
    if (parsedSettings && parsedSettings.reduceMotion === true) {
      document.documentElement.dataset.reduceMotion = 'true';
    }
  }
} catch (_err) {
  // Storage unavailable; default system theme and motion preferences apply.
}
