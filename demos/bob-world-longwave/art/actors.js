/* Each character is assembled from pixel stamps so its stance, gaze and
   gestures can move independently, even on a one-pixel grid. */
(function () {
  'use strict';

  const ink = {
    K:'#171e32', k:'#334260', o:'#24465b', t:'#197688', T:'#1db7bd',
    c:'#2ef6ee', C:'#bcffff', B:'#657fac', b:'#9abed5', i:'#dbe8ed',
    w:'#fffee9', W:'#ffffff', Y:'#ffe489', y:'#ffa249', R:'#ed6034',
    r:'#b3392c', f:'#72302a', D:'#452132', P:'#d97835', p:'#a54928',
    h:'#632f29', S:'#ffe7b6', s:'#ffb47a', u:'#d56f54', A:'#649ff0',
    a:'#4269b8', n:'#2a417e', l:'#a2d9f9', z:'#ffc767',
    v:'#382940', V:'#67435b', q:'#965365', L:'#ffd198', F:'#ec9a67',
    J:'#b95046', G:'#ffcc2d', g:'#ff9725', Z:'#fff582', m:'#346054',
    M:'#60914a', j:'#92bd49', H:'#d7e76a', U:'#ef7939', X:'#fff6a4'
  };

  function pixels(rows) {
    const runs = [];
    rows.trim().split(/\s+/).forEach((row, y) => {
      for (let x = 0; x < row.length;) {
        const color = row[x];
        let end = x + 1;
        while (row[end] === color) ++end;
        if (color !== '.') runs.push([ink[color], x, y, end-x]);
        x = end;
      }
    });
    return runs;
  }

  function pose(ctx, x, y, flip) {
    x = Math.round(x);
    y = Math.round(y);
    return (sprite, dx, dy, mirror = false) => {
      for (const [color, sx, sy, width] of sprite) {
        const u = mirror ? dx - sx - width + 1 : dx + sx;
        ctx.fillStyle = color;
        ctx.fillRect(x + (flip ? 1 - u - width : u), y + dy + sy, width, 1);
      }
    };
  }

  function shadow(ctx, x, y, r, high = false) {
    x = Math.round(x);
    y = Math.round(y);
    ctx.fillStyle = high ? '#12304c32' : '#13233b4d';
    ctx.fillRect(x - r + 2, y - 3, 2*r - 3, 1);
    ctx.fillRect(x - r, y - 2, 2*r + 1, 3);
    ctx.fillRect(x - r + 2, y + 1, 2*r - 3, 1);
    ctx.fillRect(x - r + 4, y - 1, 2*r - 7, 2);
  }

  const antenna = pixels('.KKK. KYCyK KyRRK .KrK. ..K.. .KkK.');
  const beacon = pixels('YwY Yyy');
  const boot = pixels('.KkK. .KBK. KbbBK KwiBK KktkK KKKKK');
  const mitt = pixels('.KKK. KwibK KwbBK .KtK. .KkK. KiwBK KbbBK .KKK.');
  const tool = pixels('.KKK.KKK KbibKwiK KBkKKbbK .KKK.KK.');
  const scarf = pixels('....KKKKKK ..KKyyYRRK .KyyRRKrrK KRrrKK.rrK KKK..KrKK.');
  const hips = pixels('KKKKKKKKK KBBBkBBBK .KKKKKKK.');
  const chest = pixels(`
    .KKKKKKKKK.
    KyyYYYyRRrK
    KrRRRRRrrfK
    .KwwiiibBK.
    .KwiKcKibK.
    .KbiKtKbbK.
    .KBbbbbbBK.
    .KkktttkkK.
    ..KKKKKKK..
  `);
  const back = pixels(`
    .KKKKKKKKK.
    KyyYYYYRrrK
    KrRRRRRrrfK
    .KbkkkkbBK.
    .KkwiiiBkK.
    .KkbkkbBkK.
    .KkbcTbBkK.
    .KkBBBBkkK.
    ..KKKKKKK..
  `);
  const face = pixels(`
    ....KKKKKKKKKKKKKKK....
    ...KwwWWWWWWWWwwwiiK...
    ..KwWWwwwwwwwwiiiibbK..
    .KwwiibbbbbbbbbbbbBbBK.
    .KwiBKKKKKKKKKKKKKBbiK.
    KbbiKkBooooooooooKKBbbK
    KTiKkkkkKoooooooKKKKbTK
    KctKkkKooooooKKKKKKKtTK
    KTtKKKooooKKKKKKKKKKttK
    KttKKooKKKKKKKKKKKKKtoK
    .KiBKKKKKKKKKKKKKKKBbK.
    .KibKooooooooottooKBbK.
    ..KibKKKKKKKKKKKKKBbK..
    ...KibbiiiiiiiibbbBK...
    ....KBBBBbbbbBBBBBK....
    .....KKKKKKKKKKKKK.....
  `);
  const profile = pixels(`
    ....KKKKKKKKKKKKKKK..
    ...KwWWwwwwwwwwwwiiK.
    ..KwWWwwwwwwiiiiibbBK
    .KwwwiiiibbbbbbbbbBbK
    .KwibbbbBKKKKKKKKKKbK
    .KiKKKKKkookkKooooKKK
    .KKiwwibKkkkooooKKKKK
    .KwbTTbBKkooooKKKKKKK
    .KiTcTtBKoooKKKKKKKKK
    .KbTTttBKoKKKKKKKKKKK
    .KkBttBkKKKKKKKKKKKKK
    .KbKKKKbBKooottttooKK
    ..KbiiibbBKKKKKKKKKbK
    ...KbbiiiiiiiiibbbbK.
    ....KBBBBbbbbBBBBBK..
    .....KKKKKKKKKKKKK...
  `);
  const rear = pixels(`
    ....KKKKKKKKKKKKKKK....
    ...KwwWWWWWWWWwwwwwK...
    ..KwWWwwwwwwwwiiiibbK..
    .KwwwwwwwwwwwwiiiiibbK.
    .KwiibiiiiiiiiiiiiiibK.
    KbbiibiiiiiiiiiiibbbibK
    KTiibbiiiiiiiiiiibbbbTK
    KctibBbbbbbbbbbbbBBbtTK
    KTtbbBkkkkkkkkkkkBBbttK
    KttbbBbkkkkkkkkkbBBbtoK
    .KibbBbbbbbbbbbbbBBbBK.
    .KibbbbbbktttkbbbbbBBK.
    ..KbBbbbbkTcTkbbbbBBK..
    ...KbbbbbbbbbbbbbbBK...
    ....KBBkkkkkkkkkBBK....
    .....KKKKKKKKKKKKK.....
  `);
  const eye = pixels('CC cc cc TT');
  const smile = pixels('.cc. c..c');
  const closed = pixels('cc');
  function eyes(p, t, y, left, right, act) {
    const blink = t % 4.1 < 0.125;
    const sprite = act ? smile : blink ? closed : eye;
    y += act ? 1 : blink ? 2 : 0;
    p(sprite, left - (act ? 1 : 0), y);
    p(sprite, right - (act ? 1 : 0), y);
  }
  function bob(ctx, x, y, t, dir, walk, act) {
    const p = pose(ctx, x, y, dir === 'left');
    const side = dir === 'left' || dir === 'right';
    const up = dir === 'up';
    const stride = walk ? Math.sin(t * 15) : 0;
    const lift = Math.round(2 * stride);
    const reach = act ? Math.round(Math.sin(t * 20)) : 0;
    const dy = walk ? (Math.abs(lift) === 2 ? -1 : 0) : (Math.sin(t*3) > 0.35 ? -1 : 0);
    shadow(ctx, x, y, 10);
    p(hips, -4, -7);
    p(boot, side ? -4 + lift*2 : -6, -5 - Math.max(lift, 0));
    p(boot, side ? -1 - lift*2 : 2, -5 + Math.min(lift, 0));
    if (side && act) p(tool, 5, -12 + dy);
    if (!up) p(scarf, -14, -14 + dy + (stride < 0 ? 1 : 0));
    p(up ? back : chest, side ? -4 : -5, -14 + dy);
    if (up) p(scarf, -14, -13 + dy);
    if (side) {
      p(mitt, -4 - lift, -13 + dy + (act ? reach - 2 : 0));
    } else {
      p(mitt, act ? -10 : -9, -13 + dy + lift - (act ? 2 + reach : 0));
      p(mitt, act ? 10 : 9, -13 + dy - lift - (act ? 2 - reach : 0), true);
    }
    const h = dy - 30;
    const antX = (up ? 3 : -7) - (stride > 0.5 ? 1 : 0);
    p(antenna, antX, h - 5);
    if (t % (act ? 0.28 : 2.8) < 0.14) p(beacon, antX + 1, h - 4);
    p(side ? profile : up ? rear : face, side ? -10 : -11, h);
    if (!up) eyes(p, t, h+7, side ? 1 : -4, side ? 7 : 3, act);
  }

  // Erik
  const beard = pixels(`
    ........KKK..KKK.....
    .....KKKPpPKKppK.....
    ...KKPyzyPpPPPpKK....
    ..KPyPyPPPPPppPPPK...
    .KPzyPPPpppppPpPppK..
    .KyyPPpppPpPppppppK..
    KPyPppphhhpPhhphpKhK.
    .KppphhuuuhhusuhShhK.
    .KphpuSSSSSSSSSsuhpK.
    .KhhuShhhSSSSShhsshK.
    .KphsSSSSSSSSSSSsshK.
    KsshsSSSSSSSSSSSsshSK
    KsupsSSSSSSSSSSSsspsK
    .KshusuuSSsssSuussphK
    ..KhpsssppppppssuphK.
    ...KppppwSSwphppphK..
    ...KppPpppppppphphK..
    ....KphppPpppphhhK...
    .....KKhhhhhhhhKK....
    .......KKKKKKKK......
  `);
  const erikSide = pixels(`
    ..........KKKK.KKK..
    ......KKKKPPyPKPpK..
    ....KKPyyPppPppppKK.
    ...KPyPyPPyPPppPpppK
    ..KPPPzyyPPppppppppK
    .KPPyyPPpppppphhpphK
    .KpPyPpphhhhhhuuhhK.
    KppPPphphhhuSSSSssK.
    KpppphhphhsSSSSSSsK.
    .KhphhhphhuShhhShhK.
    .KhhhsusphsSSSSSSsK.
    .KhphsSshhsSSSSSSssK
    .KphpusuhpsSSSSSSusK
    .KhphhspppsuuuSssuK.
    ..KhhphpPpssssppppK.
    ...KhhphpPpppphwwpK.
    .....KhpppPpppppppK.
    ......KhphppppphhK..
    .......KhhhhhhhhK...
    ........KKKKKKKK....
  `);
  const erikBack = pixels(`
    ....KKK..KKK.........
    ....KppKKPyyKKKK.....
    ...KKPyzyPyPPpppKK...
    ..KPyPyPPPyyPPpPPpK..
    .KPzyPPPPPPppppPppK..
    .KyyPPPPppPpppppppK..
    KPyPppppppppphpppKpK.
    .KppppppppppppphphhK.
    .KpppPPpphhhpphhpphK.
    .KhhpPhphppphhphhhhK.
    .KphppphphhhphhphphK.
    KsshhhppphhhppphhhhSK
    KsuphhphhhhhhhhhhhpsK
    .KshpphphhhphphhphphK
    ..KhhphhhhpphhhhhhhK.
    ...KhhhphhhhhhhhhpK..
    ...KhKhhhKhhhpKhhK...
    ....K.KuuuuuuhhKK....
    ......KuuuuuuuK......
  `);
  const bib = pixels(`
    .KKKssssKKK.
    KpAaSSssAanK
    KRAayRRRAarK
    KrlArRrrAarK
    fRYAAAAAzarf
    fpaAlllAaaff
    KnaAaaaAaanK
    KaAaAAAaaanK
    KnffYzzffanK
    KanKKKKKKanK
  `);
  const plain = pixels(`
    .KKKususKKK.
    KrAarrrraaRK
    KypAaRRaaPrK
    KrRRaaaarrRK
    fRrPAaaarRrf
    fprAAAAaarff
    KnlAAaaAaanK
    KaAaaaaaaanK
    KnffDDDffanK
    KanKKKKKKanK
  `);
  const sleeve = pixels(`
    .KKK.
    KyRRK
    KRrrK
    KrrfK
    KRRrK
    KSSsK
    .KsK.
    KSssK
    KsuK.
    .KK..
  `);
  const shoe = pixels(`
    KAAanK
    KaaanK
    KnaanK
    KllAaK
    KhhhDK
    KPppDK
    KpphhK
    KKKKKK
  `);
  const iris = pixels('KK bK KK');
  const wink = pixels('KK');
  function erik(ctx, x, y, t, dir, walk) {
    const p = pose(ctx, x, y, dir === 'left');
    const side = dir === 'left' || dir === 'right';
    const up = dir === 'up';
    const step = walk ? Math.round(2*Math.sin(t * 11)) : 0;
    const dy = walk ? (Math.abs(step)===2 ? -1 : 0) : (Math.sin(t*2.7 + 1) > 0.3 ? -1 : 0);
    shadow(ctx, x, y, 10);
    p(shoe, side ? -5 + step*2 : -6, -7 - Math.max(step, 0));
    p(shoe, side ? 0 - step*2 : 5, -7 + Math.min(step, 0), !side);
    p(up ? plain : bib, -6, -16 + dy);
    if (side) {
      p(sleeve, -4 - step, -15 + dy);
    } else {
      p(sleeve, -10, -16 + dy - step);
      p(sleeve, 9, -16 + dy + step, true);
    }
    const h = dy - 34;
    p(side ? erikSide : up ? erikBack : beard, -10, h);
    if (up) return;
    const blink = (t + 0.68) % 3.38 < 0.12;
    const glance = !walk && t % 7 > 6 ? -1 : 0;
    p(blink ? wink : iris, (side ? 2 : -4) + glance, h + (blink ? 12 : 10));
    p(blink ? wink : iris, (side ? 6 : 3) + glance, h + (blink ? 12 : 10));
  }

  // Marmalade
  const tabby = pixels(`
    .KK.......KK.
    .KzK.....KyK.
    .KuyKKKKKyuK.
    .KyyzPyPyyyK.
    KzzzzzyyyyypK
    KzzzzzyyyyypK
    KPSzzYwYyyPpK
    KyywwDuuwwypK
    .KwwwhwhwwsK.
    ..KKSSSSsKK..
  `);
  const tabbySide = pixels(`
    .KK.....KK.
    .KyK...KyK.
    .KsuKKKyyK.
    .KyyzzPyyK.
    KyyyyzzyyyK
    KPyPyyzyyyK
    KPyPyyYwwDK
    .KPyYwwhwK.
    ..KKSSssK..
  `);
  const tabbyBack = pixels(`
    .KK.......KK.
    .KzK.....KyK.
    .KzyKKKKKypK.
    .KyyzPyPyyPK.
    KzzzzPyPyyyPK
    KPyyzzzyyPyPK
    KyyPyyyyPyypK
    KPyyyyyyyyppK
    .KppPPPPpppK.
    ..KKpppppKK..
  `);
  const coat = pixels('..KKKKKKK.. .KzzyyPyyK. KzyPyPyPyPK KyyPyyyyyPK KPyYyYYYySK .KKSSSSSKK.');
  const rump = pixels('.KKKKKK. KzyPyyPK KyPPPypK KPyyyPpK KPyPyppK .KppppK.');
  const tummy = pixels('.KKKKKK. KyyYYSyK KpYwwSpK KKYSsSpK KPSSsPyK KySwwyyK KwwKSwSK .KK.KKK.');
  const paw = pixels('KpK KyK KwK KKK');
  const catEye = pixels('K K');
  const tip = [
    pixels('.KK. KwwK KSyK .KPK .KyK .KPK .KyK .KpK .KK.'),
    pixels('.KKK. KwwyK .KYPK ..KyK ..KPK ..KyK ..KpK ..KK.'),
    pixels('.KKK.. KwwyK. .KYyPK ...KyK ...KPK ...KyK ...KpK ...KK.')
  ];
  function cat(ctx, x, y, t, dir, walk) {
    const p = pose(ctx, x, y, dir === 'left');
    const side = dir === 'right' || dir === 'left';
    const up = dir === 'up';
    const stride = walk ? Math.round(Math.sin(t * 18)) : 0;
    const dy = walk ? -Math.abs(stride) : (Math.sin(t*3) > 0.6 ? 0 : -1);
    const flick = Math.round(Math.sin(t*3.1)) + 1;
    shadow(ctx, x, y, 7);
    if (side) {
      p(tip[flick], -9-flick, -12 + dy);
      p(paw, -6 + 2*stride, -4 + stride);
      p(paw, 1 + 2*stride, -4 + stride);
      p(coat, -7, -8 + dy);
      p(paw, -7 - 2*stride, -3 - Math.max(0, stride));
      p(paw, 3 - 2*stride, -3 + Math.min(0, stride));
    } else {
      if (!up) p(tip[flick], -7-flick, -9);
      p(up ? rump : tummy, -4, -7 + dy);
      if (walk || up) {
        p(paw, -4, -3 - Math.max(0, stride));
        p(paw, 1, -3 + Math.min(0, stride));
      }
    }
    const h = dy - (side ? 12 : 14);
    p(side ? tabbySide : up ? tabbyBack : tabby, side ? 0 : -6, h);
    if (up) {
      p(tip[flick], -1-flick, -11 + dy);
    } else {
      const blink = (t + 0.34) % 4.92 < 0.18;
      p(blink ? wink : catEye, side ? 6 : -3, h + (blink ? 6 : 5));
      if (!side) p(blink ? wink : catEye, 3, h + (blink ? 6 : 5));
    }
  }

  // Quadruped
  const dogEar = pixels(`
    .KK.....
    KwiK....
    KwbiK...
    KwTbiK..
    KiTtbBK.
    KiTttbBK
    KbtttbbK
    KbBbBBK.
    .KKKKK..
  `);
  const dogHead = pixels(`
    ...KKKKKKKKKKKKK...
    ..KwwWWwwwwwwwbiK..
    .KwwibbbbbbbbbbbBK.
    .KwBKKKKKKKKKKKBiK.
    KibKkBkoooooooKKbbK
    KTKoookooKKKKKKKKTK
    KTKooooKKKKKKKKKKtK
    KtKooKKKKKKKKKKKKtK
    KbKKKKKKKKKKKKKKKBK
    .KbKoooiKKKbiooKBK.
    ..KibbiwwKiiiibBK..
    ...KbbbiKKKibbbK...
    ....KKKKKKKKKKK....
  `);
  const dogSide = pixels(`
    ....KKKKKKKKK.....
    ...KwwWWwwwwwK....
    ..KwwwiibbbbbBK...
    .KiibbBKKKKKKKKK..
    .KKKKKkoookoooKK..
    KwiiiBKoooKKKKKK..
    KitTTBKooKKKKKKK..
    KbtTtBKKKKKKKKKKKK
    .KttBKKKKKKKKKKKKK
    .KkkKiBoooiwwwwiBK
    ..KibbiiiiiiibbbK.
    ...KBBBBBBBBBBKK..
    ....KKKKKKKKKK....
  `);
  const dogRear = pixels(`
    ...KKKKKKKKKKKKK...
    ..KwwWWwwwwwwwbiK..
    .KwwwwwwiiiiiiibBK.
    .KwibbbbbbbbbbbbiK.
    KibbBiiiiiiiiibBibK
    KTbbBikkkkkkkbbBbTK
    KTibBibbbbbbbbbBbtK
    KtbbBibkkkkkbbbBbtK
    KbbbBibbbbbbbbbBbBK
    .KbbBbbbbbbbbbbBBK.
    ..KBBbbbbbbbbbBBK..
    ...KBBBBBBBBBBBK...
    ....KKKKKKKKKKK....
  `);
  const tail = [
    pixels('...KK. ..KwiK ..KibK ..KBBK ..KkkK ..KtbK ..KbbK ...KkK ...KKK'),
    pixels('.KK... KwwK.. KibK.. .KibK. .KkkK. ..KtbK ..KbbK ...KkK ...KKK'),
    pixels('KK..... KwiK... KwibK.. .KibK.. ..KkkK. ...KtbK ...KbbK ....KkK ....KKK')
  ];
  const chassis = pixels(`
    ...KKKKKKKKKKKK..
    .KKwwWWwwwwiibbKK
    KiwibbbbbbbbbbbbK
    KbbKKKKKKttttbbbK
    KbKTbKccKkkkkbkBK
    KBKttKKKKBBBBBBBK
    .KkBBbbbbbbBBBKK.
    ..KKKKKKKKKKKK...
  `);
  const haunches = pixels(`
    .KKKKKKKKKKKKKKK.
    KwiibbbbbbbbbbbbK
    KbKKbbkkkkkbbKKbK
    KBKKBTcbbbccBKKbK
    KKKKkBBBBBBBkKKKK
    ....KKKKKKKKK....
  `);
  const collar = pixels('KyyYYYYyRRRK KrRRRRRRrrrK .KKKKKKKKKK.');
  const leg = pixels('KiiK KibK KkBK .KtK KwbK KbBK KKKK');
  const foot = pixels('KbbK KkbK KkkK .KBK KBBK KKKK');
  const tag = pixels('KzK KrK .K.');
  const tongue = pixels('KuuK KRrK .KK.');
  function dog(ctx, x, y, t, dir, walk, act) {
    const p = pose(ctx, x, y, dir === 'left');
    const side = dir === 'left' || dir === 'right';
    const up = dir === 'up';
    const stride = walk ? Math.round(2*Math.sin(t*18)) : 0;
    const dy = walk ? (Math.abs(stride) === 2 ? -1 : 0) : (Math.sin(t*3) > 0.35 ? -1 : 0);
    const wag = Math.round(Math.sin(t * (act ? 24 : 10))) + 1;
    const h = dy - (side ? 21 : 22) + (act ? 1 : 0);
    const hx = side ? 7 : 0;
    shadow(ctx, x, y, side ? 13 : 10);
    if (!up) p(tail[wag], (side ? -15 : -12) - (wag===2 ? 1 : 0), dy - (side ? 17 : 14));
    p(foot, side ? -7-stride : -8, -6 + Math.min(stride, 0));
    p(foot, side ? 3+stride : 5, -6 - Math.max(stride, 0));
    if (side) p(chassis, -11, dy - 12);
    else p(haunches, -8, dy-9);
    p(leg, side ? -10+stride : -6, -6 - Math.max(stride, 0));
    p(leg, side ? 3-stride : 3, -6 + Math.min(stride, 0));
    p(collar, hx-6, h+12);
    if (!up) p(tag, hx-1, h+14);
    p(dogEar, hx+(side ? 0 : 9), h-5+(stride > 0 ? 1 : 0), true);
    p(dogEar, hx-(side ? 8 : 9), h-5-(stride < 0 ? 1 : 0));
    p(side ? dogSide : up ? dogRear : dogHead, hx-9, h);
    if (up) {
      p(tail[wag], -5, dy-12);
    } else {
      eyes(p, t, h+5, hx+(side ? -2 : -5), hx+(side ? 3 : 4), act);
      if (act || walk || t % 6 > 4) p(tongue, hx + (side ? 3 : -2), h+11);
    }
  }

  // Quadcopter. The far pair of props are staggered in depth, so the
  // silhouette reads as four motors from all four directions.
  const motor = pixels(`
    ..KKK..
    .KkYkK.
    KwiwibK
    KbbbibK
    .KRRrK.
    .KKKKK.
  `);
  const outriggers = pixels(`
    ...KKK...................KKK...
    ...KbbK.................KbbK...
    ....KbbK...............KbbK....
    .....KkkK.............KkkK.....
    ......KkkK...........KkkK......
    .......KKKK.........KKKK.......
    .....KKKKKKKKKKKKKKKKKKKKK.....
    ...KKiibbbbbbbbbbbbbbbbbiikk...
    ..KibBBBBBBBBBBBBBBBBBBBBBbBK..
    ..KKKKKKKKKKKKKKKKKKKKKKKKKKK..
  `);
  const blades = [
    pixels('TbbkKKKKkbbT'),
    pixels('......KKbT. ...KKK..... TbkK.......'),
    pixels('.TbkK...... ....KKK.... ......KKbT.'),
    pixels('TbkkKKKKkkbT')
  ];
  const pod = pixels(`
    ....KKKKKKKKKKK....
    ..KKwwWWwwwwiibKK..
    .KwwwiiiiyRRiiibbK.
    KwwbbbbbbRRrbbbbbbK
    KiBKKKKKKKKKKKKKBbK
    KbKkBooooooKKKKKKbK
    KtKkkooooKKKKKKKKtK
    KTKooooKKKKKKKKKKTK
    KbKooKKKKKKKKKKKKbK
    .KBKooooooottooKBK.
    ..KbKKKKKKKKKKKbK..
    ...KbbiiiYYRibbK...
    ....KKkkkkkkkKK....
    ...KkK.KcTcK.KkK...
    ..KKKKK.KKK.KKKKK..
  `);
  const podSide = pixels(`
    ...KKKKKKKKKKKK....
    ..KwwwWWwwwibbbKK..
    .KwwiiiiiiiyRRibbK.
    KiwbbbbbbbbRRrbbbbK
    KiBKKKKKBKKKKKKKBbK
    KbKbbbbbKooooKKKKbK
    KtKtctctKooKKKKKKtK
    KTKBBBBBKooKKKKKKTK
    KbBKKKKKKKKKKKKKKbK
    .KBBBBbiBKoottokBK.
    ..KibbbiibKKKKKbK..
    ...KbbiiiiiYRbbK...
    ....KKkkkkkkkKK....
    ...KkK.....KcTcK...
    ..KKKKK.....KKK....
  `);
  const podRear = pixels(`
    ....KKKKKKKKKKK....
    ..KKwwWWwwwwiibKK..
    .KwwwiiiiyRRiiibbK.
    KwwbbbbbbRRrbbbbbbK
    KiBKKKKKKKKKKKKKBbK
    KbKbkbkbkbkbkbkbKbK
    KtKKKKKKKKKKKKKKKtK
    KTKbkbkbkbkbkbkbKTK
    KbKKKKKKKKKKKKKKKbK
    .KBBBBkBYyyRBkBBBK.
    ..KibbkBRrrrBkbbK..
    ...KbbkkkkkkkbbK...
    ....KKkkkkkkkKK....
    ...KkK.KcTcK.KkK...
    ..KKKKK.KKK.KKKKK..
  `);
  function rotor(p, x, y, t) {
    const spin = Math.floor(t * 19) % 4;
    p(motor, x-3, y);
    p(blades[spin], x-5, y - (spin===1 || spin===2 ? 1 : 0));
  }
  function drone(ctx, x, y, t, dir, walk, act) {
    const p = pose(ctx, x, y, dir === 'left');
    const side = dir === 'left' || dir === 'right';
    const up = dir === 'up';
    const hover = Math.round(Math.sin(t * 3.8)*1.5);
    const h = -29 + hover - (walk ? 2 : 0) + (act ? 4 : 0);
    shadow(ctx, x, y, 10 + Math.sign(hover), true);
    p(outriggers, -15, h-2);
    for (const sign of [-1,1]) {
      rotor(p, sign*11, h - 6, t + (sign===1 ? 0.06 : 0));
      rotor(p, sign*14, h + 4, t + (sign===1 ? 0 : 0.06));
    }
    p(up ? podRear : side ? podSide : pod, -9, h);
    if (!up) eyes(p, t, h+5, side ? 0 : -5, side ? 5 : 4, act);
  }

  // Mira keeps one ear on the airwaves. Her radio and earcup LEDs answer
  // each other when she lifts her hand to listen.
  const headset = pixels(`
    .......KKKKKKKKK.......
    .....KKbbiiibbBkKK.....
    ....KbKKKKKKKKKKkBK....
    ...KkKVVVvvVVVvvKKkK...
    ..KvVqVVvVqVVVvvvKKvK..
    .KvVVVvvVvVVvvvVvKKvvK.
    .KvvVvvvVvvvVvvvVKKVvK.
    KkKvvvVvuvvvuvvvKKKKvvK
    KbKvvuuFsuuFFuuvKbbiKvK
    KtKvuLLLLLLLLFLKbikkbKK
    KTKuhhhLLLLhhhFKbkttBkK
    KtKLLLLLLLLLLLFKbtTTtkK
    KKvLLLLLLLLLLLFKBkttoKK
    KvKLLLLLsLLLLFFKKkookKK
    KvKuJJLLFLLJJFKvKKKKvvK
    .KvfLLhLLhLLFuKvvKvvvKK
    .KKvFsLhhLLFuKvKKvVvvK.
    ..KvvKFFFFFuKvvvKvVKK..
    ...KKuKuuuKKvvvvKKK....
    ....KKKKKKKKKKKK.......
  `);
  const curls = pixels(`
    .KKK...
    KVqVK..
    KVVvK..
    .KvVVK.
    KvVqvK.
    KvvvKK.
    .KvvvKK
    ..KVvVK
    ..KVvKK
    ...KKK.
  `);
  const microphone = pixels('.......K. ......K.. .KKKKK... KkbBkK... .KKKK....');
  const raincoat = pixels(`
    ..KKKKKKKKKKKK..
    .KZGKKFFFFKKYGK.
    KZwZGKTccTKGggPK
    KZGggKTtttKgggPK
    .KGgggKttKggPpK.
    .KZGGggKKggGGgK.
    .KGGgGzKGGGGGgK.
    .KGGGzzKGGGGGgK.
    .KZGZGGKGGGGggK.
    .KGgpGGKGGppPgK.
    KGgKGGzKGGGGgPgK
    KZZZZZZKZZZZZZgK
    KgGGGggKGGgggPPK
    KKpppppKppppppKK
    ..KKKKKKKKKKKK..
  `);
  const rainBoot = pixels('KaaaK. KnaaK. KknnK. KGGgK. KtkBK. KkBKkK KKKKKK');
  const radioArm = pixels(`
    .KK.KKK.
    .K.KwGGK
    .K.KZGgK
    KKKKKGgK
    KbBkKggK
    KktkKZZK
    KkkkKggK
    KuFFKKK.
    KLLFuK..
    .KKKK...
  `);
  const rainSleeve = pixels('.KKK. KZGgK KGGgK KGGgK KgggK KZZYK KGGgK .KpK. KLFuK KFuK. .KK..');
  const listen = pixels('.KKKK. KLLFFK KLFuJK .KuJK. KZZYYK KwZGgK KZGggK .KGgPK ..KKK.');
  const radioLamp = pixels('c');
  function mira(ctx, x, y, t) {
    const p = pose(ctx, x, y, false);
    const listening = t % 7.3 > 5.6;
    const dy = Math.sin(t*2.35) > 0.3 ? -1 : 0;
    const top = dy - 35;
    const blink = (t + 0.6) % 4.1 < 0.125;
    shadow(ctx, x, y, 10);
    p(rainBoot, 0, -6);
    p(rainBoot, -1, -6, true);
    p(raincoat, -8, dy-19);
    p(radioArm, -11, dy-16);
    if (!listening) p(rainSleeve, 6, dy-17);
    p(curls, 7, top + 12);
    p(headset, -11, top);
    p(blink ? wink : iris, -7, top + (blink ? 13 : 11));
    p(blink ? wink : iris, 0, top + (blink ? 13 : 11));
    p(microphone, -1, top+13);
    if (listening) p(listen, 6, dy-22);
    if (listening && Math.sin(t*16)>0) {
      p(radioLamp, -9, dy-11);
      p(radioLamp, 7, top+11);
    }
  }

  const track = pixels(`
    .KKKKK.
    KkBBBkK
    KkKkkkK
    KkBBBkK
    KkKookK
    KkkkkkK
    KkKookK
    .KKKKK.
  `);
  const echoHull = pixels(`
    .KKKKKKKKKKKKKKKKKKK.
    KkkbbKKkkkkkkkkKkBbBK
    KBkkKpPPppppppppKkkkK
    KkkKygUUUURRRRRrpKkkK
    KbkKUKKKKKKppppPpKkBK
    KkkKrKkBkkKpBKpppKkkK
    .KKKpKkkkkKppKppfKKK.
    ...KphhhhhhKKKhhfK...
    ....KKKKKKKKKKKKK....
  `);
  const tin = pixels(`
    ......KKKKKKKKKKKK......
    ....KKyzZZZZzggUUUKK....
    ...KzgGGgyygUUUUUUUpK...
    ..KzgUUUUUURRrRrRRRppK..
    .KgUUYzKKKKKKKKKKKUrpK..
    KbKUUUKkBkkkooooooKppKK.
    KkKgrKkBkkkooooooKKKpKBK
    KBKyUKkkooooooKKKKKKpKkK
    KkKUUkooooooKKKKKKKKpKkK
    KkKURKoooKKKKKKKKKKKpKBK
    KkKURKoKKKKKKKKKKKKKpKkK
    .KpRpKooKKKKKKKKKKKKpKK.
    .KUrpPKoKKKKKKKKKKKpfK..
    .KppRpPKKKKKKKKKKKpKfK..
    ..KpfrrRRppppprrrfppK...
    ...KffpfffhhhfhhfffK....
    ....KKKKKKKKKKKKKKK.....
  `);
  const aerial = pixels('......KKK .....KiBK ..KK.KKK. .KBiKK... .KKbK.... ..KBK.... .KKKKK... KpPPprK..');
  const sprig = pixels('........KK. ..KKK..KjHK .KHjjKKjMMK ..KjjmMjMK. ...KKmMKK.. ......mK...');
  const ivy = pixels('....KmmjMK. ..KmjHjKK.. .KHjmKKmK.. KjjmK..mK.. KmmK...KmmK .KmK...KjMK ..mK...KMK. .KmmK...K.. KjmMK...... KjMK....... KMK........ .K.........');
  const lens = pixels('..YYY.. .YXGGY. YwwKKGY YGKKKGY ygKKKgy .ygggy. ..UUU..');
  const closedLens = pixels('gYYYYYg');
  const seed = pixels('..KjK. KmHMK. KMmK.. .mKK..');
  function echo(ctx, x, y, t) {
    const p = pose(ctx, x, y, false);
    const glance = Math.round(Math.sin(t * 0.94) * 2);
    const blink = t % 6.8 > 6.6;
    shadow(ctx, x, y, 13);
    p(track, -11, -7);
    p(track, 5, -7);
    p(echoHull, -10, -11);
    p(aerial, 3, -33);
    p(sprig, -13 + (Math.sin(t*2)>0.7 ? 1 : 0), -32);
    p(tin, -12, -26);
    p(ivy, -13, -26);
    p(seed, 6, -4);
    p(blink ? closedLens : lens, glance-3, blink ? -17 : -20);
  }

  // Dedicated 32 x 32 portraits, sharing each actor's in-world palette.
  const bobIcon = pixels(`
    .......KKKKKKKKKKKKKKKKKKK.....
    .....KKiiwwwwwwwwwwwwwwwibKK...
    ....KwWWWWWWWWWWWWwwwwwwwibK...
    ...KwWWwwwwwwwwwwwwwwwwiiiibK..
    ..KwwWwwwwwwiiiiiiiiiiiibbbbBK.
    ..KwwwwiiiibbbbBBBBBBBBBBBBbbK.
    ..KwwwiibbBBBBKKKKKKKKKKKKKBbK.
    .KKiibbbBKKKKKooookooooKKKKKKbK
    KkbBBBBBKkBBkkkkooooooooooKKKbK
    KbbiwwibKkBkkkooooooooKKKKKKKbK
    KiwwiiibKBkkkoooooooKKKKKKKKKbK
    KwiTTTibKkkooooooKKKKKKKKKKKKbK
    KiTccTtbKkooooKKKKKKKKKKKKKKKbK
    KbTTtttBKoooKKKKKKKKKKKKKKKKKbK
    KBttttobKoKKKKKKKKKKKKKKKKKKKbK
    .KBtooBBKKKKKKKKKKKKKKKKKKKKKBK
    .KkBBBBbBKooooooooottttttttoKBK
    ..KkkkkbBKKKKKKKKKKKKKKKKKKKBBK
    ...KBBbbbBbbbbbbiiiiiibbbbbbbK.
    ....KBbiiiiiiiiiwwwwiiiibbbbK..
    .....KkBBBBBbbbbbbbbbbbbBBKK...
    ......KKKKKKkBBBBBBBBkkKKK.....
  `);
  const bust = pixels(`
    ....KKKKKKKKKKKKKKKK.....
    ...KyyyyYYzzzyyyRRrrKK...
    ..KyYYYYYYYYyyyRRRrrrrK..
    ..KyRRRRRyyyyyRRrrrrrfK..
    .KKrRRRRRRRRrrrrrfffffKK.
    KwiKKrrrfffffffKKKKKKKibK
    KibbbKKKKKKKKKKiiiiiiibbK
  `);
  const erikIcon = pixels(`
    ...........KKKK....KKK.......
    ........KKKPPpKKKKKPPK.......
    ......KKPPPPPyyPPPPppK.......
    ....KKPPyzyPyPPyyPPpppKKK....
    ...KPPyyyPPypPPPppPPPPPppK...
    ..KPyzyPpPPPpppppPpppPPpppK..
    ..KyyPPpppPPpphppppphpppphK..
    .KPPPppppphhppphhhppphhhphK..
    .KpppphhhpphhuuushphhuhhhhK..
    KpppphhpphhuuSSSSsuuSssushK..
    KpphhphhhuuSSSSSSSSSSSSSsphK.
    .KhhppphusSSSSSSSSSSSSSSsshK.
    .KhhppphsSSShhhhSSSShhhhsuKK.
    .KhphpphsSShhhhSSSSSShhhssSK.
    KhuuShphssSSSSSSSSSSSSSSSsSK.
    KssuuhphssSSSSSSSSSSSSSSSsSK.
    KsuuupphssSSSSSSSSSSSSSSSsSK.
    .KssusPhsuusssSSSsssuusssuuK.
    ..KuupPpssuuusSSssusssuuuupK.
    ...KhhppPpsssuupPPpppuuspphK.
    ....KhhppPPppppphhhhppppphK..
    .....KhppPpppppwSSwwppppphK..
    .....KhhpppppPPphhhpphphhK...
    ......KhphppphpppppppphhpK...
    ......KuhhhppppppppphhhhK....
    .....KKsuhhhhhhhhhhhhhhK.....
    ....KARRsuuuhhhhhhhhuuRKK....
    ...KRAAAySssuuuuuusssayrRK...
    ..KPyRAAAySSsssssSSsaaRyrpK..
    .KRRPRRAAAyYKRRrKKRaaRPrrrpK.
    KyRRRpRAzAARRKRRKRazArrrppprK
    KrrpRRRAAAARrRKKrrAAArRpprrrK
  `);
  const dogIcon = pixels(`
    ....KK...................KK..
    ...KiwK.................KiK..
    ...KwwiK...............KiwK..
    ..KwiwwiK.............KiwibK.
    ..KwiTiibK...........KibTibK.
    ..KiTTTibBK.........KibTtibK.
    .KwiTcTTibBKKKKKKKKKibTttibK.
    .KbiTTTTKwwwwwwwwwwiiibbtibK.
    .KbbTtKKwWWWWwwwwwwwwiibbibK.
    .KbbtKwwWWwwwwwwwiiiiiiibbBK.
    .KbBKwwwwibbbbbbbbbbbbbbbbBK.
    .KBiwiibBKKKKKKKKKKKKKKKKbbK.
    .KibbbBKkkBBkkkooooookkkKKbK.
    KTibbBKKkBkkkkoooooooooKKKbTK
    KcTTiBKkBkkkooooooKKKKKKKKbTK
    KTTttBKkkoooooKKKKKKKKKKKKbtK
    KttttBKooooKKKKKKKKKKKKKKKbtK
    KbbttBKoKKKKKKKKKKKKKKKKKKbbK
    .KbbBBKKKKKKKKKKKKKKKKKKKKBK.
    .KBbbBKoootttoobiiibottttoBK.
    ..KbbbBKKoottbiKKKKKbbttKKbK.
    ...KbbbBBKKKwwwkKKkwwwKKbbK..
    ....KbbbbiwwwwwiKKiwwwibbK...
    .....KBbbbiiiiibbkbiibbbK....
    ......KkBBBbbbKKuuKKBBBkK....
    ......KKKKKKKKKiuuKKKKKK.....
    .....KRyYYYyyRKuRRKrRRrrK....
    .....KRyyyyyyyRKrrKRRrrrK....
    .....KRRRRRRRRRRKKRrrrffK....
    ....KKKKKKKKKYYzYyKKKKKKK....
    ...KwwiibbkKKYYzyyKkbiibbK...
    ..KiibbbbkbbKKzzyKKkkbbbbbK..
  `);
  const catIcon = pixels(`
    .....KKK.............KKK.....
    ....KzzyK...........KyyK.....
    ....KyYzyK.........KyyzK.....
    ...KyYuszPK.......KPssyyK....
    ...KzSSusyzK.KKKKKyyusszK....
    ...KzSuusyyKzzzyyyyysusPK....
    ..KyzsuuzyYyPPyyPPyzyuuyK....
    ..KzyyyzzYzzPPzyPPyyyPPyK....
    ..KzyzzzYYzzPPzyPPyyyPPPpK...
    .KzyyzzzYYzzzzzyyyyyyPPPPyK..
    .KzPyyzzyyyzzzzzzzyyzzzyPyK..
    .KzPPyyPppPyzYzzyyyPPpPyyyK..
    .KyPPyyyyyzzYYYzyyyyyyyyPyK..
    .KzzzzzzzzzzYYYYzyyzzzzzyyK..
    KzzzzzzzzzzYwwwwwYzzzzyzyyyK.
    KyyzzzzzzYwwwwwwwwYYzzzzzPPK.
    KPPyyzzzywwwwwSsswSwwyyyPyyK.
    .KPyYzzYwwwwwhuuuhwwwYyYyyK..
    KKKhSSSSwwwwwwhhhwwwwwwwshKKK
    .KYwwwwwSSwwwwwhwwwwSSswwwK..
    KKKhwwwwwwwwhwwhwwhwwwwwhhKKK
    ...KwwwwwwwwwhhshhwwwwwssK...
    ....KSSSSwwwwwwwwwwwSSssK....
    .....KyyYsSSSSSSSSSSsuyK.....
    .....KppyYyysssssuyyyPpK.....
    ....KTTTttttttttttttttttK....
    ....KttttttooKKKKKooooooK....
    ...KzyyzzzwKKYzzyyKSSzypPK...
    ..KyPyyzzYwKzzzyzpKSSYypPpK..
    .KyyPPyyYwwKyyyhhPKwSSYypPK..
    .KPPyyYYwwwwKyyppKwwwSSyypK..
    KzzyyYYwwwwwwKKKKwwwwSSSyppK.
  `);
  const miraIcon = pixels(`
    ...........KKKKKKKKK............
    ........KKKbbiiibbBkKK..........
    .....KKKkkKKKKKKKKKkbbKK........
    ....KvvKKKVqqVVvvvKKkibK........
    ...KvvVVVVVVVVvvVVvvKKkbK.......
    ...KvvqVVvvVqVVVvvVvvvKkbKK.....
    ..KvvVVvvvVVVVvvVvvVvvKKkbK.....
    .KvvVvvvVVVvvvVvVvvvVvvKKkkK....
    .KvvVvvvVvvvvvVvvvVvVVvvKKkK....
    .KvvvvuuvvvvuuvvvuuvvvVvKKkKK...
    KbKvvvuuuuuuFuuuuFuuvvvvKKKKK...
    KtKvvFFLLLLLLLLLLLLFFvvKkkBbkK..
    KTKvFLLLLLLLLLLLLLLLFvKkbiibbbK.
    KtKvFLhhhhLLLLLhhhhLFvKbibkkkbK.
    KbKvFLLLLLLLLLLLLLLLFvKibktttkK.
    KkKvFLLLLLLLLLLLLLLLFvKibkTcTtK.
    KvKvFLLLLLLLLLLLLLLLFvKbbkTTttK.
    KvvvFLLLLLLLsLLLLLLLFvKBBkotokK.
    .KvvFLLLLLLFFLLLLLLLFvKKBBkkkK..
    KVVvFJJJLFFLLLLLJJJLFvKkKKKKK...
    KvvvuFLLLLLLLLLLLLFFuKkKvVvvKK..
    .KvvuFLLLhLLLhLLLKKKKKKvVqVvvK..
    .KvvvuFLLLhhhLLLKBibkKvvvVVvK...
    .KvvvvuFLLLLLLLLFKkkKvvvKKvVvK..
    ..KvvvvuFFFFFFFuKvvvVvVvKvVvvK..
    ...KKKvKuJuuuuJKKvvvKvvKKvVvK...
    ...KGGGKKuuuuuKKGGggKKKKKKKK....
    ..KZGZGGKTcccTKGGGGGGggggK......
    .KwZZZGgKTttttKggGZZGGGgPgK.....
    KZZGGGgggKtttKggggggGGGGggPK....
    KZGGGKKgggKtKggKggpPGGGGgggK....
    KGGGGGKZZGGKGGGKGGGGGGGGgggK....
  `);
  const operatorEye = pixels('KKKK .wKK .KKK .TtK ..K.');
  const echoIcon = pixels(`
    ........KKKKKKKKKKKKKK.........
    ......KKZZZZZZzzzgUUUUKK.......
    .....KzZZzgggUUUUUUUURRrK......
    ....KygUUUUUUUUUUUUURRRrpK.....
    ...KggUUUPpKKKKKKKKKKKKpprK....
    ...KyUUUpKKkBBkkkooooookKrrK...
    ..KKUUrpKkBBBkkkoooooooKKprpK..
    .KbKUUrKkBBkkkoooooooKKKKKprK..
    KBkKUUUKkBkkoooooooKKKKKKKprKK.
    KkkKygUKkkkooooooKKKKKKKKKppKBK
    KBkKUUUKkooooooKKKKKKKKKKKppKkK
    KbkKUUUKoooooKKKKKKKKKKKKKppKkK
    KkkKUrpKoooKKKKKKKKKKKKKKKpfKBK
    KBkKrppKoKKKKKKKKKKKKKKKKKpfKkK
    KkkKrppKKKKKKKKKKKKKKKKKooKfKKK
    .KKKUrrpKoKKKKKKKKKKKooooKpfK..
    ...KpppppKKooKKKKKKoooookKpfK..
    ...KppfrrpPKKKKKKKKKKKKKKpfK...
    ....KpfrrRRppppprrrfppppppK....
    .....KffpfffhhhfhhfffppffK.....
    ......KKKKKKKKKKKKKKKKKKK......
    .....KKKkkkBBkkkBBBkkkkKKK.....
    ....KBBKkkKKKKKKKKKKKkKBBBKK...
    ...KBkkKpPPpppppppppppKkkkkK...
    ...KkkKyggUUUURRRRRRrrpKKBkK...
  `);
  const glassEye = pixels(`
    ....YYY....
    ..YXXGGGG..
    .YwWWggggG.
    .XWWwKKKgg.
    YGWwKKKKKgY
    YggyKKKKKgY
    YggKKKKKKgy
    .ygyKKKKgg.
    .yUGyygggy.
    ..yUUgggU..
    ....UUU....
  `);
  const narrowLens = pixels('..YYYYYYY.. ygGGGGGGGgy ..UUUUUUU..');
  const bigEye = pixels('.C. CCC Ccc ccc ccc ccc .T.');
  const darkEye = pixels('.K. KKK wKK KKK .K.');
  const felineEye = pixels('.KKK. KwwwK KWTKK KtKKK .KtK.');
  const bigBlink = pixels('ccc');
  const softBlink = pixels('KKK');
  function portrait(ctx, x, y, id, t = 0) {
    const p = pose(ctx, x, y, false);
    const blink = (t + 0.6) % 4.1 < 0.125;
    switch (id) {
      case 'mira':
        p(miraIcon, 0, 0);
        p(blink ? softBlink : operatorEye, blink ? 6 : 5, blink ? 17 : 14);
        p(blink ? softBlink : operatorEye, blink ? 15 : 14, blink ? 17 : 14);
        break;
      case 'echo': {
        const eyeX = 11 + Math.round(Math.sin(t * 0.94) * 2);
        const shut = t % 6.8 > 6.6;
        p(aerial, 19, 0);
        p(sprig, 1, 1);
        p(echoIcon, 0, 7);
        p(ivy, 0, 7);
        p(seed, 23, 24);
        p(shut ? narrowLens : glassEye, eyeX, shut ? 17 : 12);
        break;
      }
      case 'erik':
        p(erikIcon, 1, 0);
        p(blink ? softBlink : darkEye, 12, blink ? 16 : 13);
        p(blink ? softBlink : darkEye, 22, blink ? 16 : 13);
        break;
      case 'cat':
        p(catIcon, 1, 0);
        p(blink ? softBlink : felineEye, blink ? 8 : 7, blink ? 15 : 12);
        p(blink ? softBlink : felineEye, blink ? 20 : 19, blink ? 15 : 12);
        break;
      case 'dog':
        p(dogIcon, 1, 0);
        p(blink ? bigBlink : bigEye, 10, blink ? 17 : 13);
        p(blink ? bigBlink : bigEye, 21, blink ? 17 : 13);
        break;
      case 'drone':
        p(outriggers, 0, 10);
        rotor(p, 7, 5, t);
        rotor(p, 24, 5, t + 0.06);
        p(pod, 7, 11);
        eyes(p, t + 0.6, 16, 11, 20, false);
        rotor(p, 5, 16, t + 0.06);
        rotor(p, 25, 16, t);
        break;
      default:
        p(bust, 3, 25);
        p(antenna, 7, 0);
        p(bobIcon, 0, 5);
        p(blink ? bigBlink : bigEye, 13, blink ? 18 : 14);
        p(blink ? bigBlink : bigEye, 23, blink ? 18 : 14);
    }
  }

  window.Actors = { bob, erik, cat, dog, drone, mira, echo, portrait };
})();
