/* A little orchard. Crowns are layered boughs, built from pixel brush stamps. */
(() => {
  'use strict';
  const leaves = [
    ['#193e42','#24544c','#29704e','#4a9145','#77b842','#9bce48','#cbe857','#f1f88b'],
    ['#183042','#183c4c','#1d5153','#276b54','#3e8653','#67a052','#90bd5c','#b2d26c'],
    ['#482f3e','#813b39','#ae4934','#d2662a','#ed8e31','#ffb43e','#ffda5b','#fff49b'],
    ['#193e42','#20504f','#26674e','#388745','#5aa53e','#86bf3f','#b1dc4a','#e0f36c']
  ];
  const needles = [
    ['#163343','#174349','#1d5751','#226b4e','#37884b','#5ba744','#88c449','#b9db52'],
    ['#172d44','#14384b','#164854','#1b5b58','#27765d','#419162','#64aa5a','#83bf5e'],
    ['#462e38','#6c3436','#923c31','#c25628','#dc7026','#ed9126','#fbb939','#ffdf61'],
    ['#1a3641','#194547','#1b5950','#236d4b','#338147','#589a3b','#81b844','#b3dc50']
  ];
  const wood = ['#2b2a34','#483037','#6c3e30','#905330','#b47039','#db9049','#f4be69'];

  const stride = 88, height = 98;
  const colors = new Map();
  function rgb(hex) {
    if (!colors.has(hex)) {
      const n = parseInt(hex.slice(1), 16);
      colors.set(hex, [n >> 16, (n >> 8) & 255, n & 255, 255]);
    }
    return colors.get(hex);
  }

  function painter(seed, tones) {
    let a = Math.imul((seed | 0) ^ 4271, 34781);
    function pick(n) {
      a = Math.imul(a, 1664525) + 1013904223 | 0;
      return (a >>> 0) * n / 4294967296 | 0;
    }
    const jitter = n => pick(2*n + 1)-n;
    const pixels = Array(stride * height);
    const at = (x, y) => (y+94)*stride+x+44;
    function put(x, y, color, w=1, h=1) {
      for (let i=0; i<h; i++) {
        const j=at(x, y+i);
        pixels.fill(color, j, j+w);
      }
    }
    function stamp(x,y,mask,colors,mirror=false) {
      mask.forEach((row, i) => {
        for(let j=0; j<row.length; j++){
          if (row[j]!=='.') put(x+(mirror ? row.length-1-j : j),y+i,colors[row[j]]);
        }
      });
    }
    function trunk(pine) {
      if (pine) {
        stamp(-7,-16,[
          '....012210.....',
          '....012210.....',
          '....012210.....',
          '....012210.....',
          '....0122210....',
          '....0232210....',
          '....0332210....',
          '....0432110....',
          '....0432110....',
          '....0532210....',
          '....0532210....',
          '...02432210....',
          '...044323210...',
          '..04423112310..',
          '.0421300011110.',
          '.00000...00000.'
        ],wood);
        return;
      }
      stamp(-14,-29,[
        '00000......00000000.....0000.',
        '013210.....01332210....01220.',
        '.013210....01332210...01220..',
        '.0233210...02322210..012210..',
        '..0133210..02322210.012210...',
        '...0123210012322210013210....',
        '....01232101223221123210.....',
        '.....012322222321123210......',
        '......0113322232113210.......',
        '.......01243223223210........',
        '........023432222210.........',
        '........024432122210.........',
        '.........03432122210.........',
        '.........04432123210.........',
        '.........04532223210.........',
        '.........05432223210.........',
        '.........05432222210.........',
        '.........05432322110.........',
        '........035433222110.........',
        '........045433222210.........',
        '........045433212310.........',
        '.......02454332123110........',
        '.......04443332123210........',
        '......0344343221233210.......',
        '.....044424432211232210......',
        '...0344234432211112322210....',
        '..0333124432100000111122110..',
        '.00000043210......000000000..',
        '......00000..................'
      ],wood);
    }

    // Staggering overlapping leaf tufts breaks up the edges of a bough.
    const tips = [
      ['..00..','.00000','000000','00.00.'],
      ['..00.','.0000','00000','.00.0'],
      ['...00.','.00000','000000','0.000.'],
      ['..00..','.0000.','000000','.00000','.00.0.'],
      ['.00..','00000','.000.','..0..'],
      ['.00..','0000.','00000','0.00.']
    ];
    function tuft(x,y,c) {
      stamp(x-2,y-2,tips[pick(tips.length)],[tones[c]],pick(2));
    }
    function patch(x,y,w,h,c) {
      for(let i=-h;i<=h;i++){
        const d=Math.round(w*Math.sqrt(1-i*i/(h+.35)**2));
        put(x-d, y+i, tones[c],2*d+1);
      }
      const n=(w+h)*.88;
      for(let i=0;i<n;i++) {
        const angle=i*Math.PI*2/n;
        tuft(x+Math.round(Math.cos(angle)*w)+jitter(1),y+Math.round(Math.sin(angle)*h),c);
      }
    }
    function bough(x,y,w,h,c) {
      x+=jitter(2); y+=jitter(1);
      patch(x,y,w,h,Math.max(1,c-2));
      patch(x-1,y-2,w-1,h-1,c-1);
      patch(x-2,y-3,w-2,h-2,c);
      const n=pick(3)+2;
      for(let i=0;i<n;i++)tuft(x-3+jitter(w-4),y-h-1+pick(4),c+1);
      for(let i=0;i<4;i++){
        const u=x-3+jitter(w-3),v=y-h-2+pick(6);
        put(u,v,tones[c+2],2);
        if(pick(2))put(u-1,v+1,tones[c+2]);
      }
      for(let i=0;i<3;i++){
        const u=x+jitter(w-1),v=y+jitter(h-2),t=c-pick(2);
        stamp(u-2,v-1,['.11...','..1.00','...00.'],[tones[t],tones[t+1]],pick(2));
      }
      const side=pick(2)?-1:1;
      stamp(x+side*w-3,y-3-jitter(2),['.....0','..1.00','..111.','..110.'],[tones[c-1],tones[c]],side<0);
    }
    function oak(){
      trunk(false);
      patch(0,-46,24,21,1);
      const boughs=[
        [9,-26,9,6,2],[-7,-25,9,5,2],[-20,-30,8,6,3],[21,-31,8,6,2],
        [27,-42,6,7,3],[10,-38,11,8,3],[-13,-39,8,6,4],[-25,-42,7,7,4],
        [0,-33,8,6,3],[21,-52,7,7,3],[-19,-54,9,7,4],[-4,-48,11,8,4],
        [8,-51,9,8,4],[12,-61,8,7,3],[-9,-60,10,7,5],[0,-67,8,6,5]
      ];
      const lean=jitter(3), spread=pick(3);
      for (const [x,y,w,h,c] of boughs) {
        const shift=y<-48?lean:0;
        bough(x+shift,y+jitter(2),w-spread+pick(2),h,c);
      }
      if (tones===leaves[3]) {
        for (const [x,y] of [[-21,-34],[-10,-46],[-2,-30],[12,-38],[21,-48],[1,-61],[6,-50],[-18,-57]]) {
          stamp(x-3+jitter(3),y-3+jitter(2),[
            '...1.44','...144.','.33133.','3552231','3522221','.22211.','..111..'
          ],['','#7b2933','#eb2e26','#ff6531','#badc3d','#fff8a4']);
        }
      }
    }
    function bush(){
      patch(0,-8,11,4,1);
      bough(6,-7,6,4,3);
      bough(-7,-7,6,4,4);
      bough(0,-12,6,4,5);
      if (tones===leaves[3]){
        for(const [x,y] of [[-8,-10],[-5,-7],[-2,-13],[5,-10],[8,-6]]){
          stamp(x+jitter(1),y+jitter(1),['210','110','.0.'],['#9b3641','#ff5031','#ffb94b']);
        }
      }
    }
    function pine(){
      trunk(true);
      // Tiered sprays of needles. The spray tips hang lower on older branches.
      const fan=[
        '........000...',
        '......122210..',
        '.....12332210.',
        '.....13433210.',
        '....133443320.',
        '...12344433210',
        '..123344433210',
        '..113443322210',
        '.1123433221210',
        '12334332111210',
        '123342211.110.',
        '1.232121..00..',
        '.2221110......',
        '1210.10.......',
        '10...0........'
      ];
      const tip=[
        '...000....','..03320...','..03420...','.0343320..',
        '.0344320..','034434320.','034333220.','0323332220',
        '0212321220','0111221100','00.02110..','...0110...',
        '...010....','...00.....'
      ];
      const tint=c=>[tones[Math.max(0,c-4)],...tones.slice(c-3,c+1)];
      const lean=jitter(1);
      for(let i=0;i<5;i++){
        const w=20-i*3+pick(3),y=-30-i*9+jitter(1);
        for(let l=-w+6; l<=w-6; l++){
          const v=y+Math.round(Math.abs(l)*.38);
          put(l,v,tones[1],1,11);
        }
        stamp(lean+w-13,y+jitter(1),fan,tint(4+pick(2)),true);
        stamp(lean-w,y+jitter(1),fan,tint(5+(i>1)));
        if (i<2) {
          stamp(lean-5,y+5,tip,tint(4));
          stamp(lean-2,y+2,tip,tint(4),true);
        }
        if (w>12) {
          stamp(lean+Math.floor(w*.5)-4+jitter(1),y+2+jitter(2),tip,tint(4+(i>2)),true);
          stamp(lean-Math.floor(w*.5)-5+jitter(1),y+2+jitter(1),tip,tint(5+(i>2)));
        }
        stamp(lean-5+jitter(2),y+4+jitter(2),tip,tint(5+(i>1)));
      }
      stamp(lean-6,-80,[
        '.....5.......',
        '.....62......',
        '....753......',
        '....7532.....',
        '....6542.....',
        '...764423....',
        '...654323....',
        '...6544322...',
        '..654544232..',
        '..545544332..',
        '..465434332..',
        '.54654224322.',
        '655654223332.',
        '5456542123312',
        '434553212231.',
        '324432111221.',
        '2.43221..121.',
        '..3221....1..',
        '..211........',
        '...1.........'
      ],tones);
    }
    function finish(ctx) {
      // Bake the outline and foliage into one small sprite for repeat draws.
      const surface = ctx.canvas.ownerDocument?.createElement('canvas') ||
        new ctx.canvas.constructor(stride, height);
      surface.width = stride;
      surface.height = height;
      const paint = surface.getContext('2d');
      const image = paint.createImageData(stride, height);
      for (let i=0; i<pixels.length; i++) {
        const edge = pixels[i-1] || pixels[i+1] || pixels[i-stride] || pixels[i+stride];
        const shade = pixels[i] || (edge && tones[0]);
        if (shade) image.data.set(rgb(shade), i*4);
      }
      paint.putImageData(image, 0, 0);
      return surface;
    }
    return {oak,pine,bush,finish};
  }

  function sprite(id) {
    const cache = new Map();
    return (ctx, x, y, seed=0, style=0) => {
      // The tree line alone uses hundreds of instances. Keep a compact atlas
      // of silhouettes for each palette so the surrounding woods load quickly.
      seed = seed & 15;
      const key = seed + ':' + style;
      if (!cache.has(key)) {
        const p = painter(seed, (id === 'pine' ? needles : leaves)[style]);
        p[id]();
        cache.set(key, p.finish(ctx));
      }
      ctx.drawImage(cache.get(key), Math.round(x)-44, Math.round(y)-94);
    };
  }
  window.Trees = { oak:sprite('oak'), pine:sprite('pine'), bush:sprite('bush') };
})();
