/* The nursery below the irrigation gantry. */
(() => {
  'use strict';

  const ink = '#25263b';
  const leaves = {
    x:'#203442', d:'#21514a', m:'#2f8046', g:'#62a838',
    l:'#a3cf41', s:'#e0ec69', t:'#67393a', b:'#b76a3a'
  };
  const fruit = {
    ...leaves, r:'#b62b36', o:'#f4432f', a:'#ff8334', y:'#ffe471',
    v:'#531f38', p:'#ffeeaa'
  };
  const pale = {
    ...leaves, x:'#243741', d:'#26544e', m:'#32775c', g:'#5bac55',
    l:'#9bd44c', s:'#e3f488'
  };
  const petals = {
    ...leaves, v:'#6d3535', o:'#d67726', y:'#ffbc27', p:'#fff16e',
    t:'#482337', b:'#a14b26', w:'#fffbd0'
  };

  function painter(ctx) {
    // All coordinates are in native sprite pixels.
    function box(x,y,w,h,color) {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    }
    function stamp(x,y,rows,palette,flip) {
      rows.forEach((row,j) => {
        for (let i=0;i<row.length;) {
          const pixel = row[i];
          let end = i+1;
          while (row[end]===pixel) end++;
          if (pixel!=='.') box(x+(flip ? row.length-end : i),y+j,end-i,1,palette[pixel]);
          i = end;
        }
      });
    }
    function grass(x,y) {
      stamp(x,y,[
        '.....g...', '..l..g..l', 'g.glmg.lg', '.mgmgmgm.',
        '..dmmdm..'
      ],leaves);
    }
    function bloom(x,y,color) {
      box(x,y,1,1,'#577135');
      box(x-1,y+1,3,1,'#477040');
      box(x,y-1,1,3,color);
      box(x-1,y,3,1,color);
      box(x,y,1,1,'#f09433');
    }
    function flowerPatch(x,y) {
      grass(x,y-5);
      grass(x+3,y-3);
      bloom(x+3,y-3,'#fbfff0');
      bloom(x+7,y-6,'#ffe156');
      bloom(x+9,y-1,'#fffada');
    }
    function shadow(x,y,w,h) {
      box(x+3,y,w-6,h,'#23304a51');
      box(x,y+2,3,h-4,'#23304a51');
      box(x+w-3,y+2,3,h-4,'#23304a51');
    }
    return {box,stamp,grass,bloom,flowerPatch,shadow};
  }

  function drawBeds(ctx,done) {
    const {box,stamp,grass,bloom,flowerPatch,shadow} = painter(ctx);
    const bark = '#593344';
    const timber = '#ac6042';
    const shine = '#f6bc72';
    let seed = 5382;
    const random = n => (seed = seed * 16807 % 2147483647) % n;

    function rail(x,y,w) {
      box(x,y,w,5,bark);
      box(x+1,y+1,w-2,2,'#d68d58');
      box(x+1,y+1,w-2,1,shine);
      for(let i=3;i<w-10;i+=8+random(7)) box(x+i,y+2,random(5)+2,1,timber);
    }
    function fence() {
      shadow(9,24,132,9);
      rail(6,14,132);
      rail(6,22,132);
      for(let x=8;x<138;x+=25) {
        const y=8+random(3);
        box(x,y,6,30-y,bark);
        box(x+1,y-1,4,1,bark);
        box(x+1,y+1,4,27-y,timber);
        box(x+1,y+1,2,24-y,'#e2965e');
        box(x+1,y,4,1,shine);
        box(x+1,y+1,1,5,shine);
        box(x+2,16,1,1,bark);
        box(x+2,24,1,1,bark);
      }
    }
    function bed(x,y,w,h) {
      shadow(x+1,y+h-5,w+3,8);
      box(x+1,y+2,w-2,h-1,ink);
      box(x,y+1,w,h-2,ink);
      box(x+1,y,w-2,1,ink);
      box(x+1,y+1,w-2,h-2,bark);
      box(x+1,y+1,w-2,1,shine);
      box(x+2,y+2,w-4,2,timber);
      box(x+4,y+5,w-8,h-12,'#844239');
      for (let i=0;i<w/3;i++) {
        const u=x+6+random(w-14), v=y+6+random(h-12);
        box(u,v,random(3)+1,1,random(2) ? '#b0623a' : '#572e34');
      }
      box(x+1,y+1,2,h-6,'#de8851');
      box(x+1,y+2,1,h-8,shine);
      box(x+w-3,y+2,2,h-8,timber);
      box(x+w-3,y+2,1,h-8,'#e8a75c');
      box(x+1,y+h-6,w-2,5,timber);
      box(x+1,y+h-6,w-2,1,shine);
      box(x+1,y+h-5,w-2,1,'#d58448');
      box(x+1,y+h-1,w-2,1,'#713c37');
      for(let i=6;i<w-7;i+=11) {
        box(x+i,y+h-3,random(6)+1,1,'#8e4839');
        box(x+i-1,y+h-5,random(4)+1,1,shine);
      }
      for(const i of [1,w-5]) {
        box(x+i,y+h-7,4,7,bark);
        box(x+i,y+h-6,3,5,'#dc8750');
        box(x+i,y+h-7,3,1,'#ffcb87');
        box(x+i+1,y+h-4,1,1,ink);
      }
    }
    function leaf(x,y,flip) {
      stamp(x,y,[
        '...xxx...', '.xxllgxx.', 'xlslggmgx', 'xllglgmdx',
        'xggglmmdx', '.xmmgmdx.', '..xdddmx.', '...xxx.mx'
      ],leaves,flip);
    }
    function sunflower(x,y,base,flip) {
      box(x-1,y,3,base-y,leaves.d);
      box(x-1,y,1,base-y,leaves.l);
      leaf(x-8,y+7);
      leaf(x,y+10,true);
      if (base-y>21) leaf(x-9,y+15);
      stamp(x-7,y-7,[
        '......ooo......',
        '...oo.oyo.oo...',
        '..opyopyyoyyo..',
        '..oyppyyypyo...',
        '.ooyyvvvvvoyoo.',
        'opppvbbbbbvyypo',
        '.oyvbobbbvtvyo.',
        '.oyvbbbbvtvvyo.',
        'oppvvbbvttvyypo',
        '.oyyvttttvyyoo.',
        '..oyyvttvyyyo..',
        '.oyyyoyyyoyyyo.',
        '..oo.oyyyo.oo..',
        '......ooo......'
      ],petals,flip);
    }
    function tomatoVine(x,y,h,index) {
      box(x-1,y-h,3,h+1,bark);
      box(x,y-h+1,1,h-1,shine);
      box(x-2,y-h+11,5,2,leaves.d);
      for (let i=0;i<h-7;i+=4) {
        leaf(x-7+random(2),y-i-7);
        leaf(x-2+random(2),y-i-8,true);
      }
      const positions = index%2 ? [-6,0,-7,-1] : [-7,0,-6,1];
      for (const [j,ox] of positions.entries()) {
        const oy=y-h+j*6+4+((index+j)%2);
        if (done && (j+index)%3) continue;
        stamp(x+ox,oy,[
          '..g.g..', '.vlmgv.', 'voogorv', 'vyaoorr',
          'vaooorv', '.vrrrv.', '..vvv..'
        ],(j+index)%5 ? fruit : {...fruit, o:'#f25e1d',r:'#cf4327'});
      }
    }
    function pumpkin(x,y,flip) {
      stamp(x-9,y-16,[
        '..........xx......',
        '.........xlx......',
        '........xlgx......',
        '...vvvvvxmdvvvv...',
        '..vhoohhhhoohhhv..',
        '.vaayyaaayaaoaaov.',
        'vayyayayyyyayoaaov',
        'vayyaaayaaoaaoaaov',
        'vayaoayaaaaaooaaov',
        'vaaooaaaaaahohaaov',
        'vaaooaaaaaahhoaohv',
        'voohoaaaaaohhoohhv',
        '.vhhhoaaaoohhohhv.',
        '..vhhhoooohhrhhv..',
        '...vvhhhhrhrvvv...',
        '......vvvvvv......'
      ],{...fruit, o:'#f57618', h:'#c24318', a:'#ff9821', y:'#ffda56'},flip);
    }
    function lettuce(x,y,flip) {
      stamp(x-7,y-10,[
        '....xxx.xxx....',
        '..xxllgxslgxx..',
        '.xlsllgslllgmx.',
        '.xlgsglsglsgmx.',
        'xmsglmlllmgllgx',
        'xggmmlggmggsgmx',
        'xmlgmdmmgslgmdx',
        '.xmglsdmslgmdx.',
        '..xmmggggmmdx..',
        '...xddmmdddx...',
        '....xxxxxxx....'
      ],pale,flip);
    }
    function carrot(x,y,flip) {
      stamp(x-4,y-10,[
        '...xgx...', 'xgxglx.xg', 'xlgmgxlgx', '.xgmgmgx.',
        '..xdgmx..', '.xgmdgmx.', '.xxmgmxx.', '..vyaov..',
        '..yaahh..', '..oaohh..', '...ooh...'
      ],{...leaves,v:'#9c3d21',y:'#ffdf4f',a:'#ff9c26',o:'#ec6f26',h:'#c74a19'},flip);
    }
    function can(x,y) {
      shadow(x+4,y+10,18,6);
      stamp(x,y,[
        '..........xxxx.......',
        '.........xbppbx......',
        '........xbxxxxbx.....',
        '.xx.....xbx..xmx.....',
        'xbpx....xxxxxxxxxxx..',
        '.xbpx..xspbbbbbmxpmx.',
        '.xxbpx.xbbcccccmxxmx.',
        '...xbpxxcbbbbbbmx.mx.',
        '....xbpxcpbbcbbmxxmx.',
        '.....xbpcbcbcbcmxmx..',
        '......xccbcbcbcmxx...',
        '.......xcccccccmx....',
        '.......xmmmmmmmmx....',
        '........xxxxxxxx.....'
      ],{x:ink, b:'#71cde0', p:'#b5f7ea', c:'#3e87b0', m:'#2d4d7b', s:'#fff4d2'});
    }

    fence();
    for(let i=0;i<15;i++) grass(5+i*9,26+random(4));
    sunflower(14,9,30);
    sunflower(25,15,32,true);
    sunflower(113,10,32,true);
    sunflower(128,12,30);
    for(let x=104;x<137;x+=5) {
      grass(x-3,29+random(4));
      for(let j=0;j<3;j++) bloom(x-1+random(3),32-3*j-random(4),j%2 ? '#f7796d':'#fff3ac');
    }
    bed(26,26,74,19);
    for(let i=0;i<5;i++) tomatoVine(35+i*14,37,29+random(4),i);
    can(2,31);

    bed(8,52,60,25);
    for(let row=0;row<2;row++) {
      const cy=60+row*10;
      lettuce(19+row,cy,!row);
      if (!done || row===0) lettuce(34-row,cy+1,row);
      for(let i=0;i<3;i++) {
        if (done && (i+row)%2) continue;
        carrot(45+8*i,cy+(i%2),i%2);
      }
    }
    bed(75,49,61,24);
    for(let x=75;x<131;x+=8) {
      leaf(x,46+random(5),random(2));
      leaf(x+1,56+random(6),random(2));
    }
    for (const [i,crop] of [[89,55],[108,55],[125,57],[95,68],[117,68]].entries()) {
      if (!done || i===1 || i===3) pumpkin(...crop,i%2);
    }
    leaf(75,55,true);
    leaf(81,61);
    leaf(126,63,true);
    leaf(105,60);
    leaf(130,56);
    box(140,46,1,11,leaves.d);
    grass(137,53);
    for (let i=0;i<4;i++) bloom(140+i%2,49-i*2,i%2 ? '#c1affc' : '#896bcb');
    grass(1,72);
    flowerPatch(2,78);
    flowerPatch(63,80);
    flowerPatch(133,69);
    grass(118,72);
  }

  function layer(width,height,paint,animate) {
    const cache = [];
    return function(ctx,x,y,t,done) {
      const state=Number(!!done);
      ctx.save();
      ctx.translate(Math.round(x),Math.round(y));
      if (typeof OffscreenCanvas==='function') {
        if (!cache[state]) {
          const image = new OffscreenCanvas(width,height);
          paint(image.getContext('2d'),done);
          cache[state]=image;
        }
        ctx.drawImage(cache[state],0,0);
      } else {
        paint(ctx,done);
      }
      if (animate) animate(ctx,t);
      ctx.restore();
    };
  }
  window.Garden = {
    beds: layer(146,84,drawBeds)
  };
})();
