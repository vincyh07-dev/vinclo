// Which picture a piece shows, and how big it is next to the others. Sizes come from dims.js.
// Placeholder sizes by type: [width, height]
const BLANK={lips:[34,122],eyes:[92,78],cheeks:[96,84],face:[96,92],nails:[40,96],sneakers:[190,96],boots:[150,230],heels:[150,112],flats:[170,76],sandals:[170,84],hats:[150,104],jewelry:[44,44],hair_acc:[92,56],belts:[150,56],sunglasses:[140,56],shoulder:[190,150],totes:[200,220],evening:[170,104],
 floral:[96,150],fresh:[96,150],woody:[96,150],gourmand:[96,150],cleanse:[70,180],tone:[66,176],treat:[56,140],moisturize:[96,78],hand:[70,170],sun:[66,176],mask:[96,150],body:[80,224],hair:[72,220],bottoms:[120,300],dresses:[130,320],scarves:[84,250],outerwear:[168,250],tops:[150,200],knits:[160,210],swim:[140,230]};
const okHex=(h,d='#8a8580')=>/^#[0-9a-f]{6}$/i.test(h||'')?h:d;
// A plain neutral shape that says a photo is still to come. It never pretends to be the product.
const _blank=new Map();
function placeholder(sub){if(_blank.has(sub))return _blank.get(sub);
  const[w,h]=BLANK[sub]||[96,140],hang=!!CATS.clothing.subs[sub],s=hang?`M${w*.5-13} 8Q${w*.5} 18 ${w*.5+13} 8L${w-6} ${h*.12+10}Q${w} ${h*.12+14} ${w} ${h*.12+24}V${h-6}Q${w} ${h} ${w-6} ${h}H6Q0 ${h} 0 ${h-6}V${h*.12+24}Q0 ${h*.12+14} 6 ${h*.12+10}Z`:`M7 0H${w-7}Q${w} 0 ${w} 7V${h-4}Q${w} ${h} ${w-4} ${h}H4Q0 ${h} 0 ${h-4}V7Q0 0 7 0Z`;
  const r={src:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${w+2} ${h+2}" width="${w*3}" height="${h*3}"><defs><linearGradient id="a"><stop offset="0" stop-color="#8d8579"/><stop offset=".3" stop-color="#b3aa9c"/><stop offset="1" stop-color="#867e72"/></linearGradient></defs><path d="${s}" fill="url(#a)" stroke="#d8d0c2" stroke-opacity=".5"/>${hang?`<path d="M${w/2} 20V${h-14}" stroke="#6c6459" stroke-opacity=".7"/>`:''}</svg>`),w,h,hang,bare:hang,blank:true};
  _blank.set(sub,r);return r}
// A piece shows img/<img>.webp. The few without a photo show the drawing for their shape, and anything I add without one a plain neutral block.
// These photos have no hanger in them, so the page adds one.
const BARE=['polo-cardigan','oak-funnel','oak-square','oak-ribbed','oak-vest','oak-polo','oak-jersey','oak-hoodie','oak-suitvest','burberry-scarf','adidas-denim','alo-sway','cider-cable','cider-stripe','uniqlo-heattech','uniqlo-f1','ur-moto','roots-teddy-real','roots-hoodie-real','roots-ls-real'];
const DRAWN={lipstick:112,earrings:56};
// Clothes are shown at a similar size, whatever the size of their photo: each type has one target, the side of a square with the same area.
const FIT={tops:530,knits:530,outerwear:570,dresses:500,scarves:430,swim:430,short:400,long:490};
const fit=(it,w,h)=>(FIT[it.sub]||FIT[h/w<1.7?'short':'long'])/Math.sqrt(w*h)*.409;
function art(it){let k=it.img||it.id;const blank=!DIMS[k];if(blank)k='n-'+it.shape;const d=DIMS[k];if(!d||(blank&&!DRAWN[it.shape]))return placeholder(it.sub);
  const[w,h,s]=d,src=`img/${k}.webp`,hang=it.cat==='clothing',H=s||DRAWN[it.shape]||150;
  const f=hang&&fit(it,w,h);return hang?{src,w:w*f,h:h*f,hang,blank,bare:BARE.includes(k)}:{src,w:w/h*H,h:H,hang,blank}}
