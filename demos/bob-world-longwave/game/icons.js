(() => {
    // 16×16 drawings align with the pixel grid at normal desktop sizes.
    const sprites = {
        network: '<path d="M1 1h5v5H4v2h8V6h-2V1h5v5h-1v4H9v2h2v4H5v-4h2v-2H2V6H1z"/>',
        globe: '<path fill-rule="evenodd" d="M5 0h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H1v-2H0V5h1V3h2V1h2zm2 2v2H6v3h4V4H9V2zm0 12h2v-2h1V9H6v3h1zM4 3v2H2v2h2zm8 0v4h2V5h-1V3zM2 9v2h1v2h1V9zm10 0v4h1v-2h1V9z"/>',
        wave: '<path d="M0 7h2v3H0zm3-3h2v9H3zm4-4h2v16H7zm4 4h2v9h-2zm3 3h2v3h-2z"/>',
        power: '<path fill="#1993c7" d="M8 1h6l-4 5h4L5 16l1-7H2z"/><path fill="#57f8f2" d="M8 0h6L9 6h4l-8 9 2-7H2z"/><path fill="#e1fff6" d="M8 0h5l-1 1H9L5 7H3z"/>',
        health: '<path fill="#bd3d54" d="M1 4h2V2h4v2h2V2h4v2h2v5h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z"/><path fill="#ff736c" d="M1 4h2V2h4v2h2V2h4v2h1v4h-2v2h-2v2H8v1H7v-2H5V9H3V8H1z"/><path fill="#ffe5c7" d="M3 4h3v1H4v2H3z"/>',
        coin: '<path fill="#b76328" d="M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2z"/><path fill="#ffcf42" d="M5 1h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2z"/><path fill="#e7891e" d="M6 3h4v1h2v6h-2v1H6v-1H4V4h2z"/><path fill="#ffe763" d="M7 4h3v1h1v4h-1v1H6V5h1z"/><path fill="#fff3b7" d="M5 1h5v1H5v1H4v2H2V4h1V2h2zM7 5h2v4H7z"/>',
        home: '<path d="M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1z"/>',
        wrench: '<path d="M9 1h4L9 5l2 2 4-4v4l-3 3H9l-5 5H1v-3l5-5V4z"/>',
        chat: '<path d="M1 2h13v1h1v8h-1v1H7l-4 3v-3H1z"/><path fill="#152338" d="M3 6h2v2H3zm4 0h2v2H7zm4 0h2v2h-2z"/>',
        lock: '<path d="M5 1h6v2h2v4h1v8H2V7h1V3h2zm0 6h6V3H5z" fill-rule="evenodd"/><path fill="#203044" d="M7 9h2v4H7z"/>',
        tick: '<path d="M1 8l2-2 3 3 7-7 2 2-9 10z"/>',
        sound: '<path d="M1 6h3l5-5v14l-5-5H1zm10-2h1v1h1v6h-1v1h-1zm2-3h1v2h1v2h1v6h-1v2h-1v2h-1v-2h1v-2h1V5h-1V3h-1z"/>',
        mute: '<path d="M1 6h3l5-5v14l-5-5H1zm10-1 2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2-2-2z"/>',
        pause: '<path d="M3 2h4v12H3zm6 0h4v12H9z"/>',
        close: '<path d="M2 4l2-2 4 4 4-4 2 2-4 4 4 4-2 2-4-4-4 4-2-2 4-4z"/>',
        arrow: '<path d="M5 2h2v2h2v2h2v1h2v2h-2v1H9v2H7v2H5v-3h2V9h2V7H7V5H5z"/>',
        star: '<path fill="#ffe773" d="M7 0h2v3h1v2h3v1h3v3h-3v1h-2v3h-1v3H6v-3H5v-3H3V9H0V6h3V5h3V3h1z"/>',
        sun: '<path fill="#ffb534" d="M7 0h2v2H7zm0 14h2v2H7zm7-7h2v2h-2zM0 7h2v2H0zm2-5h2v2H2zm10 0h2v2h-2zM2 12h2v2H2zm10 0h2v2h-2zM6 3h4v1h2v2h1v4h-1v2h-2v1H6v-1H4v-2H3V6h1V4h2z"/><path fill="#ffe764" d="M6 3h4v1h1v2h1v3h-1v2H5v-1H4V5h2z"/><path fill="#fffcc6" d="M6 4h3v1H7v1H6v2H5V5h1z"/>',
        moon: '<path fill="#ffe493" d="M5 2h3v2H6v5h2v2h6v2h-2v1H5v-1H3v-2H2V5h1V3h2zM12 2h1v2h2v1h-2v2h-1V5h-2V4h2z"/>',
        mouse: '<path d="M5 0h6v1h2v2h1v10h-1v2h-2v1H5v-1H3v-2H2V3h1V1h2zm4 2v5h3V3h-1V2zM4 8v5h1v1h6v-1h1V8z" fill-rule="evenodd"/>',
    };
    window.icon = (id, cls = '') =>
        '<svg class="icon ' +
        id +
        ' ' +
        cls +
        '" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">' +
        sprites[id] +
        '</svg>';
})();
